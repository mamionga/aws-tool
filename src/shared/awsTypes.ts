export type Conn = {
  profile?: string | null;
  region?: string | null;
  endpoint?: string | null;
};

export type PageResult = { items: any[]; lastKey: any; count: number };

export type PageIn = { tableName: string; limit?: number; startKey?: any };

export type QueryPkIn = {
  tableName: string;
  indexName?: string;
  pkName: string;
  pkValue: any;
  skName?: string;
  skOp?: "=" | "<" | "<=" | ">" | ">=" | "begins_with" | "between";
  skValue?: any;
  limit?: number;
  startKey?: any;
};

export type QueryRawIn = {
  tableName: string;
  indexName?: string;
  keyConditionExpression: string;
  expressionAttributeValues?: Record<string, any>;
  limit?: number;
  startKey?: any;
};

export type PutIn = { tableName: string; item: Record<string, any> };

export type CwResultField = {
  field?: string;
  value?: string;
};

export type CwListLogGroupsIn = {
  prefix?: string;
};

export type CwStartInsightsIn = {
  logGroupNames: string[];
  startTime: number; // epoch seconds
  endTime: number; // epoch seconds
  /** Logs Insights filter expression e.g. `/error|exception|fail/i` */
  pattern?: string;
  limit?: number;
};

export type CwStartInsightsOut = {
  queryId: string;
};

export type CwGetQueryResultsIn = {
  queryId: string;
};

export type CwGetQueryResultsOut = {
  status?: string;
  results?: CwResultField[][];
  statistics?: {
    recordsMatched?: number;
    recordsScanned?: number;
    bytesScanned?: number;
  };
};

export type CwStopQueryIn = {
  queryId: string;
};

export type CwStopQueryOut = { stopped: true };
