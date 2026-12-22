import { describe, expect, it } from 'vitest'
import { createV49MockRepositories } from '../app/features/reference-review/v49/mock-repositories'
import { isMockSnapshot } from '../app/features/reference-review/v49/mock-persistence'

describe('V49 local snapshot', () => {
  it('restores customer, commerce, activity and admin state without credentials or notes', () => {
    const source = createV49MockRepositories()
    source.customer.login('private@example.test')
    source.customer.updateProfile('Tester')
    source.customer.toggleFavorite('game-pack-350')
    source.customer.markNotificationRead('NTF-01')
    source.wallet.credit(10000, 'private-request', 'private-wallet-note')
    source.orders.addToCart('game-pack-100', 1, 'private-uid')
    source.orders.checkout({ requestId: 'private-checkout', payment: 'wallet' })
    source.orders.addToCart('game-pack-350', 2, 'private-phone')
    source.activities.setStatus('ACT-04', 'published')
    const snapshot = source.snapshot({ 92: [{ id: 'V49-NEW-1', name: 'Demo', status: 'ร่าง', updated: 'Today' }] })
    const serialized = JSON.stringify(snapshot)
    for (const secret of ['private@example.test', 'private-request', 'private-wallet-note', 'private-uid', 'private-checkout', 'private-phone']) {
      expect(serialized).not.toContain(secret)
    }
    expect(isMockSnapshot(JSON.parse(serialized))).toBe(true)
    const restored = createV49MockRepositories()
    expect(restored.restore(JSON.parse(serialized))?.[92]?.[0]?.name).toBe('Demo')
    expect(restored.customer.profile().displayName).toBe('Tester')
    expect(restored.customer.favorites()).toEqual(source.customer.favorites())
    expect(restored.customer.notifications()[0]?.read).toBe(true)
    expect(restored.wallet.balanceMinor()).toBe(source.wallet.balanceMinor())
    expect(restored.orders.list()).toHaveLength(1)
    expect(restored.orders.cart()[0]?.quantity).toBe(2)
    expect(restored.activities.list().find(a => a.id === 'ACT-04')?.status).toBe('published')
    expect(restored.customer.auth().email).toBe('sample@example.test')
  })

  it('rejects corrupt or incompatible snapshots without changing the repository', () => {
    const repo = createV49MockRepositories()
    const before = repo.snapshot()
    expect(repo.restore({ ...before, balance: -1 })).toBeUndefined()
    expect(repo.restore({ ...before, version: 2 })).toBeUndefined()
    expect(repo.restore({ ...before, cart: [{ itemId: 'x', quantity: 0, unitPriceMinor: 10 }] })).toBeUndefined()
    expect(repo.snapshot()).toEqual(before)
  })
})
