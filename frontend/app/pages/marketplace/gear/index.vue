<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import MarketActivityLink from "~/components/MarketActivityLink.vue"
import { ApiRequestError } from "@socialone/api-client";
const formatMinorUnits = useCurrencyPrecision()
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
const sort = ref<"name" | "newest">("name");
const page = ref(1);
const selected = ref<string[]>([]);
const ready = ref(false);
const filterDisclosure = ref<HTMLDetailsElement>();
let desktopMedia: MediaQueryList | undefined;
function syncFilters() {
  if (filterDisclosure.value && desktopMedia) filterDisclosure.value.open = desktopMedia.matches;
}
onMounted(() => {
  ready.value = true;
  desktopMedia = window.matchMedia('(min-width: 901px)');
  syncFilters();
  desktopMedia.addEventListener('change', syncFilters);
});
onBeforeUnmount(() => desktopMedia?.removeEventListener('change', syncFilters));
watch([q, brand, category, sort], () => { page.value = 1; }, { flush: "sync" });
const params = computed(() =>
  new URLSearchParams({
    page: String(page.value),
    pageSize: "24",
    sort: sort.value,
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
const { data: brands, error: brandError, refresh: refreshBrands } = await useAsyncData<Option[]>("gear-brands", () =>
  $api.getJson<Option[]>("v1/marketplace/gear/brands"),
);
const { data: categories, error: categoryError, refresh: refreshCategories } = await useAsyncData<Option[]>(
  "gear-categories",
  () => $api.getJson<Option[]>("v1/marketplace/gear/categories"),
);
const rows = computed(() => data.value?.data ?? []);
const illustrations: Record<string, string> = {
  'คีย์บอร์ด mechanical': '0% 12.5%', 'เมาส์ไร้สาย': '50% 12.5%', 'หูฟัง gaming': '100% 12.5%',
  'จอ gaming': '0% 87.5%', 'game controller': '50% 87.5%', 'mouse pad': '100% 87.5%',
};
function illustration(name: string) {
  return illustrations[name.trim().toLowerCase()];
}
const categoryTypes = [
  { label: 'คีย์บอร์ด', aliases: ['keyboard', 'คีย์บอร์ด'] },
  { label: 'เมาส์', aliases: ['mouse', 'เมาส์'] },
  { label: 'หูฟัง', aliases: ['headset', 'headphones', 'หูฟัง'] },
  { label: 'จอภาพ', aliases: ['monitor', 'display', 'จอภาพ', 'จอ'] },
  { label: 'Game Controller', aliases: ['game controller', 'controller'] },
  { label: 'Mouse Pad', aliases: ['mouse pad', 'mousepad'] },
];
function matchCategory(aliases: string[]) {
  return categories.value?.find(item => aliases.some(alias => { const name = item.name.trim().toLocaleLowerCase(); return name.includes(alias) && !(alias === 'mouse' && name.includes('pad')); }));
}
const quickCategories = computed(() => categoryTypes.slice(0, 4).map(type => ({
  label: type.label, option: matchCategory(type.aliases),
})));
async function retry() {
  await Promise.all([refresh(), refreshBrands(), refreshCategories()]);
}
async function retryFilters() {
  await Promise.all([brandError.value && refreshBrands(), categoryError.value && refreshCategories()]);
}
function toggle(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((value) => value !== id)
    : selected.value.length < 4 ? [...selected.value, id] : selected.value;
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / อุปกรณ์เกมมิ่ง / แค็ตตาล็อกอุปกรณ์เกมมิ่ง</p>
    <MarketActivityLink code="GAMING_GEAR" />
    <div class="section-heading gear-banner"><span class="banner-icon-box"><svg class="banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></svg></span>
      <div>
        <h1 class="page-title">อุปกรณ์เกมมิ่ง</h1>
        <p class="page-intro">เลือกอุปกรณ์ที่เหมาะกับสไตล์การเล่นของคุณ</p>
      </div>
      <NuxtLink
        v-if="selected.length > 1"
        :to="`/marketplace/gear/compare?ids=${selected.join(',')}`"
        class="text-link"
        >เปรียบเทียบ {{ selected.length }} รายการ</NuxtLink
      >
      <svg class="gear-banner-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="7" width="34" height="25" rx="3"/><path d="M20 32v8m-9 0h18m13-35 2 5 4 2-4 2-2 5-2-5-4-2 4-2Z"/>
      </svg>
    </div>
    <div class="gear-categories" role="group" aria-label="เลือกหมวดหมู่อุปกรณ์">
      <button type="button" class="button-secondary" :disabled="!ready" :aria-pressed="!category" @click="category = ''"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>ทั้งหมด</button>
      <button
        v-for="item in quickCategories"
        :key="item.label"
        type="button"
        class="button-secondary"
        :disabled="!ready || !item.option"
        :aria-pressed="!!item.option && category === item.option.id"
        :title="!item.option ? 'ยังไม่มีหมวดหมู่นี้ที่เผยแพร่' : undefined"
        @click="item.option && (category = item.option.id)"
      ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></svg>{{ item.label }}</button>
    </div>
    <div class="gear-layout">
      <aside class="gear-filters">
        <details ref="filterDisclosure">
          <summary>ตัวกรอง</summary>
          <fieldset v-if="!categories?.length && !categoryError">
            <legend>หมวดหมู่</legend>
            <label v-for="type in categoryTypes" :key="type.label" class="unavailable-category">
              <input type="checkbox" disabled> {{ type.label }}
            </label>
            <p class="empty-filter-note">ยังไม่มีหมวดหมู่ที่เผยแพร่</p>
          </fieldset>
          <fieldset v-if="categories?.length">
            <legend>หมวดหมู่</legend>
            <label v-for="item in categories" :key="item.id">
              <input type="checkbox" :checked="category === item.id" :disabled="!ready"
                @change="category = category === item.id ? '' : item.id"> {{ item.name }}
            </label>
          </fieldset>
          <fieldset v-if="brands?.length">
            <legend>แบรนด์</legend>
            <select v-model="brand" aria-label="กรองแบรนด์" :disabled="!ready">
              <option value="">ทุกแบรนด์</option>
              <option v-for="item in brands" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </fieldset>
          <button type="button" class="button-secondary filter-reset" :disabled="!ready"
            @click="q = ''; brand = ''; category = ''; sort = 'name'; page = 1">ล้างตัวกรอง</button>
        </details>
      </aside>
      <div class="gear-results-area">
    <div class="catalog-toolbar">
        <span class="catalog-search"><StoreIcon name="search" aria-hidden="true" /><input v-model.trim="q" placeholder="ค้นหาอุปกรณ์เกมมิ่ง" aria-label="ค้นหาอุปกรณ์" maxlength="120" :disabled="!ready"></span>
        <select v-model="sort" aria-label="เรียงอุปกรณ์" :disabled="!ready">
          <option value="name">เรียงตาม: ชื่อ</option>
          <option value="newest">เรียงตาม: ใหม่ล่าสุด</option>
        </select>
      </div>
    <div v-if="!error && (brandError || categoryError)" class="state-panel error-panel" role="alert">
      โหลดตัวกรองบางส่วนไม่สำเร็จ
      <button type="button" class="button-secondary" :disabled="!ready" @click="retryFilters">ลองโหลดตัวกรองอีกครั้ง</button>
    </div>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดสินค้า…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "โหลดอุปกรณ์ไม่สำเร็จ"
          : "เชื่อมต่อแค็ตตาล็อกไม่ได้"
      }}
      <button type="button" class="button-secondary" :disabled="!ready" @click="retry()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="!rows.length">
      <div class="gear-results"><h2>อุปกรณ์แนะนำ</h2></div>
      <div class="empty-market-note" role="status">
        <span class="empty-mark" aria-hidden="true">✦</span>
        <strong>{{ q || brand || category ? "ไม่พบอุปกรณ์ตามตัวกรอง" : "ยังไม่มีอุปกรณ์เกมมิ่งที่เผยแพร่" }}</strong>
        <p>จะแสดงเฉพาะอุปกรณ์ที่เปิดเผยและพร้อมให้บริการ</p>
      </div>
    </template>
    <template v-else>
      <div class="gear-results">
        <h2>อุปกรณ์แนะนำ</h2>
        <span role="status">{{ data?.total }} รายการ</span>
      </div>
      <div class="gear-grid">
      <article v-for="item in rows" :key="item.id" class="gear-card">
        <label class="compare-select"
          ><input
            type="checkbox"
            :checked="selected.includes(item.id)"
            :disabled="!ready || (selected.length === 4 && !selected.includes(item.id))"
            :aria-label="`เปรียบเทียบ ${item.name}`"
            @change="toggle(item.id)"
          >
          เปรียบเทียบ</label
        ><NuxtLink :to="`/marketplace/gear/${item.id}`"
          ><div class="gear-art" :class="{ 'has-illustration': illustration(item.name) }" :style="illustration(item.name) ? { backgroundPosition: illustration(item.name) } : undefined" aria-hidden="true"><span v-if="!illustration(item.name)">{{ item.name }}</span></div><h2>{{ item.name }}</h2>
          <p>{{ item.description || 'สินค้าในแค็ตตาล็อก' }}</p>
          <span v-if="item.prices?.[0]">{{
            formatMinorUnits(
              item.prices[0].retail_minor,
              item.prices[0].currency_code,
            )
          }}</span
          ><span v-else>ยังไม่มีราคาที่เปิดเผย</span>
          <span class="gear-card-action">ดูรายละเอียด</span></NuxtLink
        >
      </article>
      </div>
    </template>
    <nav v-if="data?.total" class="pager" aria-label="แบ่งหน้าอุปกรณ์">
      <button type="button" class="button-secondary" :disabled="!ready || page <= 1" @click="page--">
        ก่อนหน้า</button
      ><span
        >หน้า {{ page }} จาก {{ Math.max(1, Math.ceil(data.total / 24)) }}</span
      ><button
        type="button"
        class="button-secondary"
        :disabled="!ready || page * 24 >= data.total"
        @click="page++"
      >
        ถัดไป
      </button>
    </nav>
      </div>
    </div>
  </section>
</template>
<style scoped>
.gear-banner { gap:12px; padding:16px 18px; border:1px solid var(--border); border-radius:12px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.gear-banner .page-title { margin:0 0 4px; }
.gear-banner .page-intro { margin:0; }
.gear-categories { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr)); gap:8px; margin-top:10px; }
.gear-categories button { min-height:40px; overflow-wrap:anywhere; }
.gear-categories [aria-pressed="true"] { border-color:var(--primary); background:var(--surface-soft); font-weight:700; }
.gear-results { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:6px; margin:10px 0; }
.gear-results h2 { margin:0; font-size:18px; font-weight:700; }
.gear-results span { color:var(--muted); font-size:13px; }
.gear-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.gear-card {
  min-width:0;
  padding: 15px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  overflow-wrap:anywhere;
}
.gear-card > a {
  display:grid;
  gap:8px;
  color: var(--text);
  text-decoration: none;
}
.gear-card h2 {
  margin:0;
  font-size: 16px;
  font-weight:650;
}
.gear-card p {
  margin:0;
  color: var(--muted);
}
.gear-card > a > span {
  color: var(--primary);
  font-weight: 700;
}
.gear-card > a > .gear-card-action { font-size:13px; text-decoration:underline; }
.compare-select {
  display:flex;
  gap:5px;
  align-items:center;
  margin-bottom:8px;
  font-size: 12px;
}
.catalog-toolbar { flex-wrap:wrap; }
.catalog-toolbar input, .catalog-toolbar select { min-width:0; }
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
  flex-wrap:wrap;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}
@media(max-width:720px) { .gear-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; } .gear-card { padding:10px; } .gear-card h2 { font-size:14px; } }

.banner-icon { width: 22px; height: 22px; flex: none; }

.gear-banner { min-height:82px; justify-content:flex-start; background:linear-gradient(105deg,var(--surface),var(--surface-soft) 62%,#c3d7ed); }
.banner-icon-box { display:grid; place-items:center; width:36px; height:36px; flex:none; border:1px solid var(--border); border-radius:10px; color:var(--primary-text); background:var(--surface); }
.gear-card { padding:0; overflow:hidden; }
.gear-card > a { gap:8px; }
.gear-card > a > :not(.gear-art), .gear-card > .compare-select { margin-inline:12px; }
.gear-card > .compare-select { margin-top:10px; }
.gear-card > a > .gear-card-action { margin-bottom:12px; }
.gear-art { display:grid; place-items:center; aspect-ratio:3 / 2; padding:12px; color:white; background:#10263f url('/v49/signature-background.webp') center / cover; text-align:center; }
.gear-art span { font-family:"SocialOne Hand",cursive; font-size:22px; font-weight:700; overflow-wrap:anywhere; }
.gear-art.has-illustration { background-image:url('/v49/gear-atlas.png'); background-size:300% auto; background-repeat:no-repeat; }
.gear-layout { display:grid; grid-template-columns:230px minmax(0,1fr); gap:12px; margin-top:10px; }
.gear-filters { align-self:start; border:1px solid var(--border); border-radius:10px; background:var(--surface); padding:12px; }
.gear-filters summary { cursor:pointer; font-weight:750; padding-bottom:10px; }
.gear-filters fieldset { border:0; border-top:1px solid var(--border); margin:0; padding:10px 0; min-width:0; }
.gear-filters legend { font-weight:700; padding:0 0 5px; }
.gear-filters label { display:flex; align-items:center; gap:8px; min-height:32px; font-size:13px; color:var(--muted); }
.gear-filters select, .filter-reset { width:100%; min-height:36px; border:1px solid var(--border); border-radius:7px; padding:0 8px; background:var(--surface); }
.gear-results-area { min-width:0; }
.gear-results-area .catalog-toolbar { margin:0; padding:4px; gap:6px; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.gear-results-area .catalog-toolbar input { min-width:0; }
.gear-card { position:relative; }
.gear-card .compare-select { position:absolute; z-index:1; top:0; right:0; margin:8px; padding:4px 7px; border-radius:6px; color:var(--text); background:var(--surface); }
.gear-card > a { gap:7px; }
.gear-card > a > span { font-size:17px; }
.gear-card > a > .gear-card-action { justify-self:end; color:white; background:var(--primary); border-radius:7px; padding:6px 10px; text-decoration:none; font-size:13px; }
.gear-results span { font-size:13px; }
@media(max-width:900px) { .gear-layout { grid-template-columns: minmax(0,1fr); } }
@media(max-width:720px) { .gear-card { padding:0; } .gear-card > a > :not(.gear-art), .gear-card > .compare-select { margin-inline:8px; } }

/* Keep the banner and category controls aligned with the catalog grid. */
.gear-banner { position:relative; overflow:hidden; isolation:isolate; }
.gear-banner::after { content:''; position:absolute; inset:0 0 0 55%; z-index:-1; background:repeating-linear-gradient(130deg,transparent 0 65px,rgb(255 255 255 / 18%) 65px 91px,transparent 91px 135px); mask-image:linear-gradient(90deg,transparent,#000); }
.gear-banner .page-title { font-size:22px; line-height:1.3; font-weight:700; color:var(--text); }
.gear-banner .page-intro { font-size:14px; color:var(--muted); }
.gear-categories { grid-template-columns:repeat(5,minmax(0,1fr)); }
.gear-categories [aria-pressed="true"] { background:var(--primary); color:white; border-color:var(--primary); }
.gear-results { margin:14px 0 10px; }
.gear-results h2 { font-size:20px; font-weight:700; }
.gear-results h2::before { content:'◆'; font-size:9px; color:var(--primary-text); vertical-align:middle; margin-right:7px; }
.gear-card > a { gap:0; }
.gear-card > a > .gear-art { margin-bottom:10px; }
.gear-card h2 { font-weight:700; }
.gear-card > a > p { min-height:24px; margin-top:4px; font-size:14px; }
.gear-card > a > .gear-card-action { grid-column:2; grid-row:4; align-self:center; }
.gear-card > a > span:not(.gear-card-action) { grid-column:1; grid-row:4; align-self:center; font-size:20px; color:var(--primary-text); }
.gear-card > a { grid-template-columns:minmax(0,1fr) auto; }
.gear-card > a > .gear-art, .gear-card > a > h2, .gear-card > a > p { grid-column:1 / -1; }
.gear-card > a > .gear-card-action { margin-top:0; }
.gear-filters summary { list-style:none; display:flex; align-items:center; gap:8px; }
.gear-filters summary::before { content:'☷'; color:var(--primary-text); }
.gear-filters summary::after { content:'⌄'; margin-left:auto; }
.gear-filters details[open] summary::after { transform:rotate(180deg); }
@media(max-width:720px) { .gear-categories { grid-template-columns:repeat(2,minmax(0,1fr)); } .gear-card > a { grid-template-columns:minmax(0,1fr); } .gear-card > a > .gear-card-action { grid-column:1; grid-row:5; justify-self:start; } }
.empty-market-copy {display:grid;align-content:space-between;gap:12px;min-height:100px;padding:12px}
.empty-market-copy i, .empty-market-categories i {display:block;height:9px;width:55%;border-radius:4px;background:var(--surface-soft)}
.empty-market-copy i:nth-child(2) {width:75%}
.empty-market-copy i:nth-child(3) {width:32%}
.empty-market-note {margin:8px 0;color:var(--muted);font-size:14px}
.empty-market-card .gear-art {background:#10263f url('/v49/signature-background.webp') center / cover}
.empty-market-categories span {min-height:36px;display:grid;place-items:center;border:1px solid var(--border);border-radius:7px;background:var(--surface)}
.empty-market-categories i {width:24%}
.empty-filter-note {font-size:13px;color:var(--muted)}
.empty-filter-lines span {display:flex;align-items:center;gap:8px;min-height:32px}
.empty-filter-lines span::before {content:'';width:16px;height:16px;border:1px solid var(--border);border-radius:3px}
.empty-filter-lines i {display:block;width:55%;height:8px;border-radius:4px;background:var(--surface-soft)}
</style>

<style scoped>
.empty-market-note { padding:16px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
@media(max-width:900px) {
  .gear-filters { padding:0; }
  .gear-filters summary { min-height:54px; padding:12px; }
  .gear-filters fieldset { margin:0 12px; }
  .gear-filters .filter-reset { margin:0 12px 12px; width:calc(100% - 24px); }
}
@media(max-width:600px) { .gear-categories { grid-template-columns:repeat(3,minmax(0,1fr)); } }
</style>

<style scoped>
.catalog-search { position:relative; display:block; flex:1; min-width:0; }
.catalog-search .store-icon { position:absolute; left:12px; top:50%; transform:translateY(-50%); width:20px; height:20px; color:var(--primary-text); pointer-events:none; }
.catalog-search input { width:100%; padding-left:40px; }
@media(max-width:700px) { .catalog-search { flex-basis:100%; } }
</style>

<style scoped>
@media(max-width:700px) {
  .gear-banner { min-height:68px; padding:10px 12px; gap:12px; }
  .gear-banner .page-title { font-size:20px; }
  .gear-banner .page-intro { font-size:13px; }
}
</style>

<style scoped>
.gear-banner-art { position:absolute; right:28px; top:50%; transform:translateY(-50%); width:48px; height:48px; color:var(--primary-text); opacity:.38; pointer-events:none; }
.gear-categories { grid-template-columns:repeat(5,minmax(0,1fr)); gap:6px; }
.gear-categories button { display:flex; align-items:center; justify-content:center; gap:6px; min-height:36px; padding:4px 8px; font-size:14px; font-weight:600; }
.gear-categories button:disabled { opacity:1; color:var(--muted); cursor:not-allowed; }
.gear-categories svg { width:19px; height:19px; flex:none; }
.gear-filters .unavailable-category { color:var(--muted); }
.gear-filters input[type=checkbox] { width:16px; height:16px; margin:0; accent-color:var(--primary); }
.empty-market-note { min-height:150px; display:grid; place-content:center; justify-items:center; gap:8px; padding:16px; text-align:center; }
.empty-market-note .empty-mark { color:var(--primary-text); font-size:23px; }
.empty-market-note strong { color:var(--text); font-size:15px; }
.empty-market-note p { margin:0; font-size:13px; }
@media(max-width:700px) {
  .gear-banner-art { right:16px; width:32px; height:32px; }
  .gear-categories { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .gear-categories button { gap:4px; padding:4px; font-size:13px; }
  .gear-categories svg { width:16px; height:16px; }
  .gear-results-area .catalog-toolbar { display:grid; grid-template-columns:minmax(0,1fr); }
  .gear-results-area .catalog-toolbar select { width:100%; }
}
</style>
