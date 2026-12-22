import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Portal from '../app/features/admin-operations/pages/Portal.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const state = vi.hoisted(() => ({
  account: { role: 'customer', name: 'Test account', membership: 'Member', balance: 12500, csrf: 'fixture-csrf', permissions: [] },
  refresh: vi.fn(),
}))
vi.mock('../app/adapters/http/api', async importOriginal => {
  const actual = await importOriginal<typeof import('../app/adapters/http/api')>()
  return { ...actual, api: vi.fn(), money: (amount: number) => `${amount / 100} THB` }
})
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const session = reactive(state)
  return { useSession: () => session }
})
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))
vi.mock('../app/features/admin/components/WalletDeposits.vue', () => ({ default: { template: '<div data-test="wallet-deposits" />' } }))

const mockApi = vi.mocked(api)
const setEnvironment = (port: string, fixtures: boolean) => {
  vi.stubGlobal('location', { hostname: '127.0.0.1', port })
  document.documentElement.dataset.fixtures = String(fixtures)
}
const mountPortal = async (pageName: 'wallet' | 'services' | 'admin') => {
  const page = mount(Portal, {
    props: { page: pageName },
    global: { plugins: [await makeI18n('th')], stubs: { LocaleLink: true } },
  })
  await flushPromises()
  return page
}

describe('legacy customer Portal test wallet gate', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => {
    state.account.role = 'customer'
    mockApi.mockReset()
  })

  it('reads explicitly classified simulated revenue for the operations view', async () => {
    state.account.role = 'admin'
    mockApi.mockResolvedValue({ stats: { test_revenue: 12500, revenue: 99900 } })
    const page = await mountPortal('admin')
    expect(mockApi).toHaveBeenCalledWith('admin/dashboard')
    expect(page.text()).toContain('รายได้จำลอง')
    expect(page.text()).toContain('125 THB')
    expect(page.text()).not.toContain('999 THB')
    page.unmount()
  })

  it('does not request or render wallet data and deposit actions on the main port', async () => {
    setEnvironment('18014', true)
    const page = await mountPortal('wallet')
    expect(mockApi).not.toHaveBeenCalled()
    expect(page.text()).toContain('ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ')
    expect(page.text()).not.toContain('TEST WALLET')
    expect(page.text()).not.toContain('125 THB')
    expect(page.find('form').exists()).toBe(false)
    expect(page.find('[data-test="wallet-deposits"]').exists()).toBe(false)
    page.unmount()
  })

  it('keeps the TEST wallet workflow available on isolated fixture QA', async () => {
    setEnvironment('18015', true)
    mockApi.mockResolvedValue({ balance: 12500, ledger: [] })
    const page = await mountPortal('wallet')
    expect(mockApi).toHaveBeenCalledWith('wallet')
    expect(page.text()).toContain('TEST WALLET')
    expect(page.text()).toContain('125 THB')
    expect(page.find('form').exists()).toBe(true)
    expect(page.find('[data-test="wallet-deposits"]').exists()).toBe(true)
    page.unmount()
  })

  it('keeps simulated service-order controls off the main port', async () => {
    setEnvironment('18014', true)
    mockApi.mockResolvedValue({ services: [{ id: 3, name: 'Fixture service', source: '24social', platform: 'Instagram', category: 'Likes', price: 100, unit: 'each', description: 'Fixture', minimum: 1, maximum: 10 }] })
    const page = await mountPortal('services')
    expect(mockApi).not.toHaveBeenCalled()
    expect(page.text()).not.toContain('TEST WALLET')
    expect(page.text()).not.toContain('Checkout จำลอง')
    expect(page.get('[role="status"]').text()).toBe('ไม่พร้อมให้บริการ')
    expect(page.text()).not.toContain('ช่องทางชำระเงินหรือเติมเงิน')
    expect(page.text()).not.toContain('Fixture service')
    expect(page.find('button').exists()).toBe(false)
    page.unmount()
  })
})
