import { describe, expect, it } from 'vitest'
import {
  buildAffiliateComparison,
  filterAffiliateOffers,
  toggleAffiliateComparison,
  type AffiliateOfferSearchItem,
} from '../app/features/affiliate/services/affiliate-search'

const offers: AffiliateOfferSearchItem[] = [
  {
    id: 1, type: 'gear', title: 'Mouse Ｐｒｏ', category: 'Gaming Mouse', brand: 'Aster', merchant: 'Store A',
    description: 'Wireless optical device', price_minor: 120000, currency: 'THB', region: 'TH',
    platforms: ['PC'], specifications: { connection: 'wireless', dpi: 26000, credential_note: 'must not appear' },
    availability: true, last_updated: '2026-12-10T10:00:00Z', state: 'published',
  },
  {
    id: 2, type: 'gear', title: 'Mouse Lite', category: 'Gaming Mouse', brand: 'Aster', merchant: 'Store B',
    price_minor: 80000, currency: 'THB', availability: false, last_updated: '2026-12-11T10:00:00Z', state: 'published',
    specifications: { connection: 'wired' },
  },
  {
    id: 3, type: 'membership', title: 'Design Plan', category: 'Design Tools', brand: 'Studio', merchant: 'Studio',
    price_minor: 25000, currency: 'THB', subscription_period: 'monthly', features: ['Cloud sync', 'Templates'],
    renewal_terms: 'Renews monthly', cancellation_info: 'Cancel with provider', state: 'published',
  },
  {
    id: 4, type: 'gear', title: 'Unpublished Mouse', category: 'Gaming Mouse', brand: 'Aster', merchant: 'Store A',
    price_minor: 1000, state: 'draft',
  },
]

describe('affiliate catalog search and comparison', () => {
  it('searches normalized public offer text and excludes non-published rows', () => {
    expect(filterAffiliateOffers(offers, { query: 'mouse pro', locale: 'en' }).map(row => row.id)).toEqual([1])
    expect(filterAffiliateOffers(offers, { query: 'Ｓｔｏｒｅ Ａ', locale: 'en' }).map(row => row.id)).toEqual([2, 1])
    expect(filterAffiliateOffers(offers, { query: 'unpublished', locale: 'en' })).toEqual([])
  })

  it('combines category, brand, merchant, price and availability filters without inventing availability', () => {
    const result = filterAffiliateOffers(offers, {
      category: 'Gaming Mouse', brand: 'Aster', merchant: 'Store A', minPriceMinor: 100000,
      maxPriceMinor: 130000, availableOnly: true,
    })
    expect(result.map(row => row.id)).toEqual([1])
    expect(filterAffiliateOffers(offers, { availableOnly: true }).map(row => row.id)).toEqual([1])
    expect(filterAffiliateOffers(offers, { specifications: { connection: 'wireless' } }).map(row => row.id)).toEqual([1])
    expect(filterAffiliateOffers(offers, { platforms: ['PC'] }).map(row => row.id)).toEqual([1])
  })

  it('sorts numeric prices and timestamps stably, with missing values at the end', () => {
    expect(filterAffiliateOffers(offers, { sort: 'price-asc' }).map(row => row.id)).toEqual([3, 2, 1])
    expect(filterAffiliateOffers(offers.slice(0, 2), { sort: 'price-desc' }).map(row => row.id)).toEqual([1, 2])
    expect(filterAffiliateOffers(offers, { sort: 'latest' }).map(row => row.id)).toEqual([2, 1, 3])
  })

  it('toggles comparison IDs uniquely and caps the selection at four', () => {
    expect(toggleAffiliateComparison([1, 2], 2)).toEqual([1])
    expect(toggleAffiliateComparison([1, 2], 3)).toEqual([1, 2, 3])
    expect(toggleAffiliateComparison([1, 2, 3, 4], 5)).toEqual([1, 2, 3, 4])
    expect(toggleAffiliateComparison([1, 1], 1)).toEqual([])
  })

  it('aligns product specifications and membership plan fields while omitting sensitive spec keys', () => {
    const result = buildAffiliateComparison(offers, [1, 3])
    expect(result.offers.map(row => row.id)).toEqual([1, 3])
    expect(result.rows).toContainEqual({ key: 'specifications.connection', label: 'Connection', values: ['wireless', null] })
    expect(result.rows).toContainEqual({ key: 'subscription_period', label: 'Subscription period', values: [null, 'monthly'] })
    expect(result.rows).toContainEqual({ key: 'features', label: 'Features', values: [null, 'Cloud sync · Templates'] })
    expect(result.rows.some(row => row.key.includes('credential'))).toBe(false)
    expect(result.rows.every(row => row.values.length === 2)).toBe(true)
  })
})
