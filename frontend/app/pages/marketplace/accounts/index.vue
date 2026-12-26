<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "../../../utils/money";
type Listing = {
  id: string;
  title: string;
  description: string;
  details?: {
    game?: { name?: string };
    rank?: string;
    level?: number;
    asking_price_minor?: string;
    currency_code?: string;
    features?: Record<string, unknown>;
  };
  contact_channels?: string[];
};
type Page = { data?: Listing[]; total: number };
type Category = { id: string; name: string };
const { $api } = useNuxtApp();
const q = ref("");
const category = ref("");
const page = ref(1);
const params = computed(() =>
  new URLSearchParams({
    page: String(page.value),
    pageSize: "24",
    sort: "newest",
    ...(q.value ? { q: q.value } : {}),
    ...(category.value ? { category_id: category.value } : {}),
  }).toString(),
);
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `classified-list:${params.value}`,
  () => $api.getJson<Page>(`v1/marketplace/listings?${params.value}`),
  { watch: [params] },
);
const { data: categories } = await useAsyncData<Category[]>(
  "classified-categories",
  () => $api.getJson<Category[]>("v1/marketplace/listings/categories"),
);
const rows = computed(() => data.value?.data ?? []);
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / ตลาดไอดีเกม</p>
    <h1 class="page-title">ตลาดประกาศไอดีเกม</h1>
    <p class="page-intro">ประกาศจริงที่เผยแพร่และผ่านการตรวจสอบเท่านั้น</p>
    <div class="catalog-toolbar">
      <input
        v-model.trim="q"
        aria-label="ค้นหาประกาศ"
        placeholder="ค้นหาประกาศ"
      /><select v-model="category" aria-label="กรองหมวดหมู่">
        <option value="">ทุกหมวดหมู่</option>
        <option
          v-for="item in categories ?? []"
          :key="item.id"
          :value="item.id"
        >
          {{ item.name }}
        </option></select
      ><button
        class="button-secondary"
        @click="
          q = '';
          category = '';
          page = 1;
        "
      >
        ล้างตัวกรอง
      </button>
    </div>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดประกาศ…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "โหลดประกาศไม่สำเร็จ"
          : "เชื่อมต่อระบบไม่ได้"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <div v-else-if="!rows.length" class="state-panel empty-state">
      ยังไม่มีประกาศที่เผยแพร่
    </div>
    <div v-else class="listing-grid">
      <NuxtLink
        v-for="item in rows"
        :key="item.id"
        :to="`/marketplace/accounts/${item.id}`"
        class="listing-card"
        ><span class="eyebrow">{{ item.details?.game?.name ?? "เกม" }}</span>
        <h2>{{ item.title }}</h2>
        <p>{{ item.description }}</p>
        <div v-if="item.details?.rank">Rank {{ item.details.rank }}</div>
        <div v-if="item.details?.level">Level {{ item.details.level }}</div>
        <strong v-if="item.details?.asking_price_minor">{{
          formatMinorUnits(
            item.details.asking_price_minor,
            item.details.currency_code ?? "THB",
          )
        }}</strong
        ><span v-if="item.contact_channels?.length"
          >ช่องทางติดต่อยืนยันแล้ว</span
        ></NuxtLink
      >
    </div>
    <div v-if="data?.total" class="pager">
      <button class="button-secondary" :disabled="page <= 1" @click="page--">
        ก่อนหน้า</button
      ><span>หน้า {{ page }}</span
      ><button
        class="button-secondary"
        :disabled="page * 24 >= data.total"
        @click="page++"
      >
        ถัดไป
      </button>
    </div>
  </section>
</template>
<style scoped>
.listing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}
.listing-card {
  padding: 17px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
}
.listing-card h2 {
  font-size: 16px;
}
.listing-card p {
  color: var(--muted);
}
.listing-card > strong {
  display: block;
  margin: 10px 0;
  color: var(--primary);
}
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 14px;
  margin-top: 18px;
}
.catalog-toolbar select {
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
</style>
