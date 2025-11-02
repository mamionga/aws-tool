import { isRef, toRaw, unref } from "vue";
import { Conn } from "../../shared/awsTypes";

export function plainConn(c: Conn): Conn {
  return {
    profile: c?.profile ?? undefined,
    region: c?.region ?? undefined,
    endpoint: c?.endpoint ?? undefined,
  };
}

// Deep, structured-clone-safe sanitizer:
// - unwraps refs (unref)
// - removes Vue proxies (toRaw)
// - copies arrays/objects so no proxy survives
// - Date -> ISO string
// - RegExp -> string
// - Map/Set -> array of entries/values (optional)
// - functions/symbols -> undefined
// - BigInt -> string (so it clones)
export function clean<T>(input: T, seen = new WeakSet()): any {
  const v = isRef(input) ? unref(input as any) : (input as any);
  if (v === null || v === undefined) return v;

  const t = typeof v;
  if (t === "string" || t === "number" || t === "boolean") return v;
  if (t === "bigint") return v.toString();
  if (t === "function" || t === "symbol") return undefined;

  if (v instanceof Date) return v.toISOString();
  if (v instanceof RegExp) return String(v);

  // Typed arrays & ArrayBuffer are cloneable; return as is
  if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v;

  // Avoid cycles
  if (seen.has(v)) return undefined;
  seen.add(v);

  // Unwrap Vue proxy if any
  const raw = toRaw(v);

  if (Array.isArray(raw)) {
    return raw.map((it) => clean(it, seen));
  }

  if (raw instanceof Map) {
    return Array.from(raw.entries()).map(([k, val]) => [clean(k, seen), clean(val, seen)]);
  }

  if (raw instanceof Set) {
    return Array.from(raw.values()).map((it) => clean(it, seen));
  }

  // Plain object
  const out: Record<string, any> = {};
  for (const [k, val] of Object.entries(raw)) {
    out[k] = clean(val, seen);
  }
  return out;
}

export function tryJSON(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function parseCell(text: string) {
  const t = text.trim();
  if (t === "") return "";
  if (t === "true") return true;
  if (t === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if ((t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]"))) {
    try {
      return JSON.parse(t);
    } catch {}
  }
  return t;
}

export function pretty(v: any) {
  return typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "");
}

export function computeColumns(items: any[], pk?: string, sk?: string) {
  const set = new Set<string>();
  for (const it of items) Object.keys(it || {}).forEach((k) => set.add(k));
  const cols = Array.from(set).sort((a, b) => a.localeCompare(b));
  const ordered: string[] = [];
  if (pk && cols.includes(pk)) ordered.push(pk);
  if (sk && cols.includes(sk)) ordered.push(sk);
  for (const c of cols) if (!ordered.includes(c)) ordered.push(c);
  return ordered;
}
