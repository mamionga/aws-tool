import { computed, ref, type Ref } from "vue";
import type { PageResult } from "../../shared/awsTypes";
import { computeColumns, tryJSON } from "../helpers/translator";
import { aws } from "../state/aws";
import type { KeySource } from "../types";

export const useDynamo = (
  status?: Ref<string>,
  connect?: (callback?: Function) => Promise<void>
) => {
  const tables = ref<string[]>([]);
  const selectedTable = ref<string | null>(null);
  const keySources = ref<KeySource[]>([]);
  const keyIndex = ref(0);
  const currentKey = computed(() => keySources.value[keyIndex.value] || null);
  const mode = ref<"pk" | "raw" | "scan">("pk");
  const limit = ref(25);
  const lastKey = ref<any>(null);
  const pkValue = ref("");
  const skOp = ref<"" | "=" | "<" | "<=" | ">" | ">=" | "begins_with" | "between">("");
  const skValue = ref("");
  const kce = ref("");
  const eav = ref("");
  const items = ref<any[]>([]);
  const original = ref<any[]>([]);

  const columns = computed(() =>
    computeColumns(items.value, currentKey.value?.pkName, currentKey.value?.skName)
  );

  const setStatus = (msg: string) => {
    if (status) status.value = msg;
  };

  const selectTableName = async (t: string) => {
    selectedTable.value = t;
    items.value = [];
    original.value = [];
    keySources.value = [];
    keyIndex.value = 0;
    lastKey.value = null;

    try {
      const meta = await aws.describeTable(t);

      const getPair = (ks: any[]) => ({
        pk: ks?.find((k: any) => k.KeyType === "HASH")?.AttributeName,
        sk: ks?.find((k: any) => k.KeyType === "RANGE")?.AttributeName,
      });

      const base = getPair(meta?.KeySchema || []);
      if (base.pk) {
        keySources.value.push({
          label: "Table",
          pkName: base.pk,
          skName: base.sk || undefined,
        });
      }

      for (const g of meta?.GlobalSecondaryIndexes || []) {
        const pair = getPair(g?.KeySchema || []);
        if (pair.pk) {
          keySources.value.push({
            label: `GSI ${g.IndexName}`,
            indexName: g.IndexName,
            pkName: pair.pk,
            skName: pair.sk || undefined,
          });
        }
      }
    } catch (e: any) {
      console.warn("describeTable failed", e?.message || e);
      keySources.value = [];
    }
  };

  const runQuery = async () => {
    if (!selectedTable.value) {
      setStatus("Pick a table first.");
      return;
    }
    items.value = [];
    original.value = [];
    lastKey.value = null;
    await fetchPage();
  };

  const nextPage = async () => {
    if (!lastKey.value) {
      setStatus("No more pages.");
      return;
    }
    await fetchPage();
  };

  const fetchPage = async () => {
    if (!selectedTable.value) return;
    setStatus("Fetching...");
    try {
      let out: PageResult;

      if (mode.value === "scan") {
        out = await aws.scanPage({
          tableName: selectedTable.value,
          limit: limit.value,
          startKey: lastKey.value || undefined,
        });
      } else if (mode.value === "raw") {
        const parsed = eav.value ? tryJSON(eav.value) : undefined;
        if (eav.value && !parsed) {
          setStatus("Invalid JSON in ExpressionAttributeValues");
          return;
        }
        out = await aws.queryRaw({
          tableName: selectedTable.value,
          keyConditionExpression: kce.value,
          expressionAttributeValues: parsed,
          limit: limit.value,
          startKey: lastKey.value || undefined,
        });
      } else {
        const ck = currentKey.value;
        if (!ck?.pkName) {
          setStatus("No key schema; use Scan or Custom.");
          return;
        }
        if (!pkValue.value) {
          setStatus("Enter a PK value");
          return;
        }

        let parsedSK: any = undefined;
        if (skOp.value === "between") {
          const val = tryJSON(skValue.value);
          if (!val || typeof val !== "object" || val.from === undefined || val.to === undefined) {
            setStatus('For "between", use {"from":...,"to":...}');
            return;
          }
          parsedSK = val;
        } else if (skOp.value) {
          parsedSK = skValue.value;
        }

        out = await aws.queryPkSk({
          tableName: selectedTable.value,
          indexName: ck.indexName,
          pkName: ck.pkName,
          pkValue: pkValue.value,
          skName: ck.skName,
          skOp: (skOp.value || undefined) as any,
          skValue: parsedSK,
          limit: limit.value,
          startKey: lastKey.value || undefined,
        });
      }

      lastKey.value = out.lastKey ?? null;

      if (out.items?.length) {
        // append instead of replace
        items.value = items.value.concat(out.items);
        original.value = original.value.concat(JSON.parse(JSON.stringify(out.items)));
      } else if (!lastKey.value && items.value.length === 0) {
        items.value = [];
        original.value = [];
      }

      const just = out.count ?? out.items?.length ?? 0;
      setStatus(
        `Appended ${just} item(s). Total ${items.value.length}. ${
          lastKey.value ? "More → Next" : "End."
        }`
      );
    } catch (e: any) {
      console.error(e);
      setStatus(`Error: ${e?.message || e}`);
    }
  };

  const onCellEdit = (row: number, col: string, value: any) => {
    items.value[row] = { ...items.value[row], [col]: value };
  };

  const saveRow = async (i: number) => {
    if (!selectedTable.value) return;
    const row = items.value[i];
    const pk = currentKey.value?.pkName,
      sk = currentKey.value?.skName;

    if (pk && (row[pk] === undefined || row[pk] === "")) {
      setStatus(`Missing PK "${pk}"`);
      return;
    }
    if (sk && row[sk] === undefined) {
      setStatus(`Missing SK "${sk}"`);
      return;
    }

    try {
      await aws.putItem({
        tableName: selectedTable.value,
        item: row,
      });
      original.value[i] = JSON.parse(JSON.stringify(row));
      setStatus("Saved ✅");
    } catch (e: any) {
      console.error(e);
      setStatus(`Save error: ${e?.message || e}`);
    }
  };

  function revertRow(i: number) {
    const snap = original.value[i];
    if (!snap) return;
    items.value[i] = JSON.parse(JSON.stringify(snap));
  }

  const reload = async () => {
    setStatus(`Fetching table(s)...`);
    tables.value = await aws.listTables();
    setStatus(`Found ${tables.value.length} table(s).`);
  };

  return {
    tables,
    selectedTable,
    keySources,
    keyIndex,
    currentKey,
    mode,
    limit,
    lastKey,
    pkValue,
    skOp,
    skValue,
    kce,
    eav,
    items,
    original,
    columns,

    selectTableName,
    runQuery,
    nextPage,
    fetchPage,
    onCellEdit,
    saveRow,
    revertRow,
    reload,
  };
};
