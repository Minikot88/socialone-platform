<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onScopeDispose, reactive, ref, watch } from 'vue'
import { createReusableTemplate } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { routeLocationKey, useRouter } from 'vue-router'
import {
  Armchair, Cable, Clapperboard, Cloud, ExternalLink, Gamepad2, Headphones,
  Keyboard, ListChecks, Monitor, Mouse, PackageSearch, PenTool, Radio, Search, ShieldCheck,
  SlidersHorizontal, Ticket, Tv, Users, Webcam,
} from 'lucide-vue-next'
import { Button } from '../../../components/ui/button/index'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog/index'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import MembershipWorkspace from '../../admin/components/MembershipWorkspace.vue'
import { affiliateBrowseCopy } from '../../../i18n/affiliate-browse'
import { affiliateCollectionCopy } from '../../../i18n/affiliate-collection'
import { api } from '../../../adapters/http/api'
import { usePublicData, type PublicAffiliateOffer } from '../../../public-data'
import { affiliateCalendarDate, affiliateTimestamp, buildAffiliateComparison, filterAffiliateOffers, isPublicSpecificationKey, toggleAffiliateComparison } from '../../affiliate/services/affiliate-search'
import { affiliateRouteOfferId, currencyDigits, emptyAffiliateBrowse, loadAffiliateBrowse, saveAffiliateBrowse, toMinorPrice } from '../../affiliate/services/affiliate-browse'
import { groupRelatedOffers, isCollectableAffiliateOffer, useAffiliateCollection } from '../../affiliate/services/affiliate-collection'
import { sampleLabel } from '../../../services/sample-label'

type Market = 'gear' | 'membership'
type AffiliateOffer = PublicAffiliateOffer
interface AffiliateResponse { offers: AffiliateOffer[] }

const pageSize = 12
const catalogPageSize = 200
const sampleIcons: Record<string, typeof Mouse> = {
  gear_mouse: Mouse,
  gear_keyboard: Keyboard,
  gear_headset: Headphones,
  gear_controller: Gamepad2,
  gear_monitor: Monitor,
  gear_chair: Armchair,
  gear_streaming: Webcam,
  gear_accessories: Cable,
  membership_gaming: Ticket,
  membership_console: Tv,
  membership_cloud: Cloud,
  membership_community: Users,
  membership_productivity: ListChecks,
  membership_design: PenTool,
  membership_streaming: Radio,
  membership_video: Clapperboard,
}

const props = defineProps<{ market: Market }>()
const { locale, t } = useI18n()
const route = inject(routeLocationKey, null)
const router = useRouter()
const targetOfferId = computed(() => affiliateRouteOfferId(route?.query.offer))
const comparisonOnly = computed(() => route?.query.compare === '1' && !targetOfferId.value)
const storeOffersOnly = computed(() => props.market === 'gear' && !!targetOfferId.value && route?.query.view === 'stores')
const showMembershipWorkspace = computed(() => props.market === 'membership' && !targetOfferId.value && !comparisonOnly.value)
const membershipDirectory = ref<HTMLDetailsElement>()
const targetOffer = ref<AffiliateOffer>()
const targetLoading = ref(!!targetOfferId.value)
const targetHeading = ref<HTMLHeadingElement[]>()
const snapshot = usePublicData()
function publicOffers(rows: AffiliateOffer[]) {
  return rows.filter(offer => offer.type === props.market &&
      (offer.is_sample === true || offer.state === undefined || offer.state === 'published'))
    .map(offer => ({
      ...offer,
      ...(offer.is_sample && { image_url: null, destination_url: null, source_url: null, source_name: null, last_updated: null }),
      specifications: Object.fromEntries(Object.entries(offer.specifications ?? {}).filter(([key, value]) =>
        isPublicSpecificationKey(key) && ['string', 'number', 'boolean'].includes(typeof value) && String(value).trim())),
    }))
}

async function openMembershipDirectory(event: MouseEvent) {
  const directory = membershipDirectory.value
  if (!directory) return
  event.preventDefault()
  directory.open = true
  await nextTick()
  directory.querySelector('summary')?.focus()
}
function openStoreOffers(id: number | string) {
  void router.push({ path: '/offers/gear', query: { offer: String(id), view: 'stores' } })
}
function offersFromSnapshot() {
  const data = snapshot.value
  if (data?.page !== 'offers' || data.locale !== locale.value || data.affiliate_market !== props.market || !Array.isArray(data.affiliate_offers)) return undefined
  return publicOffers(data.affiliate_offers)
}
const snapshotOffers = computed(offersFromSnapshot)
const hasSnapshot = computed(() => snapshotOffers.value !== undefined)
const offers = ref<AffiliateOffer[]>(snapshotOffers.value ?? [])
const loading = ref(!hasSnapshot.value)
const error = ref('')
const {
  customer, collection, ready: collectionReady, busy: collectionBusy, failed: collectionFailed,
  act: collectionAction, reload: reloadCollection, clear: clearRecent,
} = useAffiliateCollection(computed(() => props.market))
const collectionCopy = computed(() => affiliateCollectionCopy(locale.value))
const browseCopy = computed(() => affiliateBrowseCopy(locale.value))
const collectionView = ref<'all' | 'favorites' | 'recent'>('all')
const expanded = ref(new Set<number | string>())
const [DefineAffiliateFilters, AffiliateFilters] = createReusableTemplate()
const filtersOpen = ref(false)
const resultsHeading = ref<HTMLHeadingElement>()
let requestVersion = 0
let targetVersion = 0
let editedBeforeRefresh = false
const catalogReady = ref(false)

const viewingPersonal = computed(() => !!customer.value && collectionView.value !== 'all')
const publicBrowse = reactive(emptyAffiliateBrowse())
const personalBrowse = reactive(emptyAffiliateBrowse())
const publicQuery = ref('')
const personalQuery = ref('')
const browse = computed(() => viewingPersonal.value ? personalBrowse : publicBrowse)
const query = computed({
  get: () => viewingPersonal.value ? personalQuery.value : publicQuery.value,
  set: value => {
    if (viewingPersonal.value) personalQuery.value = value
    else {
      if (!catalogReady.value) editedBeforeRefresh = true
      publicQuery.value = value
    }
    browse.value.page = 1
  },
})
const detailFields = ['region', 'provider_name', 'subscription_period'] as const
const favorites = computed(() => new Set(collection.value.favorite_ids))
const alerts = computed(() => new Set(collection.value.alert_ids))
const recentOrder = computed(() => new Map(collection.value.recent_ids.map((id, index) => [id, index])))
const personalOffers = computed(() => {
  const rows = collection.value.offers
  return Array.isArray(rows) ? publicOffers(rows) : offers.value
})
const collectionOffers = computed(() => {
  if (!viewingPersonal.value) return offers.value
  const ids = collectionView.value === 'favorites' ? favorites.value : recentOrder.value
  return personalOffers.value.filter(offer => isCollectableAffiliateOffer(offer, props.market) && ids.has(offer.id))
})
const labels = computed(() => ({
  title: t(props.market === 'gear' ? 'affiliateMarketplace.titleGear' : 'affiliateMarketplace.titleMembership'),
  view: t(props.market === 'gear' ? 'affiliateMarketplace.viewMerchant' : 'affiliateMarketplace.viewProvider'),
  sample: sampleLabel(locale.value),
}))
function optionsFor(field: 'category' | 'brand' | 'merchant' | typeof detailFields[number]) {
  return [...new Set(collectionOffers.value.map(offer => offer[field]).filter((value): value is string => !!value))]
    .sort((a, b) => a.localeCompare(b, locale.value))
}
const categories = computed(() => optionsFor('category'))
const brands = computed(() => optionsFor('brand'))
const merchants = computed(() => optionsFor('merchant'))
const detailFilters = computed(() => [
  { field: 'region', label: t('affiliateMarketplace.comparison.region'), values: optionsFor('region') },
  { field: 'provider_name', label: t('affiliateMarketplace.provider'), values: optionsFor('provider_name') },
  { field: 'subscription_period', label: t('affiliateMarketplace.period'), values: optionsFor('subscription_period') },
] as const)
const detailOptions = computed(() => detailFilters.value.filter(filter => filter.values.length))
function currenciesIn(rows: AffiliateOffer[]) {
  return [...new Set(rows.map(offer => offer.currency).filter((value): value is string => !!value))].sort()
}
function effectiveCurrency(currency: string, available: string[]) {
  return currency || (available.length === 1 ? available[0] ?? '' : '')
}
const publicCurrencies = computed(() => currenciesIn(offers.value))
const currencies = computed(() => viewingPersonal.value ? currenciesIn(collectionOffers.value) : publicCurrencies.value)
const activeCurrency = computed(() => effectiveCurrency(browse.value.currency, currencies.value))
const priceDigits = computed(() => currencyDigits(locale.value, activeCurrency.value))
const priceStep = computed(() => 1 / (10 ** priceDigits.value))
const platforms = computed(() => [...new Set(collectionOffers.value.flatMap(offer => offer.platforms ?? []))].sort((a, b) => a.localeCompare(b, locale.value)))
const specifications = computed(() => [...new Set(collectionOffers.value.flatMap(offer => Object.keys(offer.specifications ?? {})))].sort((a, b) => a.localeCompare(b, locale.value)))
const specificationValues = computed(() => [...new Set(collectionOffers.value.flatMap(offer => {
  const key = browse.value.specification
  const value = key ? offer.specifications?.[key] : undefined
  return value === undefined || value === null ? [] : [String(value)]
}))].sort((a, b) => a.localeCompare(b, locale.value)))
const hasAvailability = computed(() => collectionOffers.value.some(offer => availabilityLabel(offer.availability)))
const hasSamples = computed(() => offers.value.some(offer => offer.is_sample))
const relatedGroups = computed(() => groupRelatedOffers(offers.value, props.market, relatedCategory))
const activeFilters = computed(() => {
  const state = browse.value
  return {
    query: query.value, locale: locale.value, category: state.category, brand: state.brand, merchant: state.merchant,
    minPriceMinor: activeCurrency.value ? toMinorPrice(state.minPrice, priceDigits.value) : undefined,
    maxPriceMinor: activeCurrency.value ? toMinorPrice(state.maxPrice, priceDigits.value) : undefined,
    platforms: state.platform ? [state.platform] : undefined,
    specifications: state.specification && state.specificationValue ? { [state.specification]: state.specificationValue } : undefined,
    sort: !activeCurrency.value && (state.sort === 'price-asc' || state.sort === 'price-desc') ? 'latest' as const : state.sort,
    updatedAfter: affiliateCalendarDate(state.updatedAfter), updatedBefore: affiliateCalendarDate(state.updatedBefore),
    currency: state.currency, availableOnly: !!state.availability,
    region: state.region, provider_name: state.provider_name, subscription_period: state.subscription_period,
  }
})
// Count only effective choices inside the panel. Search stays visible, and zero is a valid price.
const appliedCount = computed(() => {
  const filters = activeFilters.value
  return [
    filters.category, filters.brand, filters.merchant, filters.platforms, filters.specifications,
    filters.minPriceMinor, filters.maxPriceMinor, filters.currency, filters.availableOnly || '',
    filters.updatedAfter, filters.updatedBefore, ...detailFields.map(field => filters[field]),
  ].filter(value => value !== undefined && value !== '').length + Number(filters.sort !== 'latest')
})
// Extend the searchable text without changing the public description on cards or in comparisons.
const searchItems = computed(() => collectionOffers.value.map(offer => {
  const updated = affiliateTimestamp(offer.last_updated)
  const price = publicPrice(offer)
  return {
    ...offer,
    offer,
    description: [offer.description, localizedCategory(offer.category), offer.provider_name, offer.source_name,
      offer.currency, price?.formatter.format(price.amount), price ? String(price.amount) : '', availabilityLabel(offer.availability),
      updated === undefined ? '' : new Date(updated).toISOString(), formattedDate(offer.last_updated)].filter(Boolean).join(' '),
  }
}))
const visibleOffers = computed(() => {
  const filters = activeFilters.value
  const filtered = searchItems.value.filter(item =>
    (!filters.currency || item.currency === filters.currency) &&
    detailFilters.value.every(({ field }) => !filters[field] || item[field] === filters[field]))
  const result = filterAffiliateOffers(filtered, filters).map(item => item.offer)
  if (viewingPersonal.value && collectionView.value === 'recent' && filters.sort === 'latest') {
    return result.sort((left, right) => recentOrder.value.get(Number(left.id))! - recentOrder.value.get(Number(right.id))!)
  }
  return result
})
const pageCount = computed(() => Math.max(1, Math.ceil(visibleOffers.value.length / pageSize)))
const pagedOffers = computed(() => {
  if (targetOfferId.value) return targetOffer.value ? [targetOffer.value] : []
  return visibleOffers.value.slice((browse.value.page - 1) * pageSize, browse.value.page * pageSize)
})
const comparison = computed(() => buildAffiliateComparison(collectionOffers.value, browse.value.selectedIds))
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }))
const priceFormatter = computed(() => {
  const language = locale.value
  const formats = new Map<string, Intl.NumberFormat>()
  return (code: string) => {
    let formatter = formats.get(code)
    if (!formatter) {
      formatter = new Intl.NumberFormat(language, { style: 'currency', currency: code })
      formats.set(code, formatter)
    }
    return formatter
  }
})
const comparisonRows = computed(() => [
  ...comparison.value.rows,
  { key: 'provider_name', label: t('affiliateMarketplace.provider'), values: comparison.value.offers.map(offer => offer.provider_name ?? null) },
].map(row => ({
  ...row,
  label: row.key === 'last_updated' ? t('affiliateMarketplace.updated') : localizedComparisonLabel(row.key, row.label),
  values: row.values.map((value, index) => {
    if (value === null) return value
    if (row.key === 'category') return localizedCategory(value)
    if (row.key === 'availability') return availabilityLabel(value)
    if (row.key === 'last_updated') return formattedDate(value) ?? null
    if (row.key === 'price_minor') {
      const selectedOffer = comparison.value.offers[index]
      return selectedOffer ? formattedPrice(selectedOffer) : null
    }
    return value
  }),
})).filter(row => row.values.some(value => value !== null)))

function availabilityLabel(value: AffiliateOffer['availability']) {
  if (value === true || value === 'true') value = 'available'
  if (value === false || value === 'false') value = 'unavailable'
  if (value === 'available' || value === 'limited' || value === 'unavailable' || value === 'unknown') {
    return t(`affiliateAdmin.${value}`)
  }
  return null
}
function categoryKey(value: string) {
  const key = value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  const known = [
    'gear_mouse', 'gear_keyboard', 'gear_headset', 'gear_controller', 'gear_monitor', 'gear_pc', 'gear_laptop', 'gear_chair', 'gear_streaming', 'gear_accessories', 'gear_components',
    'membership_gaming', 'membership_console', 'membership_cloud', 'membership_community', 'membership_licenses', 'membership_productivity', 'membership_design', 'membership_creator', 'membership_streaming', 'membership_video',
  ]
  if (known.includes(key)) return key
  const aliases: Record<string, string> = {
    gaming_mouse: 'gear_mouse', gaming_keyboard: 'gear_keyboard', gaming_headset: 'gear_headset', game_controller: 'gear_controller', gaming_monitor: 'gear_monitor', gaming_pc: 'gear_pc', gaming_laptop: 'gear_laptop', gaming_chair: 'gear_chair', streaming_equipment: 'gear_streaming', gaming_accessories: 'gear_accessories', computer_components: 'gear_components',
    gaming_subscriptions: 'membership_gaming', console_membership: 'membership_console', cloud_gaming: 'membership_cloud', community_membership: 'membership_community', software_licenses: 'membership_licenses', productivity_tools: 'membership_productivity', design_tools: 'membership_design', creator_tools: 'membership_creator', streaming_tools: 'membership_streaming', video_editing_software: 'membership_video',
  }
  return aliases[key]
}
function localizedCategory(value: string) {
  const key = categoryKey(value)
  return key ? t(`affiliateMarketplace.categories.${key}`) : value
}
function relatedCategory(value: string) {
  return categoryKey(value) ?? value.normalize('NFKC').trim().toLowerCase()
}
function relatedOffers(offer: AffiliateOffer) {
  const group = relatedGroups.value.get(relatedCategory(offer.category)) ?? []
  return group.filter(item => item.id !== offer.id).slice(0, 4)
}
function toggleRelated(offer: AffiliateOffer) {
  if (expanded.value.delete(offer.id)) return
  expanded.value.add(offer.id)
  collectionAction('view', offer)
}
function isFavorite(offer: AffiliateOffer) {
  return typeof offer.id === 'number' && favorites.value.has(offer.id)
}
function isAlerted(offer: AffiliateOffer) {
  return typeof offer.id === 'number' && alerts.value.has(offer.id)
}
async function toggleFavorite(offer: AffiliateOffer, event: MouseEvent) {
  const saved = isFavorite(offer)
  const trigger = event.currentTarget as HTMLElement
  const restoreFocus = saved && collectionView.value === 'favorites' && document.activeElement === trigger
  await collectionAction(saved ? 'unsave' : 'save', offer)
  await nextTick()
  if (restoreFocus && !trigger.isConnected && document.activeElement === document.body) resultsHeading.value?.focus()
}
function selectCollection(view: typeof collectionView.value) {
  if (view === collectionView.value) return
  Object.assign(personalBrowse, emptyAffiliateBrowse())
  personalQuery.value = ''
  expanded.value.clear()
  collectionView.value = view
}
function localizedComparisonLabel(key: string, fallback: string) {
  const keys: Record<string, string> = {
    category: 'category', brand: 'brand', merchant: 'merchant', price_minor: 'price', currency: 'currency',
    region: 'region', platforms: 'platforms', subscription_period: 'subscriptionPeriod', features: 'features',
    renewal_terms: 'renewal', cancellation_info: 'cancellation', availability: 'availability',
  }
  const translated = keys[key]
  return translated ? t(`affiliateMarketplace.comparison.${translated}`) : fallback
}
function resetFilters() {
  query.value = ''
  Object.assign(browse.value, { ...emptyAffiliateBrowse(), selectedIds: browse.value.selectedIds })
  changeFilters()
}
function resetBrowsing() {
  resetFilters()
  browse.value.selectedIds = []
}
function changeFilters() {
  if (!viewingPersonal.value) editedBeforeRefresh = true
  browse.value.page = 1
}
function reconcileFilters() {
  // A view switch or refresh can remove a previously selected filter option.
  const state = browse.value
  for (const [field, options] of [
    ['category', categories.value], ['brand', brands.value], ['merchant', merchants.value], ['currency', currencies.value],
    ['platform', platforms.value], ['specification', specifications.value], ['specificationValue', specificationValues.value],
  ] as const) {
    if (state[field] && !options.includes(state[field])) state[field] = ''
  }
  for (const { field, values } of detailFilters.value) {
    if (!values.includes(state[field])) state[field] = ''
  }
  if (!collectionOffers.value.some(offer => offer.availability === 'available' || offer.availability === true)) {
    state.availability = ''
  }
}
function toggleCompare(id: number | string) {
  if (!viewingPersonal.value) editedBeforeRefresh = true
  browse.value.selectedIds = toggleAffiliateComparison(browse.value.selectedIds, id)
}
function clearComparison() {
  if (!viewingPersonal.value) editedBeforeRefresh = true
  browse.value.selectedIds = []
}
async function changePage(target: number) {
  if (target < 1 || target > pageCount.value || browse.value.page === target) return
  if (!viewingPersonal.value) editedBeforeRefresh = true
  browse.value.page = target
  await nextTick()
  resultsHeading.value?.focus()
}
function imageUrl(offer: AffiliateOffer) {
  // The public API returns image_url only after verifying and filtering its usage-rights evidence.
  return safeExternalUrl(offer.image_url)
}

function safeExternalUrl(value?: string | null) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch { return undefined }
}
function publicPrice(offer: AffiliateOffer) {
  if (typeof offer.price_minor !== 'number' || !Number.isSafeInteger(offer.price_minor) || offer.price_minor < 0 || !offer.currency) return undefined
  const currencyCode = offer.currency
  try {
    const formatter = priceFormatter.value(currencyCode)
    const amount = offer.price_minor / (10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2))
    return { amount, formatter }
  } catch { return undefined }
}
function formattedPrice(offer: AffiliateOffer) {
  const price = publicPrice(offer)
  return price?.formatter.format(price.amount)
}
function formattedDate(value?: string | null) {
  const timestamp = affiliateTimestamp(value)
  return timestamp === undefined ? undefined : `${dateFormat.value.format(timestamp)} UTC`
}
async function load() {
  const version = ++requestVersion
  const market = props.market
  const language = locale.value
  if (!hasSnapshot.value) loading.value = true
  error.value = ''
  try {
    const rows = new Map<AffiliateOffer['id'], AffiliateOffer>()
    const cursors = new Set<number>()
    let after: number | undefined
    do {
      const result = await api<AffiliateResponse>(`affiliate/offers?type=${market}${after ? `&after=${after}` : ''}`)
      if (version !== requestVersion || market !== props.market || language !== locale.value) return
      if (!Array.isArray(result.offers) || result.offers.length > catalogPageSize) throw new Error('Invalid offer catalog')
      for (const row of publicOffers(result.offers)) rows.set(row.id, row)
      if (result.offers.length < catalogPageSize) break
      const last = result.offers.at(-1)?.id
      after = typeof last === 'number' ? affiliateRouteOfferId(String(last)) : undefined
      if (after === undefined || cursors.has(after)) throw new Error('Invalid offer catalog cursor')
      cursors.add(after)
    } while (after)
    offers.value = [...rows.values()]
    if (!editedBeforeRefresh) {
      Object.assign(publicBrowse, loadAffiliateBrowse(market, language, offers.value))
      if (publicQuery.value.trim()) publicBrowse.page = 1
    }
    if (!viewingPersonal.value) publicBrowse.page = Math.min(publicBrowse.page, pageCount.value)
    catalogReady.value = true
  } catch {
    if (version === requestVersion) error.value = t('affiliateMarketplace.error')
  } finally {
    if (version === requestVersion) loading.value = false
  }
}
async function loadTarget() {
  const version = ++targetVersion
  const id = targetOfferId.value
  const market = props.market
  targetOffer.value = undefined
  targetLoading.value = !!id
  if (!id) return
  selectCollection('all')
  try {
    const result = await api<{ offer?: AffiliateOffer }>(`affiliate/offers/${id}`)
    if (version !== targetVersion || targetOfferId.value !== id || market !== props.market || result.offer?.id !== id) return
    targetOffer.value = publicOffers([result.offer])[0]
    if (targetOffer.value) {
      await nextTick()
      if (version === targetVersion) targetHeading.value?.[0]?.focus()
    }
  } catch {
    // A withdrawn, unpublished, or unavailable offer never falls back to cached records.
  } finally {
    if (version === targetVersion) targetLoading.value = false
  }
}
for (const state of [publicBrowse, personalBrowse]) {
  watch(() => state.specification, () => { state.specificationValue = '' }, { flush: 'sync' })
}
watch([browse, activeCurrency], ([state, code], [oldState, oldCode]) => {
  if (state !== oldState || code === oldCode) return
  state.minPrice = ''; state.maxPrice = ''
  if (state.sort === 'price-asc' || state.sort === 'price-desc') state.sort = 'latest'
}, { flush: 'sync' })
watch([browse, pageCount], ([state, count]) => { state.page = Math.min(state.page, count) })
watch(collectionOffers, rows => {
  const ids = new Set(rows.map(offer => offer.id))
  const state = browse.value
  state.selectedIds = state.selectedIds.filter(id => ids.has(id))
  reconcileFilters()
})
watch([publicBrowse, publicQuery, catalogReady], () => {
  if (!catalogReady.value) return
  saveAffiliateBrowse(props.market, locale.value, offers.value, {
    ...publicBrowse, page: publicQuery.value.trim() ? 1 : publicBrowse.page,
    priceCurrency: effectiveCurrency(publicBrowse.currency, publicCurrencies.value),
  })
}, { deep: true, flush: 'post' })
watch([() => customer.value?.id, () => customer.value?.csrf], () => {
  selectCollection('all')
  if (publicQuery.value) publicBrowse.page = 1
  publicQuery.value = ''
  expanded.value.clear()
  filtersOpen.value = false
})
watch([() => props.market, locale], () => {
  selectCollection('all')
  catalogReady.value = false
  editedBeforeRefresh = false
  filtersOpen.value = false
  publicQuery.value = ''
  Object.assign(publicBrowse, emptyAffiliateBrowse())
  offers.value = snapshotOffers.value ?? []
  loading.value = !hasSnapshot.value
  void load()
})
watch([() => props.market, locale, targetOfferId], () => { void loadTarget() })
onMounted(() => {
  void load()
  void loadTarget()
})
onScopeDispose(() => {
  requestVersion += 1
  targetVersion += 1
})
</script>

<template>
  <section class="affiliate-market" :class="{ 'affiliate-market--membership': showMembershipWorkspace }">
    <MembershipWorkspace v-if="showMembershipWorkspace">
      <template #directory>
        <a href="#membership-directory" @click="openMembershipDirectory">{{ locale === 'th' ? 'ดูแค็ตตาล็อกและรายการบันทึก' : 'Browse catalog and saved offers' }}</a>
      </template>
    </MembershipWorkspace>
    <component v-if="!storeOffersOnly" :is="showMembershipWorkspace ? 'details' : 'div'" :id="showMembershipWorkspace ? 'membership-directory' : undefined"
      ref="membershipDirectory" class="affiliate-directory">
    <summary v-if="showMembershipWorkspace">{{ locale === 'th' ? 'แค็ตตาล็อกข้อเสนอและรายการบันทึก' : 'Offer catalog and saved offers' }}</summary>
    <template v-if="!comparisonOnly">
    <header class="affiliate-hero">
      <div class="affiliate-hero__copy">
        <p class="affiliate-eyebrow">{{ t('affiliateMarketplace.eyebrow') }}</p>
        <component :is="showMembershipWorkspace ? 'h2' : 'h1'">{{ labels.title }}</component>
        <p v-if="!hasSamples" class="affiliate-intro">{{ t('affiliateMarketplace.intro') }}</p>
      </div>
      <div class="affiliate-hero__mark" aria-hidden="true"><PackageSearch :size="50" :stroke-width="1.35" /></div>
    </header>

    <aside id="affiliate-disclosure" class="affiliate-disclosure" :aria-label="t('affiliateMarketplace.disclosureTitle')">
      <ShieldCheck :size="20" aria-hidden="true" />
      <div><strong>{{ t('affiliateMarketplace.disclosureTitle') }}</strong><p>{{ t('affiliateMarketplace.disclosure') }}</p></div>
    </aside>

    <section v-if="customer && !targetOfferId" class="affiliate-collection" :aria-label="collectionCopy.favorites">
      <div class="affiliate-collection-actions">
        <Button type="button" :variant="collectionView === 'all' ? 'default' : 'outline'" :aria-pressed="collectionView === 'all'" @click="selectCollection('all')">{{ collectionCopy.all }}</Button>
        <Button type="button" :variant="collectionView === 'favorites' ? 'default' : 'outline'" :aria-pressed="collectionView === 'favorites'" :disabled="!collectionReady" @click="selectCollection('favorites')">{{ collectionCopy.favorites }}</Button>
        <Button type="button" :variant="collectionView === 'recent' ? 'default' : 'outline'" :aria-pressed="collectionView === 'recent'" :disabled="!collectionReady" @click="selectCollection('recent')">{{ collectionCopy.recent }}</Button>
        <Button v-if="collectionView === 'recent'" type="button" variant="outline" :aria-disabled="collectionBusy || collectionFailed || !collection.recent_ids.length" @click="clearRecent">{{ collectionCopy.clear }}</Button>
      </div>
      <div v-if="collectionFailed" class="affiliate-collection-actions">
        <p role="alert">{{ collectionCopy.error }}</p>
        <Button type="button" variant="outline" :disabled="collectionBusy" @click="reloadCollection">{{ t('customer.retry') }}</Button>
      </div>
      <p v-else-if="!collectionReady" role="status">{{ t('affiliateMarketplace.loading') }}</p>
      <p v-else-if="collection.favorite_ids.length">
        {{ collectionCopy.preferenceNote }}
        <LocaleLink to="/notifications">{{ t('customer.preferences') }}</LocaleLink>
      </p>
    </section>

    <section v-if="!targetOfferId" class="affiliate-controls" role="search" :aria-label="labels.title">
      <label class="affiliate-search"><Search :size="18" aria-hidden="true" /><span class="sr-only">{{ t('affiliateMarketplace.search') }}</span>
        <input v-model="query" type="search" maxlength="180" autocomplete="off" :placeholder="t('common.search')" />
      </label>
      <DefineAffiliateFilters>
        <label class="affiliate-category">{{ t('affiliateMarketplace.category') }}
          <select v-model="browse.category" data-affiliate-filter="category"><option value="">{{ t('affiliateMarketplace.all') }}</option><option v-for="item in categories" :key="item" :value="item">{{ localizedCategory(item) }}</option></select>
        </label>
        <label v-if="brands.length" class="affiliate-category">{{ t('affiliateMarketplace.filters.brand') }}
          <select v-model="browse.brand"><option value="">{{ t('common.all') }}</option><option v-for="item in brands" :key="item" :value="item">{{ item }}</option></select>
        </label>
        <label v-if="merchants.length" class="affiliate-category">{{ t('affiliateMarketplace.filters.merchant') }}
          <select v-model="browse.merchant"><option value="">{{ t('common.all') }}</option><option v-for="item in merchants" :key="item" :value="item">{{ item }}</option></select>
        </label>
        <label v-if="currencies.length" class="affiliate-category">{{ t('affiliateMarketplace.comparison.currency') }}
          <select v-model="browse.currency"><option value="">{{ t('common.all') }}</option><option v-for="item in currencies" :key="item" :value="item">{{ item }}</option></select>
        </label>
        <p v-if="currencies.length > 1 && !browse.currency" class="affiliate-currency-hint" role="status">{{ t('affiliateMarketplace.filters.chooseCurrency') }}</p>
        <label class="affiliate-category">{{ t('affiliateMarketplace.filters.minPrice') }}
          <input v-model="browse.minPrice" type="number" min="0" :step="priceStep" :disabled="!activeCurrency" />
        </label>
        <label class="affiliate-category">{{ t('affiliateMarketplace.filters.maxPrice') }}
          <input v-model="browse.maxPrice" type="number" min="0" :step="priceStep" :disabled="!activeCurrency" />
        </label>
        <label v-if="platforms.length" class="affiliate-category">{{ t('affiliateMarketplace.filters.platform') }}
          <select v-model="browse.platform"><option value="">{{ t('common.all') }}</option><option v-for="item in platforms" :key="item" :value="item">{{ item }}</option></select>
        </label>
        <template v-if="specifications.length">
          <label class="affiliate-category">{{ t('affiliateMarketplace.filters.specification') }}
            <select v-model="browse.specification"><option value="">{{ t('common.all') }}</option><option v-for="item in specifications" :key="item" :value="item">{{ item }}</option></select>
          </label>
          <label v-if="browse.specification" class="affiliate-category">{{ t('affiliateMarketplace.filters.specificationValue') }}
            <select v-model="browse.specificationValue"><option value="">{{ t('common.all') }}</option><option v-for="item in specificationValues" :key="item" :value="item">{{ item }}</option></select>
          </label>
        </template>
        <label v-for="{ field, label, values } in detailOptions" :key="field" class="affiliate-category">{{ label }}
          <select v-model="browse[field]"><option value="">{{ t('common.all') }}</option><option v-for="item in values" :key="item" :value="item">{{ item }}</option></select>
        </label>
        <label class="affiliate-category">{{ browseCopy.updatedAfter }}
          <input v-model="browse.updatedAfter" data-affiliate-filter="updated-after" type="date" :max="browse.updatedBefore || undefined" />
        </label>
        <label class="affiliate-category">{{ browseCopy.updatedBefore }}
          <input v-model="browse.updatedBefore" data-affiliate-filter="updated-before" type="date" :min="browse.updatedAfter || undefined" />
        </label>
        <label v-if="hasAvailability" class="affiliate-check"><input v-model="browse.availability" data-affiliate-filter="availability" type="checkbox" true-value="available" false-value="" />{{ t('affiliateMarketplace.filters.availableOnly') }}</label>
        <label class="affiliate-category">{{ t('affiliateMarketplace.filters.sort') }}
          <select v-model="browse.sort" data-affiliate-filter="sort"><option value="latest">{{ viewingPersonal && collectionView === 'recent' ? collectionCopy.recent : t('affiliateMarketplace.filters.latest') }}</option><option value="oldest">{{ browseCopy.oldest }}</option><option value="price-asc" :disabled="!activeCurrency">{{ t('affiliateMarketplace.filters.priceAsc') }}</option><option value="price-desc" :disabled="!activeCurrency">{{ t('affiliateMarketplace.filters.priceDesc') }}</option></select>
        </label>
        <Button class="affiliate-clear" type="button" variant="outline" @click="resetFilters">{{ t('affiliateMarketplace.filters.clear') }}</Button>
        <Button v-if="!viewingPersonal" class="affiliate-browse-reset" data-affiliate-browse-reset type="button" variant="outline" @click="resetBrowsing">{{ browseCopy.reset }}</Button>
      </DefineAffiliateFilters>
      <div class="affiliate-filter-panel" @input="changeFilters" @change="changeFilters">
        <AffiliateFilters />
      </div>
      <Dialog v-model:open="filtersOpen">
        <DialogTrigger as-child>
          <button type="button" class="affiliate-filter-toggle" :class="{ 'has-filters': appliedCount > 0 }">
            <SlidersHorizontal :size="18" aria-hidden="true" />
            <span>{{ t('affiliateMarketplace.category') }} · {{ t('affiliateMarketplace.filters.sort') }}
              <small v-if="appliedCount">{{ t('affiliateMarketplace.comparison.selectedCount', { count: numberFormat.format(appliedCount) }) }}</small>
            </span>
          </button>
        </DialogTrigger>
        <DialogContent class="affiliate-filter-sheet" aria-modal="true">
          <DialogHeader>
            <DialogTitle>{{ t('affiliateMarketplace.category') }} · {{ t('affiliateMarketplace.filters.sort') }}</DialogTitle>
            <DialogDescription>{{ t('affiliateMarketplace.search') }}</DialogDescription>
          </DialogHeader>
          <div class="affiliate-filter-sheet-fields" @input="changeFilters" @change="changeFilters"><AffiliateFilters /></div>
          <Button v-if="viewingPersonal || hasSnapshot || (!loading && !error)" class="affiliate-filter-results" type="button" @click="filtersOpen = false">
            {{ t('affiliateMarketplace.filters.results') }}: {{ numberFormat.format(visibleOffers.length) }}
          </Button>
        </DialogContent>
      </Dialog>
    </section>

    <div v-if="targetOfferId" class="affiliate-state">
      <LocaleLink :to="`/offers/${market}`">{{ collectionCopy.all }}</LocaleLink>
      <p v-if="targetLoading && !targetOffer" role="status">{{ t('affiliateMarketplace.loading') }}</p>
      <p v-else-if="!targetOffer" role="status">{{ t('common.notFound') }}</p>
    </div>
    <p v-else-if="!viewingPersonal && loading && !hasSnapshot" class="affiliate-state" role="status">{{ t('affiliateMarketplace.loading') }}</p>
    <p v-else-if="!viewingPersonal && error" class="affiliate-state affiliate-state--error" role="alert">{{ error }}</p>
    <template v-if="targetOfferId ? !!targetOffer : viewingPersonal || !loading || hasSnapshot">
    <div v-if="!targetOfferId && (viewingPersonal || !error || hasSnapshot)" class="affiliate-results-heading"><h2 id="affiliate-results" ref="resultsHeading" tabindex="-1">{{ t('affiliateMarketplace.details') }}</h2><span role="status">{{ t('affiliateMarketplace.filters.results') }}: {{ numberFormat.format(visibleOffers.length) }}</span></div>
    <div v-if="pagedOffers.length" class="affiliate-grid" :data-affiliate-detail="targetOfferId || undefined">
      <article v-for="offer in pagedOffers" :key="offer.id" class="affiliate-card">
        <div v-if="offer.is_sample" class="affiliate-sample-art" :data-category="categoryKey(offer.category)" aria-hidden="true">
          <component :is="sampleIcons[categoryKey(offer.category) ?? ''] ?? PackageSearch" :size="64" :stroke-width="1.4" />
        </div>
        <img v-else-if="imageUrl(offer)" class="affiliate-card__image" :src="imageUrl(offer)" :alt="offer.title" loading="lazy" />
        <div class="affiliate-card__top"><span class="affiliate-category-pill">{{ localizedCategory(offer.category) }}</span><span v-if="offer.region" class="affiliate-region">{{ offer.region }}</span></div>
        <h2 v-if="targetOfferId" ref="targetHeading" tabindex="-1">{{ offer.title }}</h2>
        <h2 v-else>{{ offer.title }}</h2>
        <span v-if="offer.is_sample" class="affiliate-sample-label">{{ labels.sample }}</span>
        <p v-if="offer.brand || offer.merchant" class="affiliate-meta">{{ [offer.brand, offer.merchant].filter(Boolean).join(' · ') }}</p>
        <p v-if="offer.provider_name" class="affiliate-meta"><strong>{{ t('affiliateMarketplace.provider') }}:</strong> {{ offer.provider_name }}</p>
        <p v-if="offer.description" class="affiliate-description">{{ offer.description }}</p>
        <dl class="affiliate-facts">
          <div v-if="formattedPrice(offer)"><dt>{{ t(offer.is_sample ? 'affiliateMarketplace.comparison.price' : 'affiliateMarketplace.price') }}</dt><dd>{{ formattedPrice(offer) }}<small v-if="!offer.is_sample">{{ t('affiliateMarketplace.priceDisclaimer') }}</small></dd></div>
          <div v-if="availabilityLabel(offer.availability)"><dt>{{ t('affiliateMarketplace.comparison.availability') }}</dt><dd>{{ availabilityLabel(offer.availability) }}</dd></div>
          <div v-if="offer.platforms?.length"><dt>{{ t('affiliateMarketplace.comparison.platforms') }}</dt><dd>{{ offer.platforms.join(' · ') }}</dd></div>
          <div v-if="offer.features?.length"><dt>{{ t('affiliateMarketplace.comparison.features') }}</dt><dd>{{ offer.features.join(' · ') }}</dd></div>
          <div v-for="(value, key) in offer.specifications" :key="key"><dt>{{ key }}</dt><dd>{{ value }}</dd></div>
          <div v-if="offer.subscription_period"><dt>{{ t('affiliateMarketplace.period') }}</dt><dd>{{ offer.subscription_period }}</dd></div>
          <div v-if="offer.renewal_terms"><dt>{{ t('affiliateMarketplace.renewal') }}</dt><dd>{{ offer.renewal_terms }}</dd></div>
          <div v-if="offer.cancellation_info"><dt>{{ t('affiliateMarketplace.cancellation') }}</dt><dd>{{ offer.cancellation_info }}</dd></div>
          <div v-if="formattedDate(offer.last_updated)"><dt>{{ t('affiliateMarketplace.updated') }}</dt><dd>{{ formattedDate(offer.last_updated) }}</dd></div>
          <div v-if="offer.source_name"><dt>{{ t('affiliateMarketplace.source') }}</dt><dd>{{ offer.source_name }}</dd></div>
        </dl>
        <template v-if="!offer.is_sample">
          <a v-if="safeExternalUrl(offer.destination_url)" class="affiliate-outbound" :href="safeExternalUrl(offer.destination_url)" target="_blank" rel="nofollow sponsored noopener noreferrer" @click="collectionAction('view', offer)">
            {{ labels.view }} <ExternalLink :size="16" aria-hidden="true" />
          </a>
          <span v-else class="affiliate-link-pending" role="status">{{ t('affiliateMarketplace.destinationUnavailable') }}</span>
        </template>
        <template v-if="isCollectableAffiliateOffer(offer, market)">
          <div v-if="customer && collectionReady" class="affiliate-collection-actions">
            <Button type="button" :variant="isFavorite(offer) ? 'default' : 'outline'" :aria-label="`${collectionCopy.favorite} · ${offer.title}`" :aria-pressed="isFavorite(offer)" :aria-disabled="collectionBusy || collectionFailed" @click="toggleFavorite(offer, $event)">{{ collectionCopy.favorite }}</Button>
            <Button v-if="isFavorite(offer)" type="button" :variant="isAlerted(offer) ? 'default' : 'outline'" :aria-label="`${collectionCopy.alerts} · ${offer.title}`" :aria-pressed="isAlerted(offer)" :aria-disabled="collectionBusy || collectionFailed" @click="collectionAction(isAlerted(offer) ? 'unsubscribe' : 'subscribe', offer)">{{ collectionCopy.alerts }}</Button>
          </div>
          <details v-if="customer || relatedOffers(offer).length" class="affiliate-related" :open="expanded.has(offer.id)">
            <summary :aria-label="`${collectionCopy.related} · ${offer.title}`" @click.prevent="toggleRelated(offer)">{{ collectionCopy.related }}</summary>
            <template v-if="expanded.has(offer.id)">
              <ul v-if="relatedOffers(offer).length">
                <li v-for="related in relatedOffers(offer)" :key="related.id">
                  <a v-if="safeExternalUrl(related.destination_url)" :href="safeExternalUrl(related.destination_url)" target="_blank" rel="nofollow sponsored noopener noreferrer" @click="collectionAction('view', related)">{{ related.title }} <ExternalLink :size="14" aria-hidden="true" /></a>
                  <span v-else>{{ related.title }}</span>
                  <small v-if="formattedPrice(related)">{{ formattedPrice(related) }}</small>
                </li>
              </ul>
              <p v-else>{{ collectionCopy.noRelated }}</p>
            </template>
          </details>
        </template>
        <Button v-if="!targetOfferId" type="button" variant="outline" :aria-pressed="browse.selectedIds.includes(offer.id)" @click="toggleCompare(offer.id)">{{ t(browse.selectedIds.includes(offer.id) ? 'affiliateMarketplace.comparison.remove' : 'affiliateMarketplace.comparison.add') }}</Button>
        <Button v-if="targetOfferId && market === 'gear' && !storeOffersOnly" class="affiliate-store-offers-link" type="button" @click="openStoreOffers(offer.id)">
          {{ locale === 'th' ? 'ดูข้อเสนอจากร้านค้า' : 'View store offers' }}
        </Button>
      </article>
    </div>
    <section v-else-if="viewingPersonal || !error" class="affiliate-empty" role="status">
      <PackageSearch :size="36" aria-hidden="true" />
      <h2 v-if="collectionView !== 'all' && !collectionOffers.length">{{ collectionView === 'favorites' ? collectionCopy.noFavorites : collectionCopy.noRecent }}</h2>
      <div v-else><h2>{{ collectionOffers.length ? t('affiliateMarketplace.noMatches') : t('affiliateMarketplace.emptyTitle') }}</h2><p>{{ collectionOffers.length ? t('affiliateMarketplace.noMatches') : t('affiliateMarketplace.empty') }}</p></div>
    </section>
    <nav v-if="!targetOfferId && pageCount > 1" class="affiliate-pagination" :aria-label="t('common.gameAccountPagination')">
      <Button type="button" variant="outline" :disabled="browse.page <= 1" @click="changePage(browse.page - 1)">{{ t('common.gameAccountPreviousPage') }}</Button>
      <span role="status"><bdi>{{ numberFormat.format(browse.page) }} / {{ numberFormat.format(pageCount) }}</bdi></span>
      <Button type="button" variant="outline" :disabled="browse.page >= pageCount" @click="changePage(browse.page + 1)">{{ t('common.gameAccountNextPage') }}</Button>
    </nav>
    </template>
    </template>
    <header v-else class="affiliate-results-heading"><h1>{{ t('affiliateMarketplace.comparison.heading') }}</h1>
      <LocaleLink :to="{ path: '/offers/' + market, query: {} }">{{ t('common.back') }}</LocaleLink></header>
    <fieldset v-if="comparisonOnly" class="affiliate-comparison">
      <legend>{{ t('affiliateMarketplace.comparison.offer') }}</legend>
      <p v-if="loading" role="status">{{ t('affiliateMarketplace.loading') }}</p>
      <p v-if="error" role="alert">{{ error }} <button @click="load">{{ t('ui.retry') }}</button></p>
      <label v-for="offer in collectionOffers" :key="offer.id" class="affiliate-check">
        <input type="checkbox" :checked="browse.selectedIds.includes(offer.id)"
          :disabled="browse.selectedIds.length >= 4 && !browse.selectedIds.includes(offer.id)" @change="toggleCompare(offer.id)">
        {{ offer.title }}
      </label>
      <p v-if="!loading && !collectionOffers.length">{{ t('ui.noResults') }}</p>
    </fieldset>
    <section v-if="!targetOfferId && (collectionOffers.length || comparisonOnly)" class="affiliate-comparison" aria-labelledby="affiliate-comparison-heading">
      <div class="affiliate-results-heading"><h2 id="affiliate-comparison-heading">{{ t('affiliateMarketplace.comparison.heading') }}</h2><span>{{ t('affiliateMarketplace.comparison.selectedCount', { count: comparison.offers.length }) }}</span></div>
      <LocaleLink v-if="!comparisonOnly" :to="{ path: '/offers/' + market, query: { compare: '1' } }">{{ t('affiliateMarketplace.comparison.heading') }}</LocaleLink>
      <p v-if="comparison.offers.length < 2" role="status">{{ t('affiliateMarketplace.comparison.empty') }}</p>
      <p v-if="browse.selectedIds.length >= 4" role="status">{{ t('affiliateMarketplace.comparison.limit', { count: 4 }) }}</p>
      <div v-if="comparison.offers.length" class="affiliate-table-wrap" tabindex="0" role="region" aria-labelledby="affiliate-comparison-heading">
        <table class="affiliate-comparison-table">
          <caption>{{ t('affiliateMarketplace.comparison.heading') }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ t('affiliateMarketplace.comparison.offer') }}</th>
              <th v-for="offer in comparison.offers" :key="offer.id" scope="col">
                {{ offer.title }}
                <span v-if="offer.is_sample" class="affiliate-sample-label">{{ labels.sample }}</span>
                <Button type="button" variant="outline" :aria-label="`${t('affiliateMarketplace.comparison.remove')} ${offer.title}`" @click="toggleCompare(offer.id)">
                  {{ t('affiliateMarketplace.comparison.remove') }}
                </Button>
              </th>
            </tr>
          </thead>
          <tbody><tr v-for="row in comparisonRows" :key="row.key"><th scope="row">{{ row.label }}</th><td v-for="(value, index) in row.values" :key="comparison.offers[index]?.id ?? index">{{ value ?? '—' }}</td></tr></tbody>
        </table>
      </div>
      <Button v-if="browse.selectedIds.length" type="button" variant="outline" @click="clearComparison">{{ t('affiliateMarketplace.comparison.clear') }}</Button>
    </section>
    <section v-if="!comparisonOnly && !targetOfferId && !viewingPersonal && (!loading || hasSnapshot) && (!error || hasSnapshot)" class="affiliate-faq" aria-labelledby="affiliate-faq-title">
      <h2 id="affiliate-faq-title">{{ t('affiliateMarketplace.faq.heading') }}</h2>
      <div v-for="item in ['price', market]" :key="item" class="affiliate-faq__entry">
        <h3>{{ t(`affiliateMarketplace.faq.${item}.question`) }}</h3>
        <p>{{ t(`affiliateMarketplace.faq.${item}.answer`) }}</p>
        <a v-if="item === 'price'" href="#affiliate-disclosure">{{ t('affiliateMarketplace.disclosureTitle') }}</a>
        <a v-else href="#affiliate-results">{{ t('affiliateMarketplace.details') }}</a>
      </div>
    </section>
    </component>
    <section v-else class="affiliate-store-offers" aria-labelledby="affiliate-store-offers-title">
      <header class="affiliate-store-offers__heading">
        <PackageSearch :size="24" aria-hidden="true" />
        <div><h1 id="affiliate-store-offers-title">{{ locale === 'th' ? 'เปรียบเทียบข้อเสนอจากร้านค้า' : 'Store Offers' }}</h1><p>Store Offers</p></div>
      </header>
      <p v-if="targetLoading && !targetOffer" class="affiliate-state" role="status">{{ t('affiliateMarketplace.loading') }}</p>
      <p v-else-if="!targetOffer" class="affiliate-state" role="alert">{{ t('common.notFound') }}</p>
      <article v-else class="affiliate-store-offer">
        <h2>{{ locale === 'th' ? 'ข้อเสนอ' : 'Offer' }} {{ targetOffer.title }}</h2>
        <dl><div><dt>{{ t('affiliateMarketplace.price') }}</dt><dd>{{ formattedPrice(targetOffer) || '—' }}</dd></div>
          <div><dt>{{ locale === 'th' ? 'ร้านค้า' : 'Store' }}</dt><dd>{{ targetOffer.merchant || (locale === 'th' ? 'ยังไม่กำหนด' : 'Not specified') }}</dd></div></dl>
        <p class="affiliate-store-offer__notice" role="status">{{ t('affiliateMarketplace.destinationUnavailable') }}</p>
        <LocaleLink class="affiliate-store-offer__back" :to="`/offers/${market}`">{{ locale === 'th' ? 'กลับรายการ' : 'Back to offers' }}</LocaleLink>
      </article>
    </section>
  </section>
</template>

<style scoped>
.affiliate-market { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); }
.affiliate-store-offers-link { display: inline-flex; min-block-size: var(--touch-control); align-items: center; justify-content: center; padding: .45rem .7rem; border-radius: var(--radius-control); color: #fff; background: var(--link); font-weight: 700; }
.affiliate-store-offers { display: grid; gap: .75rem; }
.affiliate-store-offers__heading { display: flex; align-items: center; gap: .75rem; padding: .8rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: linear-gradient(120deg, color-mix(in srgb, var(--link) 8%, var(--surface-raised)), var(--surface-raised)); }
.affiliate-store-offers__heading > svg { flex: none; color: var(--link); }
.affiliate-store-offers__heading h1,.affiliate-store-offers__heading p,.affiliate-store-offer h2 { margin: 0; }
.affiliate-store-offers__heading h1 { font-size: clamp(1.15rem, 2.5vw, 1.65rem); }
.affiliate-store-offers__heading p { margin-top: .15rem; color: var(--secondary); font-size: .82rem; }
.affiliate-store-offer { display: grid; gap: .5rem; padding: .8rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); }
.affiliate-store-offer h2 { font-size: 1.2rem; }
.affiliate-store-offer dl { display: grid; gap: .4rem; margin: 0; }
.affiliate-store-offer dl div { display: flex; justify-content: space-between; gap: 1rem; padding-block: .45rem; border-bottom: 1px solid var(--border); }
.affiliate-store-offer dt { color: var(--secondary); }
.affiliate-store-offer dd { margin: 0; font-weight: 700; text-align: end; }
.affiliate-store-offer__notice { margin: 0; padding: .55rem .7rem; border-inline-start: 3px solid var(--link); border-radius: .35rem; color: var(--secondary); background: color-mix(in srgb, var(--link) 9%, var(--surface-raised)); }
.affiliate-store-offer__back { justify-self: start; padding: .5rem .7rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--ink); font-weight: 650; }
.affiliate-directory:not(details), .affiliate-directory[open] { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); }
.affiliate-directory > summary { cursor: pointer; padding: .8rem 1rem; font-weight: 700; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface-raised); }
.affiliate-directory > summary:focus-visible { outline: 2px solid var(--electric); outline-offset: 2px; }
.affiliate-hero { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; padding: clamp(1.5rem, 4vw, 3.25rem); border: 1px solid color-mix(in srgb, var(--electric, #2563eb) 30%, transparent); border-radius: 1.35rem; color: #f6f9ff; background: radial-gradient(ellipse at 84% 12%, #22d3ee40, transparent 39%), radial-gradient(ellipse at 8% 100%, #7c3aed52, transparent 42%), linear-gradient(125deg, #102646, #142c50 58%, #111b35); box-shadow: 0 1rem 3rem #1224401b; }
.affiliate-hero__copy { max-width: 48rem; }
.affiliate-eyebrow { margin: 0 0 .6rem; color: #a5d9ff; font-size: .75rem; font-weight: 800; letter-spacing: .14em; }
.affiliate-hero :is(h1, h2) { margin: 0; font-size: clamp(2rem, 4.5vw, 3.5rem); line-height: 1.1; }
.affiliate-intro { max-width: 46rem; margin: .85rem 0 0; color: #d8e7fa; font-size: 1.05rem; line-height: 1.65; }
.affiliate-hero__mark { display: grid; width: 6rem; height: 6rem; flex: 0 0 auto; place-items: center; border: 1px solid #8ddfff65; border-radius: 1.5rem; color: #8ce5ff; background: #ffffff0d; }
.affiliate-disclosure { display: flex; align-items: flex-start; gap: .75rem; padding: 1rem 1.15rem; border: 1px solid color-mix(in srgb, var(--electric, #2563eb) 25%, var(--border, #dce5f2)); border-radius: 1rem; color: var(--ink); background: color-mix(in srgb, var(--electric, #2563eb) 6%, var(--surface-raised, #fff)); }
.affiliate-disclosure > svg { flex: 0 0 auto; margin-top: .1rem; color: var(--electric-strong, #2563eb); }
.affiliate-disclosure strong { display: block; }
.affiliate-disclosure p { margin: .2rem 0 0; color: var(--secondary); line-height: 1.5; }
.affiliate-faq { display: grid; gap: 1rem; padding: var(--space-panel); border: 1px solid var(--border); border-radius: 1rem; background: var(--surface-raised); }
.affiliate-faq h2,.affiliate-faq h3,.affiliate-faq p { margin: 0; }
.affiliate-faq h2 { font-size: 1.2rem; }
.affiliate-faq h3 { font-size: 1rem; }
.affiliate-faq__entry { display: grid; justify-items: start; gap: .35rem; }
.affiliate-faq p { color: var(--secondary); line-height: 1.6; }
.affiliate-faq a { color: var(--link); text-decoration: underline; }
#affiliate-disclosure { scroll-margin-block-start: 8rem; }
.affiliate-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); align-items: end; gap: .85rem; padding: 1rem; border: 1px solid var(--border, #dce5f2); border-radius: 1rem; background: var(--surface-raised, #fff); }
.affiliate-category,.affiliate-category select,.affiliate-category input,.affiliate-comparison,.affiliate-table-wrap { min-width: 0; }
.affiliate-card,.affiliate-comparison-table { overflow-wrap: anywhere; }
.affiliate-check { display: flex; align-items: center; gap: .55rem; min-height: 2.75rem; color: var(--ink); font-size: .88rem; }
.affiliate-check input { flex: none; inline-size: 1.125rem; block-size: 1.125rem; accent-color: var(--primary); }
.affiliate-currency-hint { grid-column: 1 / -1; margin: 0; color: var(--secondary); font-size: .82rem; }
.affiliate-clear { min-height: 2.75rem; }
.affiliate-browse-reset { block-size: auto; min-block-size: var(--touch-control); white-space: normal; }
.affiliate-filter-toggle { display: none; }
.affiliate-filter-results { display: inline-flex; min-block-size: var(--touch-control); }
.affiliate-filter-panel { display: contents; }
:global(.affiliate-filter-sheet) { max-block-size: 88dvh; overflow-y: auto; overscroll-behavior: contain; background: var(--surface-raised); }
.affiliate-filter-sheet-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: var(--space-grid); }
:global(.affiliate-filter-sheet [data-slot="dialog-close"]) { inset-inline-end: .5rem; inset-inline-start: auto; min-inline-size: var(--touch-control); min-block-size: var(--touch-control); display: grid; place-items: center; }
:global(.affiliate-filter-sheet [data-slot="dialog-header"]) { padding-inline-end: var(--touch-control); }
.affiliate-search { display: flex; align-items: center; gap: .55rem; min-inline-size: 0; min-block-size: var(--touch-control); padding-inline: .7rem; border: 1px solid var(--border, #dce5f2); border-radius: var(--radius-control); color: var(--secondary); background: var(--surface, #fff); }
.affiliate-search > svg { flex: none; }
.affiliate-search input { align-self: stretch; flex: 1; min-inline-size: 0; padding: 0; border: 0; outline: 0; color: var(--ink); background: transparent; }
.affiliate-search input::placeholder { color: var(--secondary); opacity: 1; }
.affiliate-search:focus-within,.affiliate-filter-toggle:focus-visible { outline: 2px solid var(--electric-strong, #2563eb); outline-offset: 2px; }
.affiliate-category { display: grid; gap: .35rem; color: var(--secondary); font-size: .85rem; font-weight: 700; }
.affiliate-category :is(select, input) { inline-size: 100%; min-block-size: var(--touch-control); padding: .45rem .7rem; border: 1px solid var(--border, #dce5f2); border-radius: .75rem; color: var(--ink); background: var(--surface, #fff); }
.affiliate-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1rem; }
.affiliate-card { display: flex; width: min(100%, 44rem); min-width: 0; flex-direction: column; gap: .75rem; padding: 1.15rem; border: 1px solid var(--border, #dce5f2); border-radius: 1rem; background: var(--surface-raised, #fff); box-shadow: var(--shadow-card, 0 .6rem 1.7rem #17304e0b); }
.affiliate-card > :last-child { margin-block-start: auto; }
.affiliate-card__top { display: flex; align-items: center; justify-content: space-between; gap: .6rem; }
.affiliate-card__image { display: block; width: 100%; max-height: 13rem; aspect-ratio: 16 / 9; object-fit: contain; border-radius: .7rem; background: var(--surface-sunken, #f1f5fa); }
.affiliate-sample-art {
  --art-accent: #78e6ff;
  --art-tone: #1b4a83;
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  max-height: 13rem;
  border: 1px solid #91adfc40;
  border-radius: .7rem;
  color: var(--art-accent);
  background:
    radial-gradient(ellipse at 50% 90%, var(--art-tone), transparent 74%),
    repeating-linear-gradient(90deg, #80a9ff16 0 1px, transparent 1px 1.5rem),
    repeating-linear-gradient(0deg, #80a9ff16 0 1px, transparent 1px 1.5rem),
    linear-gradient(145deg, #12264e 5%, #080f25 68%);
}
.affiliate-sample-art:is([data-category="gear_keyboard"], [data-category="gear_chair"], [data-category="membership_design"], [data-category="membership_gaming"]) { --art-accent: #d7b5ff; --art-tone: #4f2b8b; }
.affiliate-sample-art:is([data-category="gear_headset"], [data-category="gear_streaming"], [data-category="membership_cloud"], [data-category="membership_productivity"]) { --art-accent: #96fae3; --art-tone: #13546a; }
.affiliate-sample-art:is([data-category="gear_controller"], [data-category="gear_accessories"], [data-category="membership_streaming"], [data-category="membership_video"]) { --art-accent: #ffb7d1; --art-tone: #603366; }
.affiliate-sample-art::before,.affiliate-sample-art::after {
  position: absolute;
  width: 74%;
  height: 55%;
  border: 1px solid color-mix(in srgb, var(--art-accent) 38%, transparent);
  border-radius: 50%;
  transform: rotate(-13deg);
  content: '';
}
.affiliate-sample-art::after { width: 64%; height: 68%; border-style: dashed; transform: rotate(13deg); }
.affiliate-sample-art :deep(svg) {
  z-index: 1;
  box-sizing: content-box;
  width: clamp(2rem, 6vw, 3.75rem);
  height: auto;
  padding: .8rem;
  border: 1px solid color-mix(in srgb, var(--art-accent) 40%, transparent);
  border-radius: .95rem;
  background: linear-gradient(145deg, var(--art-tone), #0e1931);
  box-shadow: 0 .75rem 1.5rem #070c25a0, inset 0 1px 0 #e8f5ff40;
}
.affiliate-sample-label {
  align-self: flex-start;
  width: fit-content;
  max-width: 100%;
  padding: .28rem .55rem;
  border: 1px solid #476398;
  border-radius: .45rem;
  color: #ebf3ff;
  background: #17294c;
  font-size: .76rem;
  font-weight: 700;
  line-height: 1.4;
}
.affiliate-card:has(.affiliate-sample-art) > button { margin-top: auto; min-height: 2.75rem; height: auto; white-space: normal; }
.affiliate-category-pill { padding: .3rem .6rem; border: 1px solid #5c8dff38; border-radius: 999px; color: var(--electric-strong, #2563eb); background: #2563eb0c; font-size: .76rem; font-weight: 750; }
.affiliate-region,.affiliate-meta { color: var(--secondary); font-size: .82rem; }
.affiliate-card h2 { margin: 0; font-size: 1.15rem; line-height: 1.4; }
.affiliate-meta,.affiliate-description { margin: 0; line-height: 1.55; }
.affiliate-description { color: var(--secondary); }
.affiliate-facts { display: grid; gap: .6rem; margin: 0; }
.affiliate-facts > div { display: grid; grid-template-columns: minmax(6.5rem, .55fr) minmax(0, 1fr); gap: .5rem; padding-top: .55rem; border-top: 1px solid var(--border, #dce5f2); }
.affiliate-facts dt { color: var(--secondary); font-size: .78rem; }
.affiliate-facts dd { min-width: 0; margin: 0; overflow-wrap: anywhere; font-weight: 650; }
.affiliate-facts dd small { display: block; margin-top: .2rem; color: var(--secondary); font-size: .72rem; font-weight: 400; }
.affiliate-outbound { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.8rem; margin-top: auto; padding: .55rem .8rem; border: 1px solid #2468e8; border-radius: .75rem; color: #fff; background: linear-gradient(115deg, #2563eb, #1689db); font-weight: 750; text-decoration: none; }
.affiliate-outbound:hover { filter: brightness(1.06); }
.affiliate-outbound:focus-visible { outline: 3px solid #22d3ee; outline-offset: 3px; }
.affiliate-link-pending { margin-top: auto; color: var(--secondary); font-size: .8rem; }
.affiliate-collection { display: grid; gap: .65rem; padding: 1rem; border: 1px solid var(--border, #dce5f2); border-radius: 1rem; background: var(--surface-raised, #fff); }
.affiliate-collection-actions { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
.affiliate-collection-actions > button { max-inline-size: 100%; min-block-size: var(--touch-control); height: auto; white-space: normal; overflow-wrap: anywhere; }
.affiliate-collection-actions > button[aria-disabled="true"] { opacity: .65; cursor: default; }
.affiliate-collection p { margin: 0; color: var(--secondary); }
.affiliate-collection p[role="alert"] { color: var(--danger); }
.affiliate-related { border-block-start: 1px solid var(--border, #dce5f2); }
.affiliate-related summary { align-content: center; min-block-size: var(--touch-control); cursor: pointer; font-weight: 650; }
.affiliate-related summary:focus-visible { outline: 2px solid var(--electric, #2563eb); outline-offset: 2px; }
.affiliate-related ul { display: grid; gap: .5rem; margin: 0; padding-inline-start: 1.2rem; list-style: disc; }
.affiliate-related li small { display: block; color: var(--secondary); }
.affiliate-related :is(a, small, span, p) { overflow-wrap: anywhere; }
.affiliate-related a svg { display: inline-block; }
.affiliate-collection a, .affiliate-related a { text-decoration: underline; }
.affiliate-empty,.affiliate-state { display: flex; min-height: 10rem; align-items: center; justify-content: center; gap: 1rem; padding: 1.5rem; border: 1px dashed var(--border, #dce5f2); border-radius: 1rem; color: var(--secondary); text-align: start; background: var(--surface-raised, #fff); }
.affiliate-empty > svg { flex: 0 0 auto; color: var(--electric-strong, #2563eb); }
.affiliate-empty h2 { margin: 0 0 .4rem; color: var(--ink); font-size: 1.12rem; }
.affiliate-empty p { max-width: 48rem; margin: 0; line-height: 1.6; }
.affiliate-state { min-height: 6rem; }
.affiliate-state--error { color: var(--danger); }
.affiliate-results-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.affiliate-results-heading h2 { margin: 0; font-size: 1.2rem; }
.affiliate-results-heading h2[tabindex] { scroll-margin-block: 8rem 6.5rem; }
.affiliate-results-heading h2:focus-visible,.affiliate-table-wrap:focus-visible { outline: 2px solid var(--electric, #2563eb); outline-offset: 3px; }
.affiliate-results-heading > span { color: var(--secondary); font-size: .85rem; }
.affiliate-pagination {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  justify-self: center;
  align-items: center;
  width: min(100%, 28rem);
  gap: clamp(.45rem, 2vw, 1rem);
}
.affiliate-pagination > button { min-height: 2.75rem; height: auto; padding: .5rem; white-space: normal; overflow-wrap: anywhere; }
.affiliate-pagination > span { color: var(--secondary); font-weight: 700; }
.affiliate-comparison { display: grid; gap: .85rem; padding: 1rem; border: 1px solid var(--border, #dce5f2); border-radius: 1rem; background: var(--surface-raised, #fff); }
.affiliate-table-wrap { max-width: 100%; overflow-x: auto; border: 1px solid var(--border, #dce5f2); border-radius: .8rem; }
.affiliate-comparison-table { width: 100%; min-width: 36rem; border-collapse: collapse; text-align: start; }
.affiliate-comparison-table caption { padding: .75rem; color: var(--secondary); text-align: start; }
.affiliate-comparison-table th,.affiliate-comparison-table td { padding: .7rem .8rem; border-top: 1px solid var(--border, #dce5f2); vertical-align: top; }
.affiliate-comparison-table thead th { border-top: 0; background: var(--surface-sunken, #f1f5fa); }
.affiliate-comparison-table .affiliate-sample-label { display: block; margin-block-start: .35rem; }
.affiliate-comparison-table tbody th { width: 11rem; color: var(--secondary); font-weight: 650; }
@media (max-width: 600px) {
  .affiliate-comparison-table { min-width: 0; }
  .affiliate-comparison-table :is(th, td) { min-inline-size: 9.5rem; padding: .45rem .5rem; }
  .affiliate-comparison-table tr > :first-child {
    position: sticky; inset-inline-start: 0; z-index: 1; min-inline-size: 6rem;
    width: 6rem; background: var(--surface-sunken);
  }
  .affiliate-hero { align-items: flex-start; }
  .affiliate-hero__mark { width: 3.5rem; height: 3.5rem; border-radius: 1rem; }
  .affiliate-hero__mark :deep(svg) { width: 30px; }
  .affiliate-grid { grid-template-columns: minmax(0, 1fr); }
  .affiliate-empty { align-items: flex-start; }
  .affiliate-results-heading { align-items: flex-start; flex-direction: column; }
  .affiliate-collection { gap: .45rem; padding: .75rem; }
  .affiliate-collection > p { font-size: .9rem; }
}
@media (max-width: 50rem) {
  .affiliate-market { padding-block-end: calc(var(--mobile-bar-clearance, 5.25rem) + 1rem); }
  .affiliate-market :focus-visible { scroll-margin-block-end: calc(var(--mobile-bar-clearance, 5.25rem) + 1rem); }
  .affiliate-controls {
    grid-template-columns: minmax(0, 1fr) fit-content(48%);
    align-items: stretch;
    gap: .5rem;
    padding: .625rem;
  }
  .affiliate-filter-toggle {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: .45rem;
    min-inline-size: 0;
    min-block-size: var(--touch-control);
    padding: .35rem .65rem;
    border: 1px solid var(--border, #dce5f2);
    border-radius: var(--radius-control);
    color: var(--link, #1d4ed8);
    background: var(--soft);
    font-size: .85rem;
    font-weight: 700;
    line-height: 1.35;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .affiliate-filter-toggle.has-filters { border-color: currentColor; }
  .affiliate-filter-toggle small { display: block; color: var(--secondary); }
  .affiliate-filter-panel { display: none; }
  :global(.affiliate-filter-sheet) {
    position: fixed !important;
    inset: auto 0 0 !important;
    inline-size: 100% !important;
    max-inline-size: none !important;
    --tw-translate-x: 0 !important;
    --tw-translate-y: 0 !important;
    translate: none !important;
    transform: none !important;
    max-block-size: min(88dvh, calc(100dvh - env(safe-area-inset-top)));
    grid-template-rows: auto minmax(0, 1fr) auto;
    overflow: hidden;
    border-radius: var(--radius-card) var(--radius-card) 0 0;
    padding: var(--space-panel);
    padding-block-end: calc(var(--space-panel) + env(safe-area-inset-bottom));
  }
  .affiliate-filter-sheet-fields {
    align-content: start;
    min-block-size: 0;
    padding: .25rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding: .25rem;
  }
}
</style>
