<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import type { CustomerOrder } from '~/utils/order-history'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const moneyLocale = computed(() => locale.value === 'en' ? 'en-US' : 'th-TH')
const { $api } = useNuxtApp()
const copy = computed(() => locale.value === 'en' ? {
  social: 'Social media', crumb: 'Order history', title: 'Social service history', browse: 'Browse social services',
  number: 'Search by order number', search: 'Search', loading: 'Loading history…',
  signInPrompt: 'Sign in to view your history.', signIn: 'Sign in', denied: 'You cannot view this service history.',
  failed: 'Could not load history.', retry: 'Try again', noMatches: 'No orders match that order number',
  empty: 'No service requests found', explore: 'Explore services', track: 'Track status', trackOrder: 'Track order',
  pagination: 'Social service history pages', previous: 'Previous', next: 'Next', page: 'Page',
} : {
  social: 'บริการโซเชียล', crumb: 'ประวัติรายการบริการโซเชียล', title: 'ประวัติรายการบริการโซเชียล', browse: 'ดูบริการโซเชียล',
  number: 'ค้นหาเลขคำสั่งซื้อ', search: 'ค้นหา', loading: 'กำลังโหลดประวัติ…',
  signInPrompt: 'เข้าสู่ระบบเพื่อดูประวัติ', signIn: 'เข้าสู่ระบบ', denied: 'ไม่สามารถเข้าถึงประวัติรายการบริการนี้',
  failed: 'อ่านประวัติไม่สำเร็จ', retry: 'ลองอีกครั้ง', noMatches: 'ไม่พบรายการที่ตรงกับเลขคำสั่งซื้อ',
  empty: 'ไม่พบคำขอบริการ', explore: 'เลือกบริการ', track: 'ติดตามสถานะ', trackOrder: 'ติดตามคำสั่งซื้อ',
  pagination: 'หน้าประวัติบริการโซเชียล', previous: 'ก่อนหน้า', next: 'ถัดไป', page: 'หน้า',
})
const criteria = ref({ page: 1, query: '' })
const search = ref('')
const page = computed(() => criteria.value.page)
const heading = ref<HTMLHeadingElement>()
const pageSize = 25
const ready = ref(false)
onMounted(() => { ready.value = true })
const filters = computed(() => {
  const params = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize), productType: 'social_service' })
  if (criteria.value.query) params.set('q', criteria.value.query)
  return params.toString()
})
const { data, status, error, refresh } = await useAsyncData(
  () => 'social-order-history:' + filters.value,
  async () => {
    try { return await $api.listMyOrders<{ data: CustomerOrder[]; total: number }>(filters.value) }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const pages = computed(() => Math.ceil((data.value?.total ?? 0) / pageSize))
const accessDenied = computed(() => error.value?.statusCode === 401 || error.value?.statusCode === 403)
const showPager = computed(() =>
  !accessDenied.value && (page.value > 1 || pages.value > 1),
)

function searchOrders() {
  if (!ready.value || accessDenied.value) return
  heading.value?.focus()
  if (page.value === 1 && criteria.value.query === search.value) {
    if (error.value && status.value !== 'pending') return refresh()
    return
  }
  criteria.value = { page: 1, query: search.value }
}

function changePage(nextPage: number) {
  heading.value?.focus()
  criteria.value = { ...criteria.value, page: nextPage }
}

function retry() {
  heading.value?.focus()
  return refresh()
}
</script>

<template>
  <section class="page-wrap" data-v49-screen-id="17" :lang="locale">
    <p class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / <NuxtLink :to="localePath('/social')">{{ copy.social }}</NuxtLink> / {{ copy.crumb }}</p>
    <header class="v49-heading"><span class="v49-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg></span><div><h1 ref="heading" class="page-title" tabindex="-1">{{ copy.title }}</h1><p>Service History</p></div></header>
    <div class="history-links">
      <h2>{{ locale === 'en' ? 'Social request history' : 'ประวัติคำขอโซเชียล' }}</h2>
      <NuxtLink :to="localePath('/social')" class="button-secondary history-action">{{ locale === 'en' ? 'New request' : 'สร้างคำขอใหม่' }}</NuxtLink>
    </div>
    <form v-if="!accessDenied" class="catalog-toolbar history-search" role="search" :aria-label="copy.number" @submit.prevent="searchOrders">
      <input
        v-model.trim="search"
        type="search"
        maxlength="120"
        :placeholder="copy.number"
        :aria-label="copy.number"
        :disabled="!ready || accessDenied"
      >
      <button type="submit" class="search-submit" :disabled="!ready || accessDenied" :aria-label="copy.search"><StoreIcon name="search" /></button>
    </form>
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">{{ copy.loading }}</p>
    <div v-else-if="error" class="state-panel history-access" :class="{ 'error-panel': !accessDenied }" role="alert">
      <template v-if="error.statusCode === 401">
        {{ copy.signInPrompt }} <NuxtLink :to="localePath({ path: '/auth/login', query: { returnTo: route.path } })">{{ copy.signIn }}</NuxtLink>
      </template>
      <template v-else-if="error.statusCode === 403">
        {{ copy.denied }}
      </template>
      <template v-else>
        {{ copy.failed }} <button type="button" class="button-secondary" @click="retry">{{ copy.retry }}</button>
      </template>
    </div>
    <div v-else-if="!data?.data.length" class="state-panel empty-state history-empty">
      <svg class="history-empty-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 11h8 M8 15h8 M8 18h5"/></svg>
      <p>{{ criteria.query ? copy.noMatches : copy.empty }}</p>
      <NuxtLink :to="localePath('/social')" class="button-secondary history-action">{{ copy.explore }}</NuxtLink>
    </div>
    <div v-else class="history-list">
      <div class="history-columns" aria-hidden="true">เลขรายการ <span>บริการ</span><span>สถานะ</span></div>
      <article v-for="order in data.data" :key="order.id">
        <h2>{{ order.order_number }}</h2>
        <p>{{ formatOrderStatus(order.status, locale) }}</p>
        <ul>
          <li v-for="item in order.fromCommerceOrderItemsOrderId" :key="item.id">
            {{ item.product_name_snapshot }} · {{ item.variant_name_snapshot }} · {{ formatMinorUnits(item.line_total_minor, order.currency_code, moneyLocale) }}
          </li>
        </ul>
        <NuxtLink :to="localePath(`/orders/status/${order.id}`)" :aria-label="copy.trackOrder + ' ' + order.order_number">{{ copy.track }}</NuxtLink>
      </article>
    </div>
    <nav v-if="showPager" class="pager" :aria-label="copy.pagination">
      <button type="button" class="button-secondary" :disabled="page <= 1" @click="changePage(page - 1)">{{ copy.previous }}</button>
      <span>{{ copy.page }} {{ page }}<template v-if="pages >= page"> / {{ pages }}</template></span>
      <button type="button" class="button-secondary" :disabled="page >= pages" @click="changePage(page + 1)">{{ copy.next }}</button>
    </nav>
  </section>
</template>

<style scoped>
.history-heading { padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-soft); }
.history-heading h1 { margin: 0; font-size: clamp(1.2rem, 4vw, 1.65rem); }
.history-links { display: flex; justify-content: flex-end; margin-block: 10px; }
.history-action { border-color: var(--primary); color: white; background: var(--primary); }
.history-search { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; margin: 12px 0; padding: 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.history-search input { min-width: 0; background: var(--page); }
.history-search button { width: auto; }
.history-search:has(+ .history-empty) { margin-bottom: 0; border-bottom: 0; border-radius: 10px 10px 0 0; }
.history-search + .history-empty { padding-top: 8px; border-top: 0; border-radius: 0 0 10px 10px; }
.history-list { display: grid; gap: 8px; margin: 16px 0; }
.history-list article { padding: 14px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); overflow-wrap: anywhere; }
.history-list h2 { font-size: 1rem; margin: 0; }
.history-list p { margin: 5px 0; color: var(--muted); }
.pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; }

.v49-heading { display:flex; align-items:center; gap:12px; min-height:78px; margin:10px 0; padding:14px 16px; border:1px solid var(--border); border-radius:9px; background:var(--surface-soft); }
.v49-heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; color:var(--primary-text); background:var(--surface); flex:none; }
.v49-heading-icon svg { width:20px; height:20px; }
.v49-heading .page-title { margin:0; font-size:clamp(20px,2vw,27px); line-height:1.25; }
.v49-heading p { margin:3px 0 0; font-size:13px; color:var(--muted); }
.history-columns { display:grid; grid-template-columns:repeat(3,1fr); padding:10px 14px; color:var(--muted); background:var(--surface-soft); border-radius:8px; }
.history-empty { text-align:center; padding:20px; }
.history-empty p { margin:5px 0 10px; }
</style>

<style scoped>
.history-search { position:relative; display:block; padding:12px; }
.history-search input { width:100%; padding-left:38px; }
.search-submit { position:absolute; left:20px; top:50%; transform:translateY(-50%); display:grid; place-items:center; width:24px; height:28px; border:0; background:transparent; color:var(--primary-text); }
.search-submit .store-icon { width:19px; height:19px; }
.history-access { justify-content:center; flex-wrap:wrap; min-height:130px; }
@media(max-width:700px) { .v49-heading { min-height:68px; padding:10px 12px; } .v49-heading .page-title { font-size:18px; } }
</style>

<style scoped>
.history-links { align-items:center; justify-content:space-between; gap:12px; margin:10px 0; }
.history-links h2 { margin:0; font-size:clamp(19px, 1.7vw, 25px); font-weight:750; }
.history-search { margin:8px 0; padding:18px; }
.history-search input { min-height:40px; padding-left:44px; }
.search-submit { left:27px; }
.history-empty-icon { width:32px; height:32px; color:var(--muted); }
.history-search:has(+ .history-empty) { margin-bottom:0; }
.history-search + .history-empty { min-height:160px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:18px 12px 26px; }
.history-access { border-radius:0 0 10px 10px; margin-top:0; }
@media(max-width:700px) {
  .history-links { flex-wrap:wrap; }
  .history-search { padding:12px; }
  .search-submit { left:20px; }
}
</style>
