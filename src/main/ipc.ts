import { ipcMain } from "electron";
import type { Conn, PageIn, PutIn, QueryPkIn, QueryRawIn } from "../shared/awsTypes";
import * as cw from "./cloudWatchService";
import * as dyn from "./dynamoService";
import * as local from "./localService";

type Request<T> = { conn: Conn; params?: T };

export function registerIpc() {
  ipcMain.handle("aws:listProfilesAndRegions", async () => {
    return local.getAWSProfiles();
  });

  ipcMain.handle("dynamo:listTables", async (_e, req: Request<void>) => {
    return dyn.listTables(req.conn);
  });

  ipcMain.handle("dynamo:describeTable", async (_e, req: Request<{ tableName: string }>) => {
    return dyn.describeTable(req.conn, req.params!.tableName);
  });

  ipcMain.handle("dynamo:scanPage", async (_e, req: Request<PageIn>) => {
    return dyn.scanPage(req.conn, req.params!);
  });

  ipcMain.handle("dynamo:queryPkSk", async (_e, req: Request<QueryPkIn>) => {
    return dyn.queryPkSk(req.conn, req.params!);
  });

  ipcMain.handle("dynamo:queryRaw", async (_e, req: Request<QueryRawIn>) => {
    return dyn.queryRaw(req.conn, req.params!);
  });

  ipcMain.handle("dynamo:putItem", async (_e, req: Request<PutIn>) => {
    return dyn.putItem(req.conn, req.params!);
  });

  ipcMain.handle("cw:listLogGroups", async (_e, { conn, prefix }) => {
    return await cw.listLogGroups(conn, prefix);
  });

  ipcMain.handle(
    "cw:startQuery",
    async (_e, { conn, logGroupNames, startTime, endTime, pattern, limit }) => {
      const queryString = cw.buildInsightsQuery({
        pattern,
        fields: ["@timestamp", "@log", "@logStream", "@message"],
        sortDirection: "desc",
        limit: limit ?? 500,
      });
      console.log(
        "query preview:",
        cw.buildInsightsQuery({
          pattern: String(pattern.value),
          fields: ["@timestamp", "@log", "@logStream", "@message"],
          sortDirection: "desc",
          limit,
        })
      );
      return await cw.startInsightsQuery(conn, { logGroupNames, startTime, endTime, queryString });
    }
  );

  ipcMain.handle("cw:getQueryResults", async (_e, { conn, queryId }) => {
    return await cw.getQueryResults(conn, queryId);
  });

  ipcMain.handle("cw:stopQuery", async (_e, { conn, queryId }) => {
    return await cw.stopQuery(conn, queryId);
  });
}
