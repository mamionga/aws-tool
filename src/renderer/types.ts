import { Conn } from "../shared/awsTypes";

export type KeySource = {
  label: string;
  indexName?: string;
  pkName: string;
  skName?: string;
};

export const state = {
  conn: { profile: null, region: null, endpoint: null } as Conn,
  selectedTable: null as string | null,
  lastKey: null as any,
  keySources: [] as KeySource[],
  currentKey: null as KeySource | null,

  currentItems: [] as any[],
  currentColumns: [] as string[],
  hiddenColumns: new Set<string>(),
};
