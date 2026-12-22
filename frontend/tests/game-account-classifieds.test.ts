import { describe, expect, it } from 'vitest'
import {
  classifiedCurrencies,
  classifiedGames,
  classifiedListings,
  defaultClassifiedFilters,
  queryClassifiedListings,
  relatedClassifiedListings,
  type ClassifiedFilters,
} from '../app/features/game-accounts/services/game-account-classifieds'

const query = (filters: Partial<ClassifiedFilters> = {}) => queryClassifiedListings({ ...defaultClassifiedFilters, ...filters })

describe('game account classifieds sample data', () => {
  it('has 60 fictional records with stable IDs and game-specific classifications', () => {
    expect(classifiedListings).toHaveLength(60)
    expect(new Set(classifiedListings.map(listing => listing.id)).size).toBe(60)
    for (const game of classifiedGames) {
      const listings = classifiedListings.filter(listing => listing.gameId === game.id)
      expect(listings).toHaveLength(10)
      for (const listing of listings) {
        expect(listing.id).toMatch(/^sample-/)
        expect(listing.seller).toMatch(/^Demo /)
        expect(game.regions).toContain(listing.region)
        if (game.id === 'genshin-impact') {
          expect(listing.rank).toBeNull()
          expect(listing.level).toBeLessThanOrEqual(60)
        } else {
          expect(game.ranks).toContain(listing.rank)
        }
      }
    }
  })

  it('searches a localized and width-normalized query across item and game fields', () => {
    const result = query({ query: 'ＶＡＬＯＲＡＮＴ  สาย Sentinel' })
    expect(result.items.map(listing => listing.id)).toEqual(['sample-valorant-01', 'sample-valorant-09'])
    expect(query({ query: 'Alice', gameId: 'rov' }).items.map(listing => listing.id)).toEqual(['sample-rov-01', 'sample-rov-10'])
  })

  it('combines exact rank, region, game and inclusive bounds', () => {
    const result = query({
      gameId: 'pubg-mobile', rank: ' Ace Master ', region: 'Asia', currency: 'THB',
      minPrice: '3200', maxPrice: '3200', minLevel: '72', maxLevel: '72',
      minSkinCount: '67', maxSkinCount: '67',
    })
    expect(result.items.map(listing => listing.id)).toEqual(['sample-pubg-mobile-01'])
    expect(query({ gameId: 'pubg-mobile', rank: 'Ace' }).total).toBe(2)
    expect(query({ gameId: 'genshin-impact', minSkinCount: '0', maxSkinCount: '0' }).total).toBe(1)
    expect(query({ gameId: 'rov', minLevel: '31', maxLevel: '29' }).total).toBe(0)
    expect(query({ maxPrice: '600', pageSize: 60 }).items.every(item => item.currency === 'THB' && item.priceMinor <= 60_000)).toBe(true)
  })

  it('groups mixed currencies for price ordering or sorts within an explicitly picked currency', () => {
    const orders = ['price-asc', 'price-desc'] as const
    for (const order of orders) {
      const all = query({ sort: order, pageSize: 60 }).items
      expect([...new Set(all.map(item => item.currency))]).toEqual(classifiedCurrencies)
      const prices = query({ currency: 'USD', sort: order, pageSize: 60 }).items.map(item => item.priceMinor)
      expect(prices).toEqual([...prices].sort((a, b) => order === 'price-asc' ? a - b : b - a))
    }
  })

  it('orders by date and skin count, paginates with no repeats and clamps stale page numbers', () => {
    const first = query()
    const second = query({ page: 2 })
    expect(first).toMatchObject({ page: 1, pageSize: 9, totalPages: 7, total: 60 })
    expect(first.items.some(item => second.items.some(next => next.id === item.id))).toBe(false)
    expect(first.items.map(item => item.listedAt)).toEqual(first.items.map(item => item.listedAt).sort().reverse())
    expect(query({ sort: 'skins' }).items[0]?.skinCount).toBe(95)
    expect(query({ page: 999, gameId: 'rov' })).toMatchObject({ page: 2, totalPages: 2 })
    expect(query({ page: 7, query: 'zzzzzz' })).toMatchObject({ page: 1, total: 0, items: [] })
  })

  it('shows related listings from the same title and excludes the current one', () => {
    const listing = classifiedListings.find(item => item.id === 'sample-valorant-01')!
    const related = relatedClassifiedListings(listing)
    expect(related).toHaveLength(3)
    expect(related.every(item => item.gameId === listing.gameId && item.id !== listing.id)).toBe(true)
  })
})
