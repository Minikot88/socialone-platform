import { describe, expect, it } from 'vitest'
import { matchesGameQuery } from '../app/features/game-topup/services/game-catalog-search'

describe('game catalog search', () => {
  it('matches all terms regardless of order and repeated spacing', () => {
    expect(matchesGameQuery('Honkai: Star Rail', 'rail   honkai')).toBe(true)
    expect(matchesGameQuery('Honkai: Star Rail', 'rail   absent')).toBe(false)
  })

  it('normalizes full-width characters without breaking Thai substring search', () => {
    expect(matchesGameQuery('VALORANT', 'ＶＡＬＯＲＡＮＴ')).toBe(true)
    expect(matchesGameQuery('เติมเกม Genshin Impact', 'เกม   genshin')).toBe(true)
  })

  it('treats an empty query as matching every game', () => {
    expect(matchesGameQuery('Genshin Impact', '  ')).toBe(true)
  })
})
