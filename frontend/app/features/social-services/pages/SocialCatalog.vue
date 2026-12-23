<script setup lang="ts">
import { BadgeCheck, ChevronRight, Grid2X2, Layers3, Network, Search, ShieldCheck, SlidersHorizontal } from 'lucide-vue-next'
import { z } from 'zod'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import MarketHero from '../../../components/MarketHero.vue'
import PlatformIcon from '../../../components/PlatformIcon.vue'
import ResponsiveFilters from '../../../components/ResponsiveFilters.vue'
import { Button } from '../../../components/ui/button/index'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../../components/ui/dialog/index'
import { usePublicData, type PublicData } from '../../../public-data'
import { api, displayLocale, money } from '../../../adapters/http/api'
import { priceReviewLabel } from '../../../services/sample-label'
import { socialPlatforms, type SocialOffer } from '../services/social-catalog'
import { matchesSocialOfferSearch } from '../../catalog/services/storefront-search'
import '../../../assets/css/social-catalog.css'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const snapshot = usePublicData()
type SocialCatalogData = Pick<PublicData['catalog'], 'services' | 'social_sync'>
const fallback = ref<SocialCatalogData>()
const error = ref('')
const searchInput = ref<HTMLInputElement>()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const exactId = ref(route.query.exact_id === 'true')
const platform = ref('')
const platformsExpanded = ref(false)
const category = ref('')
const serviceId = ref('')
const minPrice = ref('')
const minPriceError = ref('')
const maxPrice = ref('')
const maxPriceError = ref('')
const priceSort = ref<'' | 'asc' | 'desc'>('')
const page = ref(1)
const pageSize = 12
const hasFilters = computed(() => Boolean(query.value || exactId.value || platform.value || category.value || serviceId.value ||
  minPrice.value || maxPrice.value || minPriceError.value || maxPriceError.value || priceSort.value))
const picked = ref<SocialOffer>()
const open = ref(false)
const quantity = ref(1000)
const contentUrl = ref('')
const sampleRequestSaved = ref(false)
const selectedPlatform = ref('')
const serviceDetail = computed(() => typeof route.query.service === 'string' && picked.value ? picked.value : undefined)
const estimatedTotal = computed(() => picked.value?.price === null || picked.value?.price === undefined || !picked.value.rate_unit
  ? undefined : Math.round(picked.value.price * quantity.value / picked.value.rate_unit))
let detailButton: HTMLButtonElement | undefined
const catalog = computed(() => snapshot.value?.catalog ?? fallback.value)
const rows = computed(() => catalog.value?.services)
const catalogRows = computed(() => (rows.value ?? []).filter(x => x.catalog_visible !== false))
const platforms = computed(() => [...new Set(catalogRows.value.map(x => x.platform))].sort())
const platformRows = computed(() => catalogRows.value.filter(x => !platform.value || x.platform === platform.value))
const categories = computed(() => [...new Set(platformRows.value.map(x => x.category))].sort())
const serviceOptions = computed(() => platformRows.value
  .filter(x => !category.value || x.category === category.value)
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name) || a.service_id.localeCompare(b.service_id)))
const offerPrice = (offer: SocialOffer) => offer.pricing_verified === false ? null : offer.price
const hasPrices = computed(() => rows.value?.some(offer => offerPrice(offer) !== null))
const filtered = computed(() => {
  // Filter the displayed retail amount in THB. Each card retains its own rate unit.
  const floor = minPrice.value && !minPriceError.value ? Number(minPrice.value) : null
  const ceiling = maxPrice.value && !maxPriceError.value ? Number(maxPrice.value) : null
  const matches = platformRows.value.filter(offer => {
    const price = offerPrice(offer)
    return (!category.value || offer.category === category.value) &&
      (!serviceId.value || offer.id === serviceId.value) &&
      (floor === null || (price !== null && price / 100 >= floor)) &&
      (ceiling === null || (price !== null && price / 100 <= ceiling)) &&
      matchesSocialOfferSearch(offer, query.value, exactId.value)
  })
  if (!priceSort.value) return matches
  const direction = priceSort.value === 'asc' ? 1 : -1
  return matches.sort((a, b) => {
    const first = offerPrice(a), second = offerPrice(b)
    if (first === null || second === null) return Number(first === null) - Number(second === null)
    return direction * (first - second)
  })
})
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))

watch(platform, () => { category.value = ''; serviceId.value = '' })
watch(category, () => { serviceId.value = '' })
watch([platform, category, serviceId, query, exactId, minPrice, maxPrice, minPriceError, maxPriceError, priceSort], () => { page.value = 1 })
watch(pageCount, count => { if (page.value > count) page.value = count })
watch([() => route.query.q, () => route.query.exact_id], ([value, exact]) => {
  clearFilters()
  query.value = typeof value === 'string' ? value : ''
  exactId.value = exact === 'true'
})
const number = (value: number) => new Intl.NumberFormat(displayLocale()).format(value)
const displayPrice = (offer: SocialOffer) => {
  const price = offerPrice(offer)
  return price === null ? priceReviewLabel(locale.value) : money(price)
}
const displayRate = (offer: SocialOffer) => offer.rate_unit === null || offerPrice(offer) === null
  ? displayPrice(offer)
  : `${displayPrice(offer)} ${t('socialCatalog.008')} ${number(offer.rate_unit)} ${t('socialCatalog.unit')}`
const heroTrust = computed(() => {
  if (!rows.value) return undefined
  const catalogOnly = { icon: ShieldCheck, label: t('socialCatalog.018') }
  return [{ icon: Network, label: t('socialCatalog.resultsCount', { count: number(rows.value.length) }) }, catalogOnly]
})
function pick(item: SocialOffer, event: MouseEvent) {
  detailButton = event.currentTarget as HTMLButtonElement
  picked.value = item
  open.value = true
  sampleRequestSaved.value = false
  void router.push({ query: { ...route.query, service: item.id } })
}
watch([() => route.query.service, catalogRows], ([id, rows]) => {
  if (typeof id !== 'string') { open.value = false; picked.value = undefined; return }
  const item = rows.find(row => row.id === id)
  if (item) { picked.value = item; open.value = false; selectedPlatform.value = item.platform }
  else { picked.value = undefined; open.value = false }
}, { immediate: true })
watch(open, visible => {
  if (!visible && route.query.service !== undefined) {
    void router.replace({ query: { ...route.query, service: undefined } })
  }
})
function restoreDetailFocus(event: Event) {
  event.preventDefault()
  if (detailButton?.isConnected) detailButton.focus()
  else searchInput.value?.focus()
  detailButton = undefined
}
function selectPlatform(value: string) {
  selectedPlatform.value = value
  const match = catalogRows.value.find(item => item.platform === value)
  if (match) picked.value = match
}
function submitSampleRequest() {
  const parsed = z.object({
    quantity: z.number().int().min(picked.value?.minimum ?? 1).max(picked.value?.maximum ?? 1_000_000),
    contentUrl: z.string().url().max(2048),
  }).safeParse({ quantity: quantity.value, contentUrl: contentUrl.value.trim() })
  if (!parsed.success || picked.value?.purchasable === true) return
  sampleRequestSaved.value = true
}
function updatePriceLimit(event: Event, bound: 'min' | 'max') {
  const input = event.currentTarget as HTMLInputElement
  if (bound === 'min') {
    minPrice.value = input.value
    minPriceError.value = input.validationMessage
  } else {
    maxPrice.value = input.value
    maxPriceError.value = input.validationMessage
  }
}
function clearFilters() {
  platform.value = ''; category.value = ''; serviceId.value = ''; query.value = ''; exactId.value = false
  minPrice.value = ''; minPriceError.value = ''; maxPrice.value = ''; maxPriceError.value = ''; priceSort.value = ''; page.value = 1
}
async function resetFromButton() {
  clearFilters()
  await nextTick()
  searchInput.value?.focus()
}

onMounted(async () => {
  if (snapshot.value) return
  try { fallback.value = await api<SocialCatalogData>('market/catalog') }
  catch (failure) { error.value = (failure as Error).message }
})
</script>

<template>
  <section v-if="serviceDetail" class="social-service-detail" aria-labelledby="social-service-detail-title">
    <header class="social-service-detail__heading"><Layers3 :size="24" aria-hidden="true" /><div><h1 id="social-service-detail-title">{{ locale === 'th' ? 'รายละเอียดบริการ' : 'Service Detail' }}</h1><p>Service Detail</p></div></header>
    <div class="social-service-detail__workspace">
      <div class="social-service-detail__main">
        <section class="social-service-platforms" :aria-label="$t('socialCatalog.platformLabel')"><h2>{{ $t('socialCatalog.platformLabel') }}</h2><div>
          <Button v-for="value in socialPlatforms" :key="value" type="button" variant="outline" :aria-pressed="selectedPlatform === value" @click="selectPlatform(value)"><PlatformIcon :platform="value" />{{ value }}</Button>
        </div></section>
        <form class="social-service-form" @submit.prevent="submitSampleRequest">
          <label>{{ $t('socialCatalog.categoryLabel') }}<select :value="serviceDetail.category" disabled><option>{{ serviceDetail.category }}</option></select></label>
          <label>{{ locale === 'th' ? 'บริการ' : 'Service' }}<select :value="serviceDetail.id" disabled><option>{{ serviceDetail.name }}</option></select></label>
          <div class="social-service-form__links"><label>{{ locale === 'th' ? 'ลิงก์คอนเทนต์' : 'Content URL' }}<input v-model.trim="contentUrl" type="url" required maxlength="2048" placeholder="https://..."></label><button type="button" class="social-service-secondary" @click="contentUrl = ''">{{ locale === 'th' ? 'ล้าง' : 'Clear' }}</button></div>
          <label>{{ locale === 'th' ? 'จำนวนหน่วย' : 'Quantity' }}<input v-model.number="quantity" type="number" :min="serviceDetail.minimum" :max="serviceDetail.maximum" step="1" required></label>
          <p class="social-service-safe">{{ $t('socialCatalog.018') }} · {{ locale === 'th' ? 'คำขอนี้เป็นตัวอย่างในเครื่อง ไม่มีการส่งไปยัง Provider หรือหักเงิน' : 'This is a local sample request. No provider is contacted and no payment is taken.' }}</p>
          <p v-if="sampleRequestSaved" class="social-service-result" role="status">{{ locale === 'th' ? 'บันทึกคำขอตัวอย่างแล้ว ไม่มีการส่งคำสั่งซื้อหรือชำระเงินจริง' : 'Sample request saved locally. No order was sent and no payment was taken.' }}</p>
          <Button class="social-service-submit" type="submit" :disabled="serviceDetail.purchasable === true">{{ locale === 'th' ? 'สร้างคำขอตัวอย่าง' : 'Create sample request' }}</Button>
        </form>
      </div>
      <aside class="social-service-summary"><h2>{{ locale === 'th' ? 'สรุปรายการ' : 'Order summary' }}</h2><dl>
        <div><dt>{{ locale === 'th' ? 'แพลตฟอร์ม' : 'Platform' }}</dt><dd>{{ serviceDetail.platform }}</dd></div>
        <div><dt>{{ locale === 'th' ? 'บริการ' : 'Service' }}</dt><dd>{{ serviceDetail.name }}</dd></div>
        <div><dt>{{ $t('socialCatalog.016') }}</dt><dd>{{ displayRate(serviceDetail) }}</dd></div>
        <div><dt>{{ $t('socialCatalog.minimum') }} / {{ $t('socialCatalog.maximum') }}</dt><dd>{{ number(serviceDetail.minimum) }}–{{ number(serviceDetail.maximum) }}</dd></div>
        <div><dt>{{ locale === 'th' ? 'ระยะเวลาดำเนินการ' : 'Estimated duration' }}</dt><dd>{{ locale === 'th' ? '1–2 วัน' : '1–2 days' }}</dd></div>
        <div class="social-service-summary__total"><dt>{{ locale === 'th' ? 'ยอดชำระตัวอย่าง' : 'Sample total' }}</dt><dd>{{ estimatedTotal === undefined ? priceReviewLabel(locale) : money(estimatedTotal) }}</dd></div>
      </dl><p>{{ serviceDetail.description }}</p></aside>
    </div>
  </section>
  <template v-else>
  <MarketHero class="social-catalog-hero" market="social" :title="snapshot?.translation?.title || $t('socialCatalog.001')"
    :description="$t('socialCatalog.002')" :trust="heroTrust" trust-class="social-hero-meta" />
  <div class="social-catalog-shell">
  <div v-if="platforms.length" class="social-platform-heading">
    <p><Layers3 :size="21" aria-hidden="true" />{{ $t('socialCatalog.platformLabel') }}</p>
    <Button v-if="platforms.length > 2" class="social-platform-toggle" type="button" variant="ghost"
      aria-controls="social-platform-options" :aria-expanded="platformsExpanded" @click="platformsExpanded = !platformsExpanded">
      {{ platformsExpanded ? $t('common.close') : $t('ui.viewAll') }}
      <ChevronRight class="social-platform-toggle-arrow" :size="17" aria-hidden="true" />
    </Button>
  </div>
  <div v-if="platforms.length" id="social-platform-options" class="platform-filters" role="group"
    :data-expanded="platformsExpanded" :aria-label="$t('socialCatalog.platformLabel')">
    <Button class="social-platform-tile" type="button" variant="outline" :aria-pressed="!platform" @click="platform = ''">
      <span class="social-all-platforms-icon" aria-hidden="true"><Grid2X2 :size="24" /></span>
      <span>{{ $t('socialCatalog.006') }}</span>
    </Button>
    <Button v-for="value in platforms" :key="value" class="social-platform-tile" :data-brand="value" type="button" variant="outline"
      :aria-pressed="platform === value" @click="platform = value">
      <PlatformIcon :platform="value" /><span dir="auto">{{ value }}</span>
    </Button>
  </div>
  <div class="social-catalog-layout">
  <section class="social-filters" :aria-label="$t('socialCatalog.003')">
    <p v-if="rows?.length" class="social-filter-heading"><SlidersHorizontal :size="19" aria-hidden="true" />{{ $t('socialCatalog.003') }}</p>
    <div class="social-search"><Search :size="20" aria-hidden="true" /><label><span class="sr-only">{{ $t('socialCatalog.searchLabel') }}</span><input ref="searchInput" v-model="query" type="search" :placeholder="$t('socialCatalog.004')" @input="exactId = false"></label></div>
    <ResponsiveFilters v-slot="{ close }" :title="$t('socialCatalog.003')">
    <div class="social-filter-controls">
    <label class="social-category">{{ $t('socialCatalog.categoryLabel') }}<select v-model="category" :aria-label="$t('socialCatalog.categoryLabel')"><option value="">{{ $t('socialCatalog.005') }}</option><option v-for="value in categories" :key="value">{{ value }}</option></select></label>
    <label v-if="serviceOptions.length" class="social-category social-service-filter">
      <span>{{ $t('adminCenter.menu.services') }}</span>
      <select v-model="serviceId" :aria-label="$t('adminCenter.menu.services')">
        <option value="">{{ $t('common.all') }}</option>
        <option v-for="item in serviceOptions" :key="item.id" :value="item.id">{{ item.name }} · #{{ item.service_id }}</option>
      </select>
    </label>
    <div v-if="hasPrices" class="social-price-controls">
      <label class="social-price-filter">
        <span>{{ $t('common.gameAccountMinimumPrice') }} (THB)</span>
        <input name="minPrice" type="number" inputmode="decimal" min="0" step="0.01" :value="minPrice"
          :aria-invalid="Boolean(minPriceError)" :aria-describedby="minPriceError ? 'social-min-price-error' : undefined" @input="updatePriceLimit($event, 'min')">
      </label>
      <label class="social-price-filter">
        <span>{{ $t('common.gameAccountMaximumPrice') }} (THB)</span>
        <input name="maxPrice" type="number" inputmode="decimal" min="0" step="0.01" :value="maxPrice"
          :aria-invalid="Boolean(maxPriceError)" :aria-describedby="maxPriceError ? 'social-max-price-error' : undefined" @input="updatePriceLimit($event, 'max')">
      </label>
      <label class="social-category">
        <span>{{ $t('socialCatalog.016') }}</span>
        <select v-model="priceSort" name="priceSort">
          <option value="">{{ $t('affiliateMarketplace.filters.sort') }}</option>
          <option value="asc">{{ $t('affiliateMarketplace.filters.priceAsc') }}</option>
          <option value="desc">{{ $t('affiliateMarketplace.filters.priceDesc') }}</option>
        </select>
      </label>
      <small v-if="minPriceError" id="social-min-price-error" role="alert">{{ minPriceError }}</small>
      <small v-if="maxPriceError" id="social-max-price-error" role="alert">{{ maxPriceError }}</small>
    </div>
    <Button v-if="hasFilters" class="social-reset" type="button" variant="outline" @click="resetFromButton(); close()">{{ $t('socialCatalog.015') }}</Button>
    </div>
    </ResponsiveFilters>
  </section>
  <section class="social-catalog-results">
  <p v-if="error" role="alert">{{ $t('socialCatalog.loadError') }}</p>
  <p v-else-if="!rows" role="status">{{ $t('socialCatalog.007') }}</p>
  <template v-else>
    <div class="section-heading social-results-heading">
      <h2><Layers3 v-if="rows.length" :size="23" aria-hidden="true" />{{ $t('socialCatalog.resultsHeading') }}</h2>
      <span role="status">{{ $t('socialCatalog.resultsCount', { count: number(filtered.length) }) }}</span>
    </div>
    <div v-if="visible.length" class="social-offer-grid">
      <article v-for="item in visible" :key="item.id" class="social-offer" :data-brand="item.platform">
        <div class="social-offer-top">
          <svg class="social-cover-pattern" viewBox="0 0 320 114" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-12 111C49 41 84 87 145 73S242 8 332 22M-14 119C56 62 78 103 153 84S241 32 332 39M-18 129C64 75 88 113 162 96S246 54 337 58" />
            <circle cx="244" cy="56" r="48" /><circle cx="244" cy="56" r="38" />
          </svg>
          <span class="social-offer-platform"><strong dir="auto">{{ item.platform }}</strong></span>
          <span class="social-offer-art" aria-hidden="true"><PlatformIcon :platform="item.platform" /></span>
        </div>
        <div class="social-offer-content">
          <h3 dir="auto">{{ item.name }}</h3>
          <p v-if="item.description" class="social-offer-description" dir="auto">{{ item.description }}</p>
          <div class="social-offer-meta">
            <small dir="auto">{{ item.category }}</small>
            <span class="social-offer-state" :class="item.available ? 'is-available' : 'is-unavailable'">
              <BadgeCheck v-if="item.available" :size="15" aria-hidden="true" /><ShieldCheck v-else :size="15" aria-hidden="true" />
              {{ item.available ? $t('socialCatalog.009') : $t('socialCatalog.010') }}
            </span>
            <span v-if="item.catalog_visible !== false" class="social-transaction-state is-available">{{ $t('socialCatalog.009') }}</span>
            <span v-if="item.purchasable !== true" class="social-transaction-state is-disabled">{{ $t('socialCatalog.018') }}</span>
          </div>
          <div class="social-offer-footer">
            <div class="social-offer-price"><strong>{{ displayPrice(item) }}</strong><small v-if="offerPrice(item) !== null && item.rate_unit !== null">{{ $t('socialCatalog.008') }} {{ number(item.rate_unit) }} {{ $t('socialCatalog.unit') }}</small></div>
            <Button class="social-detail-button" type="button" variant="outline" size="icon" aria-haspopup="dialog"
              :aria-label="[$t('socialCatalog.details'), item.name, $t('socialCatalog.serviceId', { id: item.service_id })].join(' · ')"
              @click="pick(item, $event)">
              <ChevronRight class="social-detail-arrow" :size="17" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </article>
    </div>
    <div v-else class="empty-panel"><ShieldCheck :size="35" aria-hidden="true" /><div>
      <h3>{{ catalogRows.length ? $t('socialCatalog.011') : $t('socialCatalog.012') }}</h3>
      <p>{{ catalogRows.length ? $t('socialCatalog.013') : $t('socialCatalog.014') }}</p></div>
      <Button v-if="catalogRows.length && hasFilters" variant="outline" @click="resetFromButton">{{ $t('socialCatalog.015') }}</Button></div>
    <nav v-if="filtered.length > pageSize" class="social-pagination" :aria-label="$t('common.gameAccountPagination')">
      <Button type="button" variant="outline" :disabled="page <= 1" @click="page--">{{ $t('common.gameAccountPreviousPage') }}</Button>
      <span role="status"><bdi>{{ number(page) }} / {{ number(pageCount) }}</bdi></span>
      <Button type="button" variant="outline" :disabled="page >= pageCount" @click="page++">{{ $t('common.gameAccountNextPage') }}</Button>
    </nav>
  </template>
  </section>
  </div>
  </div>
  <Dialog v-model:open="open"><DialogContent v-if="picked" class="max-h-[85vh] overflow-y-auto [overflow-wrap:anywhere]" @close-auto-focus="restoreDetailFocus">
    <DialogHeader><DialogTitle>{{ picked.name }}</DialogTitle><DialogDescription>{{ picked.platform }} · {{ picked.category }}<template v-if="picked.service_type"> · {{ picked.service_type }}</template> · {{ $t('socialCatalog.serviceId', { id: picked.service_id }) }}</DialogDescription></DialogHeader>
    <p class="prose-text">{{ picked.description }}</p>
    <dl class="social-facts"><div><dt>{{ $t('socialCatalog.016') }}</dt><dd>{{ displayRate(picked) }}</dd></div>
      <div><dt>{{ $t('socialCatalog.minimum') }}</dt><dd>{{ number(picked.minimum) }}</dd></div><div><dt>{{ $t('socialCatalog.maximum') }}</dt><dd>{{ number(picked.maximum) }}</dd></div>
      <div><dt>{{ $t('socialCatalog.017') }}</dt><dd>{{ picked.purchasable === true ? (picked.available ? $t('socialCatalog.009') : $t('socialCatalog.010')) : $t('socialCatalog.018') }}</dd></div></dl>
    <p v-if="picked.purchasable !== true" class="social-transaction-notice">{{ $t('socialCatalog.018') }}</p>
  </DialogContent></Dialog>
  </template>
</template>

<style scoped>
.social-catalog-layout, .social-filters, .social-filter-controls, .social-catalog-results, .social-offer-grid, .social-offer { min-inline-size: 0; max-inline-size: 100%; }
.social-catalog-layout { grid-template-columns: minmax(12rem, 15rem) minmax(0, 1fr); }
.social-filters { gap: .7rem; background: color-mix(in srgb, var(--link) 3%, var(--surface-raised)); }
.social-filter-controls { display: grid; gap: .7rem; }
.social-search input, .social-category select, .social-price-filter input { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control); }
.social-platform-heading p, .social-filter-heading, .social-results-heading h2 {
  display: flex;
  align-items: center;
  gap: .5rem;
  margin: 0;
}
.social-platform-heading p, .social-filter-heading { font-weight: 750; }
.social-platform-heading { display: none; }
.social-platform-heading svg, .social-filter-heading svg, .social-results-heading svg { flex: none; color: var(--link); }
.social-platform-heading .social-platform-toggle {
  min-block-size: var(--touch-control);
  block-size: auto;
  max-inline-size: 100%;
  padding: .3rem .4rem;
  color: var(--link);
  text-align: end;
  white-space: normal;
  overflow-wrap: anywhere;
}
.social-platform-toggle-arrow:dir(rtl) { transform: scaleX(-1); }
.social-platform-toggle[aria-expanded='true'] .social-platform-toggle-arrow { transform: rotate(90deg); }
.social-results-heading > span { color: var(--secondary); font-size: .86rem; }

.social-platform-tile, .social-offer {
  --brand-icon: #065cce;
  --brand-base: #08163d;
  --brand-glow: #087cf7;
}
[data-brand='Facebook'] { --brand-icon: #0866ff; --brand-base: #081658; --brand-glow: #007fff; }
[data-brand='YouTube'] { --brand-icon: #c80017; --brand-base: #30051d; --brand-glow: #fa143f; }
[data-brand='Instagram'] { --brand-icon: linear-gradient(145deg, #6b2dce, #bc1873 55%, #c4461b); --brand-base: #2f1780; --brand-glow: #f7477d; }
[data-brand='TikTok'] { --brand-icon: #111424; --brand-base: #061022; --brand-glow: #197aab; }
[data-brand='LINE'] { --brand-icon: #087f38; --brand-base: #062d3e; --brand-glow: #039b46; }
[data-brand='X'] { --brand-icon: #131924; --brand-base: #0e1829; --brand-glow: #4a67a2; }
[data-brand='Twitch'] { --brand-icon: #6b30c9; --brand-base: #280956; --brand-glow: #814cfd; }
[data-brand='Discord'] { --brand-icon: #444bd4; --brand-base: #171b63; --brand-glow: #5764f9; }
[data-brand='Shopee'] { --brand-icon: #bd390b; --brand-base: #57200f; --brand-glow: #f67633; }
[data-brand='Kick'], [data-brand='Roblox'] { --brand-icon: #18733e; --brand-base: #132b23; --brand-glow: #278552; }

.platform-filters { gap: .55rem; padding: .25rem .2rem .55rem; scroll-padding-inline: .2rem; }
.platform-filters .social-platform-tile {
  flex: 1 0 6rem;
  min-inline-size: 0;
  max-inline-size: 11rem;
  min-block-size: 4.7rem;
  block-size: auto;
  gap: .35rem;
  padding: .45rem .45rem .35rem;
  background: color-mix(in srgb, var(--link) 3%, var(--surface-raised));
  color: var(--foreground);
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  font-weight: 700;
  line-height: 1.16;
}
.platform-filters .social-platform-tile:hover { background: color-mix(in srgb, var(--link) 9%, var(--surface-raised)); }
.platform-filters .social-platform-tile[aria-pressed='true'] {
  border-color: var(--link);
  background: color-mix(in srgb, var(--link) 12%, var(--surface-raised));
  color: var(--link);
}
.platform-filters .social-platform-tile:focus-visible {
  outline: 2px solid var(--link);
  outline-offset: -3px;
}
.social-platform-tile :deep(.platform-icon), .social-all-platforms-icon {
  display: grid;
  place-items: center;
  flex: none;
  inline-size: 2.1rem;
  block-size: 2.1rem;
  border-radius: .6rem;
  background: var(--brand-icon);
  color: #fff;
  box-shadow: 0 .2rem .5rem #11264e22;
}
.social-all-platforms-icon { background: color-mix(in srgb, var(--link) 13%, var(--surface-raised)); color: var(--link); box-shadow: none; }
.social-platform-tile :deep(.platform-icon svg), .social-all-platforms-icon svg { inline-size: 1.25rem; block-size: 1.25rem; }
[data-brand='TikTok'] :deep(.platform-icon svg) { filter: drop-shadow(-1px 0 #35e9f3) drop-shadow(1px 0 #fa4e77); }

.social-offer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(.55rem, 1.1vw, .95rem); }
.social-offer {
  padding: 0;
  border-color: color-mix(in srgb, var(--link) 13%, var(--border));
  background: var(--surface-raised);
  overflow: hidden;
}
.social-offer:focus-within { border-color: var(--link); }
.social-offer-top {
  position: relative;
  isolation: isolate;
  min-block-size: clamp(5.25rem, 8vw, 7.15rem);
  align-items: flex-start;
  justify-content: space-between;
  padding: .65rem;
  border: 0;
  background:
    radial-gradient(ellipse at 67% 90%, var(--brand-glow), transparent 68%),
    linear-gradient(148deg, var(--brand-base) 10%, color-mix(in srgb, var(--brand-base) 62%, var(--brand-glow)) 100%);
}
.social-cover-pattern { position: absolute; inset: 0; z-index: -1; inline-size: 100%; block-size: 100%; fill: none; stroke: #ffffff30; }
.social-cover-pattern:dir(rtl) { transform: scaleX(-1); }
.social-offer-platform {
  z-index: 1;
  min-inline-size: 0;
  padding: .25rem .45rem;
  border: 1px solid #ffffff38;
  border-radius: .43rem;
  color: #fff;
  background: #070e26d9;
  font-size: clamp(.72rem, 1.25vw, .9rem);
  line-height: 1.2;
}
.social-offer-platform strong { display: block; white-space: normal; }
.social-offer-art {
  position: absolute;
  inset-inline-end: 12%;
  inset-block-end: .55rem;
  display: grid;
  place-items: center;
  inline-size: clamp(2.75rem, 4.9vw, 4.5rem);
  aspect-ratio: 1;
  border: 1px solid #ffffff62;
  border-radius: 24%;
  background: var(--brand-icon);
  box-shadow: 0 .45rem 1.25rem #050a2688, inset 0 0 .8rem #ffffff25;
}
.social-offer-art :deep(.platform-icon) {
  inline-size: 100%;
  block-size: 100%;
  background: transparent;
  color: #fff;
  box-shadow: none;
}
.social-offer-art :deep(svg) { inline-size: 56%; block-size: 56%; stroke-width: 2.1; }
.social-offer-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: stretch;
  gap: .38rem;
  padding: clamp(.55rem, 1vw, .85rem);
}
.social-offer h3 { margin: 0; font-size: clamp(.92rem, 1.4vw, 1.08rem); line-height: 1.3; }
.social-offer-description {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--secondary);
  font-size: .82rem;
  line-height: 1.45;
}
.social-offer-meta { display: flex; align-items: baseline; flex-wrap: wrap; gap: .2rem .4rem; color: var(--secondary); }
.social-offer-meta small { font-size: .69rem; }
.social-offer-state {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: .25rem;
  max-inline-size: 100%;
  padding: .2rem .35rem;
  border-radius: .4rem;
  background: var(--surface-sunken);
  color: var(--secondary);
  font-size: .72rem;
  line-height: 1.22;
}
.social-offer-state svg { flex: none; }
.social-offer-state.is-available { color: var(--link); }
.social-offer-footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: .25rem;
  margin-block-start: auto;
  padding-block-start: .2rem;
}
.social-offer-price {
  min-inline-size: 0;
  align-items: baseline;
  gap: .1rem .36rem;
  margin: 0;
  padding: 0;
  border: 0;
}
.social-offer-price strong { font-size: clamp(1.08rem, 1.7vw, 1.43rem); line-height: 1.2; white-space: normal; }
.social-offer-price small { color: var(--secondary); font-size: .72rem; }
.social-offer-footer .social-detail-button {
  inline-size: var(--touch-control);
  block-size: var(--touch-control);
  padding: 0;
  border-color: color-mix(in srgb, var(--link) 22%, var(--border));
  border-radius: 50%;
  background: color-mix(in srgb, var(--link) 6%, var(--surface-raised));
  color: var(--link);
}
.social-offer-footer .social-detail-button:hover { background: color-mix(in srgb, var(--link) 12%, var(--surface-raised)); }
.social-offer-footer .social-detail-button:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }
.social-detail-arrow:dir(rtl) { transform: scaleX(-1); }

.social-service-detail { display: grid; gap: .8rem; min-inline-size: 0; }
.social-service-detail__heading { display: flex; align-items: center; gap: .75rem; padding: .8rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: linear-gradient(120deg, color-mix(in srgb, var(--link) 8%, var(--surface-raised)), var(--surface-raised)); }
.social-service-detail__heading > svg { flex: none; color: var(--link); }
.social-service-detail__heading h1,.social-service-detail__heading p,.social-service-platforms h2,.social-service-summary h2 { margin: 0; }
.social-service-detail__heading h1 { font-size: clamp(1.35rem, 2.8vw, 1.9rem); }
.social-service-detail__heading p { margin-top: .15rem; color: var(--secondary); font-size: .82rem; }
.social-service-detail__workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(15rem, 18rem); gap: .75rem; align-items: start; }
.social-service-detail__main { display: grid; gap: .75rem; min-inline-size: 0; }
.social-service-platforms,.social-service-form,.social-service-summary { display: grid; gap: .65rem; min-inline-size: 0; padding: .8rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); }
.social-service-platforms h2,.social-service-summary h2 { font-size: 1rem; }
.social-service-platforms > div { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .45rem; }
.social-service-platforms :deep(button) { justify-content: flex-start; gap: .45rem; min-inline-size: 0; min-block-size: 2.4rem; padding-inline: .55rem; white-space: normal; }
.social-service-form { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; }
.social-service-form label { display: grid; gap: .28rem; min-inline-size: 0; font-weight: 650; }
.social-service-form :is(input,select) { inline-size: 100%; min-inline-size: 0; min-block-size: 2.5rem; padding: .5rem .6rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--ink); background: var(--surface); font: inherit; }
.social-service-form__links { display: flex; align-items: end; gap: .4rem; grid-column: 1 / -1; }
.social-service-form__links label { flex: 1; }
.social-service-secondary { min-block-size: 2.5rem; padding: .45rem .7rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--ink); background: var(--surface-raised); }
.social-service-safe,.social-service-result { grid-column: 1 / -1; margin: 0; padding: .55rem .7rem; border-inline-start: 3px solid var(--link); border-radius: .3rem; color: var(--secondary); background: color-mix(in srgb, var(--link) 8%, var(--surface-raised)); }
.social-service-result { border-inline-start-color: var(--success, #16845b); }
.social-service-submit { grid-column: 1 / -1; justify-self: start; }
.social-service-summary dl { display: grid; gap: .42rem; margin: 0; }
.social-service-summary dl div { display: flex; justify-content: space-between; gap: .65rem; padding-block: .4rem; border-bottom: 1px solid var(--border); }
.social-service-summary dt { color: var(--secondary); }
.social-service-summary dd { margin: 0; font-weight: 700; text-align: end; }
.social-service-summary__total dd { color: var(--link); font-size: 1.25rem; }
.social-service-summary > p { margin: .1rem 0 0; color: var(--secondary); font-size: .88rem; line-height: 1.5; }
@media (max-width: 760px) { .social-service-detail__workspace { grid-template-columns: minmax(0, 1fr); }.social-service-platforms > div { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 430px) { .social-service-form { grid-template-columns: minmax(0, 1fr); }.social-service-form__links,.social-service-safe,.social-service-result,.social-service-submit { grid-column: 1; } }

@media (min-width: 64rem) { .social-offer-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 80rem) { .social-offer-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 760px) { .social-catalog-layout { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 44rem) {
  .social-catalog-shell { gap: .55rem; }
  .social-platform-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .25rem .5rem; }
  .social-filter-heading { display: none; }
  .platform-filters .social-platform-tile { flex-basis: 5.1rem; min-block-size: 3.9rem; padding-inline: .25rem; font-size: .75rem; }
  .platform-filters[data-expanded='true'] { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 5.1rem), 1fr)); }
  .platform-filters[data-expanded='true'] .social-platform-tile { max-inline-size: none; }
  .social-filters { gap: .45rem; padding: .55rem; }
  .social-search { min-block-size: var(--touch-control); }
  .social-filters :deep(.filter-launcher) { inline-size: 100%; justify-self: stretch; }
}
@media (max-width: 21rem) { .social-offer-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
