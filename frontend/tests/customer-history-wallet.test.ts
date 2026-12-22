import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CustomerHistory from '../app/features/orders/pages/CustomerHistory.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const account = vi.hoisted(() => ({ account: { role: 'customer', balance: 12500, csrf: 'fixture-csrf' } }))
vi.mock('../app/adapters/http/api', async importOriginal => {
  const actual = await importOriginal<typeof import('../app/adapters/http/api')>()
  return { ...actual, api: vi.fn(), money: (amount: number) => `${amount / 100} THB` }
})
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const state = reactive(account)
  return { useSession: () => state }
})

const mockApi = vi.mocked(api)
const setEnvironment = (port: string, fixtures: boolean) => {
  vi.stubGlobal('location', { hostname: '127.0.0.1', port })
  document.documentElement.dataset.fixtures = String(fixtures)
}
const mountHistory = async (category: 'wallet' | 'payments' | 'refunds', locale = 'th') => {
  const page = mount(CustomerHistory, {
    props: { category },
    global: { plugins: [await makeI18n(locale)], stubs: { LocaleLink: true } },
  })
  await flushPromises()
  return page
}

describe('customer wallet and payment history environment gate', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => mockApi.mockReset())

  it('does not fetch or display wallet data or actions outside isolated QA', async () => {
    setEnvironment('18014', true)
    const page = await mountHistory('wallet')
    expect(mockApi).not.toHaveBeenCalled()
    expect(page.text()).toContain('ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ')
    expect(page.text()).not.toContain('TEST WALLET')
    expect(page.text()).not.toContain('125 THB')
    expect(page.find('form').exists()).toBe(false)
    expect(page.find('a').exists()).toBe(false)
    page.unmount()
  })

  it('shows wallet balance and sandbox history on isolated fixture QA only', async () => {
    setEnvironment('18015', true)
    mockApi.mockResolvedValue({ items: [{ reference: 'fixture-1', kind: 'test_deposit', name: 'Test deposit', status: 'paid', amount: 1000, created: '2026-12-11T00:00:00Z' }], more: false })
    const page = await mountHistory('wallet')
    expect(mockApi).toHaveBeenCalledWith('customer/history/wallet?page=1')
    expect(page.text()).toContain('TEST WALLET')
    expect(page.text()).toContain('125 THB')
    expect(page.text()).toContain('Test deposit')
    expect(page.find('form').exists()).toBe(true)
    page.unmount()
  })

  it('formats wallet history timestamps in the selected locale', async () => {
    setEnvironment('18015', true)
    const created = '2026-12-11T00:00:00Z'
    mockApi.mockResolvedValue({ items: [{ reference: 'fixture-2', kind: 'test_deposit', name: 'Test deposit', status: 'paid', amount: 1000, created }], more: false })
    const page = await mountHistory('wallet', 'en')
    const expected = new Date(created).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' })
    expect(page.get('.customer-reference').text()).toContain(expected)
    expect(page.get('.customer-reference').text()).not.toMatch(/[ก-๙]/)
    page.unmount()
  })

  it('filters sandbox entries and disables ambiguous statement exports outside QA', async () => {
    setEnvironment('18014', true)
    mockApi.mockResolvedValue({ items: [
      { reference: 'live-1', kind: 'order', name: 'Order payment', status: 'paid', amount: 1000, created: '2026-12-11T00:00:00Z' },
      { reference: 'fixture-1', kind: 'test_deposit', name: 'Test deposit', status: 'paid', amount: 2000, created: '2026-12-11T00:00:00Z' },
    ], more: false })
    const page = await mountHistory('payments')
    expect(page.text()).toContain('Order payment')
    expect(page.text()).not.toContain('Test deposit')
    expect(page.text()).not.toContain('ดาวน์โหลดใบสรุป CSV')
    page.unmount()
  })

  it('does not expose server details from statement export failures', async () => {
    setEnvironment('18015', false)
    mockApi.mockResolvedValue({ items: [], more: false })
    const page = await mountHistory('orders')
    expect(mockApi).toHaveBeenCalledWith('customer/history/orders?page=1')
    await vi.waitFor(() => expect(page.get('.customer-filter-actions button:last-child').attributes()).not.toHaveProperty('disabled'))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 500, json: async () => ({ error: 'database connection refused; password=secret' }),
    }))
    await page.get('.customer-filter-actions button:last-child').trigger('click')
    await vi.waitFor(() => expect(page.find('[role="alert"]').exists()).toBe(true))

    expect(page.get('[role="alert"]').text()).toContain('เชื่อมต่อไม่สำเร็จ')
    expect(page.get('[role="alert"]').text()).not.toContain('database connection refused')
    expect(page.get('[role="alert"]').text()).not.toContain('password=secret')
    page.unmount()
  })

  it('preserves an actionable Thai conflict message from statement export', async () => {
    setEnvironment('18015', false)
    mockApi.mockResolvedValue({ items: [], more: false })
    const page = await mountHistory('orders')
    await vi.waitFor(() => expect(page.get('.customer-filter-actions button:last-child').attributes()).not.toHaveProperty('disabled'))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 409, json: async () => ({ error: 'ข้อมูลสรุปเปลี่ยนแปลง โปรดลองใหม่' }),
    }))
    await page.get('.customer-filter-actions button:last-child').trigger('click')
    await vi.waitFor(() => expect(page.find('[role="alert"]').exists()).toBe(true))

    expect(page.get('[role="alert"]').text()).toBe('ข้อมูลสรุปเปลี่ยนแปลง โปรดลองใหม่')
    page.unmount()
  })
})
