import { computed, ref, type Ref } from "vue";
import { aws } from "../state/aws";

export type LogRow = {
  timestamp: number; // ms
  logGroup: string;
  logStream?: string;
  message: string;
};

export const useCloudWatch = (
  status?: Ref<string>,
  connect?: (callback?: Function) => Promise<void>
) => {
  // UI state
  const logGroups = ref<string[]>([]);
  const selectedGroups = ref<string[]>([]);
  const pattern = ref<string>("error|exception|fail|fatal|panic");
  const minutes = ref<number>(60);
  const limit = ref<number>(500);

  // Results
  const rows = ref<LogRow[]>([]);
  const running = ref(false);
  const queryId = ref<string | null>(null);
  const statusText = ref<string>("");

  // helpers
  const setStatus = (msg: string) => {
    if (status) status.value = msg;
  };

  const hasSelection = computed(() => selectedGroups.value.length > 0);

  const epochSeconds = (d: Date) => Math.floor(d.getTime() / 1000);
  const buildWindow = () => {
    const end = new Date();
    const start = new Date(end.getTime() - minutes.value * 60_000);
    return { startTime: epochSeconds(start), endTime: epochSeconds(end) };
  };

  const normalizeResults = (results: any[][]): LogRow[] => {
    const out: LogRow[] = [];
    for (const row of results) {
      const rec: Record<string, string> = {};
      for (const f of row) if (f?.field) rec[f.field] = f.value ?? "";
      const ts = rec["@timestamp"] ? new Date(rec["@timestamp"]).getTime() : Date.now();
      out.push({
        timestamp: ts,
        logGroup: rec["@log"] ?? "",
        logStream: rec["@logStream"] ?? "",
        message: rec["@message"] ?? "",
      });
    }
    out.sort((a, b) => b.timestamp - a.timestamp);
    return out;
  };

  // actions
  const loadLogGroups = async (prefix?: string) => {
    const doLoad = async () => {
      setStatus("Loading log groups…");
      const list = await aws.listLogGroups({ prefix });
      logGroups.value = list;
      selectedGroups.value = logGroups.value;
      setStatus(`Loaded ${list.length} log group(s).`);
    };
    await doLoad();
  };

  const runQuery = async () => {
    rows.value = [];
    statusText.value = "Starting query…";

    const groups = hasSelection.value ? selectedGroups.value : logGroups.value;
    if (!groups.length) {
      statusText.value = "No log groups selected (and none found).";
      return;
    }

    const { startTime, endTime } = buildWindow();
    running.value = true;

    try {
      const { queryId: qid } = await aws.startInsightsQuery({
        logGroupNames: groups,
        startTime,
        endTime,
        pattern: pattern.value,
        limit: limit.value,
      });
      queryId.value = qid;
      await pollUntilDone(qid);
    } catch (e: any) {
      statusText.value = `Error: ${e?.message || e}`;
      running.value = false;
    }
  };

  const pollUntilDone = async (qid: string) => {
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (;;) {
      const res = await aws.getQueryResults({ queryId: qid });
      const st = res.status || "";
      if (st === "Complete") {
        rows.value = normalizeResults(res.results || []);
        statusText.value = `Found ${rows.value.length} row(s).`;
        running.value = false;
        return;
      }
      if (["Failed", "Cancelled", "Timeout"].includes(st)) {
        statusText.value = `Query ${st.toLowerCase()}.`;
        running.value = false;
        return;
      }
      statusText.value = `Running… (${res.statistics?.recordsMatched ?? 0} matched so far)`;
      await sleep(1000);
    }
  };

  const stopQuery = async () => {
    if (!queryId.value) return;
    await aws.stopQuery({ queryId: queryId.value });
    running.value = false;
    statusText.value = "Stopped.";
  };

  return {
    // state
    logGroups,
    selectedGroups,
    pattern,
    minutes,
    limit,
    rows,
    running,
    statusText,
    hasSelection,

    // actions
    loadLogGroups,
    runQuery,
    stopQuery,
  };
};
