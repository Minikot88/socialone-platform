import type { PublicAffiliateOffer } from '../../../public-data'
import { affiliateCalendarDate, isPublicSpecificationKey, type AffiliateMarket, type AffiliateOfferId, type AffiliateSort } from './affiliate-search'

const facets = ['category', 'brand', 'merchant', 'currency', 'region', 'provider_name', 'subscription_period'] as const
const sorts: readonly AffiliateSort[] = ['latest', 'oldest', 'price-asc', 'price-desc']
const maxStorageLength = 4096

export function emptyAffiliateBrowse() {
  return {
    category: '', brand: '', merchant: '', currency: '', availability: '',
    platform: '', specification: '', specificationValue: '',
    region: '', provider_name: '', subscription_period: '',
    minPrice: '' as string | number, maxPrice: '' as string | number,
    updatedAfter: '', updatedBefore: '', sort: 'latest' as AffiliateSort,
    page: 1, selectedIds: [] as AffiliateOfferId[],
  }
}

type Browse = ReturnType<typeof emptyAffiliateBrowse>

export function currencyDigits(locale: string, code: string): number {
  if (!code) return 2
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2 }
  catch { return 2 }
}

export function toMinorPrice(value: string | number, digits: number) {
  if (String(value).trim() === '') return undefined
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount < 0) return undefined
  const minor = Math.round(amount * (10 ** digits))
  return Number.isSafeInteger(minor) ? minor : undefined
}

function selectedValue(raw: unknown, allowed: readonly unknown[]) {
  return typeof raw === 'string' && raw.length <= 256 && allowed.includes(raw) ? raw : ''
}

function storedPrice(raw: unknown, digits: number) {
  return typeof raw === 'number' && toMinorPrice(raw, digits) !== undefined ? raw : ''
}

function partitionKey(market: AffiliateMarket, locale: string) {
  return `socialone:affiliate-browse:v1:${market}:${locale}`
}

export function affiliateRouteOfferId(raw: unknown) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,15}$/.test(raw)) return undefined
  const id = Number(raw)
  return Number.isSafeInteger(id) && String(id) === raw ? id : undefined
}

// Use the current public list for both reads and writes. The record has a fixed
// schema and contains no search terms, account identifiers, or personal lists.
export function revalidateAffiliateBrowse(
  raw: unknown, offers: readonly PublicAffiliateOffer[], market: AffiliateMarket, locale: string,
) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {}
  const rows = offers.filter(offer => offer.type === market &&
    (offer.is_sample === true || offer.state === undefined || offer.state === 'published'))
  const state = emptyAffiliateBrowse()
  for (const field of facets) state[field] = selectedValue(input[field], rows.map(offer => offer[field]))
  state.platform = selectedValue(input.platform, rows.flatMap(offer => offer.platforms ?? []))
  state.specification = selectedValue(input.specification, rows.flatMap(offer => Object.keys(offer.specifications ?? {}).filter(isPublicSpecificationKey)))
  if (state.specification) {
    const values = rows.flatMap(offer => {
      const value = offer.specifications?.[state.specification]
      return ['string', 'number', 'boolean'].includes(typeof value) ? [String(value)] : []
    })
    state.specificationValue = selectedValue(input.specificationValue, values)
  }
  if (input.availability === 'available' && rows.some(offer => offer.availability === 'available' || offer.availability === true)) {
    state.availability = 'available'
  }
  state.updatedAfter = affiliateCalendarDate(input.updatedAfter)
  state.updatedBefore = affiliateCalendarDate(input.updatedBefore)
  if (state.updatedAfter && state.updatedBefore && state.updatedAfter > state.updatedBefore) {
    state.updatedAfter = ''
    state.updatedBefore = ''
  }
  if (sorts.includes(input.sort as AffiliateSort)) state.sort = input.sort as AffiliateSort
  const currencies = [...new Set(rows.map(offer => offer.currency).filter(Boolean))]
  const priceCurrency = state.currency || (currencies.length === 1 ? currencies[0] ?? '' : '')
  if (priceCurrency && priceCurrency === input.priceCurrency) {
    const digits = currencyDigits(locale, priceCurrency)
    state.minPrice = storedPrice(input.minPrice, digits)
    state.maxPrice = storedPrice(input.maxPrice, digits)
    if (typeof state.minPrice === 'number' && typeof state.maxPrice === 'number' && state.minPrice > state.maxPrice) {
      state.minPrice = ''
      state.maxPrice = ''
    }
  } else if (state.sort === 'price-asc' || state.sort === 'price-desc') {
    state.sort = 'latest'
  }
  if (typeof input.page === 'number' && Number.isSafeInteger(input.page) && input.page > 0) state.page = input.page
  if (Array.isArray(input.selectedIds) && input.selectedIds.length <= 4) {
    const ids = new Set(rows.map(offer => offer.id))
    state.selectedIds = [...new Set<AffiliateOfferId>(input.selectedIds.filter(id =>
      ((typeof id === 'string' && id.length <= 80) || (Number.isSafeInteger(id) && id > 0)) && ids.has(id)))]
  }
  return { state, priceCurrency }
}

export function loadAffiliateBrowse(market: AffiliateMarket, locale: string, offers: readonly PublicAffiliateOffer[]) {
  try {
    const raw = window.sessionStorage.getItem(partitionKey(market, locale))
    if (raw && raw.length <= maxStorageLength) return revalidateAffiliateBrowse(JSON.parse(raw), offers, market, locale).state
  } catch { /* Browsing also works with unavailable storage or an invalid record. */ }
  return emptyAffiliateBrowse()
}

export function saveAffiliateBrowse(
  market: AffiliateMarket, locale: string, offers: readonly PublicAffiliateOffer[], current: Browse & { priceCurrency: string },
) {
  try {
    const key = partitionKey(market, locale)
    const { state, priceCurrency } = revalidateAffiliateBrowse(current, offers, market, locale)
    const defaults = JSON.stringify(emptyAffiliateBrowse())
    const encoded = JSON.stringify({ ...state, priceCurrency })
    if (JSON.stringify(state) === defaults || encoded.length > maxStorageLength) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, encoded)
  } catch { /* Storage is optional. */ }
}
