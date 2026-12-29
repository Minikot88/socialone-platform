<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import UtilityCatalogPicker from "~/components/UtilityCatalogPicker.vue"
import { ApiRequestError } from '@socialone/api-client'
type Product = { id: string; name: string; description?: string | null }
type Page = { data?: Product[]; total: number }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  home: 'Home', title: 'Prepaid cards', intro: 'Choose a published digital prepaid card', history: 'Order history',
  search: 'Search prepaid cards', placeholder: 'Search by card name or description', clear: 'Clear search',
  loading: 'Loading prepaid cards…', failed: 'Could not load prepaid cards', disconnected: 'Could not connect',
  retry: 'Try again', noMatches: 'No prepaid cards match your search', empty: 'No prepaid cards are available',
  type: 'Prepaid card', details: 'View details', pages: 'Prepaid card pages', previous: 'Previous', next: 'Next', page: 'Page',
} : {
  home: 'หน้าแรก', title: 'บัตรเติมเงิน', intro: 'เลือกบัตรดิจิทัลที่เผยแพร่', history: 'ประวัติคำสั่งซื้อ',
  search: 'ค้นหาบัตรเติมเงิน', placeholder: 'ค้นหาชื่อหรือรายละเอียดบัตร', clear: 'ล้างคำค้น',
  loading: 'กำลังโหลดบัตร…', failed: 'โหลดบัตรไม่สำเร็จ', disconnected: 'เชื่อมต่อระบบไม่ได้',
  retry: 'ลองอีกครั้ง', noMatches: 'ไม่พบบัตรเติมเงินตามคำค้น', empty: 'ยังไม่มีบัตรเติมเงินที่เปิดให้บริการ',
  type: 'บัตรเติมเงิน', details: 'ดูรายละเอียด', pages: 'หน้ารายการบัตรเติมเงิน', previous: 'ก่อนหน้า', next: 'ถัดไป', page: 'หน้า',
})
const pageSize = 24
const queryLimit = 120
const searchField = ref<HTMLInputElement>()
const draft = ref('')
const criteria = ref({ q: '', page: 1 })
const q = computed({
  get: () => criteria.value.q,
  set: (q) => { criteria.value = { q: q.slice(0, queryLimit), page: 1 } },
})
const page = computed({
  get: () => criteria.value.page,
  set: (page) => { criteria.value = { ...criteria.value, page } },
})
const query = computed(() => {
  const { q, page } = criteria.value
  return new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort: 'name', ...(q ? { q } : {}) }).toString()
})
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `prepaid-catalog:${query.value}`,
  () => $api.getJson<Page>(`v1/digital/prepaid/cards?${query.value}`),
)
const rows = computed(() => data.value?.data ?? [])


</script>

<template>
  <section class="page-wrap" :lang="locale">
    <p class="breadcrumb"><NuxtLink :to="localePath('/')">{{ copy.home }}</NuxtLink> / {{ copy.title }}</p>
    <V49SectionHeading :title="copy.title" :subtitle="copy.intro" icon="card">
      <NuxtLink :to="localePath('/orders')" class="button-secondary"><StoreIcon name="orders" />{{ copy.history }}</NuxtLink>
    </V49SectionHeading>

    <UtilityCatalogPicker kind="prepaid" :rows="rows" :show-results="status === 'success' && !error">
      <template #search="{ ready: searchReady }">
        <form class="utility-search" role="search" @submit.prevent="q = draft.trim().slice(0, 120)">
          <input :disabled="!searchReady" ref="searchField" v-model="draft" type="search" :aria-label="copy.search" :placeholder="copy.placeholder" :maxlength="queryLimit">
          <button type="submit" class="utility-search-submit" :disabled="!searchReady" :aria-label="copy.search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button>
          <button v-if="draft || q" type="button" class="button-secondary" :disabled="!searchReady" @click="draft = ''; q = ''">{{ copy.clear }}</button>
        </form>
      </template>
      <template #state><div v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">{{ copy.loading }}</div>
      <div v-else-if="error" class="state-panel error-panel" role="alert">{{ error instanceof ApiRequestError ? copy.failed : copy.disconnected }} <button type="button" class="button-secondary" @click="refresh()">{{ copy.retry }}</button></div>
      <div v-else-if="!rows.length" class="utility-empty-note" role="status">{{ q ? copy.noMatches : copy.empty }}</div></template>
    </UtilityCatalogPicker>
        <nav v-if="data?.total" class="pager" :aria-label="copy.pages">
      <button type="button" class="button-secondary" :disabled="page <= 1" @click="page--">{{ copy.previous }}</button>
      <span>{{ copy.page }} {{ page }}</span>
      <button type="button" class="button-secondary" :disabled="page * pageSize >= data.total" @click="page++">{{ copy.next }}</button>
    </nav>
  </section>
</template>
<style scoped>.utility-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.utility-card{overflow-wrap:anywhere;padding:17px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);text-decoration:none}.utility-card p{color:var(--muted)}.utility-card>span:last-child{color:var(--primary);font-weight:600}.pager{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:18px}
.utility-intro { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; }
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
