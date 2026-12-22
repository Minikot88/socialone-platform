import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MyMarket from '../app/features/notifications/pages/MyMarket.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const session = vi.hoisted(() => ({ account: { role: 'customer', csrf: 'fixture-csrf' } }))
vi.mock('../app/adapters/http/api', async importOriginal => {
  const actual = await importOriginal<typeof import('../app/adapters/http/api')>()
  return { ...actual, api: vi.fn(), money: (amount: number) => String(amount / 100) }
})
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const state = reactive(session)
  return { useSession: () => state }
})

const mockApi = vi.mocked(api)
const delivered = { id: 41, product_name: 'Synthetic license', total: 1200, created: '2026-12-10T12:00:00Z', state: 'delivered', warranty: 'Synthetic terms' }
const mountPurchases = async () => {
  const page = mount(MyMarket, {
    props: { page: 'purchases' },
    global: { plugins: [await makeI18n('th')], stubs: { LocaleLink: true } },
  })
  await flushPromises()
  return page
}

describe('Customer purchase delivery privacy', () => {
  beforeEach(() => mockApi.mockReset())

  it('reveals a delivered code only after the customer requests it, then clears it when hidden', async () => {
    mockApi.mockResolvedValueOnce({ orders: [delivered] }).mockResolvedValueOnce({ code: 'SYNTHETIC-SECRET' })
    const page = await mountPurchases()
    expect(page.text()).not.toContain('SYNTHETIC-SECRET')
    expect(mockApi).toHaveBeenCalledWith('shop/orders')

    await page.get('button').trigger('click')
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('shop/orders/41/delivery')
    expect(page.text()).toContain('SYNTHETIC-SECRET')

    await page.get('button').trigger('click')
    expect(page.text()).not.toContain('SYNTHETIC-SECRET')
    page.unmount()
  })

  it('shows a delivery authorization error without exposing a code', async () => {
    mockApi.mockResolvedValueOnce({ orders: [delivered] }).mockRejectedValueOnce(new Error('database connection refused'))
    const page = await mountPurchases()
    await page.get('button').trigger('click')
    await flushPromises()

    expect(page.get('[role="alert"]').text()).toContain('ไม่สำเร็จ')
    expect(page.get('[role="alert"]').text()).not.toContain('database connection refused')
    expect(page.text()).not.toContain('SYNTHETIC-SECRET')
    expect(mockApi).toHaveBeenLastCalledWith('shop/orders/41/delivery')
    page.unmount()
  })

  it('does not offer delivery reveal for a non-delivered purchase', async () => {
    mockApi.mockResolvedValueOnce({ orders: [{ ...delivered, state: 'pending' }] })
    const page = await mountPurchases()
    expect(page.text()).not.toContain('แสดงรหัสที่ซื้อ')
    expect(mockApi).toHaveBeenCalledTimes(1)
    page.unmount()
  })

  it('offers an initial-load retry and recovers after the purchase API becomes available', async () => {
    mockApi.mockRejectedValueOnce(new Error('database connection refused')).mockResolvedValueOnce({ orders: [] })
    const page = await mountPurchases()
    expect(page.get('[role="alert"]').text()).toContain('ลองอีกครั้ง')
    expect(page.get('[role="alert"]').text()).not.toContain('database connection refused')

    await page.get('button').trigger('click')
    await flushPromises()

    expect(mockApi).toHaveBeenCalledTimes(2)
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.text()).toContain('สินค้าของฉันยังไม่มีสินค้า')
    page.unmount()
  })
})
