import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRecentShopViews } from '../app/stores/recent-shop-views'

describe('volatile recent shop views', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('starts empty and records only positive stable product IDs for a customer', () => {
    const recent = useRecentShopViews()

    recent.record(12)
    expect(recent.productIds).toEqual([])

    recent.syncIdentity(7, 'customer')
    recent.record(12)
    recent.record(0)
    recent.record(Number.MAX_SAFE_INTEGER + 1)

    expect(recent.productIds).toEqual([12])
  })

  it('deduplicates to most recent order and keeps at most six product IDs', () => {
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')

    for (const id of [1, 2, 3, 4, 5, 6, 7]) recent.record(id)
    recent.record(4)

    expect(recent.productIds).toEqual([4, 7, 6, 5, 3, 2])
  })

  it('clears history when customer identity changes or leaves customer scope', () => {
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(12)

    recent.syncIdentity(8, 'customer')
    expect(recent.productIds).toEqual([])
    recent.record(13)
    recent.syncIdentity(8, 'staff')
    expect(recent.productIds).toEqual([])
    recent.record(14)
    expect(recent.productIds).toEqual([])
  })

  it('clears history on sign out and gives each Pinia app scope a fresh list', () => {
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(12)
    recent.syncIdentity(null, null)
    expect(recent.productIds).toEqual([])

    setActivePinia(createPinia())
    expect(useRecentShopViews().productIds).toEqual([])
  })
})
