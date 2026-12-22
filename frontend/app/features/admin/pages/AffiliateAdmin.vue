<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSession } from '../../../stores/session'
import { api } from '../../../adapters/http/api'
import AffiliateSources from '../components/AffiliateSources.vue'
import { localeCode } from '../../../i18n'
import { affiliatePriceLocales } from '../../../i18n/affiliate-price'

type OfferType = 'gear' | 'membership'
type Availability = 'available' | 'limited' | 'unavailable' | 'unknown'
const reviewStates = ['pending', 'approved', 'rejected', 'superseded'] as const
type ReviewState = typeof reviewStates[number]
const policyLabels = { allowed: 'linkAllowed', blocked: 'linkBlocked', unchecked: 'linkUnchecked' } as const
const stateLabels = { draft: 'stateDraft', published: 'statePublished', archived: 'stateArchived' } as const
const statGroups = [
  { title: 'type', labels: { gear: 'gear', membership: 'membership' } },
  { title: 'status', labels: stateLabels },
  { title: 'linkPolicy', labels: policyLabels },
] as const
type Policy = keyof typeof policyLabels
interface Offer {
  id: number
  type: OfferType
  provider_name: string
  provider_product_id: string
  title: string
  category: string
  brand: string | null
  merchant: string
  description: string
  price_minor: number | null
  currency: string | null
  original_price_minor: number | null
  discount_percent: number | null
  availability: Availability
  availability_checked_at: string | null
  region: string
  platforms: string[]
  specifications: Record<string, string>
  features: string[]
  subscription_period: string | null
  renewal_terms: string | null
  cancellation_info: string | null
  source_name: string
  source_url: string
  last_updated: string
  destination_url: string
  source_allowed?: boolean
  destination_allowed?: boolean
  image_url: string | null
  image_rights_note: string | null
  image_rights_source_url: string | null
  image_rights_checked_at: string | null
  image_rights_expires_at: string | null
  state: keyof typeof stateLabels
}
interface ReviewSummary { id: number; offer_id: number; title: string; submitted_at: string; state: string }
interface ReviewDetails {
  draft: Offer
  state: string
  can_decide: boolean
  changed: boolean
  proposed_price_minor?: number
  previous_price_minor?: number
}

function blankOffer(): Offer {
  return {
    id: 0, type: 'gear', provider_name: '', provider_product_id: '', title: '', category: '', brand: null, merchant: '', description: '',
    price_minor: null, currency: null, original_price_minor: null, discount_percent: null, availability: 'unknown',
    availability_checked_at: null, region: '', platforms: [], specifications: {}, features: [], subscription_period: null,
    renewal_terms: null, cancellation_info: null, source_name: '', source_url: '', last_updated: '', destination_url: '',
    image_url: null, image_rights_note: null, image_rights_source_url: null, image_rights_checked_at: null,
    image_rights_expires_at: null, state: 'draft',
  }
}

const { t, locale } = useI18n()
const session = useSession()
const permissions = computed(() => session.account?.permissions ?? [])
const canCatalog = computed(() => permissions.value.includes('catalog'))
const canPublish = computed(() => permissions.value.includes('publish'))
const offers = ref<Offer[]>([])
const catalogLoaded = ref(false)
let catalogRequest = 0
const reviews = ref<ReviewSummary[]>([])
const reviewState = ref<ReviewState>('pending')
const selectedReview = ref<ReviewDetails>()
const selectedReviewId = ref<number>()
const editingId = ref<number>()
const editingPriceId = ref<number>()
const newPrice = ref<number | ''>('')
const maxPriceMinor = 10 ** 12
const form = reactive(blankOffer())
const platformsText = ref('')
const featuresText = ref('')
const specificationsText = ref('')
const rejectionReason = ref('')
const busy = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const reviewError = ref('')

const copyKeys = [
  'title', 'subtitle', 'access', 'offers', 'queue', 'newOffer', 'edit', 'type', 'gear', 'membership', 'provider', 'providerId',
  'name', 'category', 'brand', 'merchant', 'description', 'price', 'currency', 'original', 'discount', 'availability', 'available',
  'limited', 'unavailable', 'unknown', 'availabilityChecked', 'region', 'platforms', 'specs', 'features', 'period', 'renewal',
  'cancellation', 'sourceName', 'sourceUrl', 'lastUpdated', 'destination', 'image', 'rightsNote', 'rightsUrl', 'rightsChecked',
  'rightsExpires', 'save', 'create', 'submit', 'archive', 'status', 'stateDraft', 'statePublished', 'stateArchived', 'noOffers',
  'noReviews', 'review', 'approve', 'reject', 'reason', 'selfBlock', 'changed', 'refresh', 'required', 'priceCurrencyRequired',
  'availabilityTimeRequired', 'imageRightsRequired', 'saved', 'submitted', 'decided', 'archived', 'imageRightsHelp', 'sourceEvidence', 'cancel',
  'linkPolicy', 'linkAllowed', 'linkBlocked', 'linkUnchecked', 'linkScope',
] as const
type CopyKey = typeof copyKeys[number]
const copy = computed(() => Object.fromEntries(copyKeys.map(key => [key, t(`affiliateAdmin.${key}`)])) as Record<CopyKey, string>)
const priceCopy = computed(() => affiliatePriceLocales[localeCode(locale.value)] ?? affiliatePriceLocales.th)
const priceNumbers = computed(() => new Intl.NumberFormat(locale.value))

function displayPrice(price: number | null, currency: string | null) {
  return price === null || !currency ? '—' : `${priceNumbers.value.format(price)} ${currency}`
}

function isPricedPublished(offer: Offer): offer is Offer & { price_minor: number; currency: string } {
  return offer.state === 'published' && Number.isSafeInteger(offer.price_minor) && Boolean(offer.currency)
}

function validNewPrice(price: number | '', current: number | null): price is number {
  return typeof price === 'number' && Number.isSafeInteger(price) && price > 0 && price <= maxPriceMinor && price !== current
}

const priceReview = computed(() => {
  const detail = selectedReview.value
  if (typeof detail?.proposed_price_minor !== 'number' || typeof detail.previous_price_minor !== 'number') return
  return {
    current: detail.draft.price_minor, previous: detail.previous_price_minor, proposed: detail.proposed_price_minor,
    currency: detail.draft.currency,
  }
})

// The staff API checks configured domains. Never probe the partner from this page.
function linkInfo(url: string, allowed?: boolean): { host: string; policy: Policy } {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.port) {
      return { host: parsed.hostname, policy: allowed === true ? 'allowed' : allowed === false ? 'blocked' : 'unchecked' }
    }
  } catch { /* Malformed legacy URLs must not be rendered as links. */ }
  return { host: '—', policy: 'blocked' }
}
function offerLinks(offer: Offer) {
  const source = linkInfo(offer.source_url, offer.source_allowed)
  const destination = linkInfo(offer.destination_url, offer.destination_allowed)
  const policy: Policy = source.policy === 'blocked' || destination.policy === 'blocked' ? 'blocked'
    : source.policy === 'allowed' && destination.policy === 'allowed' ? 'allowed' : 'unchecked'
  return { source, destination, policy }
}
const reviewLinks = computed(() => selectedReview.value && offerLinks(selectedReview.value.draft))
const providers = computed(() => [...new Set(offers.value.map(offer => offer.provider_name))].sort())
const filters = reactive({ search: '', provider: '', state: '', policy: '' })
const pageSize = 10
const offerPage = ref(1)
const catalogRows = computed(() => offers.value.map(offer => ({ offer, ...offerLinks(offer) })))
const filteredRows = computed(() => {
  const search = filters.search.trim().toLowerCase()
  return catalogRows.value.filter(({ offer, source, destination, policy }) =>
    (!filters.provider || offer.provider_name === filters.provider) &&
    (!filters.state || offer.state === filters.state) &&
    (!filters.policy || policy === filters.policy) &&
    (!search || [offer.title, offer.merchant, offer.provider_name, offer.provider_product_id, source.host, destination.host]
      .some(value => value.toLowerCase().includes(search))))
})
const offerStats = computed(() => {
  const counts = { gear: 0, membership: 0, draft: 0, published: 0, archived: 0, allowed: 0, blocked: 0, unchecked: 0 }
  for (const { offer, policy } of filteredRows.value) {
    counts[offer.type]++
    counts[offer.state]++
    counts[policy]++
  }
  return counts
})
const pageCount = computed(() => Math.ceil(filteredRows.value.length / pageSize))
const pageRows = computed(() => filteredRows.value.slice((offerPage.value - 1) * pageSize, offerPage.value * pageSize))
watch(filters, () => { offerPage.value = 1 })
watch(offers, () => {
  if (!providers.value.includes(filters.provider)) filters.provider = ''
  offerPage.value = Math.min(offerPage.value, Math.max(1, pageCount.value))
})
function clearFilters() {
  Object.assign(filters, { search: '', provider: '', state: '', policy: '' })
}

function labelReviewState(state: string) {
  return reviewStates.includes(state as ReviewState) ? t(`adminCenter.status.${state}`) : state
}
function dateToInput(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
function parsePairs(value: string): Record<string, string> {
  return Object.fromEntries(value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const divider = line.indexOf(':')
    return divider <= 0 ? ['', ''] : [line.slice(0, divider).trim(), line.slice(divider + 1).trim()]
  }).filter(([key, val]) => key && val))
}
function lines(value: string) { return value.split(/\r?\n/).map(item => item.trim()).filter(Boolean) }
function toPayload() {
  const numberOrNull = (value: unknown) => value === null || value === undefined || value === '' ? null : Number(value)
  const currentPrice = numberOrNull(form.price_minor)
  const originalPrice = numberOrNull(form.original_price_minor)
  const discount = numberOrNull(form.discount_percent)
  return {
    type: form.type,
    provider_name: form.provider_name.trim(), provider_product_id: form.provider_product_id.trim(),
    title: form.title.trim(), category: form.category.trim(), brand: form.brand?.trim() || null,
    merchant: form.merchant.trim(), description: form.description.trim(),
    price_minor: Number.isSafeInteger(currentPrice) ? currentPrice : null,
    currency: currentPrice === null ? null : (form.currency || '').trim().toUpperCase() || null,
    original_price_minor: originalPrice,
    discount_percent: discount,
    availability: form.availability,
    availability_checked_at: form.availability_checked_at ? new Date(form.availability_checked_at).toISOString() : null,
    region: form.region.trim(), platforms: lines(platformsText.value), specifications: parsePairs(specificationsText.value),
    features: lines(featuresText.value),
    subscription_period: form.type === 'membership' ? (form.subscription_period || '').trim() : null,
    renewal_terms: form.type === 'membership' ? (form.renewal_terms || '').trim() : null,
    cancellation_info: form.type === 'membership' ? (form.cancellation_info || '').trim() : null,
    source_name: form.source_name.trim(), source_url: form.source_url.trim(),
    last_updated: form.last_updated ? new Date(form.last_updated).toISOString() : '',
    destination_url: form.destination_url.trim(), image_url: form.image_url?.trim() || null,
    image_rights_note: form.image_rights_note?.trim() || null, image_rights_source_url: form.image_rights_source_url?.trim() || null,
    image_rights_checked_at: form.image_rights_checked_at ? new Date(form.image_rights_checked_at).toISOString() : null,
    image_rights_expires_at: form.image_rights_expires_at ? new Date(form.image_rights_expires_at).toISOString() : null,
  }
}
function fillForm(offer: Offer) {
  Object.assign(form, blankOffer(), offer)
  platformsText.value = (offer.platforms ?? []).join('\n')
  featuresText.value = (offer.features ?? []).join('\n')
  specificationsText.value = Object.entries(offer.specifications ?? {}).map(([key, value]) => `${key}: ${value}`).join('\n')
  form.availability_checked_at = dateToInput(offer.availability_checked_at)
  form.last_updated = dateToInput(offer.last_updated)
  form.image_rights_checked_at = dateToInput(offer.image_rights_checked_at)
  form.image_rights_expires_at = dateToInput(offer.image_rights_expires_at)
}
function resetForm() {
  Object.assign(form, blankOffer())
  platformsText.value = ''; featuresText.value = ''; specificationsText.value = ''; editingId.value = undefined
}
async function load() {
  busy.value = true; error.value = ''
  editingPriceId.value = undefined; newPrice.value = ''
  selectedReview.value = undefined; selectedReviewId.value = undefined; reviewError.value = ''
  const tasks: Promise<void>[] = []
  catalogLoaded.value = false
  const request = ++catalogRequest
  if (canCatalog.value) tasks.push(api<{ offers: Offer[] }>('affiliate/staff/offers').then(result => {
    // A failed review request can allow a retry before its catalog request settles.
    if (request !== catalogRequest) return
    offers.value = result.offers
    catalogLoaded.value = true
  }))
  if (canPublish.value) tasks.push(api<{ reviews: ReviewSummary[] }>(`affiliate/staff/reviews?state=${reviewState.value}`).then(result => { reviews.value = result.reviews }))
  try { await Promise.all(tasks) } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
function startEdit(offer: Offer) {
  resetForm(); editingId.value = offer.id; fillForm(offer); notice.value = ''; error.value = ''
}
async function saveDraft() {
  saving.value = true; error.value = ''; notice.value = ''
  try {
    const payload = toPayload()
    if (payload.price_minor !== null && !payload.currency) { error.value = copy.value.priceCurrencyRequired; return }
    if (payload.availability !== 'unknown' && !payload.availability_checked_at) { error.value = copy.value.availabilityTimeRequired; return }
    if (payload.image_url && !(payload.image_rights_note && payload.image_rights_source_url && payload.image_rights_checked_at)) {
      error.value = copy.value.imageRightsRequired; return
    }
    if (!payload.provider_name || !payload.provider_product_id || !payload.title || !payload.category || !payload.merchant || !payload.description ||
        !payload.region || !payload.source_name || !payload.source_url || !payload.last_updated || !payload.destination_url ||
        (payload.type === 'membership' && (!payload.subscription_period || !payload.renewal_terms || !payload.cancellation_info))) {
      error.value = copy.value.required; return
    }
    if (editingId.value) await api(`affiliate/staff/offers/${editingId.value}`, { body: payload, csrf: session.account?.csrf })
    else await api('affiliate/staff/offers', { body: payload, csrf: session.account?.csrf })
    notice.value = copy.value.saved; resetForm(); await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
async function submitReview(offer: Offer) {
  if (saving.value || !canCatalog.value || offer.state !== 'draft' || offerLinks(offer).policy === 'blocked') return
  saving.value = true; error.value = ''; notice.value = ''
  try {
    await api(`affiliate/staff/offers/${offer.id}/review`, { body: {}, csrf: session.account?.csrf })
    notice.value = copy.value.submitted; await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
async function togglePriceEditor(id: number) {
  const open = editingPriceId.value !== id
  editingPriceId.value = open ? id : undefined
  newPrice.value = ''; notice.value = ''; error.value = ''
  await nextTick()
  focusSection(open ? `affiliate-price-input-${id}` : `affiliate-price-action-${id}`)
}
async function submitPriceReview(offer: Offer) {
  const proposed = newPrice.value
  if (saving.value || busy.value || !canCatalog.value || editingPriceId.value !== offer.id ||
      !isPricedPublished(offer) || !validNewPrice(proposed, offer.price_minor)) return
  saving.value = true; error.value = ''; notice.value = ''
  try {
    await api<{ id: number; state: 'pending' }>(`affiliate/staff/offers/${offer.id}/price-review`, {
      body: { price_minor: proposed, expected_price_minor: offer.price_minor, currency: offer.currency }, csrf: session.account?.csrf,
    })
    notice.value = priceCopy.value.submitted
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
  if (editingPriceId.value !== offer.id) {
    await nextTick()
    focusSection(`affiliate-price-action-${offer.id}`)
  }
}
async function archiveOffer(offer: Offer) {
  if (!window.confirm(copy.value.archive + ` #${offer.id}?`)) return
  saving.value = true; error.value = ''; notice.value = ''
  try {
    await api(`affiliate/staff/offers/${offer.id}/archive`, { body: {}, csrf: session.account?.csrf })
    notice.value = copy.value.archived; resetForm(); await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
async function openReview(review: ReviewSummary) {
  reviewError.value = ''; selectedReview.value = undefined; selectedReviewId.value = review.id; rejectionReason.value = ''
  try {
    const detail = await api<ReviewDetails>(`affiliate/staff/reviews/${review.id}`)
    if (selectedReviewId.value === review.id) selectedReview.value = detail
  } catch (failure) {
    if (selectedReviewId.value === review.id) reviewError.value = (failure as Error).message
  }
}
async function decide(decision: 'approve' | 'reject') {
  if (saving.value || !canPublish.value || !selectedReview.value?.can_decide || selectedReview.value.changed) return
  if (decision === 'approve' && reviewLinks.value?.policy === 'blocked') return
  if (decision === 'reject' && rejectionReason.value.trim().length < 10) {
    reviewError.value = copy.value.required; return
  }
  saving.value = true; reviewError.value = ''
  try {
    if (!selectedReviewId.value) return
    await api(`affiliate/staff/reviews/${selectedReviewId.value}/decision`, {
      body: { decision, reason: rejectionReason.value.trim() }, csrf: session.account?.csrf,
    })
    selectedReview.value = undefined; await load(); notice.value = copy.value.decided
  } catch (failure) { reviewError.value = (failure as Error).message }
  finally { saving.value = false }
}

onMounted(() => { if (canCatalog.value || canPublish.value) void load() })

function focusSection(id: string) {
  document.getElementById(id)?.focus()
}
</script>

<template>
  <div class="affiliate-admin">
    <header class="admin-heading"><div><p class="eyebrow">SOCIALONE · AFFILIATE</p><h1>{{ copy.title }}</h1><p>{{ copy.subtitle }}</p></div>
      <button type="button" class="secondary" :disabled="busy" @click="load">{{ copy.refresh }}</button></header>
    <p v-if="!canCatalog && !canPublish" class="state error" role="alert">{{ copy.access }}</p>
    <template v-else>
      <nav v-if="canCatalog && (catalogLoaded || canPublish)" class="affiliate-admin-nav" :aria-label="t('adminCenter.navigation')">
        <button type="button" class="secondary" @click="focusSection('affiliate-offer-form')">{{ editingId ? copy.edit : copy.newOffer }}</button>
        <button v-if="catalogLoaded" type="button" class="secondary" @click="focusSection('affiliate-offers')">{{ copy.offers }}</button>
        <button v-if="canPublish" type="button" class="secondary" @click="focusSection('affiliate-reviews')">{{ copy.queue }}</button>
      </nav>
      <p v-if="error" class="state error" role="alert">{{ error }}</p>
      <p v-if="notice" class="state success" role="status">{{ notice }}</p>
      <p class="source-note">{{ copy.sourceEvidence }}</p>

      <AffiliateSources v-if="canCatalog" />

      <section v-if="canCatalog" id="affiliate-offer-form" class="admin-section" tabindex="-1">
        <div class="section-title"><h2>{{ editingId ? copy.edit : copy.newOffer }}</h2><button v-if="editingId" type="button" class="secondary" @click="resetForm">{{ copy.cancel }}</button></div>
        <form class="offer-form" @submit.prevent="saveDraft">
          <label>{{ copy.type }}<select v-model="form.type" name="type"><option value="gear">{{ copy.gear }}</option><option value="membership">{{ copy.membership }}</option></select></label>
          <label>{{ copy.provider }}<input v-model="form.provider_name" name="provider_name" required maxlength="120"></label>
          <label>{{ copy.providerId }}<input v-model="form.provider_product_id" name="provider_product_id" required maxlength="160"></label>
          <label>{{ copy.name }}<input v-model="form.title" name="title" required maxlength="160"></label>
          <label>{{ copy.category }}<input v-model="form.category" name="category" required maxlength="80"></label>
          <label>{{ copy.brand }}<input v-model="form.brand" name="brand" maxlength="120"></label>
          <label>{{ copy.merchant }}<input v-model="form.merchant" name="merchant" required maxlength="120"></label>
          <label class="wide">{{ copy.description }}<textarea v-model="form.description" name="description" required maxlength="4000" rows="3"></textarea></label>
          <label>{{ copy.price }}<input v-model.number="form.price_minor" name="price_minor" type="number" min="0" step="1"></label>
          <label>{{ copy.currency }}<input v-model="form.currency" name="currency" maxlength="3" placeholder=""></label>
          <label>{{ copy.original }}<input v-model.number="form.original_price_minor" name="original_price_minor" type="number" min="0" step="1"></label>
          <label>{{ copy.discount }}<input v-model.number="form.discount_percent" name="discount_percent" type="number" min="0.01" max="100" step="0.01"></label>
          <label>{{ copy.availability }}<select v-model="form.availability" name="availability"><option value="unknown">{{ copy.unknown }}</option><option value="available">{{ copy.available }}</option><option value="limited">{{ copy.limited }}</option><option value="unavailable">{{ copy.unavailable }}</option></select></label>
          <label>{{ copy.availabilityChecked }}<input v-model="form.availability_checked_at" name="availability_checked_at" type="datetime-local"></label>
          <label>{{ copy.region }}<input v-model="form.region" name="region" required maxlength="80"></label>
          <label>{{ copy.platforms }}<textarea v-model="platformsText" name="platforms" rows="2"></textarea></label>
          <label>{{ copy.specs }}<textarea v-model="specificationsText" name="specifications" rows="2"></textarea></label>
          <label class="wide">{{ copy.features }}<textarea v-model="featuresText" name="features" rows="2"></textarea></label>
          <template v-if="form.type === 'membership'">
            <label>{{ copy.period }}<input v-model="form.subscription_period" name="subscription_period" required maxlength="80"></label>
            <label>{{ copy.renewal }}<textarea v-model="form.renewal_terms" name="renewal_terms" required maxlength="1000"></textarea></label>
            <label class="wide">{{ copy.cancellation }}<textarea v-model="form.cancellation_info" name="cancellation_info" required maxlength="1000"></textarea></label>
          </template>
          <label>{{ copy.sourceName }}<input v-model="form.source_name" name="source_name" required maxlength="160"></label>
          <label>{{ copy.sourceUrl }}<input v-model="form.source_url" name="source_url" type="url" required maxlength="2048"></label>
          <label>{{ copy.lastUpdated }}<input v-model="form.last_updated" name="last_updated" type="datetime-local" required></label>
          <label>{{ copy.destination }}<input v-model="form.destination_url" name="destination_url" type="url" required maxlength="2048"></label>
          <label class="wide">{{ copy.image }}<input v-model="form.image_url" name="image_url" type="url" maxlength="2048"></label>
          <p class="wide help">{{ copy.imageRightsHelp }}</p>
          <template v-if="form.image_url">
            <label class="wide">{{ copy.rightsNote }}<textarea v-model="form.image_rights_note" name="image_rights_note" maxlength="1000" rows="2"></textarea></label>
            <label>{{ copy.rightsUrl }}<input v-model="form.image_rights_source_url" name="image_rights_source_url" type="url" maxlength="2048"></label>
            <label>{{ copy.rightsChecked }}<input v-model="form.image_rights_checked_at" name="image_rights_checked_at" type="datetime-local"></label>
            <label>{{ copy.rightsExpires }}<input v-model="form.image_rights_expires_at" name="image_rights_expires_at" type="datetime-local"></label>
          </template>
          <div class="wide actions"><button type="submit" :disabled="saving">{{ editingId ? copy.save : copy.create }}</button></div>
        </form>
      </section>

      <section v-if="canCatalog && catalogLoaded" id="affiliate-offers" class="admin-section" tabindex="-1">
        <div class="section-title">
          <h2>{{ copy.offers }}</h2>
          <span role="status">{{ filteredRows.length }} / {{ offers.length }} {{ t('adminCenter.itemCount') }}</span>
        </div>
        <p class="help">{{ copy.linkScope }}</p>
        <div v-if="offers.length" class="offer-filters">
          <label>{{ t('affiliateMarketplace.search') }}<input id="offer-search" v-model="filters.search" type="search"></label>
          <label>{{ copy.provider }}<select id="offer-provider" v-model="filters.provider">
            <option value="">{{ t('common.all') }}</option>
            <option v-for="provider in providers" :key="provider" :value="provider">{{ provider }}</option>
          </select></label>
          <label>{{ copy.status }}<select id="offer-state" v-model="filters.state">
            <option value="">{{ t('common.all') }}</option>
            <option v-for="(label, state) in stateLabels" :key="state" :value="state">{{ copy[label] }}</option>
          </select></label>
          <label>{{ copy.linkPolicy }}<select id="offer-policy" v-model="filters.policy">
            <option value="">{{ t('common.all') }}</option>
            <option v-for="(label, policy) in policyLabels" :key="policy" :value="policy">{{ copy[label] }}</option>
          </select></label>
          <button type="button" class="secondary" data-action="clear-filters" @click="clearFilters">{{ t('affiliateMarketplace.filters.clear') }}</button>
        </div>
        <div class="offer-stats">
          <div v-for="group in statGroups" :key="group.title">
            <h3>{{ copy[group.title] }}</h3>
            <dl>
              <div v-for="(label, stat) in group.labels" :key="stat">
                <dt>{{ copy[label] }}</dt>
                <dd :data-stat="stat">{{ offerStats[stat] }}</dd>
              </div>
            </dl>
          </div>
        </div>
        <p v-if="!offers.length" class="state">{{ copy.noOffers }}</p>
        <p v-else-if="!filteredRows.length" class="state">{{ t('affiliateMarketplace.noMatches') }}</p>
        <div v-else class="offer-list"><article v-for="{ offer, source, destination, policy } in pageRows" :key="offer.id" class="offer-row" :data-offer-id="offer.id">
          <div>
            <strong>{{ offer.title }}</strong>
            <p>{{ copy[offer.type] }} · {{ offer.merchant }} · {{ copy[stateLabels[offer.state]] }}</p>
            <p>{{ copy.provider }}: {{ offer.provider_name }} · {{ offer.provider_product_id }}</p>
            <p v-if="isPricedPublished(offer)">{{ priceCopy.current }} · <bdi data-current-price>{{ displayPrice(offer.price_minor, offer.currency) }}</bdi></p>
            <p :data-policy="source.policy">{{ copy.sourceUrl }}: <bdi>{{ source.host }}</bdi> · {{ copy[policyLabels[source.policy]] }}</p>
            <p :data-policy="destination.policy">{{ copy.destination }}: <bdi>{{ destination.host }}</bdi> · {{ copy[policyLabels[destination.policy]] }}</p>
          </div>
          <div class="row-actions"><button v-if="offer.state === 'draft'" type="button" data-action="edit" class="secondary" :disabled="saving || busy" @click="startEdit(offer)">{{ copy.edit }}</button>
            <button v-if="offer.state === 'draft'" type="button" data-action="submit" @click="submitReview(offer)" :disabled="saving || busy || policy === 'blocked'">{{ copy.submit }}</button>
            <button v-if="isPricedPublished(offer)" :id="`affiliate-price-action-${offer.id}`" type="button" class="secondary" data-action="price-review"
              :aria-expanded="editingPriceId === offer.id" :aria-controls="editingPriceId === offer.id ? `affiliate-price-form-${offer.id}` : undefined"
              :disabled="saving || busy" @click="togglePriceEditor(offer.id)">{{ priceCopy.open }}</button>
            <button v-if="offer.state === 'draft' || offer.state === 'published'" type="button" class="danger" @click="archiveOffer(offer)" :disabled="saving || busy">{{ copy.archive }}</button></div>
          <form v-if="isPricedPublished(offer) && editingPriceId === offer.id" :id="`affiliate-price-form-${offer.id}`"
            class="price-review-form" :aria-labelledby="`affiliate-price-action-${offer.id}`" @submit.prevent="submitPriceReview(offer)">
            <label :for="`affiliate-price-input-${offer.id}`">{{ priceCopy.input }} · <bdi>{{ offer.currency }}</bdi></label>
            <input :id="`affiliate-price-input-${offer.id}`" v-model.number="newPrice" name="new_price_minor" type="number" inputmode="numeric"
              min="1" :max="maxPriceMinor" step="1" required :disabled="saving" :aria-describedby="`affiliate-price-help-${offer.id}`">
            <p :id="`affiliate-price-help-${offer.id}`">{{ priceCopy.approval }}</p>
            <div class="row-actions">
              <button type="submit" :disabled="saving || busy || !validNewPrice(newPrice, offer.price_minor)">{{ priceCopy.submit }}</button>
              <button type="button" class="secondary" :disabled="saving" @click="togglePriceEditor(offer.id)">{{ copy.cancel }}</button>
            </div>
          </form>
        </article></div>
        <div v-if="pageCount > 1" class="row-actions">
          <button type="button" class="secondary" :disabled="offerPage <= 1" @click="offerPage--">{{ t('adminCenter.previous') }}</button>
          <span>{{ t('adminCenter.page') }} {{ offerPage }} / {{ pageCount }}</span>
          <button type="button" class="secondary" data-action="next-offers" :disabled="offerPage >= pageCount" @click="offerPage++">{{ t('adminCenter.next') }}</button>
        </div>
      </section>

      <section v-if="canPublish" id="affiliate-reviews" class="admin-section" tabindex="-1">
        <div class="section-title">
          <h2>{{ copy.queue }}</h2>
          <label class="review-filter" for="review-state">{{ copy.status }}
            <select id="review-state" v-model="reviewState" :disabled="busy" @change="load">
              <option v-for="state in reviewStates" :key="state" :value="state">{{ labelReviewState(state) }}</option>
            </select>
          </label>
        </div>
        <p v-if="!reviews.length" class="state">{{ copy.noReviews }}</p>
        <div v-else class="offer-list"><button v-for="review in reviews" :key="review.id" type="button" class="review-row" :data-review-id="review.id" @click="openReview(review)">
          <span><strong>{{ review.title }}</strong><small>{{ copy.status }}: {{ labelReviewState(review.state) }}</small></span><span>{{ copy.review }} #{{ review.id }}</span>
        </button></div>
        <p v-if="reviewError" class="state error" role="alert">{{ reviewError }}</p>
        <article v-if="selectedReview && reviewLinks" class="review-detail">
          <h3>{{ selectedReview.draft.title }}</h3>
          <p>{{ copy.status }}: {{ labelReviewState(selectedReview.state) }}</p>
          <p>{{ selectedReview.draft.type }} · {{ selectedReview.draft.category }} · {{ selectedReview.draft.merchant }}</p>
          <p>{{ selectedReview.draft.description }}</p>
          <dl><dt>{{ copy.sourceUrl }}</dt><dd :data-policy="reviewLinks.source.policy">
              <a v-if="reviewLinks.source.policy === 'allowed'" :href="selectedReview.draft.source_url" target="_blank" rel="noopener noreferrer">{{ selectedReview.draft.source_url }}</a>
              <bdi v-else>{{ reviewLinks.source.host }}</bdi> · {{ copy[policyLabels[reviewLinks.source.policy]] }}
            </dd>
            <dt>{{ copy.destination }}</dt><dd :data-policy="reviewLinks.destination.policy">
              <bdi>{{ reviewLinks.destination.policy === 'allowed' ? selectedReview.draft.destination_url : reviewLinks.destination.host }}</bdi> · {{ copy[policyLabels[reviewLinks.destination.policy]] }}
            </dd>
            <template v-if="priceReview">
              <dt>{{ priceCopy.current }}</dt><dd><bdi data-current-price>{{ displayPrice(priceReview.current, priceReview.currency) }}</bdi></dd>
              <dt>{{ priceCopy.proposed }}</dt><dd><bdi data-proposed-price>{{ displayPrice(priceReview.proposed, priceReview.currency) }}</bdi></dd>
              <template v-if="priceReview.previous !== priceReview.current">
                <dt>{{ priceCopy.previous }}</dt><dd><bdi>{{ displayPrice(priceReview.previous, priceReview.currency) }}</bdi></dd>
              </template>
            </template>
            <template v-else><dt>{{ copy.price }}</dt><dd>{{ selectedReview.draft.price_minor ?? '—' }} {{ selectedReview.draft.currency ?? '' }}</dd></template>
            <dt>{{ copy.image }}</dt><dd><a v-if="selectedReview.draft.image_url" :href="selectedReview.draft.image_url" target="_blank" rel="noopener noreferrer">{{ selectedReview.draft.image_url }}</a><span v-else>—</span></dd>
            <dt>{{ copy.rightsNote }}</dt><dd>{{ selectedReview.draft.image_rights_note || '—' }}</dd>
            <dt>{{ copy.rightsUrl }}</dt><dd><a v-if="selectedReview.draft.image_rights_source_url" :href="selectedReview.draft.image_rights_source_url" target="_blank" rel="noopener noreferrer">{{ selectedReview.draft.image_rights_source_url }}</a><span v-else>—</span></dd>
            <dt>{{ copy.rightsChecked }}</dt><dd>{{ selectedReview.draft.image_rights_checked_at || '—' }}</dd></dl>
          <p v-if="priceReview && selectedReview.state === 'pending'" class="help">{{ priceCopy.approval }}</p>
          <p v-if="selectedReview.state === 'pending' && !selectedReview.can_decide" class="state">{{ copy.selfBlock }}</p>
          <p v-if="selectedReview.changed" class="state error">{{ copy.changed }}</p>
          <template v-if="selectedReview.can_decide && !selectedReview.changed">
            <label>{{ copy.reason }}<textarea v-model="rejectionReason" minlength="10" maxlength="1000" rows="2"></textarea></label>
            <div class="row-actions"><button type="button" data-action="approve" :disabled="saving || reviewLinks.policy === 'blocked'" @click="decide('approve')">{{ copy.approve }}</button>
              <button type="button" class="danger" data-action="reject" :disabled="saving || rejectionReason.trim().length < 10" @click="decide('reject')">{{ copy.reject }}</button></div>
          </template>
        </article>
      </section>
    </template>
  </div>
</template>

<style scoped>
.affiliate-admin { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); inline-size: 100%; max-inline-size: 76rem; margin-inline: auto; }
.admin-heading,.section-title { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-grid); }
.affiliate-admin-nav { display: flex; flex-wrap: wrap; gap: .35rem; }
.affiliate-admin :is(button, a, select, input, textarea) { max-inline-size: 100%; overflow-wrap: anywhere; }
.admin-heading h1,.admin-section h2 { margin: 0; }
.admin-heading p { margin: .4rem 0 0; color: var(--secondary); }
.eyebrow { color: var(--electric-strong); font-size: .75rem; font-weight: 800; letter-spacing: .12em; }
.source-note,.help { margin: 0; padding: var(--space-panel); border-inline-start: 3px solid var(--electric-strong); border-radius: var(--radius-control); color: var(--secondary); background: var(--surface-raised); }
.admin-section { display: grid; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); scroll-margin-block-start: 1rem; }
.offer-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-grid); }
.offer-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); align-items: end; gap: var(--space-grid); }
.offer-stats { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,15rem),1fr)); gap: .6rem; }
.offer-stats > div { padding: .8rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--surface); overflow-wrap: anywhere; }
.offer-stats h3 { margin: 0 0 .45rem; font-size: .95rem; }
.offer-stats dl { display: grid; gap: .25rem; margin: 0; font-size: .85rem; color: var(--secondary); }
.offer-stats dl > div { display: flex; justify-content: space-between; gap: .6rem; }
.offer-stats dd { margin: 0; color: var(--foreground); font-weight: 750; font-variant-numeric: tabular-nums; }
.offer-form label,.review-detail label,.offer-filters label,.review-filter { display: grid; gap: .32rem; min-inline-size: 0; max-inline-size: 100%; color: var(--secondary); font-size: .85rem; font-weight: 700; }
.affiliate-admin :is(input, select, textarea) { inline-size: 100%; min-inline-size: 0; padding: .4rem .6rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--foreground); background: var(--background); }
.offer-form textarea,.review-detail textarea { resize: vertical; }
.wide { grid-column: 1 / -1; }
.actions,.row-actions { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; }
.offer-row > div { min-width: 0; overflow-wrap: anywhere; }
.offer-row [data-policy="blocked"],.review-detail [data-policy="blocked"] { font-weight: 750; color: var(--foreground); }
.affiliate-admin :is(button, input, select, textarea) { min-block-size: var(--control-min-size); }
button { padding: .45rem .7rem; border: 1px solid transparent; border-radius: var(--radius-control); color: #fff; background: var(--electric-strong,#2563eb); font-weight: 750; cursor: pointer; }
button:disabled { opacity: .55; cursor: not-allowed; }
button.secondary { border-color: var(--border); color: var(--foreground); background: var(--surface); }
button.danger { background: #b42318; }
.offer-list { display: grid; gap: .6rem; }
.offer-row,.review-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); }
.offer-row p,.review-row small { display: block; margin: .3rem 0 0; color: var(--secondary); font-size: .82rem; }
.price-review-form { display: grid; flex-basis: 100%; gap: .5rem; min-inline-size: 0; }
.price-review-form label { color: var(--secondary); font-size: .85rem; font-weight: 700; }
.price-review-form input { max-inline-size: 16rem; }
.review-row { width: 100%; color: var(--foreground); text-align: start; }
.review-detail { display: grid; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); }
.review-detail h3,.review-detail p { margin: 0; }
.review-detail dl { display: grid; grid-template-columns: minmax(8rem,.35fr) minmax(0,1fr); gap: .4rem .75rem; margin: 0; overflow-wrap: anywhere; }
.review-detail dd { margin: 0; }
.review-detail a { color: var(--link); }
.state { margin: 0; padding: .8rem; color: var(--secondary); }
.state.error { color: #b42318; }
.state.success { color: #027a48; }
@media (max-width: 880px), (any-pointer: coarse) {
  .affiliate-admin :is(button, input, select, textarea) { min-block-size: max(44px, var(--control-min-size)); }
  .affiliate-admin button { min-inline-size: min(44px, 100%); }
}
@media (max-width: 560px) {
  .offer-form, .review-detail dl { grid-template-columns: minmax(0, 1fr); }
  .offer-row .row-actions { inline-size: 100%; }
}
</style>
