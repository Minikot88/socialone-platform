import { beforeEach, describe, expect, it } from 'vitest'
import { localGameBalance, localGameHistory, localGameOrder } from '../app/adapters/mock/local-game-orders'
import type { Game } from '../app/adapters/http/api'

const games: Game[] = [{ id: 1, name: 'RoV', description: '', source: 'mock', category: null,
  packages: [{ id: 101, name: '100', retail: 4900 }] }]
describe('local game orders', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear() })
  it('validates, records once and masks the player identifier', () => {
    const body = { package_id: 101, uid: 'PLAYER1234', coupon: '', reference: 'test-1', mode: 'MOCK', expected_total: 4900 }
    expect(localGameOrder(games, 'game-quote', body)).toEqual({ total: 4900 })
    expect(localGameOrder(games, 'game-order', body)).toEqual({ id: 1 })
    expect(localGameOrder(games, 'game-order', body)).toEqual({ id: 1 })
    expect(localGameBalance()).toBe(95100)
    expect(localGameHistory()).toHaveLength(1)
    expect(localGameHistory()[0]?.uid).toBe('••••1234')
    expect(JSON.stringify(localStorage)).not.toContain('PLAYER1234')
  })
  it('rejects changed prices and unknown packages', () => {
    expect(() => localGameOrder(games, 'game-order', { package_id: 101, uid: '123', mode: 'MOCK',
      expected_total: 1, reference: 'test' })).toThrow()
    expect(() => localGameOrder(games, 'game-quote', { package_id: 999, uid: '123' })).toThrow()
    expect(localGameHistory()).toHaveLength(0)
  })
})
