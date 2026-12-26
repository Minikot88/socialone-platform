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
  published_at?: string;
  starts_at?: string;
  ends_at?: string;
};
const { data, status, error, refresh } = await useAsyncData<Entry>(
  () => `news-detail:${slug.value}`,
  () =>
    $api.getJson<Entry>(
      `v1/content/activities/${encodeURIComponent(slug.value)}`,
    ),
  { watch: [slug] },
);
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/news">ข่าวเกม</NuxtLink> / บทความ</p>
    <h1 v-if="status === 'pending' || error" class="page-title">บทความข่าวเกม</h1>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดบทความ…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "ไม่พบบทความที่เผยแพร่"
          : "โหลดบทความไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="article-view">
      <span class="eyebrow">{{ data.body?.category ?? "ข่าวเกม" }}</span>
      <h1 class="page-title">{{ data.body?.title ?? data.slug }}</h1>
      <time v-if="data.published_at">{{
        new Date(data.published_at).toLocaleDateString("th-TH")
      }}</time>
      <p v-if="data.body?.summary" class="page-intro">
        {{ data.body.summary }}
      </p>
      <div class="article-body">
        {{ data.body?.content ?? "ยังไม่มีเนื้อหาเพิ่มเติม" }}
      </div>
    </article>
  </section>
</template>
<style scoped>
.article-view {
  max-width: 900px;
  padding: clamp(18px, 4vw, 40px);
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
time {
  color: var(--muted);
}
.article-body {
  margin-top: 24px;
  white-space: pre-wrap;
  line-height: 1.8;
}
</style>
