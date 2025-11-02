import {
  Conn,
  CwGetQueryResultsIn,
  CwGetQueryResultsOut,
  CwListLogGroupsIn,
  CwStartInsightsIn,
  CwStartInsightsOut,
  CwStopQueryIn,
  CwStopQueryOut,
  PageIn,
  PageResult,
  PutIn,
  QueryPkIn,
  QueryRawIn,
} from "./awsTypes";

export interface WinAPI {
  toggleMaximize(): void;
  minimize(): void;
  close(): void;
  isMaximized(): Promise<boolean>;
}

export interface Api {
  listProfilesAndRegions(): Promise<any>;

  listTables(conn: Conn): Promise<string[]>;
  describeTable(conn: Conn, tableName: string): Promise<any>;
  scanPage(conn: Conn, params: PageIn): Promise<PageResult>;
  queryPkSk(conn: Conn, params: QueryPkIn): Promise<PageResult>;
  queryRaw(conn: Conn, params: QueryRawIn): Promise<PageResult>;
  putItem(conn: Conn, params: PutIn): Promise<{ ok: true }>;

  listLogGroups(conn: Conn, params?: CwListLogGroupsIn): Promise<string[]>;
  startInsightsQuery(conn: Conn, params: CwStartInsightsIn): Promise<CwStartInsightsOut>;
  getQueryResults(conn: Conn, params: CwGetQueryResultsIn): Promise<CwGetQueryResultsOut>;
  stopQuery(conn: Conn, params: CwStopQueryIn): Promise<CwStopQueryOut>;
}
