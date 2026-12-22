import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n, locales } from '../app/i18n'
import ShopFinance from '../app/features/admin/components/ShopFinance.vue'

const mockApi = vi.hoisted(() => vi.fn())

vi.mock('../app/adapters/http/api', () => ({
  api: mockApi,
  money: (amount: number) => `THB ${(amount / 100).toFixed(2)}`,
}))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf' } }) }))
vi.mock('../app/features/admin/components/FinancialReport.vue', () => ({
  default: { name: 'FinancialReport', template: '<div data-test="financial-report" />' },
}))

const salesReport = {
  orders: [{
    id: 712, user_id: 45, product_name: 'Fixture code', total: 1234, cost: 500,
    state: 'delivered', refund_reason: 'Customer test request',
  }],
  totals: {
    orders: 1, test_sales: 12345, test_refunds: 300, estimated_test_margin: 9000,
    delivered_code_cost: 500, net_test_sales: 12045,
  },
}
const shopFinancePacks = import.meta.glob<Record<string, string>>('../i18n/locales/*/shopFinance.json', {
  eager: true, import: 'default',
})

async function mountShopFinance(code: string) {
  return mount(ShopFinance, { global: { plugins: [await makeI18n(code)] } })
}

describe('Shop finance localization', () => {
  beforeEach(() => {
    mockApi.mockReset()
    mockApi.mockImplementation(async (path: string) => path === 'shop/staff/sales' ? salesReport : { ok: true })
  })

  it('provides the same nonempty keys in all 14 locale packs', () => {
    expect(Object.keys(shopFinancePacks)).toHaveLength(14)
    const thai = shopFinancePacks['../i18n/locales/th/shopFinance.json']
    const keys = Object.keys(thai).sort()
    expect(keys).toHaveLength(16)
    for (const [path, pack] of Object.entries(shopFinancePacks)) {
      expect(Object.keys(pack).sort(), path).toEqual(keys)
      for (const key of keys) expect(pack[key].trim(), `${path}:${key}`).not.toBe('')
    }
  })

  it.each(['th', 'en', 'ar'])('renders translated TEST Wallet and refund fields in %s without changing amounts or state', async code => {
    const page = await mountShopFinance(code)
    await flushPromises()
    const t = page.vm.$t
    expect(page.text()).not.toContain('shopFinance.')
    for (const key of ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '011', '012']) {
      expect(page.text()).toContain(t(`shopFinance.${key}`))
    }
    expect(page.text()).toContain('Fixture code')
    expect(page.text()).toContain('#712')
    expect(page.text()).toContain('#45')
    expect(page.text()).toContain('delivered')
    expect(page.text()).toContain('THB 123.45')
    expect(page.text()).toContain('THB 3.00')
    expect(page.text()).toContain('THB 90.00')
    expect(page.text()).toContain('THB 12.34')
    expect(page.text()).not.toContain(t('shopFinance.016'))

    await page.get('input').setValue('test-code')
    await page.findAll('form')[0].trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenNthCalledWith(2, 'admin/coupon', {
      body: { code: 'TEST-CODE', discount: 5, active: 1 }, csrf: 'fixture-csrf',
    })
    expect(page.get('[role="status"]').text()).toBe(t('shopFinance.016'))

    await page.findAll('button').find(button => button.text() === t('shopFinance.012'))!.trigger('click')
    await page.findAll('textarea')[0].setValue('Customer requested refund')
    expect(page.text()).toContain(t('shopFinance.013'))
    expect(page.text()).toContain(t('shopFinance.014'))
    expect(page.text()).toContain(t('shopFinance.015'))
    await page.findAll('form').at(-1)!.trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenNthCalledWith(4, 'shop/staff/orders/712/refund', {
      body: { reason: 'Customer requested refund' }, csrf: 'fixture-csrf',
    })
    expect(page.get('[role="status"]').text()).toBe(t('shopFinance.016'))
    page.unmount()
  })

  it('keeps refunded sales outside the delivered-only refund action', async () => {
    mockApi.mockImplementation(async (path: string) => path === 'shop/staff/sales'
      ? { ...salesReport, orders: [{ ...salesReport.orders[0], state: 'refunded' }] }
      : { ok: true })
    const page = await mountShopFinance('en')
    await flushPromises()
    expect(page.text()).toContain('refunded')
    expect(page.findAll('button').some(button => button.text() === page.vm.$t('shopFinance.012'))).toBe(false)
    page.unmount()
  })

  it('acknowledges a successful refund if sales refresh fails and retries only the read', async () => {
    const refunded = { ...salesReport, orders: [{ ...salesReport.orders[0], state: 'refunded' }] }
    mockApi.mockResolvedValueOnce(salesReport)
      .mockResolvedValueOnce({ refunded: true, amount: 1234 })
      .mockRejectedValueOnce(new Error('Sales refresh failed'))
      .mockResolvedValueOnce(refunded)
    const page = await mountShopFinance('en')
    await flushPromises()
    const t = page.vm.$t
    await page.findAll('button').find(button => button.text() === t('shopFinance.012'))!.trigger('click')
    await page.get('textarea').setValue('Customer requested refund')
    const refundForm = page.get('.finance-sale form')
    await Promise.all([refundForm.trigger('submit'), refundForm.trigger('submit')])
    await flushPromises()

    expect(page.get('[role="status"]').text()).toBe(t('shopFinance.016'))
    expect(page.get('[role="alert"]').text()).toBe('Sales refresh failed')
    expect(page.find('textarea').exists()).toBe(false)
    expect(page.findAll('button').some(button => button.text() === t('shopFinance.012'))).toBe(false)
    await page.findAll('button').find(button => button.text() === t('ui.retry'))!.trigger('click')
    await flushPromises()
    expect(page.text()).toContain('refunded')
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(mockApi.mock.calls.map(([path]) => path)).toEqual([
      'shop/staff/sales', 'shop/staff/orders/712/refund', 'shop/staff/sales', 'shop/staff/sales',
    ])
    page.unmount()
  })

  it('keeps the refund reason and makes no refresh on a rejected refund', async () => {
    mockApi.mockResolvedValueOnce(salesReport).mockRejectedValueOnce(new Error('Refund denied'))
    const page = await mountShopFinance('en')
    await flushPromises()
    await page.findAll('button').find(button => button.text() === page.vm.$t('shopFinance.012'))!.trigger('click')
    await page.get('textarea').setValue('Customer requested refund')
    await page.get('.finance-sale form').trigger('submit')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Refund denied')
    expect(page.get('textarea').element.value).toBe('Customer requested refund')
    expect(page.find('[role="status"]').exists()).toBe(false)
    expect(mockApi).toHaveBeenCalledTimes(2)
    page.unmount()
  })

  it('keeps the new shop finance resource in the existing 14-locale registry', () => {
    expect(locales.map(locale => locale.code).sort()).toEqual(
      Object.keys(shopFinancePacks).map(path => path.split('/').at(-2)!).sort(),
    )
  })
})
