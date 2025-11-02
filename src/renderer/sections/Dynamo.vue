<script setup lang="ts">
import { inject, Ref } from "vue";
import DataTable from "../components/DataTable.vue";
import QueryBar from "../components/QueryBar.vue";
import TablesSidebar from "../components/TablesSidebar.vue";
import { useDynamo } from "../composables/useDynamo";

const status = inject<Ref<string> | undefined>("status");
const connect = inject<((cb?: Function) => Promise<void>) | undefined>("connect");

const {
  tables,
  selectedTable,
  keySources,
  keyIndex,
  currentKey,
  mode,
  limit,
  pkValue,
  skOp,
  skValue,
  kce,
  eav,
  items,
  columns,

  selectTableName,
  runQuery,
  nextPage,
  onCellEdit,
  saveRow,
  revertRow,
  reload,
} = useDynamo(status, connect);
</script>

<template>
  <aside class="border-r border-slate-800 p-2 overflow-auto">
    <TablesSidebar
      :tables="tables"
      :selectedTable="selectedTable"
      @reload="reload"
      @select="selectTableName"
    />
  </aside>

  <section class="flex-1 min-w-0 min-h-0 flex flex-col">
    <QueryBar
      :title="selectedTable || 'Welcome'"
      :mode="mode"
      :keySources="keySources"
      :keyIndex="keyIndex"
      :pkValue="pkValue"
      :skOp="skOp"
      :skValue="skValue"
      :kce="kce"
      :eav="eav"
      :limit="limit"
      :hasSK="!!currentKey?.skName"
      @update:mode="(v: any) => (mode = v)"
      @update:keyIndex="(v: any) => (keyIndex = v)"
      @update:pkValue="(v: any) => (pkValue = v)"
      @update:skOp="(v: any) => (skOp = v)"
      @update:skValue="(v: any) => (skValue = v)"
      @update:kce="(v: any) => (kce = v)"
      @update:eav="(v: any) => (eav = v)"
      @update:limit="(v: any) => (limit = v)"
      @run="runQuery"
      @next="nextPage"
    />

    <div class="flex-1 min-h-0 min-w-0">
      <div class="h-full overflow-auto relative pb-3 scroll-area">
        <DataTable
          :items="items"
          :columns="columns"
          :currentKey="currentKey"
          @cell-edit="onCellEdit"
          @save-row="saveRow"
          @revert-row="revertRow"
        />
      </div>
    </div>
  </section>
</template>
