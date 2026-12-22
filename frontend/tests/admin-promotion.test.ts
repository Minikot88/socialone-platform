import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminRecordForm from '../app/features/admin/components/AdminRecordForm.vue'
import { api } from '../app/adapters/http/api'
import { makeI18n } from '../app/i18n'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount / 100) }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', permissions: ['finance'] } }) }))
const mockApi = vi.mocked(api)

const mountPackage = async () => mount(AdminRecordForm, {
  global: { plugins: [await makeI18n('th')] },
  props: { menu: 'packages', row: { id: 'package:12', label: 'Synthetic package', status: 'published', promotion: 8500 } },
})

describe('Admin package promotion clearing', () => {
  beforeEach(() => { mockApi.mockReset(); vi.spyOn(window, 'confirm').mockReturnValue(true) })
  afterEach(() => vi.restoreAllMocks())

  it('preserves the current promotion unless staff explicitly selects clear', async () => {
    mockApi.mockResolvedValue({ ok: true })
    const page = await mountPackage()
    await flushPromises()
    expect(page.text()).toContain('85')
    await page.find('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('admin/game-price', expect.objectContaining({
      body: { id: 12, mode: 'fixed', amount: 0, confirmed: true }, csrf: 'fixture-csrf',
    }))

    await page.find('input[type="checkbox"]').setValue(true)
    await page.find('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('admin/game-price', expect.objectContaining({
      body: { id: 12, mode: 'fixed', amount: 0, promotion: '', confirmed: true }, csrf: 'fixture-csrf',
    }))
    page.unmount()
  })
})
import ProviderCatalog from '../app/features/admin/components/ProviderCatalog.vue'

const fixturePackage = (promotion: number | null) => ({
  id: 1, game_name: 'Fixture game', name: 'Fixture package', source: 'fixture',
  cost: '50.00', retail: 10000, promotion, published: 1,
})
const mountProviderCatalog = async () => mount(ProviderCatalog, {
  props: { providerAccess: false, catalogAccess: true },
  global: { plugins: [await makeI18n('th')], stubs: { SocialCatalogAdmin: true } },
})

describe('ProviderCatalog promotion clearing', () => {
  beforeEach(() => { mockApi.mockReset(); vi.spyOn(window, 'confirm').mockReturnValue(true) })
  afterEach(() => vi.restoreAllMocks())
  it('refreshes selected package after clear and does not repeat clear on the next save', async () => {
    let promotion: number | null = 8500
    mockApi.mockImplementation(async (path, options) => {
      if (path === 'admin/game-catalog') return { packages: [fixturePackage(promotion)] }
      if (path === 'admin/game-price') { if (promotion !== null) { expect(options?.body).toMatchObject({ id: 1, promotion: '', confirmed: true }); promotion = null } else { expect(options?.body).not.toHaveProperty('promotion'); expect(options?.body).toHaveProperty('confirmed', true) }; return { ok: true } }
      return {}
    })
    const page = await mountProviderCatalog(); await flushPromises()
    await page.find('details button').trigger('click'); await flushPromises()
    await page.find('input[type="checkbox"]').setValue(true)
    await page.find('form').trigger('submit'); await flushPromises()
    expect(page.text()).not.toContain('85 THB')
    expect(page.find('input[type="checkbox"]').exists()).toBe(false)
    expect(page.text()).toContain('บันทึกแล้ว')
    expect(page.find('form').exists()).toBe(true)
    await page.find('form').trigger('submit'); await flushPromises()
    const priceCalls = mockApi.mock.calls.filter(([path]) => path === 'admin/game-price')
    expect(priceCalls).toHaveLength(2)
    expect(priceCalls.at(-1)?.[1]?.body).not.toHaveProperty('promotion')
    page.unmount()
  })
  it('keeps clear intent after a failed write and hides stale selection after reload failure', async () => {
    mockApi.mockResolvedValueOnce({ packages: [fixturePackage(8500)] })
      .mockRejectedValueOnce(new Error('write rejected')).mockResolvedValueOnce({ ok: true })
      .mockRejectedValueOnce(new Error('catalog unavailable'))
    const page = await mountProviderCatalog(); await flushPromises()
    await page.find('details button').trigger('click'); await flushPromises()
    await page.find('input[type="checkbox"]').setValue(true)
    await page.find('form').trigger('submit'); await flushPromises()
    expect((page.find('input[type="checkbox"]').element as HTMLInputElement).checked).toBe(true)
    expect(page.find('[role="alert"]').text()).toBe('write rejected')
    await page.find('form').trigger('submit'); await flushPromises()
    const priceCalls = mockApi.mock.calls.filter(([path]) => path === 'admin/game-price')
    expect(priceCalls).toHaveLength(2)
    expect(priceCalls.map(([, options]) => options?.body)).toEqual([
      { id: 1, mode: 'percentage', amount: 0, promotion: '', confirmed: true },
      { id: 1, mode: 'percentage', amount: 0, promotion: '', confirmed: true },
    ])
    expect(page.find('[role="alert"]').text()).toBe('catalog unavailable')
    expect(page.text()).not.toContain('85 THB')
    expect(page.find('input[type="checkbox"]').exists()).toBe(false)
    page.unmount()
  })
  it('sends no price request when confirmation is declined', async () => {
    vi.mocked(window.confirm).mockReturnValue(false)
    mockApi.mockResolvedValueOnce({ packages: [fixturePackage(null)] })
    const page = await mountProviderCatalog(); await flushPromises()
    await page.find('details button').trigger('click'); await flushPromises()
    await page.find('form').trigger('submit'); await flushPromises()
    expect(window.confirm).toHaveBeenCalledOnce()
    expect(mockApi.mock.calls.some(([path]) => path === 'admin/game-price')).toBe(false)
    page.unmount()
  })
})




