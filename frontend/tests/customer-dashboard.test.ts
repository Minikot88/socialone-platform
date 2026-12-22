import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CustomerDashboard from '../app/features/customer/pages/CustomerDashboard.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', async importOriginal => {
  const actual = await importOriginal<typeof import('../app/adapters/http/api')>()
  return { ...actual, api: vi.fn(), money: (amount: number) => `${amount / 100} THB` }
})

const mockApi = vi.mocked(api)
const snapshot = {
  metrics: { name: 'Synthetic Customer', balance: 12500, membership: 'Member', orders: 2, spent: 400, unread: 3 },
  recent: [],
  announcements: [],
}

describe('customer dashboard discovery', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => {
    mockApi.mockReset()
    vi.stubGlobal('location', { hostname: '127.0.0.1', port: '18015' })
    document.documentElement.dataset.fixtures = 'true'
  })

  it('shows account shortcuts and discoverable storefront destinations from the loaded account', async () => {
    mockApi.mockResolvedValue(snapshot)
    const page = mount(CustomerDashboard, {
      global: {
        plugins: [await makeI18n('th')],
        stubs: {
          LocaleLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(mockApi).toHaveBeenCalledWith('customer/dashboard')
    for (const destination of ['/deposit', '/cart', '/wallet', '/history', '/notifications', '/games', '/services', '/shop']) {
      expect(page.get(`a[href="${destination}"]`).exists()).toBe(true)
    }
    expect(page.text()).toContain('เครดิตทดลองบนเครื่อง')
    expect(page.text()).toContain('Synthetic Customer')
    page.unmount()
  })

  it.each([
    { locale: 'th', label: 'เครดิตทดลองบนเครื่อง' },
    { locale: 'en', label: 'Local Test Wallet credit' },
  ])('localizes test-only wallet labels in $locale', async ({ locale, label }) => {
    mockApi.mockResolvedValue(snapshot)
    const page = mount(CustomerDashboard, {
      global: {
        plugins: [await makeI18n(locale)],
        stubs: { LocaleLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' } },
      },
    })
    await flushPromises()

    expect(page.text()).toContain(label)
    expect(page.findAll('.customer-wallet-metric').length).toBe(1)
    page.unmount()
  })

  it('does not show fixture wallet balances or test deposit actions on the main local port', async () => {
    vi.stubGlobal('location', { hostname: '127.0.0.1', port: '18014' })
    mockApi.mockResolvedValue(snapshot)
    const page = mount(CustomerDashboard, {
      global: {
        plugins: [await makeI18n('th')],
        stubs: {
          LocaleLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(page.text()).not.toContain('เครดิตทดลองบนเครื่อง')
    expect(page.text()).not.toContain('125 THB')
    expect(page.find('a[href="/wallet"]').exists()).toBe(false)
    expect(page.find('a[href="/deposit"]').exists()).toBe(false)
    expect(page.text()).toContain('ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ')
    page.unmount()
  })

  it('shows localized failure copy instead of raw API details and retries safely', async () => {
    mockApi.mockRejectedValueOnce(new Error('database connection refused')).mockResolvedValueOnce(snapshot)
    const page = mount(CustomerDashboard, {
      global: {
        plugins: [await makeI18n('en')],
        stubs: { LocaleLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' } },
      },
    })
    await flushPromises()

    expect(page.get('[role="alert"]').text()).toContain('Please try again')
    expect(page.text()).not.toContain('database connection refused')
    await page.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.text()).toContain('Synthetic Customer')
    expect(mockApi).toHaveBeenCalledTimes(2)
    page.unmount()
  })
})
