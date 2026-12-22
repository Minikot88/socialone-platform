export type AffiliateMarket = 'gear' | 'membership'
export type AffiliateOfferId = number | string
export type AffiliateSort = 'latest' | 'oldest' | 'price-asc' | 'price-desc'

export interface AffiliateOfferSearchItem {
  id: AffiliateOfferId
  type: AffiliateMarket
  is_sample?: boolean
  title: string
  category: string
  brand?: string | null
  merchant?: string | null
  description?: string | null
  price_minor?: number | null
  currency?: string | null
  region?: string | null
  platforms?: string[] | null
  specifications?: Record<string, unknown> | null
  features?: string[] | null
  subscription_period?: string | null
  renewal_terms?: string | null
  cancellation_info?: string | null
  availability?: boolean | string | null
  last_updated?: string | null
  state?: string
}

export interface AffiliateOfferFilters {
  query?: string
  locale?: string
  category?: string
  brand?: string
  merchant?: string
  minPriceMinor?: number
  maxPriceMinor?: number
  platforms?: string[]
  specifications?: Record<string, string | number | boolean>
  availableOnly?: boolean
  updatedAfter?: string
  updatedBefore?: string
  sort?: AffiliateSort
}

export interface AffiliateComparisonRow {
  key: string
  label: string
  values: (string | null)[]
}

const normalize = (value: unknown, locale = 'th') => String(value ?? '').normalize('NFKC').toLocaleLowerCase(locale)
const publicState = (offer: AffiliateOfferSearchItem) => offer.is_sample === true ||
  offer.state === undefined || offer.state === 'published'
const finitePrice = (offer: AffiliateOfferSearchItem) => Number.isSafeInteger(offer.price_minor) && Number(offer.price_minor) >= 0
  ? Number(offer.price_minor)
  : undefined
export function affiliateTimestamp(value?: string | null) {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : undefined
}
export function affiliateCalendarDate(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? value : ''
}
const tokenMatches = (fields: unknown[], query: string, locale: string) => {
  const terms = normalize(query, locale).trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return true
  const haystack = normalize(fields.filter(value => value !== undefined && value !== null).join(' '), locale)
  return terms.every(term => haystack.includes(term))
}

function compareMissingLast(left: number | undefined, right: number | undefined, direction: 1 | -1) {
  if (left === undefined && right === undefined) return 0
  if (left === undefined) return 1
  if (right === undefined) return -1
  return (left - right) * direction
}

export function filterAffiliateOffers<T extends AffiliateOfferSearchItem>(offers: readonly T[], filters: AffiliateOfferFilters = {}): T[] {
  const locale = filters.locale || 'th'
  const category = normalize(filters.category, locale)
  const brand = normalize(filters.brand, locale)
  const merchant = normalize(filters.merchant, locale)
  const requestedPlatforms = (filters.platforms ?? []).map(value => normalize(value, locale)).filter(Boolean)
  const after = affiliateCalendarDate(filters.updatedAfter)
  const before = affiliateCalendarDate(filters.updatedBefore)
  const start = after ? Date.parse(`${after}T00:00:00Z`) : -Infinity
  const end = before ? Date.parse(`${before}T23:59:59.999Z`) : Infinity

  const result = offers.filter(offer => {
    if (!publicState(offer)) return false
    if (category && normalize(offer.category, locale) !== category) return false
    if (brand && normalize(offer.brand, locale) !== brand) return false
    if (merchant && normalize(offer.merchant, locale) !== merchant) return false
    if (filters.availableOnly && offer.availability !== true && offer.availability !== 'available') return false
    if (after || before) {
      const updated = affiliateTimestamp(offer.last_updated)
      if (updated === undefined || updated < start || updated > end) return false
    }
    const price = finitePrice(offer)
    if (filters.minPriceMinor !== undefined && (price === undefined || price < filters.minPriceMinor)) return false
    if (filters.maxPriceMinor !== undefined && (price === undefined || price > filters.maxPriceMinor)) return false
    if (requestedPlatforms.length && !requestedPlatforms.every(platform => (offer.platforms ?? []).some(item => normalize(item, locale) === platform))) return false
    if (filters.specifications && !Object.entries(filters.specifications).every(([key, expected]) => {
      const actual = offer.specifications?.[key]
      return isPublicSpecificationKey(key) && actual !== undefined && normalize(actual, locale) === normalize(expected, locale)
    })) return false
    return tokenMatches([
      offer.title, offer.category, offer.brand, offer.merchant, offer.description, offer.region,
      ...(offer.platforms ?? []), ...(offer.features ?? []), offer.subscription_period,
      offer.renewal_terms, offer.cancellation_info,
      ...Object.entries(offer.specifications ?? {}).flatMap(([key, value]) =>
        isPublicSpecificationKey(key) && ['string', 'number', 'boolean'].includes(typeof value) ? [key, value] : []),
    ], filters.query ?? '', locale)
  })

  const sort = filters.sort ?? 'latest'
  return result.sort((left, right) => {
    if (sort === 'price-asc' || sort === 'price-desc') {
      const priceOrder = compareMissingLast(finitePrice(left), finitePrice(right), sort === 'price-asc' ? 1 : -1)
      if (priceOrder) return priceOrder
    } else {
      const dateOrder = compareMissingLast(affiliateTimestamp(left.last_updated), affiliateTimestamp(right.last_updated), sort === 'oldest' ? 1 : -1)
      if (dateOrder) return dateOrder
    }
    return String(left.id).localeCompare(String(right.id), locale, { numeric: true })
  })
}

export function toggleAffiliateComparison<T extends AffiliateOfferId>(selected: readonly T[], offerId: T, max = 4): T[] {
  const unique = selected.filter((value, index, all) => all.findIndex(candidate => candidate === value) === index).slice(0, 4)
  const index = unique.findIndex(value => value === offerId)
  if (index >= 0) return unique.filter((_value, current) => current !== index)
  const limit = Math.max(0, Math.min(4, Math.floor(max)))
  return unique.length >= limit ? unique : [...unique, offerId]
}

export function isPublicSpecificationKey(key: string) {
  return !/(?:private|secret|password|credential|token|commission|internal|margin|cost)/i.test(key.normalize('NFKC'))
}

function displayValue(value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value.trim() || null
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.map(displayValue).filter((item): item is string => item !== null).join(' · ') || null
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key]) => isPublicSpecificationKey(key))
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => [key, displayValue(item)] as const)
      .filter((entry): entry is readonly [string, string] => entry[1] !== null)
    return entries.map(([key, item]) => `${key}: ${item}`).join(' · ') || null
  }
  return null
}

const fixedComparisonFields: { key: keyof AffiliateOfferSearchItem; label: string }[] = [
  { key: 'category', label: 'Category' }, { key: 'brand', label: 'Brand' },
  { key: 'merchant', label: 'Merchant' }, { key: 'price_minor', label: 'Price (minor units)' },
  { key: 'currency', label: 'Currency' }, { key: 'region', label: 'Region' },
  { key: 'platforms', label: 'Platforms' }, { key: 'subscription_period', label: 'Subscription period' },
  { key: 'features', label: 'Features' }, { key: 'renewal_terms', label: 'Renewal terms' },
  { key: 'cancellation_info', label: 'Cancellation' }, { key: 'availability', label: 'Availability' },
  { key: 'last_updated', label: 'Source checked' },
]

export function buildAffiliateComparison<T extends AffiliateOfferSearchItem>(
  offers: readonly T[], selectedIds: readonly AffiliateOfferId[],
): { offers: T[]; rows: AffiliateComparisonRow[] } {
  const distinctIds = selectedIds.filter((id, index, all) => all.findIndex(candidate => candidate === id) === index).slice(0, 4)
  const selected = distinctIds.map(id => offers.find(offer => offer.id === id && publicState(offer))).filter((offer): offer is T => Boolean(offer))
  const fields = new Map<string, { label: string; value: (offer: T) => unknown }>()

  for (const field of fixedComparisonFields) {
    fields.set(field.key, { label: field.label, value: offer => offer[field.key] })
  }
  const specKeys = [...new Set(selected.flatMap(offer => Object.keys(offer.specifications ?? {}).filter(isPublicSpecificationKey)))].sort()
  for (const key of specKeys) {
    fields.set(`specifications.${key}`, { label: key.replace(/[_-]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()), value: offer => offer.specifications?.[key] })
  }

  const rows = [...fields].map(([key, field]) => ({
    key,
    label: field.label,
    values: selected.map(offer => displayValue(field.value(offer))),
  })).filter(row => row.values.some(value => value !== null))
  return { offers: selected, rows }
}
