import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import V49UtilityMarket from '../app/features/reference-review/v49/V49UtilityMarket.vue'
import V49WorkflowScreen from '../app/features/reference-review/v49/V49WorkflowScreen.vue'
import { useV49MockStore } from '../app/features/reference-review/v49/mock-store'
import { v49Screen } from '../app/features/reference-review/v49/screen-registry'

function openStore() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return { pinia, store: useV49MockStore() }
}

describe('V49 mobile and prepaid markets', () => {
  beforeEach(() => localStorage.clear())

  it('requires a 10-digit mobile number before adding a recharge product', async () => {
    const { pinia, store } = openStore()
    const page = mount(V49UtilityMarket, { props: { market: 'mobile', page: 'catalog' }, global: { plugins: [pinia] } })

    await page.get('input[type="tel"]').setValue('08123')
    await page.get('form').trigger('submit')
    expect(page.get('[role="alert"]').text()).toContain('10 หลัก')
    expect(store.repositories.orders.cart()).toEqual([])

    await page.get('input[type="tel"]').setValue('0812345678')
    await page.get('form').trigger('submit')
    expect(page.get('[role="status"]').text()).toContain('ตะกร้า')
    expect(store.repositories.orders.cart()).toEqual([{ itemId: 'mobile-100', quantity: 1, unitPriceMinor: 10_000, note: 'AIS · 0812345678' }])
  })

  it('creates a pending prepaid order without exposing a usable code', async () => {
    const { pinia, store } = openStore()
    const page = mount(V49UtilityMarket, { props: { market: 'prepaid', page: 'catalog' }, global: { plugins: [pinia] } })

    await page.get('[data-action="buy-now"]').trigger('click')

    expect(store.repositories.orders.list()).toHaveLength(1)
    expect(store.repositories.orders.list()[0]).toMatchObject({ payment: 'qr', status: 'pending', receiptAvailable: false })
    expect(page.text()).not.toContain('DEMO-CODE-')
  })
})

describe('V49 market workflows', () => {
  it('calculates social multi-link charges and debits once', async () => {
    const { pinia, store } = openStore()
    const page = mount(V49WorkflowScreen, { props: { screen: v49Screen(16)! }, global: { plugins: [pinia] } })

    await page.get('textarea').setValue('https://example.test/a\nhttps://example.test/b')
    await page.get('input[type="number"]').setValue(1000)
    await page.get('form').trigger('submit')
    await page.get('form').trigger('submit')

    expect(page.get('[role="status"]').text()).toContain('398.00')
    expect(store.repositories.wallet.balanceMinor()).toBe(60_200)
    expect(store.repositories.orders.list()).toHaveLength(1)
    expect(store.repositories.orders.cart()).toEqual([])
  })

  it('requires a UID before putting a game package in the cart', async () => {
    const { pinia, store } = openStore()
    const page = mount(V49WorkflowScreen, { props: { screen: v49Screen(9)! }, global: { plugins: [pinia] } })

    await page.get('form').trigger('submit')
    expect(page.get('[role="alert"]').text()).toContain('UID')
    await page.get('input[name="uid"]').setValue('PLAYER-1024')
    await page.get('form').trigger('submit')

    expect(store.repositories.orders.cart()[0]).toMatchObject({ itemId: 'game-pack-100', quantity: 1 })
  })

  it('validates a membership recipient before adding the selected plan', async () => {
    const { pinia, store } = openStore()
    const page = mount(V49WorkflowScreen, { props: { screen: v49Screen(27)! }, global: { plugins: [pinia] } })

    await page.get('input[name="recipient"]').setValue('not-an-email')
    await page.get('form').trigger('submit')
    expect(page.get('[role="alert"]').text()).toContain('อีเมล')
    expect(store.repositories.orders.cart()).toEqual([])

    await page.get('input[name="recipient"]').setValue('member@example.test')
    await page.get('form').trigger('submit')
    expect(store.repositories.orders.cart()[0]).toMatchObject({ itemId: 'membership-standard', quantity: 1 })
  })
})
