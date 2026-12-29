<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import { asNuxtApiError } from '../utils/nuxt-api-error'

type Row = { id?: string; slug?: string; name?: string; title?: string; description?: string | null }
const sources = [
  { kind: 'products', th: 'เติมเกม', en: 'Game top-ups', endpoint: 'v1/catalog/products', href: '/games/' },
  { kind: 'social', th: 'บริการโซเชียล', en: 'Social services', endpoint: 'v1/social/services', href: '/social/' },
  { kind: 'listings', th: 'ตลาดบัญชีเกม', en: 'Game account marketplace', endpoint: 'v1/marketplace/listings', href: '/marketplace/accounts/' },
  { kind: 'gear', th: 'อุปกรณ์เกมมิ่ง', en: 'Gaming gear', endpoint: 'v1/marketplace/gear', href: '/marketplace/gear/' },
  { kind: 'memberships', th: 'สมาชิกดิจิทัล', en: 'Digital memberships', endpoint: 'v1/digital/memberships', href: '/digital/memberships/' },
  { kind: 'mobile', th: 'เติมเงินมือถือ', en: 'Mobile top-ups', endpoint: 'v1/digital/mobile/products', href: '/utility/mobile/' },
  { kind: 'prepaid', th: 'บัตรเติมเงิน', en: 'Prepaid cards', endpoint: 'v1/digital/prepaid/cards', href: '/utility/prepaid/' },
] as const
type Source = typeof sources[number]
type Group = { source: Source; rows: Row[] }
type SearchData = { groups: Group[]; failedCount: number }

const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const { $api } = useNuxtApp()
const ready = ref(false)
const heading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  maxPrice: 'Maximum price', priceUnavailable: 'Price filtering unavailable', home: 'Home', breadcrumb: 'Search', title: 'Search results', query: 'Search term', category: 'Result category',
  placeholder: 'Search games or services', all: 'All categories', submit: 'Search', results: 'Results for',
  start: 'Enter a search term to find games and services.', loading: 'Searching…', retry: 'Try again',
  invalidSession: 'Sign in to search your account information.', failed: 'Search could not load all requested categories.',
  partial: 'Some categories could not load.', empty: 'No results. Try a different search term.', item: 'Item',
} : {
  maxPrice: 'ราคาไม่เกิน', priceUnavailable: 'ยังไม่รองรับการกรองราคา', home: 'หน้าแรก', breadcrumb: 'ค้นหา', title: 'ผลการค้นหา', query: 'คำค้นหา', category: 'ประเภทผลลัพธ์',
  placeholder: 'ค้นหาเกมหรือบริการ', all: 'ทั้งหมด', submit: 'ค้นหา', results: 'คำค้น',
  start: 'กรอกชื่อที่ต้องการค้นหา', loading: 'กำลังค้นหา…', retry: 'ลองอีกครั้ง',
  invalidSession: 'โปรดเข้าสู่ระบบเพื่อค้นหาข้อมูลบัญชีของคุณ', failed: 'ค้นหาหมวดที่ขอไม่สำเร็จ',
  partial: 'ค้นหาบางหมวดไม่สำเร็จ', empty: 'ไม่พบผลลัพธ์ ลองใช้คำค้นอื่น', item: 'รายการ',
})
const q = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 100) : '')
const category = computed(() => sources.find(source => source.kind === route.query.category)?.kind ?? '')
const queryDraft = ref(q.value)
const categoryDraft = ref(category.value)
watch(q, value => { queryDraft.value = value })
watch(category, value => { categoryDraft.value = value })
onMounted(() => { ready.value = true })
useSeoMeta({ title: () => copy.value.title })

const { data, status, error, refresh } = await useAsyncData<SearchData>(
  () => 'global-search:' + JSON.stringify([q.value, category.value]),
  async () => {
    if (!q.value) return { groups: [], failedCount: 0 }
    const query = new URLSearchParams({ q: q.value, page: '1', pageSize: '12' })
    const selectedSources = category.value ? sources.filter(source => source.kind === category.value) : sources
    const responses = await Promise.allSettled(selectedSources.map(async (source) => {
      const sourceQuery = new URLSearchParams(query)
      if (source.kind === 'products') sourceQuery.set('productType', 'game')
      const rows = (await $api.getJson<{ data?: Row[] }>(source.endpoint + '?' + sourceQuery.toString())).data ?? []
      return { source, rows }
    }))
    const groups = responses.flatMap(response => response.status === 'fulfilled' ? [response.value] : [])
    const firstFailure = responses.find(response => response.status === 'rejected')
    if (!groups.length && firstFailure?.status === 'rejected') return asNuxtApiError(firstFailure.reason)
    return { groups, failedCount: responses.length - groups.length }
  },
)
const groupsWithResults = computed(() => (data.value?.groups ?? []).filter(group => group.rows.length))
const errorMessage = computed(() => error.value?.statusCode === 401
  ? copy.value.invalidSession : copy.value.failed)

function resultHref(source: Source, row: Row) {
  const identifier = row.id ?? row.slug
  return identifier ? localePath(source.href + encodeURIComponent(identifier)) : ''
}

function submitSearch() {
  if (!ready.value) return
  const search = queryDraft.value.trim().slice(0, 100)
  return navigateTo(localePath({
    path: '/search',
    query: { q: search || undefined, category: categoryDraft.value || undefined },
  }))
}

async function retrySearch() {
  if (!ready.value) return
  await refresh()
  await nextTick()
  if (document.activeElement === document.body) (retryButton.value ?? heading.value)?.focus()
}
</script>

<template>
  <section class="search-page" :lang="locale" data-v49-screen="2">
    <nav class="breadcrumb search-breadcrumb" :aria-label="english ? 'Breadcrumb' : 'เส้นทางหน้า'">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink><span aria-hidden="true"> / </span>
      <NuxtLink :to="localePath('/')">{{ english ? 'Storefront' : 'หน้าร้านหลัก' }}</NuxtLink><span aria-hidden="true"> / </span>
      <span aria-current="page">{{ copy.title }}</span>
    </nav>
    <V49SectionHeading :title="copy.title" subtitle="Global Search" icon="home">
      <template #title><span ref="heading" tabindex="-1">{{ copy.title }}</span></template>
    </V49SectionHeading>
    <div class="search-panel"><form class="search-toolbar" role="search" :aria-label="copy.title" @submit.prevent="submitSearch">
      <label class="search-input">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
        <input v-model="queryDraft" type="search" maxlength="100" :aria-label="copy.query" :placeholder="copy.placeholder" :disabled="!ready">
      </label>
      <button class="search-submit" type="submit" :disabled="!ready">{{ copy.submit }}</button>
      <div class="search-filters">
        <label class="search-category"><span>{{ copy.category }}</span>
          <select v-model="categoryDraft" :disabled="!ready">
            <option value="">{{ copy.all }}</option>
            <option v-for="source in sources" :key="source.kind" :value="source.kind">{{ english ? source.en : source.th }}</option>
          </select>
        </label>
        <label class="search-price"><span>{{ copy.maxPrice }}</span>
          <input type="text" :placeholder="copy.priceUnavailable" disabled>
        </label>
      </div>
    </form>
    <div v-if="!q" class="state-panel empty-state"><strong>{{ english ? 'Search games and services' : 'ค้นหาเกมและบริการ' }}</strong><p>{{ copy.start }}</p></div>
    <template v-else>
      <p class="page-intro">{{ copy.results }} “{{ q }}”</p>
      <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
      <div v-else-if="error" class="state-panel error-panel" role="alert">
        <strong>{{ errorMessage }}</strong>
        <button ref="retryButton" class="button-secondary" type="button" :disabled="!ready" @click="retrySearch">{{ copy.retry }}</button>
      </div>
      <template v-else>
        <div v-if="data?.failedCount" class="state-panel error-panel" role="status">
          <strong>{{ copy.partial }}</strong>
          <button ref="retryButton" class="button-secondary" type="button" :disabled="!ready" @click="retrySearch">{{ copy.retry }}</button>
        </div>
        <p v-if="!groupsWithResults.length && !data?.failedCount" class="state-panel empty-state" role="status">{{ copy.empty }}</p>
        <section v-for="group in groupsWithResults" :key="group.source.kind" class="search-group">
          <h2>{{ english ? group.source.en : group.source.th }}</h2>
          <div class="search-results">
            <article v-for="(row, index) in group.rows" :key="row.id ?? row.slug ?? index" class="search-result">
              <NuxtLink v-if="resultHref(group.source, row)" :to="resultHref(group.source, row)">
                <strong>{{ row.name ?? row.title ?? copy.item }}</strong>
              </NuxtLink>
              <strong v-else>{{ row.name ?? row.title ?? copy.item }}</strong>
              <p v-if="row.description">{{ row.description }}</p>
            </article>
          </div>
        </section>
      </template>
    </template>
    </div>
  </section>
</template>

<style scoped>
.search-page { min-width:0; }
.search-breadcrumb { display:flex; flex-wrap:wrap; align-items:center; gap:4px; margin:0 0 10px; }
.search-breadcrumb a:first-child { color:var(--primary-text); font-weight:700; }
.search-page :deep(.v49-section-heading) { min-height:84px; margin:10px 0; padding:12px 14px; background:linear-gradient(110deg,var(--surface),var(--surface-soft)); border-radius:10px; }
.search-page :deep(.v49-section-heading h1) { font-size:clamp(21px,2vw,27px); font-weight:750; line-height:1.25; }
.search-panel { padding:22px; border:1px solid var(--border); border-radius:11px; background:var(--surface); }
.search-toolbar { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:12px 8px; margin:0; }
.search-input { display:flex; align-items:center; position:relative; min-width:0; }
.search-input svg { position:absolute; left:12px; width:19px; height:19px; color:var(--primary-text); pointer-events:none; }
.search-input input { width:100%; min-width:0; min-height:38px; padding:0 10px 0 42px; border:1px solid var(--border); border-radius:8px; background:var(--surface); color:var(--text); font-size:14px; }
.search-input input::placeholder { color:var(--muted); opacity:1; }
.search-submit { min-height:38px; padding:0 13px; border:1px solid var(--primary); border-radius:7px; background:var(--primary); color:white; font-size:14px; font-weight:700; cursor:pointer; }
.search-category { grid-column:1 / -1; display:flex; align-items:center; gap:12px; color:var(--text); font-size:14px; }
.search-category span { max-width:54px; overflow-wrap:anywhere; }
.search-category select { width:180px; max-width:calc(100% - 70px); min-height:38px; padding:0 10px; border:1px solid var(--border); border-radius:7px; color:var(--text); background:var(--surface); }
.search-panel > .empty-state { margin:16px 0 0; min-height:132px; display:grid; place-content:center; text-align:center; border:1px dashed var(--border); border-radius:9px; background:var(--surface-soft); }
.search-panel > .empty-state strong { font-size:17px; }
.search-panel > .empty-state p { margin:4px 0 0; }
.search-page .page-intro, .search-result { overflow-wrap:anywhere; }
.search-group { margin-top:16px; }
.search-group h2 { margin:0 0 7px; font-size:17px; }
.search-results { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr)); gap:10px; }
.search-result { padding:14px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.search-result a { display:inline-block; }
.search-result p { margin:5px 0 0; color:var(--muted); }
@media(max-width:700px) {
  .search-page :deep(.v49-section-heading) { min-height:68px; padding:10px 12px; }
  .search-page :deep(.v49-section-heading h1) { font-size:20px; }
  .search-panel { padding:12px; }
  .search-input input, .search-submit { min-height:42px; }
  .search-category select { width:190px; }
}

.search-filters { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; gap: 12px; }
.search-category, .search-price { display: flex; align-items: center; gap: 12px; font-size: 14px; color: var(--text); }
.search-category span, .search-price span { flex: 0 0 55px; max-width: 55px; overflow-wrap: anywhere; }
.search-category select, .search-price input { width: 180px; max-width: calc(100% - 67px); min-height: 38px; padding: 0 10px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); }
.search-price input { width: 235px; opacity: 1; }
.search-price input::placeholder { color: var(--muted); opacity: 1; }
.search-panel > .empty-state { margin-top: 16px; min-height: 132px; }
@media (max-width: 700px) {
  .search-filters { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .search-category select { width: 190px; }
  .search-price input { width: 258px; }
}

.search-category, .search-price { grid-column: auto; }

</style>
