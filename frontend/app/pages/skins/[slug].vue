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
};
const { data, status, error, refresh } = await useAsyncData<Entry>(
  () => `skin:${slug.value}`,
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
      <NuxtLink to="/skins">สกินและไอเทม</NuxtLink> / รายละเอียด
    </p>
    <h1 v-if="status === 'pending' || error || data?.content_type !== 'skin'" class="page-title">รายละเอียดสกินและไอเทม</h1>
    <div v-if="status === 'pending'" class="state-panel">
      กำลังโหลดรายละเอียด…
    </div>
    <div
      v-else-if="error || data?.content_type !== 'skin'"
      class="state-panel error-panel"
      role="alert"
    >
      {{
        error instanceof ApiRequestError
          ? "ไม่พบไอเทมที่เผยแพร่"
          : "ข้อมูลนี้ไม่ใช่สกินหรือไอเทม"
      }}
      <NuxtLink to="/skins">กลับไปดูไอเทม</NuxtLink
      ><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="article-view">
      <span class="eyebrow">{{ data.body?.category ?? "ไอเทมเกม" }}</span>
      <h1 class="page-title">{{ data.body?.title ?? data.slug }}</h1>
      <time v-if="data.published_at">{{
        new Date(data.published_at).toLocaleDateString("th-TH")
      }}</time>
      <p v-if="data.body?.summary" class="page-intro">
        {{ data.body.summary }}
      </p>
      <div class="article-body">
        {{ data.body?.content ?? "ยังไม่มีรายละเอียดเพิ่มเติม" }}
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
