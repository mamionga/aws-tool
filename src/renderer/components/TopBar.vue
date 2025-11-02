<script setup lang="ts">
type Section = "home" | "dynamo" | "cloudwatch";

const props = defineProps<{
  section: Section;
  connected?: boolean; // if false, tool tabs are disabled
}>();
const emit = defineEmits<{ (e: "nav", to: Section): void }>();

function onDblClick() {
  (window as any).win?.toggleMaximize?.();
}
function onMin() {
  (window as any).win?.minimize?.();
}
function onToggleMax() {
  (window as any).win?.toggleMaximize?.();
}
function onClose() {
  (window as any).win?.close?.();
}

function go(to: Section) {
  // If not connected, only allow "home"
  if (!props.connected && to !== "home") return;
  emit("nav", to);
}
</script>

<template>
  <div
    class="app-drag h-10 px-2 flex items-center justify-between border-b border-slate-800 bg-[#0b1220] text-slate-200 select-none"
    @dblclick="onDblClick"
  >
    <div class="flex items-center gap-3">
      <div class="font-semibold tracking-wide">AWSTools</div>

      <!-- TABS -->
      <nav class="no-drag flex items-center gap-1 text-xs">
        <!-- Home -->
        <button
          class="px-2 py-1 rounded hover:bg-slate-800"
          :class="props.section === 'home' ? 'bg-slate-700' : ''"
          @click="go('home')"
          aria-current="page"
        >
          Home
        </button>

        <!-- Dynamo -->
        <button
          class="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          :class="props.section === 'dynamo' ? 'bg-slate-700' : ''"
          :disabled="!props.connected"
          @click="go('dynamo')"
        >
          DynamoDB
        </button>

        <!-- CloudWatch -->
        <button
          class="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          :class="props.section === 'cloudwatch' ? 'bg-slate-700' : ''"
          :disabled="!props.connected"
          @click="go('cloudwatch')"
        >
          CloudWatch
        </button>
      </nav>
    </div>

    <!-- WINDOW CONTROLS -->
    <div class="no-drag flex items-center gap-1">
      <button
        class="w-8 h-8 grid place-items-center rounded hover:bg-slate-800"
        title="Minimize"
        @click="onMin"
      >
        <svg viewBox="0 0 10 10" class="w-3 h-3">
          <rect x="1" y="5" width="8" height="1" fill="#cbd5e1" />
        </svg>
      </button>
      <button
        class="w-8 h-8 grid place-items-center rounded hover:bg-slate-800"
        title="Maximize/Restore"
        @click="onToggleMax"
      >
        <svg viewBox="0 0 10 10" class="w-3 h-3">
          <rect x="2" y="2" width="6" height="6" fill="none" stroke="#cbd5e1" stroke-width="1" />
        </svg>
      </button>
      <button
        class="w-8 h-8 grid place-items-center rounded hover:bg-red-600/20"
        title="Close"
        @click="onClose"
      >
        <svg viewBox="0 0 10 10" class="w-3 h-3">
          <path d="M2 2 L8 8 M8 2 L2 8" stroke="#cbd5e1" stroke-width="1.2" />
        </svg>
      </button>
    </div>
  </div>
</template>
