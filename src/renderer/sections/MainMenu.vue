<script setup lang="ts">
const emit = defineEmits<{ (e: "choose", section: "dynamo" | "cloudwatch"): void }>();

const options = [
  { id: "dynamo", title: "DynamoDB", desc: "Browse tables, query, edit", hotkey: "D" },
  { id: "cloudwatch", title: "CloudWatch", desc: "Logs & queries (soon)", hotkey: "C" },
] as const;

function choose(id: (typeof options)[number]["id"]) {
  emit("choose", id);
}

function onKeydown(e: KeyboardEvent) {
  if (e.key.toLowerCase() === "d") choose("dynamo");
  if (e.key.toLowerCase() === "c") choose("cloudwatch");
}
</script>

<template>
  <div class="h-full w-full grid place-items-center" @keydown="onKeydown" tabindex="0">
    <div class="w-full max-w-4xl p-6">
      <h1 class="text-xl font-semibold mb-4">What do you want to work with?</h1>

      <div class="grid gap-4 sm:grid-cols-2">
        <button
          v-for="opt in options"
          :key="opt.id"
          @click="choose(opt.id)"
          class="group text-left rounded-2xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900/90 px-5 py-4 transition shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-slate-600"
        >
          <div class="flex items-start justify-between">
            <div>
              <div class="text-lg font-medium text-slate-100">{{ opt.title }}</div>
              <div class="text-slate-400 text-sm mt-1">{{ opt.desc }}</div>
            </div>
            <span
              class="text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300"
            >
              {{ opt.hotkey }}
            </span>
          </div>
        </button>
      </div>

      <p class="text-xs text-slate-500 mt-4">
        Tip: press <kbd class="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded">D</kbd> for
        Dynamo, <kbd class="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded">C</kbd> for
        CloudWatch.
      </p>
    </div>
  </div>
</template>
