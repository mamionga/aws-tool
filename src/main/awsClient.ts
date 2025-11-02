import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import type { Conn } from "../shared/awsTypes";

export async function makeLowClient(conn: Conn) {
  const credentials = await fromNodeProviderChain({
    profile: conn.profile || undefined,
  })();
  return new DynamoDBClient({
    region: conn.region || process.env.AWS_REGION || "us-east-1",
    credentials,
    endpoint: conn.endpoint || undefined,
  });
}
