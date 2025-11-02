import {
  DescribeTableCommand,
  ListTablesCommand,
  PutItemCommand,
  QueryCommand,
  ScanCommand,
  type AttributeValue,
} from "@aws-sdk/client-dynamodb";
import { marshall, unmarshall } from "@aws-sdk/util-dynamodb";
import type { Conn, PageIn, PutIn, QueryPkIn, QueryRawIn } from "../shared/awsTypes";
import { makeLowClient } from "./awsClient";

function toAttr(v: any): AttributeValue {
  if (v === null || v === undefined) return { NULL: true };
  switch (typeof v) {
    case "string":
      return { S: v };
    case "number":
      return { N: String(v) };
    case "boolean":
      return { BOOL: v };
    default:
      if (Array.isArray(v)) return { L: v.map(toAttr) };
      // best-effort: store object as JSON
      return { S: JSON.stringify(v) };
  }
}

export async function listTables(conn: Conn): Promise<string[]> {
  const low = await makeLowClient(conn);
  const out = await low.send(new ListTablesCommand({}));
  return out.TableNames ?? [];
}

export async function describeTable(conn: Conn, tableName: string) {
  const low = await makeLowClient(conn);
  const out = await low.send(new DescribeTableCommand({ TableName: tableName }));
  return out.Table!;
}

export async function scanPage(conn: Conn, p: PageIn) {
  const low = await makeLowClient(conn);
  const out = await low.send(
    new ScanCommand({
      TableName: p.tableName,
      Limit: p.limit ?? 25,
      ExclusiveStartKey: p.startKey || undefined,
    })
  );
  return {
    items: (out.Items ?? []).map((it) => unmarshall(it as Record<string, AttributeValue>)),
    lastKey: out.LastEvaluatedKey ?? null,
    count: out.Count ?? 0,
  };
}

export async function queryPkSk(conn: Conn, q: QueryPkIn) {
  const low = await makeLowClient(conn);

  let KeyConditionExpression = `${q.pkName} = :pk`;
  const ExpressionAttributeValues: Record<string, AttributeValue> = {
    ":pk": toAttr(q.pkValue),
  };

  if (q.skName && q.skOp) {
    switch (q.skOp) {
      case "=":
      case "<":
      case "<=":
      case ">":
      case ">=":
        KeyConditionExpression += ` AND ${q.skName} ${q.skOp} :sk`;
        ExpressionAttributeValues[":sk"] = toAttr(q.skValue);
        break;
      case "begins_with":
        KeyConditionExpression += ` AND begins_with(${q.skName}, :sk)`;
        ExpressionAttributeValues[":sk"] = toAttr(q.skValue);
        break;
      case "between":
        KeyConditionExpression += ` AND ${q.skName} BETWEEN :from AND :to`;
        ExpressionAttributeValues[":from"] = toAttr(q.skValue?.from);
        ExpressionAttributeValues[":to"] = toAttr(q.skValue?.to);
        break;
    }
  }

  const out = await low.send(
    new QueryCommand({
      TableName: q.tableName,
      IndexName: q.indexName || undefined,
      KeyConditionExpression,
      ExpressionAttributeValues,
      Limit: q.limit ?? 25,
      ExclusiveStartKey: q.startKey || undefined,
    })
  );

  return {
    items: (out.Items ?? []).map((it) => unmarshall(it as Record<string, AttributeValue>)),
    lastKey: out.LastEvaluatedKey ?? null,
    count: out.Count ?? 0,
  };
}

export async function queryRaw(conn: Conn, r: QueryRawIn) {
  const low = await makeLowClient(conn);
  const ExpressionAttributeValues = r.expressionAttributeValues
    ? Object.fromEntries(
        Object.entries(r.expressionAttributeValues).map(([k, v]) => [k, toAttr(v)])
      )
    : undefined;

  const out = await low.send(
    new QueryCommand({
      TableName: r.tableName,
      IndexName: r.indexName || undefined,
      KeyConditionExpression: r.keyConditionExpression,
      ExpressionAttributeValues,
      Limit: r.limit ?? 25,
      ExclusiveStartKey: r.startKey || undefined,
    })
  );

  return {
    items: (out.Items ?? []).map((it) => unmarshall(it as Record<string, AttributeValue>)),
    lastKey: out.LastEvaluatedKey ?? null,
    count: out.Count ?? 0,
  };
}

export async function putItem(conn: Conn, p: PutIn) {
  const low = await makeLowClient(conn);
  await low.send(
    new PutItemCommand({
      TableName: p.tableName,
      Item: marshall(p.item, { removeUndefinedValues: true }),
    })
  );
  return { ok: true as const };
}
