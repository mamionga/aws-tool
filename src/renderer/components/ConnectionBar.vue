<script setup lang="ts">
import { computed, inject, onMounted, ref, Ref, watch } from "vue";
import { conn } from "../state/conn";

const status: Ref<string> | undefined = inject("status");
const connect: ((callback?: Function) => Promise<void>) | undefined = inject("connect");

const profiles = ref<string[]>([]);
const profileRegion = ref<Record<string, string>>({});
const defaultRegion = ref<string>("");
const loading = ref(false);

// recent + all regions
const recentRegions = ref<string[]>(JSON.parse(localStorage.getItem("recentRegions") || "[]"));
const ALL_REGIONS = [
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "ca-central-1",
  "eu-west-1",
  "eu-west-2",
  "eu-west-3",
  "eu-central-1",
  "eu-north-1",
  "eu-south-1",
  "ap-south-1",
  "ap-south-2",
  "ap-southeast-1",
  "ap-southeast-2",
  "ap-southeast-3",
  "ap-northeast-1",
  "ap-northeast-2",
  "ap-northeast-3",
  "sa-east-1",
  "af-south-1",
  "me-south-1",
  "me-central-1",
];

// single input model for region
const regionInput = ref<string>("");

// recommended region (from profile or default), shown as placeholder and first suggestion
const recommendedRegion = computed(
  () => profileRegion.value[conn.profile || "default"] || defaultRegion.value || "us-east-1"
);

// track if user typed/changed region manually
let userTouchedRegion = false;

onMounted(async () => {
  loading.value = true;
  try {
    const res = await window.api.listProfilesAndRegions();
    profiles.value = res.profiles || [];
    profileRegion.value = res.profileRegion || {};
    defaultRegion.value = res.defaultRegion || "";

    // initial autofill if empty
    if (!regionInput.value) regionInput.value = recommendedRegion.value;
  } catch (e) {
    console.warn("Could not get AWS profiles/regions", e);
  } finally {
    loading.value = false;
  }
});

// when profile changes, prefill if user hasn't typed
watch(
  () => conn.profile,
  () => {
    if (!userTouchedRegion) regionInput.value = recommendedRegion.value;
  }
);

function onRegionInput(v: string) {
  userTouchedRegion = true;
  regionInput.value = v.trim();
}

// Build datalist options: [recommended, recent..., ALL...] unique, recommended first
const regionOptions = computed(() => {
  const list = [recommendedRegion.value, ...recentRegions.value, ...ALL_REGIONS];
  const seen = new Set<string>();
  return list.filter((r) => !!r && !seen.has(r) && seen.add(r));
});

async function onSetProfile() {
  conn.region = regionInput.value || recommendedRegion.value;
  if (connect) await connect();

  // save recent
  if (conn.region) {
    const set = new Set([conn.region, ...recentRegions.value]);
    recentRegions.value = Array.from(set).slice(0, 6);
    localStorage.setItem("recentRegions", JSON.stringify(recentRegions.value));
  }
}
</script>

<template>
  <div
    class="flex items-center gap-2 p-2 border-b text-xs bg-[#0b1220] border-slate-800 text-slate-200"
  >
    <label class="text-slate-300">Profile</label>

    <select
      v-if="profiles.length"
      v-model="conn.profile"
      class="rounded px-2 py-1 w-44 bg-slate-900 border border-slate-700 text-slate-200"
      :disabled="loading"
    >
      <option value="default">(default)</option>
      <option v-for="p in profiles" :key="p" :value="p">{{ p }}</option>
    </select>
    <input
      v-else
      v-model="conn.profile"
      class="rounded px-2 py-1 w-44 bg-slate-900 border border-slate-700 text-slate-200"
      placeholder="default"
    />

    <label class="text-slate-300">Region</label>

    <!-- SINGLE CONTROL: input with datalist suggestions -->
    <input
      :value="regionInput"
      @input="onRegionInput(($event.target as HTMLInputElement).value)"
      class="rounded px-2 py-1 w-56 bg-slate-900 border border-slate-700 text-slate-200"
      :placeholder="recommendedRegion"
      list="aws-regions"
    />
    <datalist id="aws-regions">
      <option v-for="r in regionOptions" :key="r" :value="r" />
    </datalist>

    <button
      @click="onSetProfile"
      class="px-3 py-1 rounded border border-slate-700 hover:bg-slate-800"
    >
      Set Profile
    </button>

    <span class="ml-2 text-slate-400">
      <span v-if="loading">Loading...</span>
      <span v-else>{{ status }}</span>
    </span>
  </div>
</template>
