import {
  CloudWatchLogsClient,
  DescribeLogGroupsCommand,
  GetQueryResultsCommand,
  StartQueryCommand,
  StopQueryCommand,
  type ResultField,
} from "@aws-sdk/client-cloudwatch-logs";
import { fromIni } from "@aws-sdk/credential-providers";
import type { Conn } from "../shared/awsTypes";

function makeCwClient(conn: Conn) {
  const region =
    conn.region ?? process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION ?? undefined;
  const credentials = conn.profile ? fromIni({ profile: conn.profile }) : undefined;
  return new CloudWatchLogsClient({
    region,
    credentials,
  });
}

/** List log groups (optionally by prefix) */
export async function listLogGroups(conn: Conn, prefix?: string): Promise<string[]> {
  const cw = makeCwClient(conn);
  const names: string[] = [];
  let nextToken: string | undefined;

  do {
    const res = await cw.send(
      new DescribeLogGroupsCommand({
        logGroupNamePrefix: prefix || undefined,
        nextToken,
      })
    );
    for (const g of res.logGroups ?? []) {
      if (g.logGroupName) names.push(g.logGroupName);
    }
    nextToken = res.nextToken;
  } while (nextToken);

  return names;
}

/** Compose a Logs Insights query string */

export function buildInsightsQuery(opts: {
  pattern?: string; // accepts "error", "/error/i", or "/foo|bar/"
  fields?: string[];
  sortDirection?: "asc" | "desc";
  limit?: number;
}) {
  const fields = opts.fields?.length
    ? `fields ${opts.fields.join(", ")}`
    : "fields @timestamp, @log, @logStream, @message";

  // 1) Choose a sane default if pattern is missing/empty/"undefined"
  const raw =
    (typeof opts.pattern === "string" ? opts.pattern.trim() : "") ||
    "error|exception|fail|fatal|panic";

  // 2) If pattern looks like /body/flags, extract it. Otherwise treat as plain text.
  let body = raw;
  let caseInsensitive = false;

  const m = raw.match(/^\/([\s\S]*)\/([a-z]*)$/); // allow newlines with [\s\S]
  if (m) {
    body = m[1];
    const flags = m[2] || "";
    if (flags.includes("i")) caseInsensitive = true;
    // Ignore other flags; Logs Insights doesn't support trailing flags
  } else {
    // Escape any literal slashes from plain text
    body = raw.replace(/\//g, "\\/");
  }

  // 3) Apply (?i) inline modifier if needed (Logs Insights style)
  if (caseInsensitive) body = `(?i)${body}`;

  const filter = `filter @message like /${body}/`;
  const sort = `sort @timestamp ${opts.sortDirection ?? "desc"}`;
  const lim = `limit ${opts.limit ?? 500}`;

  return `${fields} | ${filter} | ${sort} | ${lim}`;
}

/** Start a Logs Insights query over multiple log groups */
export async function startInsightsQuery(
  conn: Conn,
  p: {
    logGroupNames: string[];
    startTime: number; // epoch seconds
    endTime: number; // epoch seconds
    queryString: string;
  }
) {
  const cw = makeCwClient(conn);
  const res = await cw.send(
    new StartQueryCommand({
      logGroupNames: p.logGroupNames,
      startTime: p.startTime,
      endTime: p.endTime,
      queryString: p.queryString,
    })
  );
  return { queryId: res.queryId! };
}

/** Poll query results (status + raw results from Insights) */
export async function getQueryResults(
  conn: Conn,
  queryId: string
): Promise<{
  status: string | undefined;
  results: ResultField[][] | undefined;
  statistics?: { recordsMatched?: number; recordsScanned?: number; bytesScanned?: number };
}> {
  const cw = makeCwClient(conn);
  const res = await cw.send(new GetQueryResultsCommand({ queryId }));
  return {
    status: res.status,
    results: res.results,
    statistics: res.statistics,
  };
}

/** Stop query if needed */
export async function stopQuery(conn: Conn, queryId: string) {
  const cw = makeCwClient(conn);
  await cw.send(new StopQueryCommand({ queryId }));
  return { stopped: true as const };
}
