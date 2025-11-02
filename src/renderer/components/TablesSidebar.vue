<script setup lang="ts">
const props = defineProps<{
  tables: string[];
  selectedTable: string | null;
}>();
const emit = defineEmits<{
  (e: "reload"): void;
  (e: "select", table: string): void;
}>();
</script>

<template>
  <aside class="border-r border-slate-800 p-2 overflow-auto min-h-0">
    <div class="flex items-center justify-between mb-2">
      <h3 class="font-semibold text-sm text-slate-300">Tables</h3>
      <button @click="emit('reload')" class="text-xs underline text-slate-400 hover:text-slate-200">
        Get Tables
      </button>
    </div>
    <ul class="space-y-1">
      <li v-for="t in props.tables" :key="t">
        <button
          class="text-left w-full px-2 py-1 rounded text-xs hover:bg-slate-800"
          :class="{ 'bg-slate-700': props.selectedTable === t }"
          @click="emit('select', t)"
        >
          {{ t }}
        </button>
      </li>
    </ul>
  </aside>
</template>
