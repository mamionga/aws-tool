<script setup lang="ts">
import type { KeySource } from "../types";

const betweenPlaceholder = '{ "from": "A", "to": "Z" }';

defineProps<{
  title: string;
  mode: "pk" | "raw" | "scan";
  keySources: KeySource[];
  keyIndex: number;

  pkValue: string;
  skOp: "" | "=" | "<" | "<=" | ">" | ">=" | "begins_with" | "between";
  skValue: string;

  kce: string;
  eav: string;

  limit: number;
  hasSK: boolean;
}>();

const emit = defineEmits<{
  (e: "update:mode", v: "pk" | "raw" | "scan"): void;
  (e: "update:keyIndex", v: number): void;
  (e: "update:pkValue", v: string): void;
  (e: "update:skOp", v: "" | "=" | "<" | "<=" | ">" | ">=" | "begins_with" | "between"): void;
  (e: "update:skValue", v: string): void;
  (e: "update:kce", v: string): void;
  (e: "update:eav", v: string): void;
  (e: "update:limit", v: number): void;

  (e: "run"): void;
  (e: "next"): void;
}>();
</script>

<template>
  <div class="border-b border-slate-800 bg-[#0b1220]">
    <!-- Row 1: Title + actions -->
    <div class="px-3 py-2 flex items-center gap-3">
      <h2 class="font-semibold text-sm truncate text-slate-200 mr-auto">{{ title }}</h2>

      <label class="flex items-center gap-2 text-xs text-slate-400">
        <span>Limit</span>
        <input
          :value="limit"
          @input="emit('update:limit', Number(($event.target as HTMLInputElement).value))"
          type="number"
          class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700 w-20"
        />
      </label>

      <div class="flex gap-2">
        <button
          @click="emit('run')"
          class="px-3 py-1 border rounded text-xs bg-slate-900 border-slate-700 hover:bg-slate-800"
        >
          Run
        </button>
        <button
          @click="emit('next')"
          class="px-3 py-1 border rounded text-xs bg-slate-900 border-slate-700 hover:bg-slate-800"
        >
          Next
        </button>
      </div>
    </div>

    <!-- Row 2+: Controls -->
    <div class="px-3 pb-3 space-y-3">
      <!-- Top controls: Mode + Key Source -->
      <div class="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-end">
        <div class="flex flex-col gap-1 min-w-0">
          <label class="text-[11px] uppercase tracking-wide text-slate-400">Mode</label>
          <select
            :value="mode"
            @change="emit('update:mode', ($event.target as HTMLSelectElement).value as any)"
            class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700"
          >
            <option value="pk">PK/SK</option>
            <option value="raw">Custom</option>
            <option value="scan">Scan</option>
          </select>
        </div>

        <div v-if="mode === 'pk'" class="flex flex-col gap-1 min-w-0 sm:col-span-1 lg:col-span-2">
          <label class="text-[11px] uppercase tracking-wide text-slate-400">Key Source</label>
          <select
            :value="keyIndex"
            @change="emit('update:keyIndex', Number(($event.target as HTMLSelectElement).value))"
            class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700"
          >
            <option v-for="(ks, i) in keySources" :value="i">
              {{ ks.label }} [{{ ks.pkName }}{{ ks.skName ? "/" + ks.skName : "" }}]
            </option>
          </select>
        </div>

        <div v-else-if="mode === 'raw'" class="sm:col-span-2 lg:col-span-2"></div>
      </div>

      <!-- PK/SK block -->
      <template v-if="mode === 'pk'">
        <!-- Row 1: PK -->
        <div class="flex items-center gap-2">
          <span
            class="text-xs px-2 py-1 rounded bg-slate-800/80 border border-slate-700 select-none"
          >
            {{ keySources[keyIndex]?.pkName || "pk" }}
          </span>
          <input
            :value="pkValue"
            @input="emit('update:pkValue', ($event.target as HTMLInputElement).value)"
            class="flex-1 border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700"
            placeholder="e.g. USER#123"
          />
        </div>

        <!-- Row 2: SK -->
        <div class="flex items-center gap-2 mt-2">
          <span
            class="text-xs px-2 py-1 rounded bg-slate-800/80 border border-slate-700 select-none"
          >
            {{ keySources[keyIndex]?.skName || "sk" }}
          </span>
          <select
            :value="skOp"
            @change="emit('update:skOp', ($event.target as HTMLSelectElement).value as any)"
            class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700 disabled:opacity-50 w-32"
            :disabled="!hasSK"
          >
            <option value="">(no SK)</option>
            <option>=</option>
            <option>&lt;</option>
            <option>&lt;=</option>
            <option>&gt;</option>
            <option>&gt;=</option>
            <option value="begins_with">begins_with</option>
            <option value="between">between</option>
          </select>
          <input
            :value="skValue"
            @input="emit('update:skValue', ($event.target as HTMLInputElement).value)"
            class="flex-1 border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700 disabled:opacity-50"
            :placeholder="skOp === 'between' ? betweenPlaceholder : 'e.g. ORDER#1'"
            :disabled="!hasSK || !skOp"
          />
        </div>
      </template>

      <!-- RAW mode block -->
      <template v-else-if="mode === 'raw'">
        <div class="grid gap-3 grid-cols-1 sm:grid-cols-2">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] uppercase tracking-wide text-slate-400">
              KeyConditionExpression
            </label>
            <input
              :value="kce"
              @input="emit('update:kce', ($event.target as HTMLInputElement).value)"
              class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700"
              placeholder="pk = :pk AND begins_with(sk, :p)"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] uppercase tracking-wide text-slate-400">
              ExpressionAttributeValues (JSON)
            </label>
            <input
              :value="eav"
              @input="emit('update:eav', ($event.target as HTMLInputElement).value)"
              class="border rounded px-2 py-1 text-xs bg-slate-900 border-slate-700"
              placeholder='{":pk":"USER#1", ":p":"ORD#"}'
            />
          </div>
        </div>
      </template>

      <!-- Scan helper -->
      <template v-else>
        <div class="text-xs text-slate-500">
          Scans read sequential pages from the selected table or index.
        </div>
      </template>
    </div>
  </div>
</template>
