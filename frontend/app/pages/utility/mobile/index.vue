<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import UtilityCatalogPicker from "~/components/UtilityCatalogPicker.vue"
import { ApiRequestError } from '@socialone/api-client'
type Product={id:string;name:string;description?:string;fromCatalogProductVariantsProductId?:Array<{id:string;name:string;fromCatalogPricesVariantId?:Array<{currency_code:string;retail_minor:string}>}>};type Page={data?:Product[];total:number}
const { $api } = useNuxtApp()
const draft = ref('')
const criteria = ref({ q: '', page: 1 })
const q = computed({
  get: () => criteria.value.q,
  set: (q) => { criteria.value = { q, page: 1 } },
})
const page = computed({
  get: () => criteria.value.page,
  set: (page) => { criteria.value = { ...criteria.value, page } },
})
const query = computed(() => {
  const { q, page } = criteria.value
  return new URLSearchParams({ page: String(page), pageSize: '24', sort: 'name', ...(q ? { q } : {}) }).toString()
})
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `mobile-catalog:${query.value}`,
  () => $api.getJson<Page>(`v1/digital/mobile/products?${query.value}`),
)
const rows = computed(() => data.value?.data ?? [])
const heading = ref<HTMLHeadingElement>()
const retryButton = ref<HTMLButtonElement>()
const ready = ref(false)
onMounted(() => { ready.value = true })

async function retryCatalog() {
  const requested = query.value
  await refresh()
  await nextTick()
  if (requested !== query.value) return
  const target = error.value ? retryButton.value : heading.value
  target?.focus()
}
</script>
<template><section class="page-wrap"><p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / เติมเงินมือถือ</p><V49SectionHeading title="เติมเงินมือถือ" subtitle="เติมเงินและซื้อโปรเสริมให้หมายเลขมือถือ" icon="phone">
  <NuxtLink to="/orders" class="button-secondary"><StoreIcon name="orders" />ประวัติคำสั่งซื้อ</NuxtLink>
</V49SectionHeading>
    <UtilityCatalogPicker kind="mobile" :rows="rows" :show-results="status === 'success' && !error">
      <template #search="{ ready: searchReady }">
        <form class="utility-search" role="search" @submit.prevent="q = draft.trim().slice(0, 120)">
          <input :disabled="!searchReady" v-model="draft" type="search" maxlength="120" aria-label="ค้นหาการเติมเงินมือถือ" placeholder="ค้นหาเครือข่ายหรือแพ็กเกจ">
          <button type="submit" class="utility-search-submit" :disabled="!searchReady" aria-label="ค้นหา"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button>
          <button v-if="draft || q" type="button" class="button-secondary" :disabled="!searchReady" @click="draft = ''; q = ''">ล้างคำค้น</button>
        </form>
      </template>
      <template #state><div v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดรายการ…</div>
      <div v-else-if="error" class="state-panel error-panel" role="alert">{{ error instanceof ApiRequestError ? 'โหลดรายการไม่สำเร็จ' : 'เชื่อมต่อระบบไม่ได้' }} <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryCatalog">ลองอีกครั้ง</button></div>
      <div v-else-if="!rows.length" class="utility-empty-note" role="status">{{ q ? 'ไม่พบบริการตามคำค้น' : 'ยังไม่มีบริการเติมเงินมือถือที่เปิดให้บริการ' }}</div></template>
    </UtilityCatalogPicker>
    <div v-if="data?.total" class="pager"><button class="button-secondary" :disabled="page<=1" @click="page--">ก่อนหน้า</button><span>หน้า {{ page }}</span><button class="button-secondary" :disabled="page*24>=data.total" @click="page++">ถัดไป</button></div></section></template>
<style scoped>.utility-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.utility-card{overflow-wrap:anywhere;padding:17px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);text-decoration:none}.utility-card p{color:var(--muted)}.utility-card span{color:var(--primary);font-weight:600}.pager{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:18px}
.utility-intro { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; }
.page-wrap { max-width: none; }
.catalog-toolbar { margin: 10px 0; }
.utility-empty-note {margin:0;color:var(--muted);font-size:14px}
</style>

<style scoped>
.utility-search { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.utility-search input { min-width:0; }
</style>

<style scoped>
.utility-search { position:relative; }
.utility-search-submit { position:absolute; left:8px; top:50%; transform:translateY(-50%); display:grid; place-items:center; width:26px; height:28px; border:0; background:transparent; color:var(--primary-text); cursor:pointer; }
.utility-search-submit svg { width:18px; height:18px; }
.page-wrap :deep(.v49-section-heading h1) { font-weight:750; }
.page-wrap :deep(.heading-actions a) { display:inline-flex; align-items:center; gap:5px; }
.page-wrap :deep(.heading-actions .store-icon) { width:17px; height:17px; }
@media(max-width:600px) {
  .page-wrap :deep(.v49-section-heading) { display:grid; grid-template-columns:38px minmax(0,1fr) auto; align-items:center; gap:8px; }
  .page-wrap :deep(.heading-actions) { margin:0; }
  .page-wrap :deep(.heading-actions a) { padding:5px 8px; font-size:12px; }
}
</style>
