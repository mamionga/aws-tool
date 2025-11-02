import { reactive } from "vue";
import { Conn } from "../../shared/awsTypes";

export const conn = reactive<Conn & { connected: boolean }>({
  profile: null,
  region: null,
  endpoint: null,
  connected: false,
});

// helpers
export function setConn(p?: string | null, r?: string | null, e?: string | null) {
  if (p !== undefined) conn.profile = p;
  if (r !== undefined) conn.region = r;
  if (e !== undefined) conn.endpoint = e;
}
export function markConnected(v = true) {
  conn.connected = v;
}
