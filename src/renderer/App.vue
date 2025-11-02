<script setup lang="ts">
import { computed, provide, ref, watch } from "vue";
import ConnectionBar from "./components/ConnectionBar.vue";
import TopBar from "./components/TopBar.vue";
import CloudWatch from "./sections/CloudWatch.vue";
import Dynamo from "./sections/Dynamo.vue";
import MainMenu from "./sections/MainMenu.vue";
import { conn, markConnected } from "./state/conn";

type Section = "home" | "dynamo" | "cloudwatch";

const section = ref<Section>((localStorage.getItem("lastSection") as Section) || "home");
const status = ref("");

watch(section, (s) => localStorage.setItem("lastSection", s));

async function connect(callback?: Function) {
  if (!callback) status.value = "Profile Set!";
  try {
    if (callback) await callback();
    markConnected(true);
    if (section.value !== "home") section.value = "home";
  } catch (e: any) {
    console.error(e);
    status.value = `Error: ${e?.message || e}`;
  }
}

provide("status", status);
provide("connect", connect);

const isConnected = computed(() => conn.connected);
</script>

<template>
  <div class="h-screen w-screen overflow-hidden bg-slate-900 text-slate-100 flex flex-col">
    <TopBar :section="section" :connected="isConnected" @nav="section = $event" />

    <ConnectionBar />

    <!-- Connected: show Home (menu) or chosen tool -->
    <main v-if="isConnected" class="flex-1 min-h-0 overflow-hidden">
      <div v-if="section === 'home'" class="h-full">
        <MainMenu @choose="(s: Section) => (section = s)" />
      </div>

      <div v-else-if="section === 'dynamo'" class="h-full grid grid-cols-[16rem_1fr] min-h-0">
        <Dynamo />
      </div>

      <div v-else-if="section === 'cloudwatch'" class="h-full grid grid-cols-[16rem_1fr] min-h-0">
        <CloudWatch />
      </div>

      <div v-else-if="section === 'cloudwatch'" class="h-full grid place-items-center">
        <div class="text-slate-400">CloudWatch view coming soon.</div>
      </div>
    </main>

    <!-- Not connected yet: prompt -->
    <main v-else class="flex-1 min-h-0 grid place-items-center">
      <div class="text-center">
        <div class="text-lg text-slate-200 mb-1">Set an AWS profile to get started</div>
        <div class="text-slate-400 text-sm">
          Choose a profile and region above, then click
          <span class="text-slate-200">“Set Profile”</span>.
        </div>
      </div>
    </main>
  </div>
</template>
