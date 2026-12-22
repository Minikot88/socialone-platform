import { computed } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { useV49MockStore } from '../app/features/reference-review/v49/mock-store'
import { canonicalDestination } from '../app/features/reference-review/v49/navigation'

describe('V49 shared workflow state', () => {
  it('updates derived cart, wallet and order views after mutations', () => {
    setActivePinia(createPinia())
    const store = useV49MockStore()
    const cart = computed(() => store.repositories.orders.cart())
    const balance = computed(() => store.repositories.wallet.balanceMinor())
    const orders = computed(() => store.repositories.orders.list())
    const initial = balance.value
    expect(cart.value).toHaveLength(0)
    expect(orders.value).toHaveLength(0)
    store.repositories.orders.addToCart('game-pack-100', 1)
    expect(cart.value).toHaveLength(1)
    store.repositories.orders.checkout({ requestId: 'reactivity-test', payment: 'wallet' })
    expect(cart.value).toHaveLength(0)
    expect(orders.value).toHaveLength(1)
    expect(balance.value).toBe(initial - 4900)
    store.reset()
    expect(orders.value).toHaveLength(0)
    expect(balance.value).toBe(initial)
  })

  it('maps shared navigation to canonical screens', () => {
    expect(canonicalDestination('/preview')).toBe('/preview/v49/1')
    expect(canonicalDestination('/preview/customer/cart')).toBe('/preview/v49/48')
    expect(canonicalDestination('/preview/admin/overview')).toBe('/preview/v49/72')
  })
})
