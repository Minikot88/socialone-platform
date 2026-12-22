import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import ShopCart from '../app/features/cart/components/ShopCart.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount) }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({
  account: { csrf: 'fixture-csrf', balance: 10000, role: 'customer' }, refresh: vi.fn(),
}) }))

it('shows the separately disclosed checkout fee in the reviewed cart total', async () => {
  vi.mocked(api).mockImplementation(async (path: string) => {
    if (path === 'shop/cart') return {
      items: [{ id: 7, name: 'Fixture code', price: 1000, quantity: 1, stock: 1 }],
      wallet_hold: null,
    }
    if (path === 'shop/cart-quote') return {
      quote_hash: 'a'.repeat(64), subtotal: 1000, discount: 0, fee: 13, total: 1013,
      coupon: '', items: [{ id: 7, name: 'Fixture code', price: 1000, quantity: 1 }],
    }
    return { ok: true }
  })
  const page = mount(ShopCart, { global: { plugins: [await makeI18n('th')] } })
  await flushPromises()
  const review = page.findAll('button').find(button => button.text().includes('ตรวจราคาตะกร้า'))
  expect(review).toBeDefined()
  await review!.trigger('click')
  await flushPromises()
  expect(page.text()).toContain('ค่าธรรมเนียมชำระเงิน')
  expect(page.text()).toContain('13')
  expect(page.text()).toContain('1013')
  page.unmount()
})
