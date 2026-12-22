<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, AtSign, BarChart3, Bell, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, Grid2X2, Heart, Image, LayoutDashboard, List, MessageCircle, Music2, Radio, Search, ShieldCheck, ShoppingBag, UserRound, Video, Wallet, X } from 'lucide-vue-next'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { localeCode, localizedPath } from '../../../i18n'
import { getPreviewArtwork } from './preview-game-visuals'
import { usePreviewCopy } from './preview-i18n'
import { usePreviewMarketSamples } from './preview-market-sample-copy'
import { usePreviewSocialCopy } from './preview-social-copy'
import { isSocialQuantity, previewSocialServices, sampleSocialHistory, socialBatchLimit, socialPlatforms, socialQuantityLimit, socialStatuses, type SocialOrder, type SocialPlatform, type SocialService, type SocialStatus } from './preview-social-data'
import './preview-social.css'

const props = defineProps<{ page: string }>()
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { copy } = usePreviewCopy()
const words = usePreviewSocialCopy()
const { localizeSample } = usePreviewMarketSamples()
const activeLocale = computed(() => localeCode(locale.value))
const money = computed(() => new Intl.NumberFormat(activeLocale.value, { style: 'currency', currency: 'THB' }))
const previewTimeZone = 'Asia/Bangkok'
const dates = computed(() => new Intl.DateTimeFormat(activeLocale.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: previewTimeZone }))
const calendarDays = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: previewTimeZone })

const icons = { facebook: UserRound, instagram: Image, tiktok: Music2, youtube: Video, x: AtSign, line: MessageCircle, twitch: Radio, shopee: ShoppingBag, kick: Video }
const platform = ref<SocialPlatform | 'all'>('all')
const category = ref<'all' | 0 | 1 | 2>('all')
const search = ref('')
const view = ref<'cards' | 'table'>('cards')
const saved = ref<string[]>([])
const quantity = ref(1)
const orderServiceId = ref(previewSocialServices[0]!.id)
const batchInput = ref('')
const formError = ref(false)
const orders = ref(sampleSocialHistory())
const notice = ref('')
let nextOrder = 1008

const historyQuery = ref('')
const historyStatus = ref<SocialStatus | 'all'>('all')
const startDate = ref('')
const endDate = ref('')
const historyPage = ref(1)
const pageSize = 5
const orderDialog = ref<HTMLDialogElement>()
const orderHeading = ref<HTMLElement>()
const inspectedOrderId = ref('')
const inspectedOrder = computed(() => orders.value.find(item => item.id === inspectedOrderId.value))

const catalog = computed(() => props.page === 'catalog' || props.page === 'dashboard' || props.page === 'favorites')
const dashboard = computed(() => props.page === 'dashboard' || (catalog.value && route.query.view === 'dashboard'))
const favoritesOnly = computed(() => props.page === 'favorites' || (catalog.value && route.query.view === 'favorites'))
const batch = computed(() => props.page === 'order' && route.query.mode === 'batch')
const refunds = computed(() => props.page === 'history' && route.query.view === 'refunds')
const chosenService = computed(() => previewSocialServices.find(service => service.id === route.query.item) || previewSocialServices[0]!)
const orderService = computed(() => previewSocialServices.find(service => service.id === orderServiceId.value) || chosenService.value)
const validDateRange = computed(() => !startDate.value || !endDate.value || startDate.value <= endDate.value)
const categories = computed(() => previewSocialServices.slice(0, 3).map(service => localizeSample(service.base).category))
const services = computed(() => {
  const filter = search.value.trim().toLocaleLowerCase()
  return previewSocialServices.filter(service => (platform.value === 'all' || service.platform === platform.value)
    && (category.value === 'all' || category.value === service.kind)
    && (!favoritesOnly.value || saved.value.includes(service.id))
    && (!filter || `${service.code} ${localizedTitle(service)} ${localizeSample(service.base).description}`.toLocaleLowerCase().includes(filter)))
})
const history = computed(() => orders.value.filter(row => {
  const day = calendarDays.format(new Date(row.date))
  const query = historyQuery.value.trim().toLocaleLowerCase()
  const service = serviceFromOrder(row)
  return validDateRange.value && (!refunds.value || row.refundAmount > 0)
    && (historyStatus.value === 'all' || row.status === historyStatus.value)
    && (!startDate.value || day >= startDate.value) && (!endDate.value || day <= endDate.value)
    && (!query || `${row.id} ${localizedTitle(service)}`.toLocaleLowerCase().includes(query))
}))
const pageCount = computed(() => Math.max(1, Math.ceil(history.value.length / pageSize)))
const historyRows = computed(() => history.value.slice((historyPage.value - 1) * pageSize, historyPage.value * pageSize))
const spent = computed(() => orders.value.reduce((total, row) => total + (['completed', 'partial'].includes(row.status) ? row.amount - row.refundAmount : 0), 0))
const waiting = computed(() => orders.value.filter(row => row.status === 'pending' || row.status === 'processing').length)
const title = computed(() => dashboard.value ? t('customer.dashboard') : favoritesOnly.value ? copy('favorites')
  : props.page === 'details' ? t('socialCatalog.details') : props.page === 'order' ? copy('order')
    : props.page === 'history' ? (refunds.value ? t('customer.refunds') : t('customer.history')) : t('socialCatalog.001'))

watch(() => route.query.platform, value => {
  platform.value = socialPlatforms.find(item => item.id === value)?.id || 'all'
}, { immediate: true })
watch([() => route.query.item, () => props.page, () => route.query.mode], () => {
  orderServiceId.value = chosenService.value.id
  quantity.value = 1
  formError.value = false
}, { immediate: true })
watch([historyQuery, historyStatus, startDate, endDate, refunds], () => { historyPage.value = 1 })
watch(pageCount, count => { historyPage.value = Math.min(historyPage.value, count) })

function platformName(id: SocialPlatform) {
  return socialPlatforms.find(item => item.id === id)!.name
}

function localizedTitle(service: SocialService) {
  return `${localizeSample(service.base).title} · ${platformName(service.platform)}`
}

function statusLabel(status: SocialStatus) {
  return status === 'partial' ? words.value.partial : t(`customer.${status}`)
}

function serviceFromOrder(order: SocialOrder) {
  return previewSocialServices.find(service => service.id === order.serviceId) || previewSocialServices[0]!
}

function socialLink(page: string, query: Record<string, string> = {}) {
  return { path: `/preview/social/${page}`, query }
}

function toggleFavorite(id: string) {
  saved.value = saved.value.includes(id) ? saved.value.filter(item => item !== id) : [...saved.value, id]
}

function selectPlatform(value: SocialPlatform | 'all') {
  platform.value = value
  const query = { ...route.query }
  if (value === 'all') delete query.platform
  else query.platform = value
  void router.replace({ path: route.path, query })
}

function clearFilters() {
  search.value = ''
  category.value = 'all'
  selectPlatform('all')
}

function queueOrders(lines: { service: SocialService; quantity: number }[]) {
  const now = new Date().toISOString()
  const created: SocialOrder[] = lines.map(line => ({
    id: `SO-PREVIEW-${nextOrder++}`, serviceId: line.service.id, date: now,
    quantity: line.quantity, amount: line.quantity * line.service.price, status: 'pending', refundAmount: 0,
  }))
  orders.value = [...created, ...orders.value]
  notice.value = words.value.queued
  historyQuery.value = ''
  historyStatus.value = 'all'
  startDate.value = ''
  endDate.value = ''
  historyPage.value = 1
  void router.push(localizedPath('/preview/social/history', activeLocale.value))
}

function submitSingle() {
  formError.value = !isSocialQuantity(quantity.value)
  if (formError.value) return
  queueOrders([{ service: orderService.value, quantity: quantity.value }])
}

function submitBatch() {
  const lines = batchInput.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const parsed = lines.map(line => {
    const match = /^(SOC-\d{2})\s*,\s*(\d{1,2})$/i.exec(line)
    if (!match) return null
    const service = previewSocialServices.find(item => item.code === match[1]!.toUpperCase())
    const count = Number(match[2])
    return service && isSocialQuantity(count) ? { service, quantity: count } : null
  })
  formError.value = parsed.length === 0 || parsed.length > socialBatchLimit || parsed.some(line => line === null)
  if (formError.value) return
  queueOrders(parsed.filter(line => line !== null))
  batchInput.value = ''
}

async function showOrder(order: SocialOrder) {
  inspectedOrderId.value = order.id
  await nextTick()
  orderDialog.value?.showModal()
  orderHeading.value?.focus()
}

function refundSample(order: SocialOrder) {
  if (!(order.status === 'completed' || order.status === 'partial')) return
  orders.value = orders.value.map(row => row.id === order.id ? { ...row, status: 'refunded', refundAmount: row.amount } : row)
}
</script>

<template>
  <div class="social-center">
    <header class="social-center-hero">
      <div><p class="social-center-hero-label"><Radio :size="15" aria-hidden="true" /> SocialOne · {{ copy('sample') }}</p><h1>{{ title }}</h1><p>{{ words.intro }}</p></div>
      <div class="social-center-art"><img :src="getPreviewArtwork('studio')" alt="" width="320" height="134" /><span>{{ copy('previewAsset') }}</span></div>
    </header>

    <div class="social-center-layout">
      <aside class="social-center-side" :aria-label="t('socialCatalog.001')">
        <nav :aria-label="t('socialCatalog.001')" class="social-center-menu">
          <LocaleLink :to="socialLink('catalog', { view: 'dashboard' })" :aria-current="dashboard ? 'page' : undefined"><LayoutDashboard :size="18" aria-hidden="true" />{{ t('customer.dashboard') }}</LocaleLink>
          <LocaleLink :to="socialLink('catalog')" :aria-current="catalog && !dashboard && !favoritesOnly ? 'page' : undefined"><Grid2X2 :size="18" aria-hidden="true" />{{ t('socialCatalog.001') }}</LocaleLink>
          <LocaleLink :to="socialLink('catalog', { view: 'favorites' })" :aria-current="favoritesOnly ? 'page' : undefined"><Heart :size="18" aria-hidden="true" />{{ copy('favorites') }} <span v-if="saved.length" class="social-center-count">{{ saved.length }}</span></LocaleLink>
          <LocaleLink :to="socialLink('order', { mode: 'batch' })" :aria-current="batch ? 'page' : undefined"><List :size="18" aria-hidden="true" />{{ words.batch }}</LocaleLink>
          <LocaleLink :to="socialLink('history')" :aria-current="props.page === 'history' && !refunds ? 'page' : undefined"><CalendarDays :size="18" aria-hidden="true" />{{ t('customer.history') }}</LocaleLink>
          <LocaleLink :to="socialLink('history', { view: 'refunds' })" :aria-current="refunds ? 'page' : undefined"><Wallet :size="18" aria-hidden="true" />{{ t('customer.refunds') }}</LocaleLink>
          <LocaleLink to="/preview/help/support"><CircleHelp :size="18" aria-hidden="true" />{{ copy('help') }}</LocaleLink>
        </nav>
        <div class="social-center-sidebar-wallet"><p>{{ copy('testWallet') }}</p><strong>{{ money.format(250) }}</strong><LocaleLink to="/preview/customer/wallet">{{ t('customer.wallet') }} <ArrowRight :size="14" aria-hidden="true" /></LocaleLink></div>
      </aside>

      <div class="social-center-workspace">
        <p class="social-center-info"><ShieldCheck :size="18" aria-hidden="true" /><span>{{ words.localOnly }}</span></p>

        <template v-if="dashboard">
          <section class="social-center-metrics" :aria-label="t('customer.dashboard')">
            <div><UserRound :size="20" aria-hidden="true" /><span>{{ copy('account') }}</span><strong>DEMO-01</strong></div>
            <div><ShieldCheck :size="20" aria-hidden="true" /><span>{{ t('customer.membership') }}</span><strong>{{ copy('sample') }}</strong></div>
            <div><Wallet :size="20" aria-hidden="true" /><span>{{ copy('testWallet') }}</span><strong>{{ money.format(250) }}</strong></div>
            <div><BarChart3 :size="20" aria-hidden="true" /><span>{{ t('customer.spent') }}</span><strong>{{ money.format(spent) }}</strong></div>
            <div><List :size="20" aria-hidden="true" /><span>{{ copy('orders') }}</span><strong>{{ orders.length }}</strong></div>
            <div><Bell :size="20" aria-hidden="true" /><span>{{ copy('pending') }}</span><strong>{{ waiting }}</strong></div>
          </section>
          <section class="social-center-panel"><div class="social-center-row"><h2>{{ t('customer.activity') }}</h2><LocaleLink class="social-center-button" :to="socialLink('catalog')">{{ t('socialCatalog.001') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></div>
            <ul class="social-center-activity"><li v-for="row in orders.slice(0, 4)" :key="row.id"><div><strong>{{ localizedTitle(serviceFromOrder(row)) }}</strong><small>{{ row.id }} · {{ dates.format(new Date(row.date)) }}</small></div><button class="social-center-chip" type="button" :data-status="row.status" @click="showOrder(row)">{{ statusLabel(row.status) }}</button></li></ul>
          </section>
        </template>

        <div v-else-if="catalog" class="social-center-catalog">
          <div class="social-center-catalog-main">
          <section class="social-center-panel social-center-filters">
            <h2>{{ t('socialCatalog.platformLabel') }}</h2>
            <div class="social-center-platforms">
              <button type="button" :aria-pressed="platform === 'all'" @click="selectPlatform('all')"><Grid2X2 :size="19" aria-hidden="true" />{{ copy('all') }}</button>
              <button v-for="item in socialPlatforms" :key="item.id" type="button" :aria-pressed="platform === item.id" @click="selectPlatform(item.id)"><component :is="icons[item.id]" :size="19" aria-hidden="true" />{{ item.name }}</button>
            </div>
            <div class="social-center-filterrow">
              <label><span>{{ t('socialCatalog.searchLabel') }}</span><input v-model="search" type="search" :placeholder="t('socialCatalog.004')" /></label>
              <label><span>{{ copy('category') }}</span><select v-model="category"><option value="all">{{ t('socialCatalog.005') }}</option><option v-for="(name, idx) in categories" :key="name" :value="idx">{{ name }}</option></select></label>
              <button class="social-center-button" type="button" @click="clearFilters">{{ copy('clear') }}</button>
            </div>
          </section>

          <div class="social-center-row social-center-results-head">
            <div><h2>{{ favoritesOnly ? words.favoriteOnly : t('socialCatalog.resultsHeading') }}</h2><small aria-live="polite">{{ t('socialCatalog.resultsCount', { count: services.length }) }}</small></div>
            <div class="social-center-segment" :aria-label="t('socialCatalog.resultsHeading')"><button type="button" :aria-pressed="view === 'cards'" @click="view = 'cards'"><Grid2X2 :size="15" aria-hidden="true" />{{ words.cards }}</button><button type="button" :aria-pressed="view === 'table'" @click="view = 'table'"><List :size="15" aria-hidden="true" />{{ words.table }}</button></div>
          </div>
          <div v-if="!services.length" class="social-center-panel social-center-empty"><Search :size="24" aria-hidden="true" /><strong>{{ t('socialCatalog.011') }}</strong><p>{{ t('socialCatalog.013') }}</p><button class="social-center-button" type="button" @click="clearFilters">{{ copy('clear') }}</button></div>
          <div v-else-if="view === 'cards'" class="social-center-grid">
            <article v-for="service in services" :key="service.id" class="social-center-card">
              <div class="social-center-art"><img :src="getPreviewArtwork(service.art)" alt="" width="320" height="134" loading="lazy" /><span>{{ copy('previewAsset') }}</span></div>
              <div class="social-center-card-body">
                <div class="social-center-row"><span class="social-center-chip">{{ platformName(service.platform) }}</span><button class="social-center-favorite" type="button" :aria-label="`${copy('favorites')} · ${localizedTitle(service)}`" :aria-pressed="saved.includes(service.id)" @click="toggleFavorite(service.id)"><Heart :size="18" aria-hidden="true" /></button></div>
                <h3><LocaleLink :to="socialLink('details', { item: service.id })">{{ localizeSample(service.base).title }}</LocaleLink></h3><p>{{ localizeSample(service.base).description }}</p>
                <div class="social-center-price"><strong>{{ money.format(service.price) }}</strong><small>{{ words.unit }} · {{ words.samplePrice }}</small></div>
                <LocaleLink class="social-center-card-link" :to="socialLink('details', { item: service.id })">{{ copy('details') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
              </div>
            </article>
          </div>
          <div v-else class="social-center-panel social-center-tablewrap" tabindex="0">
            <table class="social-center-table"><thead><tr><th scope="col">ID</th><th scope="col">{{ t('socialCatalog.001') }}</th><th scope="col">{{ t('socialCatalog.platformLabel') }}</th><th scope="col">{{ words.samplePrice }}</th><th scope="col">{{ copy('actions') }}</th></tr></thead><tbody>
              <tr v-for="service in services" :key="service.id"><td>{{ service.code }}</td><td><LocaleLink :to="socialLink('details', { item: service.id })">{{ localizeSample(service.base).title }}</LocaleLink><small>{{ localizeSample(service.base).category }}</small></td><td>{{ platformName(service.platform) }}</td><td>{{ money.format(service.price) }}</td><td><button class="social-center-favorite" type="button" :aria-label="`${copy('favorites')} · ${localizedTitle(service)}`" :aria-pressed="saved.includes(service.id)" @click="toggleFavorite(service.id)"><Heart :size="18" aria-hidden="true" /></button></td></tr>
            </tbody></table>
          </div>
          </div>
          <aside class="social-center-panel social-center-summary">
            <h2>{{ t('socialCatalog.017') }}</h2>
            <p class="social-center-chip">{{ copy('sample') }}</p>
            <p>{{ words.localOnly }}</p>
            <details class="social-center-disclosure"><summary>{{ t('socialCatalog.016') }}</summary><p>{{ words.pricingNote }}</p></details>
          </aside>
        </div>

        <div v-else-if="props.page === 'details'" class="social-center-detail">
          <section class="social-center-panel social-center-detail-main">
            <div class="social-center-art"><img :src="getPreviewArtwork(chosenService.art)" alt="" width="320" height="134" /><span>{{ copy('previewAsset') }}</span></div>
            <p class="social-center-chip">{{ platformName(chosenService.platform) }} · {{ copy('sample') }}</p><h2>{{ localizeSample(chosenService.base).title }}</h2>
            <p>{{ localizeSample(chosenService.base).description }}</p>
            <details class="social-center-disclosure"><summary>{{ copy('terms') }}</summary><p>{{ words.localOnly }}</p></details>
          </section>
          <section class="social-center-panel social-center-summary">
            <h2>{{ words.samplePrice }}</h2><p class="social-center-price"><strong>{{ money.format(chosenService.price) }}</strong><small>{{ words.unit }}</small></p>
            <p>{{ t('socialCatalog.serviceId', { id: chosenService.code }) }}</p>
            <dl><div><dt>{{ t('socialCatalog.017') }}</dt><dd>{{ copy('sample') }}</dd></div><div><dt>{{ t('socialCatalog.minimum') }}</dt><dd>1</dd></div><div><dt>{{ t('socialCatalog.maximum') }}</dt><dd>{{ socialQuantityLimit }}</dd></div></dl>
            <LocaleLink class="social-center-button primary" :to="socialLink('order', { item: chosenService.id })">{{ copy('runPreviewOrder') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink>
            <button class="social-center-button" type="button" :aria-pressed="saved.includes(chosenService.id)" @click="toggleFavorite(chosenService.id)"><Heart :size="16" aria-hidden="true" />{{ copy('favorites') }}</button>
          </section>
        </div>

        <template v-else-if="props.page === 'order'">
          <nav class="social-center-segment" :aria-label="copy('order')"><LocaleLink :to="socialLink('order', { item: orderService.id })" :aria-current="!batch ? 'page' : undefined">{{ copy('order') }}</LocaleLink><LocaleLink :to="socialLink('order', { mode: 'batch' })" :aria-current="batch ? 'page' : undefined">{{ words.batch }}</LocaleLink></nav>
          <div class="social-center-detail">
            <form v-if="batch" class="social-center-panel social-center-form" @submit.prevent="submitBatch">
              <label><span>{{ words.batch }}</span><textarea v-model="batchInput" dir="ltr" rows="5" maxlength="250" :aria-invalid="formError || undefined" :aria-describedby="formError ? 'social-batch-guide social-batch-error' : 'social-batch-guide'" placeholder="SOC-01, 1" @input="formError = false" /></label>
              <p id="social-batch-guide">{{ words.batchFormat }}</p><p v-if="formError" id="social-batch-error" role="alert">{{ words.batchError }}</p>
              <button class="social-center-button primary" type="submit">{{ copy('runPreviewOrder') }}</button>
            </form>
            <form v-else class="social-center-panel social-center-form" novalidate @submit.prevent="submitSingle">
              <label><span>{{ t('socialCatalog.001') }}</span><select v-model="orderServiceId"><option v-for="item in previewSocialServices" :key="item.id" :value="item.id">{{ localizedTitle(item) }}</option></select></label>
              <label><span>{{ copy('quantity') }}</span><input v-model.number="quantity" type="number" min="1" :max="socialQuantityLimit" step="1" required :aria-invalid="formError || undefined" :aria-describedby="formError ? 'social-quantity-error' : undefined" @input="formError = false" /></label>
              <p v-if="formError" id="social-quantity-error" role="alert">{{ t('socialCatalog.minimum') }} 1 · {{ t('socialCatalog.maximum') }} {{ socialQuantityLimit }}</p>
              <button class="social-center-button primary" type="submit">{{ copy('runPreviewOrder') }}</button>
            </form>
            <section class="social-center-panel social-center-summary"><h2>{{ batch ? t('socialCatalog.001') : copy('orderSummary') }}</h2>
              <div v-if="batch" class="social-center-batch-list"><div v-for="item in previewSocialServices" :key="item.id"><bdi>{{ item.code }}</bdi><span>{{ localizedTitle(item) }}</span></div></div>
              <template v-else><p class="social-center-summary-title">{{ localizedTitle(orderService) }}</p><dl><div><dt>{{ words.samplePrice }}</dt><dd>{{ money.format(orderService.price) }}</dd></div><div><dt>{{ copy('total') }}</dt><dd>{{ isSocialQuantity(quantity) ? money.format(orderService.price * quantity) : '—' }}</dd></div></dl></template>
            </section>
          </div>
        </template>

        <template v-else-if="props.page === 'history'">
          <p v-if="notice" class="social-center-info" role="status">{{ notice }}</p>
          <nav class="social-center-segment" :aria-label="t('customer.history')"><LocaleLink :to="socialLink('history')" :aria-current="!refunds ? 'page' : undefined">{{ copy('orders') }}</LocaleLink><LocaleLink :to="socialLink('history', { view: 'refunds' })" :aria-current="refunds ? 'page' : undefined">{{ t('customer.refunds') }}</LocaleLink></nav>
          <section class="social-center-panel social-center-filters"><div class="social-center-filterrow social-center-history-filter">
            <label><span>{{ copy('search') }}</span><input v-model="historyQuery" type="search" :placeholder="t('customer.search')" /></label>
            <label><span>{{ copy('status') }}</span><select v-model="historyStatus"><option value="all">{{ copy('all') }}</option><option v-for="status in socialStatuses" :key="status" :value="status">{{ statusLabel(status) }}</option></select></label>
            <label><span>{{ t('customer.start') }}</span><input v-model="startDate" type="date" /></label><label><span>{{ t('customer.end') }}</span><input v-model="endDate" type="date" /></label>
          </div><p v-if="!validDateRange" role="alert">{{ t('adminCenter.analytics.invalidRange') }}</p></section>
          <div v-if="!historyRows.length" class="social-center-panel social-center-empty"><Search :size="24" aria-hidden="true" />{{ copy('empty') }}</div>
          <div v-else class="social-center-panel social-center-tablewrap" tabindex="0"><table class="social-center-table social-center-order-table"><thead><tr><th scope="col">{{ t('customer.orderNumber') }}</th><th scope="col">{{ words.date }}</th><th scope="col">{{ t('socialCatalog.001') }}</th><th scope="col">{{ copy('amount') }}</th><th scope="col">{{ copy('status') }}</th><th scope="col">{{ copy('details') }}</th></tr></thead><tbody>
            <tr v-for="row in historyRows" :key="row.id"><td><bdi>{{ row.id }}</bdi></td><td>{{ dates.format(new Date(row.date)) }}</td><td>{{ localizedTitle(serviceFromOrder(row)) }}</td><td>{{ money.format(refunds ? row.refundAmount : row.amount) }}</td><td><span class="social-center-chip" :data-status="row.status">{{ statusLabel(row.status) }}</span></td><td><button class="social-center-button" type="button" @click="showOrder(row)">{{ copy('details') }}</button></td></tr>
          </tbody></table></div>
          <div v-if="pageCount > 1" class="social-center-pagination"><button class="social-center-button" type="button" :aria-label="copy('previous')" :disabled="historyPage === 1" @click="historyPage--"><ChevronLeft :size="18" aria-hidden="true" /></button><span aria-live="polite">{{ historyPage }} / {{ pageCount }}</span><button class="social-center-button" type="button" :aria-label="copy('next')" :disabled="historyPage === pageCount" @click="historyPage++"><ChevronRight :size="18" aria-hidden="true" /></button></div>
        </template>

        <details v-if="props.page === 'details'" class="social-center-panel social-center-disclosure"><summary>{{ t('socialCatalog.016') }}</summary><p>{{ words.pricingNote }}</p></details>
      </div>
    </div>

    <dialog ref="orderDialog" class="social-center-dialog" aria-labelledby="social-order-heading" @click.self="orderDialog?.close()">
      <div v-if="inspectedOrder" class="social-center-dialog-body">
        <div class="social-center-row"><h2 id="social-order-heading" ref="orderHeading" tabindex="-1"><bdi>{{ inspectedOrder.id }}</bdi></h2><button class="social-center-favorite" type="button" :aria-label="copy('close')" @click="orderDialog?.close()"><X :size="19" aria-hidden="true" /></button></div>
        <p>{{ localizedTitle(serviceFromOrder(inspectedOrder)) }}</p>
        <dl><div><dt>{{ copy('quantity') }}</dt><dd>{{ inspectedOrder.quantity }}</dd></div><div><dt>{{ copy('amount') }}</dt><dd>{{ money.format(inspectedOrder.amount) }}</dd></div><div v-if="inspectedOrder.refundAmount"><dt>{{ t('customer.refunded') }}</dt><dd>{{ money.format(inspectedOrder.refundAmount) }}</dd></div></dl>
        <h3>{{ t('customer.timeline') }}</h3><ol class="social-center-timeline"><li><span>{{ dates.format(new Date(inspectedOrder.date)) }}</span><strong>{{ words.queued }}</strong></li><li><span>{{ copy('status') }}</span><strong>{{ statusLabel(inspectedOrder.status) }}</strong></li></ol>
        <button v-if="['completed', 'partial'].includes(inspectedOrder.status)" type="button" class="social-center-button" @click="refundSample(inspectedOrder)">{{ t('customer.requestRefund') }} · {{ copy('sample') }}</button>
      </div>
    </dialog>
  </div>
</template>
