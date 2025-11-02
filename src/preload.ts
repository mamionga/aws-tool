import { contextBridge, ipcRenderer } from "electron";
import { Api, WinAPI } from "./shared/apiTypes";

const winApi: WinAPI = {
  toggleMaximize: () => ipcRenderer.invoke("win:toggleMaximize"),
  minimize: () => ipcRenderer.invoke("win:minimize"),
  close: () => ipcRenderer.invoke("win:close"),
  isMaximized: () => ipcRenderer.invoke("win:isMaximized"),
};

const api: Api = {
  listProfilesAndRegions: () => ipcRenderer.invoke("aws:listProfilesAndRegions"),
  listTables: (conn) => ipcRenderer.invoke("dynamo:listTables", { conn }),
  describeTable: (conn, tableName) =>
    ipcRenderer.invoke("dynamo:describeTable", { conn, params: { tableName } }),
  scanPage: (conn, params) => ipcRenderer.invoke("dynamo:scanPage", { conn, params }),
  queryPkSk: (conn, params) => ipcRenderer.invoke("dynamo:queryPkSk", { conn, params }),
  queryRaw: (conn, params) => ipcRenderer.invoke("dynamo:queryRaw", { conn, params }),
  putItem: (conn, params) => ipcRenderer.invoke("dynamo:putItem", { conn, params }),

  listLogGroups: (conn, params) =>
    ipcRenderer.invoke("cw:listLogGroups", { conn, prefix: params?.prefix }),
  startInsightsQuery: (conn, params) => ipcRenderer.invoke("cw:startQuery", { conn, ...params }),
  getQueryResults: (conn, params) =>
    ipcRenderer.invoke("cw:getQueryResults", { conn, queryId: params.queryId }),
  stopQuery: (conn, params) =>
    ipcRenderer.invoke("cw:stopQuery", { conn, queryId: params.queryId }),
};

contextBridge.exposeInMainWorld("win", winApi);
contextBridge.exposeInMainWorld("api", api);
