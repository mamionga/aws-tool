<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, watch } from "vue";
import { parseCell, pretty } from "../helpers/translator";
import type { KeySource } from "../types";

const props = defineProps<{
  items: any[];
  columns: string[];
  currentKey: KeySource | null;
}>();

const emit = defineEmits<{
  (e: "cell-edit", rowIndex: number, col: string, value: any): void;
  (e: "save-row", rowIndex: number): void;
  (e: "revert-row", rowIndex: number): void;
}>();

// --- keys & helpers
function isKey(col: string) {
  return col === props.currentKey?.pkName || col === props.currentKey?.skName;
}
function onBlur(i: number, col: string, ev: Event) {
  const el = ev.target as HTMLElement;
  emit("cell-edit", i, col, parseCell(el.innerText));
}

// --- sticky columns (explicit button toggle)
const sticky = reactive(new Set<string>());
onMounted(() => {
  if (props.currentKey?.pkName) sticky.add(props.currentKey.pkName);
  if (props.currentKey?.skName) sticky.add(props.currentKey.skName);
});
function toggleSticky(col: string) {
  if (sticky.has(col)) sticky.delete(col);
  else sticky.add(col);
}

// --- widths & resizing (include Actions)
const ACTIONS = "__actions__";
const columnsWithActions = computed(() => [...props.columns, ACTIONS]);

const defaultWidth = 220;
const widths = reactive<Record<string, number>>({});
function ensureInitialWidths() {
  for (const col of columnsWithActions.value) {
    if (!(col in widths)) {
      // default narrower for Actions
      widths[col] = col === ACTIONS ? 140 : defaultWidth;
    }
  }
}
onMounted(ensureInitialWidths);
watch(columnsWithActions, ensureInitialWidths, { immediate: true });

// sticky left offsets (only count sticky data columns, not Actions)
const leftOffsets = computed<Record<string, number>>(() => {
  const left: Record<string, number> = {};
  let acc = 0;
  for (const col of props.columns) {
    if (sticky.has(col)) {
      left[col] = acc;
      acc += widths[col] ?? defaultWidth;
    }
  }
  return left;
});

// resizing handlers
let resizingCol: string | null = null;
let startX = 0;
let startW = 0;

function onResizeDown(col: string, ev: MouseEvent) {
  ev.preventDefault();
  ev.stopPropagation();
  resizingCol = col;
  startX = ev.clientX;
  startW = widths[col] ?? defaultWidth;
  window.addEventListener("mousemove", onResizeMove);
  window.addEventListener("mouseup", onResizeUp, { once: true });
}
function onResizeMove(ev: MouseEvent) {
  if (!resizingCol) return;
  const dx = ev.clientX - startX;
  const newW = Math.max(80, startW + dx);
  widths[resizingCol] = newW;
}
function onResizeUp() {
  resizingCol = null;
  window.removeEventListener("mousemove", onResizeMove);
}
onBeforeUnmount(() => {
  window.removeEventListener("mousemove", onResizeMove);
});
</script>

<template>
  <div class="w-full">
    <table
      v-if="items.length"
      class="border-collapse min-w-max w-full text-sm"
      style="table-layout: fixed"
    >
      <!-- widths for ALL columns, incl. Actions -->
      <colgroup>
        <col v-for="col in columnsWithActions" :key="col" :style="{ width: widths[col] + 'px' }" />
      </colgroup>

      <!-- HEADER -->
      <thead class="sticky top-0 z-20 bg-slate-900 text-slate-200 border-b border-slate-800">
        <tr>
          <th
            v-for="col in props.columns"
            :key="col"
            class="text-left font-semibold px-3 py-2 pr-6 border-b border-slate-800 whitespace-nowrap relative select-none"
            :class="sticky.has(col) ? 'sticky bg-slate-900 z-20' : ''"
            :style="sticky.has(col) ? { left: leftOffsets[col] + 'px' } : undefined"
          >
            <div class="flex items-center gap-2">
              <span class="truncate">{{ col }}</span>

              <!-- Pin / Unpin button (text-based) -->
              <button
                type="button"
                class="text-[11px] px-2 py-0.5 rounded border border-slate-700 hover:bg-slate-700"
                :class="
                  sticky.has(col) ? 'bg-slate-800 text-slate-100' : 'bg-slate-800/60 text-slate-300'
                "
                :title="sticky.has(col) ? 'Unpin column' : 'Pin column'"
                @click="toggleSticky(col)"
              >
                {{ sticky.has(col) ? "Unpin" : "Pin" }}
              </button>
            </div>

            <!-- Resize handle: inset so it never reaches the bottom edge -->
            <span
              class="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-3 cursor-col-resize z-10 after:absolute after:inset-y-0 after:right-0 after:w-0.5 after:bg-slate-700 after:opacity-0 hover:after:opacity-80"
              @mousedown="onResizeDown(col, $event)"
            />
          </th>

          <!-- Actions header -->
          <th class="px-3 py-2 pr-6 border-b border-slate-800 text-left whitespace-nowrap relative">
            Actions
            <span
              class="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-3 cursor-col-resize z-10 after:absolute after:inset-y-0 after:right-0 after:w-0.5 after:bg-slate-700 after:opacity-0 hover:after:opacity-80"
              @mousedown="onResizeDown(ACTIONS, $event)"
            />
          </th>
        </tr>
      </thead>

      <!-- BODY -->
      <tbody>
        <tr v-for="(row, i) in items" :key="i" class="odd:bg-slate-900/40">
          <template v-for="col in props.columns" :key="col">
            <td
              class="align-top px-3 py-1 border-b border-slate-800 text-slate-200 whitespace-nowrap overflow-hidden text-ellipsis"
              :class="sticky.has(col) ? 'sticky bg-slate-900 z-10' : ''"
              :style="sticky.has(col) ? { left: leftOffsets[col] + 'px' } : undefined"
              :contenteditable="!isKey(col)"
              :title="pretty(row[col])"
              @blur="onBlur(i, col, $event)"
            >
              {{ pretty(row[col]) }}
            </td>
          </template>

          <td class="px-3 py-1 border-b border-slate-800 whitespace-nowrap">
            <button
              class="px-2 py-0.5 rounded text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700"
              @click="$emit('save-row', i)"
            >
              Save
            </button>
            <button
              class="px-2 py-0.5 rounded text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 ml-1"
              @click="$emit('revert-row', i)"
            >
              Revert
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-else class="p-6 text-slate-400 text-sm">No items.</div>
  </div>
</template>
