import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, getActivePinia, setActivePinia } from 'pinia'
import { shallowRef } from 'vue'
import { makeI18n } from '../app/i18n'
import { sampleLabel } from '../app/services/sample-label'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import DocumentDetail from '../app/features/activities/pages/DocumentDetail.vue'
import Shop from '../app/features/catalog/pages/Shop.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { Product } from '../app/services/market'
import { useRecentShopViews } from '../app/stores/recent-shop-views'
import { useSession } from '../app/stores/session'
import type { User } from '../app/adapters/http/api'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: (amount: number) => `฿${amount}` }))

const customer = (id: number) => ({ id, role: 'customer', csrf: 'test-csrf', permissions: [] }) as User
const product = (id: number, sku: string, name: string, stock: number): Product => ({
  id, sku, name, stock, image: null, category: 'license', game: 'Game', platform: 'PC',
  description: 'Description', region: 'Global', warranty: 'One year', price: 100, featured: false,
})

function publicSnapshot(overrides: Partial<PublicData> = {}): PublicData {
  return {
    locale: 'th', page: 'shop', fixtures: false,
    catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    ...overrides,
  }
}

async function mountDetail(path: string, data: PublicData) {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } },
    { path: '/:locale/shop', component: DocumentDetail, props: { domain: 'shop' } },
  ] })
  await router.push(path)
  await router.isReady()
  const provided = shallowRef(data)
  const wrapper = mount(DocumentDetail, {
    props: { domain: 'shop' },
    global: {
      plugins: [router, getActivePinia()!, await makeI18n('th')],
      components: { LocaleLink },
      provide: { [PublicKey]: provided },
      stubs: { MediaCover: true, MediaGallery: true },
    },
  })
  await flushPromises()
  return wrapper
}

describe('recent product view integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiMock.mockReset()
  })

  it('records only a current, matching, in-stock public shop detail for the signed-in customer', async () => {
    const session = useSession()
    session.account = customer(7)
    session.syncRecentShopViews()
    const data = publicSnapshot({
      detail: { id: 22, sku: 'SKU_22', name: 'Eligible product', stock: 2 },
      canonical_path: 'shop/SKU_22',
    })

    await mountDetail('/th/shop/SKU_22', data)

    expect(useRecentShopViews().productIds).toEqual([22])
    expect(apiMock).not.toHaveBeenCalled()
  })

  it('labels a sample direct shop detail', async () => {
    const page = await mountDetail('/th/shop/SKU_SAMPLE', publicSnapshot({
      detail: { id: 22, sku: 'SKU_SAMPLE', name: 'Sample product', is_sample: true },
    }))
    expect(page.get('.product-sample-label').text()).toBe(sampleLabel('th'))
    page.unmount()
  })

  it('clears views through real session identity and logout transitions', async () => {
    const session = useSession()
    const recent = useRecentShopViews()
    apiMock.mockResolvedValueOnce({ user: customer(7) })
    await session.login('first@example.test', 'password')
    recent.record(22)
    expect(recent.productIds).toEqual([22])

    apiMock.mockResolvedValueOnce({ user: customer(8) })
    await session.login('second@example.test', 'password')
    expect(recent.productIds).toEqual([])
    recent.record(23)
    apiMock.mockResolvedValueOnce({ user: customer(9) })
    await session.refresh()
    expect(recent.productIds).toEqual([])
    recent.record(24)
    apiMock.mockResolvedValueOnce({})
    await session.logout()
    expect(recent.productIds).toEqual([])
    expect(recent.customerId).toBeNull()
  })

  it.each([
    ['stale locale snapshot', '/de/shop/SKU_22', { locale: 'th', page: 'shop', canonical_path: 'shop/SKU_22' }],
    ['stale route snapshot', '/th/shop/SKU_23', { locale: 'th', page: 'shop', canonical_path: 'shop/SKU_22' }],
    ['out of stock detail', '/th/shop/SKU_22', { locale: 'th', page: 'shop', canonical_path: 'shop/SKU_22', stock: 0 }],
  ])('does not record %s', async (_caseName, path, overrides) => {
    const session = useSession()
    session.account = customer(7)
    session.syncRecentShopViews()
    const { stock = 2, ...snapshotOverrides } = overrides
    const data = publicSnapshot({
      ...snapshotOverrides,
      detail: { id: 22, sku: 'SKU_22', name: 'Product', stock },
    })

    await mountDetail(path, data)

    expect(useRecentShopViews().productIds).toEqual([])
    expect(apiMock).not.toHaveBeenCalled()
  })

  it('renders recent IDs only from the fresh eligible projection in recency order without extra requests', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const session = useSession()
    session.account = customer(7)
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(3)
    recent.record(1)
    recent.record(2)
    recent.record(4)

    const browse = product(2, 'SKU_2', 'Fresh browse name', 4)
    const recommended = product(2, 'SKU_2', 'Recommended duplicate name', 4)
    const availableOnlyInRecommendations = { ...product(1, 'SKU_1', 'Recommended product', 1), is_sample: true }
    const unavailable = product(3, 'SKU_3', 'Out of stock', 0)
    const archived = product(4, 'SKU_4', 'Archived product', 5)
    expect(recent.productIds).toContain(archived.id)
    const data = publicSnapshot({
      shop: { products: [browse, unavailable], recommended: [recommended, availableOnlyInRecommendations] },
    })
    apiMock.mockImplementation(async (path: string) => path.startsWith('market/render-snapshot')
      ? data : path === 'shop/wishlist' ? { ids: [] } : {})
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/shop', component: Shop },
      { path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } },
    ] })
    await router.push('/th/shop')
    await router.isReady()
    const wrapper = mount(Shop, {
      global: {
        plugins: [pinia, router, await makeI18n('th')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef(data) },
        stubs: { ShopCart: true, MediaCover: true },
      },
    })
    await flushPromises()

    const shelf = wrapper.get('[data-test="shop-recently-viewed"]')
    expect(shelf.findAll('h3').map(heading => heading.text())).toEqual(['Fresh browse name', 'Recommended product'])
    expect(shelf.findAll('.product-sample-label').map(label => label.text())).toEqual([sampleLabel('th')])
    expect(shelf.findAll('a').map(link => link.attributes('href'))).toEqual([
      '/th/shop/SKU_2?source_ref=1', '/th/shop/SKU_1?source_ref=1',
    ])
    expect(shelf.text()).not.toContain('Out of stock')
    expect(shelf.text()).not.toContain('Archived product')
    expect(shelf.text()).not.toContain('Recommended duplicate name')
    expect(apiMock).toHaveBeenCalledTimes(2)
  })

  it('hides recent products when refreshing the public Shop projection fails', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(2)
    const session = useSession()
    session.account = customer(7)
    const item = product(2, 'SKU_2', 'Possibly stale product', 1)
    const data = publicSnapshot({ shop: { products: [item], recommended: [] } })
    apiMock.mockRejectedValue(new Error('snapshot unavailable'))
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/shop', component: Shop },
      { path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } },
    ] })
    await router.push('/th/shop')
    await router.isReady()
    const wrapper = mount(Shop, {
      global: {
        plugins: [pinia, router, await makeI18n('th')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef(data) },
        stubs: { ShopCart: true, MediaCover: true },
      },
    })
    await flushPromises()

    expect(wrapper.find('[data-test="shop-recently-viewed"]').exists()).toBe(false)
    expect(wrapper.get('[role="alert"]').text()).toContain('snapshot unavailable')
    expect(apiMock).toHaveBeenCalledTimes(1)
  })

  it('hides the shelf while a customer search filter is active without extra requests', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(2)
    const session = useSession()
    session.account = customer(7)
    const item = product(2, 'SKU_2', 'Recent product', 1)
    const data = publicSnapshot({ shop: { products: [item], recommended: [] } })
    apiMock.mockImplementation(async (path: string) => path.startsWith('market/render-snapshot')
      ? data : path === 'shop/wishlist' ? { ids: [] } : {})
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/shop', component: Shop },
      { path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } },
    ] })
    await router.push('/th/shop?q=Recent')
    await router.isReady()
    const wrapper = mount(Shop, {
      global: {
        plugins: [pinia, router, await makeI18n('th')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef(data) },
        stubs: { ShopCart: true, MediaCover: true },
      },
    })
    await flushPromises()

    expect(wrapper.find('[data-test="shop-recently-viewed"]').exists()).toBe(false)
    expect(apiMock).toHaveBeenCalledTimes(2)
  })

  it('clears and hides recent products for a guest account', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const recent = useRecentShopViews()
    recent.syncIdentity(7, 'customer')
    recent.record(2)
    const session = useSession()
    session.account = null
    const item = product(2, 'SKU_2', 'Recent product', 1)
    const data = publicSnapshot({ shop: { products: [item], recommended: [] } })
    apiMock.mockImplementation(async (path: string) => path.startsWith('market/render-snapshot')
      ? data : path === 'shop/wishlist' ? { ids: [] } : {})
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/shop', component: Shop },
      { path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } },
    ] })
    await router.push('/th/shop')
    await router.isReady()
    const wrapper = mount(Shop, {
      global: {
        plugins: [pinia, router, await makeI18n('th')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef(data) },
        stubs: { ShopCart: true, MediaCover: true },
      },
    })
    await flushPromises()

    expect(recent.productIds).toEqual([])
    expect(wrapper.find('[data-test="shop-recently-viewed"]').exists()).toBe(false)
    expect(apiMock).toHaveBeenCalledTimes(1)
  })
})
