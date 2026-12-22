import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminCenter from '../app/features/admin/pages/AdminCenter.vue'
import AdminMarket from '../app/features/admin/pages/AdminMarket.vue'
import AdminRecordForm from '../app/features/admin/components/AdminRecordForm.vue'
import { api } from '../app/adapters/http/api'
import { makeI18n } from '../app/i18n'

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  route: { query: { section: 'products' } },
  replace: vi.fn(),
  confirm: vi.fn(() => true),
}))
vi.mock('../app/adapters/http/api', () => ({ api: mocks.api, money: (amount: number) => String(amount) }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', permissions: ['catalog', 'finance'] } }) }))
vi.mock('vue-router', () => ({ useRoute: () => mocks.route, useRouter: () => ({ replace: mocks.replace }) }))

const apiMock = vi.mocked(api)

describe('admin workspace actions', () => {
  beforeEach(() => {
    mocks.route.query = { section: 'products' }
    mocks.replace.mockReset()
    mocks.confirm.mockReset().mockReturnValue(true)
    apiMock.mockReset()
    vi.stubGlobal('confirm', mocks.confirm)
  })

  it('filters and pages the API listing, navigates by menu, and confirms authorized bulk changes', async () => {
    const pages: string[] = []
    apiMock.mockImplementation(async (path: string, options?: { body: object }) => {
      if (path === 'admin-center/menus') return { menus: [
        { id: 'products', bulk: true, editor: null }, { id: 'providers', bulk: false, editor: null },
      ], review: false, approve: false }
      if (path.startsWith('admin-center/lists/')) {
        pages.push(path)
        return { rows: [{ id: 'product:1', label: 'Fixture product', status: 'draft' }], total: 51, page: 1, size: 25 }
      }
      if (path === 'admin-center/bulk/products') return { ok: true, body: options?.body }
      throw new Error('Unexpected API request: ' + path)
    })

    const page = mount(AdminCenter, { global: {
      plugins: [await makeI18n('en'), createPinia()],
      stubs: { LocaleLink: true },
    } })
    await flushPromises()
    await page.get('input[type="search"]').setValue('fixture')
    await page.get('.business-admin-filters').trigger('submit')
    await flushPromises()
    expect(pages.at(-1)).toContain('q=fixture')
    await page.findAll('.business-admin-pages button').at(-1)!.trigger('click')
    await flushPromises()
    expect(pages.at(-1)).toContain('page=2')

    await page.get('tbody input[type="checkbox"]').setValue(true)
    const bulk = page.findAll('.business-admin-panel button').find(button => button.text().includes('Archive'))
    expect(bulk).toBeTruthy()
    await bulk!.trigger('click')
    await flushPromises()
    expect(mocks.confirm).toHaveBeenCalledOnce()
    expect(apiMock).toHaveBeenCalledWith('admin-center/bulk/products', {
      body: { ids: ['product:1'] }, csrf: 'fixture-csrf',
    })

    const provider = page.findAll('.business-admin-nav button').find(button => button.text() === 'Providers')
    await provider!.trigger('click')
    await flushPromises()
    expect(mocks.replace).toHaveBeenCalledWith({ query: { section: 'providers' } })
    expect(pages.at(-1)).toContain('lists/providers?')
    page.unmount()
  })

  it('submits a new service draft through the authorized record form and reports API failure', async () => {
    apiMock.mockRejectedValueOnce(new Error('service write denied'))
    const page = mount(AdminRecordForm, {
      global: { plugins: [await makeI18n('en')] },
      props: { menu: 'services' },
    })
    await page.get('input').setValue('Synthetic service')
    await page.get('input').trigger('input')
    const fields = page.findAll('input')
    await fields[1].setValue('games')
    await fields[2].setValue('PC')
    await page.get('textarea').setValue('Local fixture only')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('admin-center/services', expect.objectContaining({
      csrf: 'fixture-csrf',
      body: expect.objectContaining({ confirmed: true, id: null, name: 'Synthetic service', category: 'games', platform: 'PC' }),
    }))
    expect(page.get('[role="alert"]').text()).toBe('service write denied')
    page.unmount()
  })

  it('creates a draft product and reloads the saved product from the catalog API', async () => {
    mocks.route.query = { tab: 'products' }
    let saved = false
    apiMock.mockImplementation(async (path: string, options?: { body: object }) => {
      if (path === 'shop/staff/products' && !options) return { products: saved ? [{
        id: 44, sku: 'FIXTURE-44', name: 'Fixture Redeem', game: 'Game', category: 'redeem', description: 'fixture',
        platform: 'PC', region: 'TH', warranty: 'none', resale_record: 'approved mock listing', price: 100, cost: 0,
        state: 'draft', featured: false, stock: 0,
      }] : [] }
      if (path === 'shop/staff/products' && options) { saved = true; return { id: 44 } }
      throw new Error('Unexpected API request: ' + path)
    })
    const page = mount(AdminMarket, { global: {
      plugins: [await makeI18n('en')],
      stubs: { LocaleLink: true, ProviderCatalog: true, ShopFinance: true, SeoCenter: true, InventoryManager: true,
        AssetManager: true, GameContentCenter: true, GameContentDetails: true, SupportDesk: true, SocialCatalogAdmin: true },
    } })
    await flushPromises()
    const productForm = page.find('section.surface form')
    const productInputs = productForm.findAll('input')
    await productInputs[0].setValue('FIXTURE-44')
    await productInputs[1].setValue('Fixture Redeem')
    await productInputs[2].setValue('Game')
    const textareas = productForm.findAll('textarea')
    await textareas[0].setValue('Fixture description')
    await textareas[1].setValue('Warranty info')
    await productInputs[3].setValue('TH')
    await productInputs[4].setValue('PC')
    await productInputs[5].setValue('approved mock listing')
    await productForm.trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('shop/staff/products', expect.objectContaining({
      csrf: 'fixture-csrf', body: expect.objectContaining({ sku: 'FIXTURE-44', name: 'Fixture Redeem', state: 'draft' }),
    }))
    expect(apiMock).toHaveBeenCalledTimes(3)
    expect(page.text()).toContain('FIXTURE-44')
    expect(page.get('[role="status"]').text()).toContain('บันทึกสินค้าแล้ว')
    page.unmount()
  })
})
