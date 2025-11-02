<script setup lang="ts">
import { inject, onMounted, Ref, ref } from "vue";
import { useCloudWatch } from "../composables/useCloudWatch";

const status = inject<Ref<string> | undefined>("status");
const connect = inject<((cb?: Function) => Promise<void>) | undefined>("connect");

const {
  logGroups,
  selectedGroups,
  pattern,
  minutes,
  limit,
  rows,
  running,
  statusText,
  hasSelection,
  loadLogGroups,
  runQuery,
  stopQuery,
} = useCloudWatch(status, connect);

onMounted(() => {
  loadLogGroups();
});

const fmt = (ts: number) => new Date(ts).toISOString().replace("T", " ").replace("Z", "");

// --- Presentation helpers ---
type Badge = { label: string; cls: string };

function severityOf(msg: string): Badge {
  const m = msg.toUpperCase();
  if (m.includes("UNCaught") || m.includes("RUNTIME.ERROR") || /\bERROR\b/.test(m))
    return { label: "ERROR", cls: "bg-red-500/15 text-red-300 border-red-600/40" };
  if (/\bWARN(ING)?\b/.test(m))
    return { label: "WARN", cls: "bg-amber-500/15 text-amber-300 border-amber-600/40" };
  if (/^\s*REPORT\b/.test(m))
    return { label: "REPORT", cls: "bg-sky-500/15 text-sky-300 border-sky-600/40" };
  if (/^\s*INIT|INIT REPORT/i.test(m))
    return { label: "INIT", cls: "bg-violet-500/15 text-violet-300 border-violet-600/40" };
  if (/^\s*START|END\b/i.test(m))
    return { label: "LAMBDA", cls: "bg-teal-500/15 text-teal-300 border-teal-600/40" };
  return { label: "INFO", cls: "bg-slate-500/15 text-slate-300 border-slate-600/40" };
}

function tryParseJSON(s: string): any | null {
  try {
    // strip common “Error: …\n{json}” or leading timestamp bits
    const trimmed = s.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) return JSON.parse(trimmed);
    const idx = trimmed.indexOf("\n{");
    if (idx > -1) return JSON.parse(trimmed.slice(idx + 1));
    return null;
  } catch {
    return null;
  }
}

function highlightMessage(s: string): string {
  // Escape HTML first
  const esc = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Highlight common keys
  return (
    esc
      // request id
      .replace(
        /\b(RequestId|Request ID):\s*([a-z0-9-]+)/gi,
        '<span class="text-slate-400">$1:</span> <span class="text-sky-300">$2</span>'
      )
      // durations / memory
      .replace(
        /\b(Duration|Billed Duration):\s*([0-9.]+)\s*ms/gi,
        '<span class="text-slate-400">$1:</span> <span class="text-emerald-300">$2 ms</span>'
      )
      .replace(
        /\b(Max Memory Used|Memory Size):\s*([0-9.]+)\s*MB/gi,
        '<span class="text-slate-400">$1:</span> <span class="text-fuchsia-300">$2 MB</span>'
      )
      // keywords
      .replace(
        /\b(ERROR|EXCEPTION|FAIL(ED)?|PANIC)\b/gi,
        '<span class="text-red-300 font-semibold">$1</span>'
      )
      .replace(/\b(WARN(ING)?)\b/gi, '<span class="text-amber-300 font-semibold">$1</span>')
      .replace(/\b(REPORT|START|END|INIT)\b/g, '<span class="text-sky-300 font-semibold">$1</span>')
  );
}

const expanded = ref<Set<string>>(new Set());
const toggle = (k: string) => {
  const s = new Set(expanded.value);
  s.has(k) ? s.delete(k) : s.add(k);
  expanded.value = s;
};

async function copyRow(ts: number, group: string, stream: string | undefined, msg: string) {
  try {
    const header = `[${fmt(ts)}] ${group}${stream ? " / " + stream : ""}`;
    await navigator.clipboard.writeText(`${header}\n${msg}`);
  } catch {
    // ignore
  }
}
</script>

<template>
  <aside class="border-r border-slate-800 p-2 overflow-auto">
    <div class="text-xs text-slate-400 mb-2">Filter</div>

    <label class="block text-[11px] uppercase tracking-wide text-slate-400 mb-1">Pattern</label>
    <input
      v-model="pattern"
      class="w-full mb-2 rounded px-2 py-1 text-xs bg-slate-900 border border-slate-700"
      placeholder="/error|exception|fail/i"
    />

    <div class="grid grid-cols-2 gap-2 mb-2">
      <div>
        <label class="block text-[11px] uppercase tracking-wide text-slate-400 mb-1"
          >Last (min)</label
        >
        <input
          v-model.number="minutes"
          type="number"
          min="1"
          class="w-full rounded px-2 py-1 text-xs bg-slate-900 border border-slate-700"
        />
      </div>
      <div>
        <label class="block text-[11px] uppercase tracking-wide text-slate-400 mb-1">Limit</label>
        <input
          v-model.number="limit"
          type="number"
          min="1"
          class="w-full rounded px-2 py-1 text-xs bg-slate-900 border border-slate-700"
        />
      </div>
    </div>

    <label class="block text-[11px] uppercase tracking-wide text-slate-400 mb-1">Log Groups</label>
    <div class="max-h-64 overflow-auto border border-slate-800 rounded">
      <label
        v-for="g in logGroups"
        :key="g"
        class="flex items-center gap-2 px-2 py-1 text-xs border-b border-slate-800 last:border-b-0"
      >
        <input type="checkbox" :value="g" v-model="selectedGroups" class="accent-slate-500" />
        <span class="truncate" :title="g">{{ g }}</span>
      </label>
    </div>

    <div class="mt-3 flex gap-2">
      <button
        class="px-3 py-1 rounded border border-slate-700 hover:bg-slate-800 text-xs disabled:opacity-50"
        :disabled="running"
        @click="runQuery"
      >
        Run
      </button>
      <button
        class="px-3 py-1 rounded border border-slate-700 hover:bg-slate-800 text-xs disabled:opacity-50"
        :disabled="!running"
        @click="stopQuery"
      >
        Stop
      </button>
    </div>

    <div class="mt-2 text-xs text-slate-400">{{ statusText }}</div>
  </aside>

  <section class="flex-1 min-w-0 min-h-0 flex flex-col">
    <div
      class="px-3 py-2 border-b border-slate-800 bg-[#0b1220] text-xs text-slate-300 flex items-center gap-3"
    >
      <div>
        Showing {{ rows.length }} row<span v-if="rows.length !== 1">s</span>
        <span v-if="hasSelection">
          from {{ selectedGroups.length }} selected group<span v-if="selectedGroups.length !== 1"
            >s</span
          ></span
        >
      </div>
      <div class="ml-auto text-[11px] text-slate-500">
        {{ statusText }}
      </div>
    </div>

    <div class="flex-1 min-h-0 overflow-auto scroll-area">
      <div class="min-w-full text-[13px]">
        <div
          v-for="r in rows"
          :key="r.timestamp + r.logGroup + (r.logStream || '') + r.message.slice(0, 80)"
          class="px-3 py-2 border-b border-slate-800 hover:bg-slate-800/30 transition-colors"
        >
          <!-- Row header -->
          <div class="flex items-center gap-2 mb-1">
            <span class="text-slate-400 tabular-nums">[{{ fmt(r.timestamp) }}]</span>
            <span class="text-slate-300 truncate">
              <span class="font-medium">{{ r.logGroup }}</span>
              <span v-if="r.logStream" class="text-slate-500"> / {{ r.logStream }}</span>
            </span>
            <span
              class="ml-2 px-2 py-0.5 rounded-full border text-[11px] leading-5"
              :class="severityOf(r.message).cls"
            >
              {{ severityOf(r.message).label }}
            </span>

            <div class="ml-auto flex items-center gap-2 text-xs">
              <button
                class="px-2 py-0.5 rounded border border-slate-700 hover:bg-slate-800"
                @click="copyRow(r.timestamp, r.logGroup, r.logStream, r.message)"
                title="Copy to clipboard"
              >
                Copy
              </button>
              <button
                v-if="tryParseJSON(r.message) || r.message.length > 350"
                class="px-2 py-0.5 rounded border border-slate-700 hover:bg-slate-800"
                @click="toggle(r.timestamp + r.logGroup + (r.logStream || ''))"
              >
                {{
                  expanded.has(r.timestamp + r.logGroup + (r.logStream || ""))
                    ? "Collapse"
                    : "Expand"
                }}
              </button>
            </div>
          </div>

          <!-- Message body -->
          <template v-if="tryParseJSON(r.message)">
            <pre
              class="font-mono text-[12px] leading-5 text-slate-100 bg-slate-900/60 border border-slate-800 rounded p-2 overflow-auto"
              :class="
                expanded.has(r.timestamp + r.logGroup + (r.logStream || '')) ? '' : 'max-h-32'
              "
              >{{ JSON.stringify(tryParseJSON(r.message), null, 2) }}</pre
            >
          </template>
          <template v-else>
            <pre
              class="font-mono text-[12px] leading-5 text-slate-100"
              :class="[
                expanded.has(r.timestamp + r.logGroup + (r.logStream || '')) ? '' : 'line-clamp-6',
                'whitespace-pre-wrap wrap-break-word',
              ]"
              v-html="highlightMessage(r.message)"
            />
          </template>
        </div>
      </div>
    </div>
  </section>
</template>
