import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, shallowRef } from 'vue'
import Shop from '../app/features/catalog/pages/Shop.vue'
import { makeI18n } from '../app/i18n'
import { createPinia } from 'pinia'
import { PublicKey, type PublicData } from '../app/public-data'
import { api } from '../app/adapters/http/api'
import type { Product } from '../app/services/market'
import { useSession } from '../app/stores/session'

const session = vi.hoisted(() => ({
  account: { id: 14, role: 'customer', csrf: 'fixture-csrf', balance: 5000 },
  refresh: vi.fn(),
}))
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount / 100) }))
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const state = reactive(session)
  return { useSession: () => state }
})
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {}, params: { locale: 'th' } }) }))

const product: Product = {
  id: 1, sku: 'TEST-1', name: 'Catalog name', price: 1000, warranty: 'Catalog terms', stock: 1,
  category: 'license', game: 'Test game', platform: 'Local', description: 'Synthetic product', region: 'Test', featured: false,
}
const quote = { product_id: 1, name: 'Reviewed name', price: 1100, warranty: 'Reviewed terms', quote_hash: 'a'.repeat(64) }
const revised = { ...quote, name: 'Revised name', price: 1200, warranty: 'Revised terms', quote_hash: 'b'.repeat(64) }
const oldQuoteConflict = () => new Error('SHOP_QUOTE_CHANGED', { cause: 'SHOP_QUOTE_CHANGED' })
const readRoute = 'shop/products/1/checkout-quote'
const submitRoute = 'shop/products/1/checkout'
const mockApi = vi.mocked(api)
const requests = () => mockApi.mock.calls.filter(([route]) => route === submitRoute)
const catalog = (item = product) => ({ shop: { products: [item], recommended: [] } })

async function mountShop(snapshot = shallowRef<PublicData>(), initialCartQuantity = 0, initialCartBusy = false, realCart = false) {
  const stubs = {
    LocaleLink: true,
    MediaCover: true,
    ...(!realCart ? {
      ShopCart: defineComponent({
        template: '<div />',
        emits: ['purchased', 'quantity-changed', 'cart-mutated', 'mutation-busy'],
        mounted() {
          this.$emit('quantity-changed', initialCartQuantity)
          if (initialCartBusy) this.$emit('mutation-busy', true)
        },
      }),
    } : {}),
  }
  const page = mount(Shop, {
    global: {
      plugins: [createPinia(), await makeI18n('th')],
      provide: { [PublicKey]: snapshot },
      stubs,
    },
  })
  await flushPromises()
  return page
}

describe('Single-product shop confirmation', () => {
  beforeEach(() => {
    session.account.balance = 5000
    session.refresh.mockReset()
    mockApi.mockReset().mockResolvedValueOnce(catalog()).mockResolvedValueOnce({ ids: [] })
  })

  it('disables product add when the server cart reports the aggregate quantity limit', async () => {
    const page = await mountShop(shallowRef<PublicData>(), 20)
    const add = page.get<HTMLButtonElement>('.product-actions button:not(.primary)')
    expect(add.element.disabled).toBe(true)
    page.unmount()
  })

  it('disables product actions while the cart reports a pending mutation', async () => {
    const page = await mountShop(shallowRef<PublicData>(), 0, true)
    expect(page.get<HTMLButtonElement>('.product-actions .primary').element.disabled).toBe(true)
    expect(page.get<HTMLButtonElement>('.product-actions button:not(.primary)').element.disabled).toBe(true)
    page.unmount()
  })

  it('refreshes the server quantity and skips a redundant add when the cart is already full', async () => {
    mockApi.mockResolvedValueOnce({ items: [{ id: 9, quantity: 20 }] })
    const page = await mountShop()
    const add = page.get<HTMLButtonElement>('.product-actions button:not(.primary)')
    await add.trigger('click')
    await flushPromises()
    expect(add.element.disabled).toBe(true)
    expect(mockApi.mock.calls.filter(([route]) => route.startsWith('shop/cart/'))).toHaveLength(0)
    expect(mockApi.mock.calls.filter(([route]) => route === 'shop/cart')).toHaveLength(1)
    page.unmount()
  })

  it('announces the updated cart count after a confirmed product add', async () => {
    mockApi.mockResolvedValueOnce({ items: [{ id: 1, quantity: 2 }] }).mockResolvedValueOnce({ ok: true })
    const page = await mountShop()
    const status = page.get('[data-test="shop-cart-count-status"]')
    expect(status.text().trim()).toBe('')

    await page.get<HTMLButtonElement>('.product-actions button:not(.primary)').trigger('click')
    await flushPromises()
    expect(status.text()).toContain('3')
    expect(status.attributes('role')).toBe('status')
    expect(status.attributes('aria-live')).toBe('polite')
    expect(status.attributes('aria-atomic')).toBe('true')
    page.unmount()
  })

  it('uses one embedded cart announcer across add, decrement, and add back to the same count', async () => {
    let cartCount = 1
    mockApi.mockReset().mockImplementation(async (route, options) => {
      if (route === 'shop/cart') return { items: cartCount ? [{ id: 1, name: product.name, price: 1000, quantity: cartCount, stock: 5 }] : [] }
      if (route === 'shop/cart/1') {
        cartCount = (options?.body as { quantity: number }).quantity
        return { ok: true }
      }
      if (route.startsWith('market/render-snapshot')) return catalog()
      if (route === 'shop/wishlist') return { ids: [] }
      throw new Error('Unexpected route: ' + route)
    })
    const page = await mountShop(shallowRef<PublicData>(), 0, false, true)
    const shopStatus = page.get('[data-test="shop-cart-count-status"]')
    expect(shopStatus.text().trim()).toBe('')

    await page.get<HTMLButtonElement>('.product-actions button:not(.primary)').trigger('click')
    await flushPromises()
    expect(shopStatus.text()).toContain('2')

    await page.get<HTMLButtonElement>('button[aria-label="ลดจำนวน Catalog name"]').trigger('click')
    await flushPromises()
    expect(shopStatus.text()).toContain('1')
    expect(page.findAll('[role="status"]')).toHaveLength(1)

    await page.get<HTMLButtonElement>('.product-actions button:not(.primary)').trigger('click')
    await flushPromises()
    expect(shopStatus.text()).toContain('2')
    expect(page.findAll('[role="status"]')).toHaveLength(1)
    page.unmount()
  })

  it('displays quoted terms and requires an explicit second confirmation after a stale response', async () => {
    mockApi.mockResolvedValueOnce(quote).mockRejectedValueOnce(oldQuoteConflict()).mockResolvedValueOnce(revised)
    const page = await mountShop()
    await page.get('.product-actions .primary').trigger('click')
    await flushPromises()
    const panel = page.get('.checkout-panel')
    expect(panel.text()).toContain('Reviewed name')
    expect(panel.text()).toContain('Reviewed terms')
    expect(panel.text()).toContain('11')
    expect(panel.text()).not.toContain('Catalog terms')
    await panel.get('.primary').trigger('click')
    await flushPromises()
    expect(requests()).toHaveLength(1)
    expect(requests()[0]?.[1]).toEqual({
      body: { request_id: expect.any(String), quote_hash: quote.quote_hash }, csrf: 'fixture-csrf',
    })
    expect(mockApi.mock.calls.filter(([route]) => route === readRoute)).toHaveLength(2)
    expect(panel.text()).toContain('Revised name')
    expect(panel.text()).toContain('Revised terms')
    expect(panel.text()).toContain('12')
    expect(panel.get('[role="alert"]').text()).not.toBe('SHOP_QUOTE_CHANGED')
    mockApi.mockResolvedValueOnce({ id: 42 }).mockResolvedValueOnce(catalog()).mockResolvedValueOnce({ ids: [] })
    await panel.get('.primary').trigger('click')
    await flushPromises()
    expect(requests()).toHaveLength(2)
    expect(requests()[1]?.[1]?.body).toMatchObject({ quote_hash: revised.quote_hash })
    expect(page.text()).toContain('#42')
    expect(session.refresh).toHaveBeenCalledOnce()
    page.unmount()
  })

  it('retries the original POST after an uncertain response when the wallet is low and catalog shows sold out', async () => {
    const snapshot = shallowRef<PublicData>()
    mockApi.mockResolvedValueOnce(quote).mockImplementationOnce(async () => {
      useSession().account!.balance = 0
      snapshot.value = {
        ...catalog({ ...product, stock: 0 }),
        locale: 'th', page: 'shop', fixtures: true, catalog: { games: [], services: [] }, articles: [], faq: [], locales: [],
      }
      throw new Error('Timed out', { cause: new DOMException('Timeout', 'TimeoutError') })
    })
    const page = await mountShop(snapshot)
    await page.get('.product-actions .primary').trigger('click')
    await flushPromises()
    const confirm = page.get<HTMLButtonElement>('.checkout-panel .primary')
    await confirm.trigger('click')
    await flushPromises()
    expect(requests()).toHaveLength(1)
    expect(confirm.element.disabled).toBe(false)
    expect(page.get<HTMLButtonElement>('.product-actions .primary').element.disabled).toBe(true)
    mockApi.mockResolvedValueOnce({ id: 43 }).mockResolvedValueOnce(catalog({ ...product, stock: 0 }))
      .mockResolvedValueOnce({ ids: [] })
    await confirm.trigger('click')
    await flushPromises()
    expect(requests()).toHaveLength(2)
    expect(requests()[1]).toEqual(requests()[0])
    expect(mockApi.mock.calls.filter(([route]) => route === readRoute)).toHaveLength(1)
    expect(mockApi.mock.calls.map(([route]) => route)).not.toContain('shop/products')
    expect(page.text()).toContain('#43')
    page.unmount()
  })

  it('disables confirmation if refreshing a stale quote fails', async () => {
    mockApi.mockResolvedValueOnce(quote).mockRejectedValueOnce(oldQuoteConflict()).mockRejectedValueOnce(new Error('Quote unavailable'))
    const page = await mountShop()
    await page.get('.product-actions .primary').trigger('click')
    await flushPromises()
    await page.get('.checkout-panel .primary').trigger('click')
    await flushPromises()
    const confirm = page.get<HTMLButtonElement>('.checkout-panel .primary')
    expect(confirm.element.disabled).toBe(true)
    expect(page.text()).toContain('Quote unavailable')
    expect(page.get('.checkout-panel').text()).not.toContain('Reviewed terms')
    await confirm.trigger('click')
    expect(requests()).toHaveLength(1)
    page.unmount()
  })
})
