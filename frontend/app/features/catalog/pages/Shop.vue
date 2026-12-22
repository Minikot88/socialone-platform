<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePublicData, type PublicData } from '../../../public-data'
import { useRoute } from 'vue-router'
import { stripLocale } from '../../../i18n'
import { api, money } from '../../../adapters/http/api'
import { isValidShopSku, productCategories } from '../../../services/market'
import type { Catalog, Product } from '../../../services/market'
import MediaCover from '../../../components/MediaCover.vue'
import { useSession } from '../../../stores/session'
import { useRecentShopViews } from '../../../stores/recent-shop-views'
import ShopCart from '../../cart/components/ShopCart.vue'
import { sampleLabel } from '../../../services/sample-label'

interface CheckoutQuote {
  product_id: number
  name: string
  price: number
  warranty: string
  quote_hash: string
}

const route = useRoute()
const { locale } = useI18n()
const session = useSession()
const recentViews = useRecentShopViews()
if (!import.meta.env.SSR) recentViews.syncIdentity(session.account?.id, session.account?.role)
const snapshot = usePublicData()
const catalog = ref<Catalog | undefined>(snapshot.value?.shop)
const catalogLocale = ref(snapshot.value?.locale === String(route.params.locale || locale.value || 'th')
  ? snapshot.value.locale : '')
const activeLocale = computed(() => String(route.params.locale || locale.value || 'th'))
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const requestedShopSku = computed(() => {
  const sku = route.query.q
  return typeof route.path === 'string' && stripLocale(route.path) === '/shop' && route.query.exact_sku === '1'
    && isValidShopSku(sku) && query.value === sku ? sku : undefined
})
let catalogRequestRevision = 0
const catalogRequestSku = ref<string | undefined>(snapshot.value ? requestedShopSku.value : undefined)
const pendingShopSku = ref<{ sku?: string } | null>(null)
const selected = ref<Product>()
const category = ref('')
const savedOnly = ref(false)
const saved = ref<number[]>([])
const requestId = ref('')
const selectedAccountId = ref<number>()
const quote = ref<CheckoutQuote>()
const quoteChanged = ref(false)
const retryPending = ref(false)
const busy = ref(false)
const cartActionBusy = ref(false)
const error = ref('')
const purchased = ref<number>()
const cartVersion = ref(0)
const cartQuantity = ref(0)
const cartChangeAnnouncement = ref<number | null>(null)
const formattedCartChangeAnnouncement = computed(() => cartChangeAnnouncement.value === null
  ? '' : new Intl.NumberFormat(locale.value).format(cartChangeAnnouncement.value))
const insufficientCredit = computed(() => !!quote.value && quote.value.price > (session.account?.balance ?? 0))
const canConfirm = computed(() => !!quote.value && !busy.value && session.account?.id === selectedAccountId.value
  && !cartActionBusy.value
  && (retryPending.value || !insufficientCredit.value))

function closeCheckout() {
  selected.value = undefined
  quote.value = undefined
  retryPending.value = false
}

async function addToCart(id: number) {
  if (busy.value || cartActionBusy.value) return
  busy.value = true; error.value = ''
  try {
    const cart = await api<{ items: { id: number; quantity: number }[] }>('shop/cart')
    const currentTotal = cart.items.reduce((total, item) => total + item.quantity, 0)
    cartQuantity.value = currentTotal
    if (currentTotal >= 20) return
    const quantity = (cart.items.find(item => item.id === id)?.quantity ?? 0) + 1
    await api('shop/cart/' + id, { body: { quantity }, csrf: session.account?.csrf })
    cartQuantity.value = currentTotal + 1
    cartChangeAnnouncement.value = cartQuantity.value
    cartVersion.value++
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
const items = computed(() => catalog.value?.products.filter(item =>
  (!requestedShopSku.value || item.sku === requestedShopSku.value)
  && (!category.value || item.category === category.value)
  && (!savedOnly.value || saved.value.includes(item.id))
  && (() => {
    const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase(locale.value)
    const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean)
    const searchable = normalize([item.sku, item.name, item.game, item.platform].join(' '))
    return terms.every(term => searchable.includes(term))
  })(),
) ?? [])
const recommendedProducts = computed(() => catalog.value?.recommended ?? [])
const recentProducts = computed(() => {
  if (catalogLocale.value !== activeLocale.value || pendingShopSku.value !== null || catalogRequestSku.value !== undefined) return []
  const eligibleById = new Map<number, Product>()
  for (const item of catalog.value?.products ?? []) {
    if (item.stock > 0) eligibleById.set(item.id, item)
  }
  for (const item of recommendedProducts.value) {
    if (item.stock > 0 && !eligibleById.has(item.id)) eligibleById.set(item.id, item)
  }
  return recentViews.productIds.flatMap(id => {
    const item = eligibleById.get(id)
    return item ? [item] : []
  })
})
const showRecommendations = computed(() => catalogLocale.value === activeLocale.value
  && recommendedProducts.value.length > 0
  && !query.value.trim() && !route.query.q && !category.value && !savedOnly.value)
const showRecentProducts = computed(() => session.account?.role === 'customer'
  && recentViews.customerId === session.account.id
  && recentProducts.value.length > 0
  && catalogLocale.value === activeLocale.value && pendingShopSku.value === null
  && catalogRequestSku.value === undefined
  && !query.value.trim() && !route.query.q && !category.value && !savedOnly.value)
const productDestination = (item: Product) => item.localized_slug
  ? { path: '/shop/' + encodeURIComponent(item.localized_slug) }
  : { path: '/shop/' + encodeURIComponent(item.sku), query: { source_ref: '1' } }

async function load() {
  const revision = ++catalogRequestRevision
  const requestedLocale = activeLocale.value
  const requestedSku = requestedShopSku.value
  pendingShopSku.value = { sku: requestedSku }
  const params = new URLSearchParams({ locale: requestedLocale, path: 'shop' })
  if (requestedSku) params.set('shop_sku', requestedSku)
  try {
    const data = await api<PublicData>('market/render-snapshot?' + params)
    if (revision !== catalogRequestRevision || requestedLocale !== activeLocale.value || requestedSku !== requestedShopSku.value) return
    catalog.value = data.shop
    catalogLocale.value = data.locale === requestedLocale ? data.locale : ''
    catalogRequestSku.value = requestedSku
    pendingShopSku.value = null
    if (session.account?.role === 'customer') saved.value = (await api<{ ids: number[] }>('shop/wishlist')).ids
  } catch (failure) {
    if (revision === catalogRequestRevision) {
      catalogLocale.value = ''
      pendingShopSku.value = null
      throw failure
    }
  }
}
onMounted(async () => {
  try { await load() } catch (failure) { error.value = (failure as Error).message }
})
async function fetchQuote(productId: number) {
  quote.value = undefined
  quote.value = await api<CheckoutQuote>(`shop/products/${productId}/checkout-quote`)
}
async function reviewQuote() {
  if (!selected.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await fetchQuote(selected.value.id)
  } catch (failure) {
    error.value = (failure as Error).message
  } finally { busy.value = false }
}
async function pick(item: Product) {
  if (busy.value || cartActionBusy.value || retryPending.value || session.account?.role !== 'customer') return
  selected.value = item
  selectedAccountId.value = session.account.id
  purchased.value = undefined
  quoteChanged.value = false
  requestId.value = crypto.randomUUID()
  await reviewQuote()
}
async function submit() {
  const reviewed = quote.value
  const account = session.account
  if (!reviewed || !account || !canConfirm.value) return
  busy.value = true
  error.value = ''
  quoteChanged.value = false
  try {
    const result = await api<{ id: number }>(`shop/products/${reviewed.product_id}/checkout`, {
      body: { request_id: requestId.value, quote_hash: reviewed.quote_hash }, csrf: account.csrf,
    })
    purchased.value = result.id
    closeCheckout()
    await Promise.all([load(), session.refresh()])
  } catch (reason) {
    const failure = reason as Error
    if (selected.value && failure.cause === 'SHOP_QUOTE_CHANGED') {
      retryPending.value = false
      quoteChanged.value = true
      try {
        await fetchQuote(reviewed.product_id)
      } catch (refreshFailure) {
        error.value = (refreshFailure as Error).message
      }
    } else {
      retryPending.value = !!selected.value
      error.value = failure.message
    }
  } finally { busy.value = false }
}
async function toggleFavorite(id: number) {
  if (!session.account || busy.value || cartActionBusy.value) return
  error.value = ''
  busy.value = true
  try {
    const enabled = !saved.value.includes(id)
    await api('shop/products/' + id + '/wishlist', { body: { enabled }, csrf: session.account.csrf })
    saved.value = enabled ? [...saved.value, id] : saved.value.filter(item => item !== id)
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
function reloadForShopProjection() {
  const wantedSku = requestedShopSku.value
  if (pendingShopSku.value !== null) {
    if (pendingShopSku.value.sku === wantedSku) return
  } else if (catalogRequestSku.value === wantedSku) return
  catalogLocale.value = ''
  void load().catch(failure => { error.value = (failure as Error).message })
}
watch(query, reloadForShopProjection)
watch([() => route.query.q, () => route.query.exact_sku], ([q]) => {
  query.value = typeof q === 'string' ? q : ''
  reloadForShopProjection()
})
watch(snapshot, data => {
  if (!data) return
  catalog.value = data.shop
  catalogLocale.value = data.locale === activeLocale.value ? data.locale : ''
  catalogRequestSku.value = requestedShopSku.value
  pendingShopSku.value = null
  catalogRequestRevision++
})
watch(activeLocale, async () => {
  catalogLocale.value = ''
  try { await load() } catch (failure) { error.value = (failure as Error).message }
})
if (!import.meta.env.SSR) {
  watch([() => session.account?.id, () => session.account?.role], ([id, role]) => {
    recentViews.syncIdentity(id, role)
  }, { flush: 'sync' })
}
watch(() => session.account?.id, (id) => {
  if (id !== selectedAccountId.value) closeCheckout()
})
</script>

<template>
  <div class="page-heading"><h1>{{ snapshot?.translation?.title || $t('common.shop') }}</h1><p>{{ snapshot?.translation?.description || $t('common.testWallet') }}</p></div>
  <div class="commerce-toolbar surface grid gap-4 sm:grid-cols-2">
    <label>{{ $t('ui.searchProducts') }}<input v-model="query" type="search"></label>
    <label>{{ $t('ui.category') }}<select v-model="category">
      <option value="">{{ $t('ui.allCategories') }}</option>
      <option v-for="(label, key) in productCategories" :key="key" :value="key">{{ $t(label) }}</option>
    </select></label>
    <label v-if="session.account?.role === 'customer'" class="inline-choice"><input v-model="savedOnly" type="checkbox"> {{ $t('shop.001') }}</label>
  </div>
  <p v-if="error" role="alert">{{ error }}</p>
  <section v-if="showRecommendations" class="surface shop-recommendations" aria-labelledby="shop-recommended-heading" data-test="shop-recommendations">
    <h2 id="shop-recommended-heading">{{ $t('shop.recommendedProducts') }}</h2>
    <div class="tile-grid shop-recommended-grid">
      <article v-for="item in recommendedProducts" :key="item.id" class="surface product-tile">
        <small v-if="item.is_sample" class="product-sample-label">{{ sampleLabel(locale) }}</small>
        <MediaCover :src="item.image" :alt="item.image_alt" :title="item.name" :kind="item.platform" />
        <h3><LocaleLink :to="productDestination(item)">{{ item.name }}</LocaleLink></h3>
        <p>{{ item.game }} · {{ item.platform }} · {{ item.region }}</p>
        <strong>{{ money(item.price) }}</strong>
      </article>
    </div>
  </section>
  <section v-if="showRecentProducts" class="surface shop-recommendations" aria-labelledby="shop-recently-viewed-heading" data-test="shop-recently-viewed">
    <h2 id="shop-recently-viewed-heading">{{ $t('shop.recentlyViewed') }}</h2>
    <div class="tile-grid shop-recommended-grid">
      <article v-for="item in recentProducts" :key="item.id" class="surface product-tile">
        <small v-if="item.is_sample" class="product-sample-label">{{ sampleLabel(locale) }}</small>
        <MediaCover :src="item.image" :alt="item.image_alt" :title="item.name" :kind="item.platform" />
        <h3><LocaleLink :to="productDestination(item)">{{ item.name }}</LocaleLink></h3>
        <p>{{ item.game }} · {{ item.platform }} · {{ item.region }}</p>
        <strong>{{ money(item.price) }}</strong>
      </article>
    </div>
  </section>
  <ShopCart v-if="session.account?.role === 'customer'" :key="cartVersion" :external-busy="busy" @purchased="load" @quantity-changed="cartQuantity = $event" @cart-mutated="cartChangeAnnouncement = $event" @mutation-busy="cartActionBusy = $event" />
  <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-test="shop-cart-count-status">
    <template v-if="cartChangeAnnouncement !== null">{{ $t('ui.cart') }} {{ formattedCartChangeAnnouncement }}</template>
  </p>
  <p v-if="purchased" role="status">{{ $t('shop.002') }} #{{ purchased }} <LocaleLink to="/purchases">{{ $t('shop.003') }}</LocaleLink></p>
  <section v-if="selected && session.account?.id === selectedAccountId" class="surface checkout-panel accent space-y-3">
    <h2>{{ $t('shop.004') }} · {{ quote?.name ?? selected.name }}</h2>
    <p v-if="quoteChanged" role="alert">{{ $t('shop.quoteChanged') }}</p>
    <template v-if="quote">
      <p>{{ $t('shop.005') }} {{ money(quote.price) }}</p>
      <p>{{ $t('shop.009') }} · {{ quote.warranty }}</p>
    </template>
    <div class="button-row">
      <button class="primary" type="button" :disabled="!canConfirm" @click="submit">{{ $t(retryPending ? 'shop.retryCheckout' : 'shop.007') }}</button>
      <button v-if="!quote && !busy" type="button" @click="reviewQuote">{{ $t('shop.retryQuote') }}</button>
      <button type="button" :disabled="busy" @click="closeCheckout">{{ $t('common.close') }}</button>
    </div>
    <p v-if="insufficientCredit && !retryPending" role="status">{{ $t('shopCart.016') }} <LocaleLink to="/wallet">{{ $t('portal.038') }}</LocaleLink></p>
  </section>
  <p v-if="!catalog && !error" role="status">{{ $t('ui.loadingProducts') }}</p>
  <p v-else-if="catalog && !items.length" role="status">{{ $t('shop.008') }}</p>
  <section v-else class="tile-grid shop-product-grid">
    <article v-for="item in items" :key="item.id" class="surface product-tile">
      <small v-if="item.is_sample" class="product-sample-label">{{ sampleLabel(locale) }}</small>
      <MediaCover :src="item.image" :alt="item.image_alt" :title="item.name" :kind="item.platform" />
      <h2><LocaleLink :to="productDestination(item)">{{ item.name }}</LocaleLink></h2><p>{{ item.game }} · {{ item.platform }} · {{ item.region }}</p>
      <p>{{ item.description }}</p>
      <details><summary>{{ $t('shop.009') }}</summary><p>{{ item.warranty }}</p></details>
      <div class="section-heading"><strong>{{ money(item.price) }}</strong><span>{{ item.stock ? ($t('adminMarket.019') + " ") + item.stock : $t('ui.outOfStock') }}</span></div>
      <div class="button-row product-actions">
        <button v-if="session.account?.role === 'customer'" type="button" class="primary" :disabled="busy || cartActionBusy || retryPending || !item.stock" @click="pick(item)">{{ $t('shop.010') }}</button>
        <button v-if="session.account?.role === 'customer'" :disabled="busy || cartActionBusy || !item.stock || cartQuantity >= 20" @click="addToCart(item.id)">{{ $t('ui.addToCart') }}</button>
        <LocaleLink v-else-if="!session.account && item.stock" to="/login">{{ $t('shop.011') }}</LocaleLink>
        <button v-if="session.account?.role === 'customer'" type="button" :aria-pressed="saved.includes(item.id)" :disabled="busy || cartActionBusy" @click="toggleFavorite(item.id)">
          {{ saved.includes(item.id) ? $t('shop.012') : $t('shop.013') }}
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.commerce-toolbar { border-radius: var(--radius-card); border-color: var(--border); background: var(--surface-raised); }
.product-sample-label { display: block; width: fit-content; color: var(--secondary); font-size: .8rem; font-weight: 700; }
.shop-recommendations { margin-block: var(--space-grid); padding: var(--space-panel); min-inline-size: 0; }
.shop-recommendations h2 { margin: 0 0 .75rem; }
.shop-recommended-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 9rem), 1fr)); gap: var(--space-grid); }
.shop-recommended-grid .product-tile { display: flex; min-width: 0; flex-direction: column; gap: .45rem; padding: .75rem; }
.shop-recommended-grid .product-tile :deep(.media-cover) { aspect-ratio: 3 / 4; min-height: 0; }
.shop-recommended-grid .product-tile h3 { margin: .25rem 0 0; font-size: 1rem; }
.shop-recommended-grid .product-tile strong { margin-top: auto; }
.shop-product-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); gap: var(--space-grid); align-items: stretch; }
.shop-product-grid .product-tile { display: flex; min-inline-size: 0; flex-direction: column; gap: .55rem; padding: var(--space-panel); }
.shop-product-grid .product-tile :deep(.media-cover) { aspect-ratio: 3 / 4; min-height: 0; }
.shop-product-grid .product-tile h2 { margin-top: .35rem; }
.shop-product-grid .product-tile .section-heading { margin-top: auto; padding-top: .7rem; border-top: 1px solid var(--border); }
.shop-product-grid .product-actions { display: grid; grid-template-columns: minmax(0, 1fr); }
.shop-product-grid .product-actions > * { width: 100%; min-block-size: var(--touch-control); white-space: normal; overflow-wrap: anywhere; }
</style>

