<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
const route = useRoute();
const { $api } = useNuxtApp();
const slug = computed(() => String(route.params.slug));
type Entry = {
  id: string;
  slug: string;
  content_type: string;
  body?: {
    title?: string;
    summary?: string;
    content?: string;
    category?: string;
  };
  starts_at?: string;
  ends_at?: string;
};
const { data, status, error, refresh } = await useAsyncData<Entry>(
  () => `event:${slug.value}`,
  () =>
    $api.getJson<Entry>(
      `v1/content/activities/${encodeURIComponent(slug.value)}`,
    ),
  { watch: [slug] },
);
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/events">อีเวนต์</NuxtLink> / รายละเอียด
    </p>
    <h1 v-if="status === 'pending' || error || data?.content_type !== 'event'" class="page-title">รายละเอียดอีเวนต์</h1>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดอีเวนต์…</div>
    <div
      v-else-if="error || data?.content_type !== 'event'"
      class="state-panel error-panel"
      role="alert"
    >
      {{
        error instanceof ApiRequestError
          ? "ไม่พบอีเวนต์ที่เผยแพร่"
          : "เนื้อหานี้ไม่ใช่อีเวนต์"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="event-detail">
      <span class="eyebrow">{{ data.body?.category ?? "อีเวนต์" }}</span>
      <h1 class="page-title">{{ data.body?.title ?? data.slug }}</h1>
      <p v-if="data.starts_at" class="date-range">
        เริ่ม {{ new Date(data.starts_at).toLocaleString("th-TH")
        }}<span v-if="data.ends_at">
          · สิ้นสุด {{ new Date(data.ends_at).toLocaleString("th-TH") }}</span
        >
      </p>
      <p v-if="data.body?.summary" class="page-intro">
        {{ data.body.summary }}
      </p>
      <div class="event-body">
        {{ data.body?.content ?? "ยังไม่มีรายละเอียดเพิ่มเติม" }}
      </div>
    </article>
  </section>
</template>
<style scoped>
.event-detail {
  max-width: 900px;
  padding: clamp(18px, 4vw, 40px);
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
.date-range {
  color: var(--muted);
}
.event-body {
  margin-top: 22px;
  white-space: pre-wrap;
  line-height: 1.8;
}
</style>
