import { clean, plainConn } from "../helpers/translator";
import { conn } from "./conn";

export const aws = {
  listTables: () => window.api.listTables(plainConn(conn)),
  describeTable: (t: string) => window.api.describeTable(plainConn(conn), t),
  scanPage: (params: any) => window.api.scanPage(plainConn(conn), clean(params)),
  queryPkSk: (params: any) => window.api.queryPkSk(plainConn(conn), clean(params)),
  queryRaw: (params: any) => window.api.queryRaw(plainConn(conn), clean(params)),
  putItem: (params: any) => window.api.putItem(plainConn(conn), clean(params)),

  listLogGroups: (params: any) => window.api.listLogGroups(plainConn(conn), clean(params)),
  startInsightsQuery: (params: any) =>
    window.api.startInsightsQuery(plainConn(conn), clean(params)),
  getQueryResults: (params: any) => window.api.getQueryResults(plainConn(conn), clean(params)),
  stopQuery: (params: any) => window.api.stopQuery(plainConn(conn), clean(params)),
};
