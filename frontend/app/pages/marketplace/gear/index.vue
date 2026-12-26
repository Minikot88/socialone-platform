<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "../../../utils/money";
type Product = {
  id: string;
  name: string;
  description?: string;
  prices?: Array<{
    variant: string;
    currency_code: string;
    retail_minor: string;
  }>;
};
type Page = { data?: Product[]; total: number; page: number; pageSize: number };
type Option = { id: string; name: string };
const { $api } = useNuxtApp();
const q = ref("");
const brand = ref("");
const category = ref("");
const page = ref(1);
const selected = ref<string[]>([]);
const params = computed(() =>
  new URLSearchParams({
    page: String(page.value),
    pageSize: "24",
    sort: "name",
    ...(q.value ? { q: q.value } : {}),
    ...(brand.value ? { brand_id: brand.value } : {}),
    ...(category.value ? { category_id: category.value } : {}),
  }).toString(),
);
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `gear-catalog:${params.value}`,
  () => $api.getJson<Page>(`v1/marketplace/gear?${params.value}`),
  { watch: [params] },
);
const { data: brands } = await useAsyncData<Option[]>("gear-brands", () =>
  $api.getJson<Option[]>("v1/marketplace/gear/brands"),
);
const { data: categories } = await useAsyncData<Option[]>(
  "gear-categories",
  () => $api.getJson<Option[]>("v1/marketplace/gear/categories"),
);
const rows = computed(() => data.value?.data ?? []);
function toggle(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((value) => value !== id)
    : [...selected.value, id].slice(-4);
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / อุปกรณ์เกมมิ่ง</p>
    <div class="section-heading">
      <div>
        <h1 class="page-title">อุปกรณ์เกมมิ่ง</h1>
        <p class="page-intro">สินค้าที่เผยแพร่พร้อมราคาและข้อมูลร้านค้าที่ตรวจสอบได้</p>
      </div>
      <NuxtLink
        v-if="selected.length > 1"
        :to="`/marketplace/gear/compare?ids=${selected.join(',')}`"
        class="text-link"
        >เปรียบเทียบ {{ selected.length }} รายการ</NuxtLink
      >
    </div>
    <div class="catalog-toolbar">
      <input
        v-model.trim="q"
        placeholder="ค้นหาสินค้า"
        aria-label="ค้นหาอุปกรณ์"
      /><select v-model="brand" aria-label="กรองแบรนด์">
        <option value="">ทุกแบรนด์</option>
        <option v-for="item in brands ?? []" :key="item.id" :value="item.id">
          {{ item.name }}
        </option></select
      ><select v-model="category" aria-label="กรองหมวดหมู่">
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
          brand = '';
          category = '';
          page = 1;
        "
      >
        ล้างตัวกรอง
      </button>
    </div>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดสินค้า…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "โหลดอุปกรณ์ไม่สำเร็จ"
          : "เชื่อมต่อแค็ตตาล็อกไม่ได้"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <div v-else-if="!rows.length" class="state-panel empty-state">
      ยังไม่มีอุปกรณ์เกมมิ่งที่เผยแพร่
    </div>
    <div v-else class="gear-grid">
      <article v-for="item in rows" :key="item.id" class="gear-card">
        <label class="compare-select"
          ><input
            type="checkbox"
            :checked="selected.includes(item.id)"
            @change="toggle(item.id)"
          />
          เปรียบเทียบ</label
        ><NuxtLink :to="`/marketplace/gear/${item.id}`"
          ><h2>{{ item.name }}</h2>
          <p>{{ item.description }}</p>
          <span v-if="item.prices?.[0]">{{
            formatMinorUnits(
              item.prices[0].retail_minor,
              item.prices[0].currency_code,
            )
          }}</span
          ><span v-else>ยังไม่มีราคาที่เปิดเผย</span></NuxtLink
        >
      </article>
    </div>
    <nav v-if="data?.total" class="pager">
      <button class="button-secondary" :disabled="page <= 1" @click="page--">
        ก่อนหน้า</button
      ><span
        >หน้า {{ page }} จาก {{ Math.max(1, Math.ceil(data.total / 24)) }}</span
      ><button
        class="button-secondary"
        :disabled="page * 24 >= data.total"
        @click="page++"
      >
        ถัดไป
      </button>
    </nav>
  </section>
</template>
<style scoped>
.gear-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}
.gear-card {
  padding: 15px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.gear-card > a {
  color: var(--text);
  text-decoration: none;
}
.gear-card h2 {
  font-size: 16px;
}
.gear-card p {
  color: var(--muted);
}
.gear-card > a > span:last-child {
  color: var(--primary);
  font-weight: 700;
}
.compare-select {
  font-size: 12px;
}
.catalog-toolbar select {
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}
</style>
