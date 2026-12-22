import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { shallowRef } from 'vue'
import Shop from '../app/features/catalog/pages/Shop.vue'
import DocumentDetail from '../app/features/activities/pages/DocumentDetail.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import { createPinia } from 'pinia'
import { PublicKey, type PublicData } from '../app/public-data'
import { api } from '../app/adapters/http/api'
import { sampleLabel } from '../app/services/sample-label'
import type { Product } from '../app/services/market'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => `฿${amount}` }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: null, refresh: vi.fn() }) }))

const product = (overrides: Partial<Product> = {}): Product => ({
  id: 21, sku: 'SKU_CODE-21', name: 'Recommended item', price: 490, stock: 2,
  category: 'license', game: 'Game', platform: 'PC', description: 'Description', region: 'Global',
  warranty: 'One year', featured: false, ...overrides,
})
const snapshot = (locale: string, recommendations: Product[]): PublicData => ({
  locale, page: 'shop', fixtures: false,
  catalog: { games: [], services: [] }, shop: { products: recommendations, recommended: recommendations },
  articles: [], faq: [], locales: [],
})
const mockApi = vi.mocked(api)

async function mountShop(path: string, recommendations: Product[], initialSnapshot?: PublicData) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/shop', component: Shop }],
  })
  await router.push(path)
  await router.isReady()
  if (!mockApi.getMockImplementation()) mockApi.mockResolvedValueOnce(snapshot(String(router.currentRoute.value.params.locale), recommendations))
  const provided = shallowRef(initialSnapshot)
  const wrapper = mount(Shop, {
    global: {
      plugins: [createPinia(), router, await makeI18n(String(router.currentRoute.value.params.locale))],
      components: { LocaleLink },
      provide: { [PublicKey]: provided },
    },
  })
  await flushPromises()
  return { wrapper, router, provided }
}

describe('Shop curated product recommendations', () => {
  beforeEach(() => mockApi.mockReset())

  it('shows localized published-slug and source-qualified SKU links with real product details', async () => {
    const localized = product({ id: 22, sku: 'GER-22', name: 'Localized alias item', localized_slug: 'lokalisierter-artikel' })
    const raw = product({ is_sample: true })
    const { wrapper } = await mountShop('/de/shop', [localized, raw])

    const section = wrapper.get('[data-test="shop-recommendations"]')
    expect(section.attributes('aria-labelledby')).toBe('shop-recommended-heading')
    expect(section.text()).toContain('Localized alias item')
    expect(section.text()).toContain(sampleLabel('de'))
    expect(section.text()).toContain('฿490')
    expect(section.findAll('.media-cover')).toHaveLength(2)
    expect(section.find('a[href="/de/shop/lokalisierter-artikel"]').text()).toBe('Localized alias item')
    expect(section.find('a[href="/de/shop/SKU_CODE-21?source_ref=1"]').text()).toBe('Recommended item')
    expect(wrapper.get('.shop-product-grid a[href="/de/shop/SKU_CODE-21?source_ref=1"]').text()).toBe('Recommended item')
    expect(wrapper.findAll('.shop-product-grid .product-sample-label')).toHaveLength(1)
    expect(wrapper.get('.shop-product-grid .product-sample-label').text()).toBe(sampleLabel('de'))
    wrapper.unmount()
  })

  it('omits the section for a query route while leaving matching products visible', async () => {
    const item = product()
    const { wrapper } = await mountShop('/th/shop?q=SKU', [item])
    expect(wrapper.find('[data-test="shop-recommendations"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Recommended item')
    wrapper.unmount()
  })

  it('matches shop search tokens regardless of order, repeated spacing, and full-width characters', async () => {
    const item = product({ name: 'Digital license', game: 'Game', platform: 'PC' })
    const { wrapper } = await mountShop('/th/shop?q=%EF%BC%B0%EF%BC%A3%20%20Game', [item])
    expect(wrapper.findAll('.shop-product-grid .product-tile')).toHaveLength(1)
    expect(wrapper.text()).toContain('Digital license')
    wrapper.unmount()
  })

  it('keeps recommendations hidden when an older locale fetch resolves after a failed newer fetch', async () => {
    let resolveEnglish!: (value: PublicData) => void
    mockApi.mockReset().mockImplementationOnce(() => new Promise(resolve => { resolveEnglish = resolve }))
      .mockRejectedValueOnce(new Error('German snapshot unavailable'))
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/shop', component: Shop }] })
    await router.push('/en/shop')
    const wrapper = mount(Shop, {
      global: {
        plugins: [createPinia(), router, await makeI18n('en')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef<PublicData>() },
      },
    })
    await flushPromises()
    await router.push('/de/shop')
    await flushPromises()
    resolveEnglish(snapshot('en', [product({ localized_slug: 'english-product' })]))
    await flushPromises()
    expect(wrapper.find('[data-test="shop-recommendations"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('requests the exact SKU projection from the shop route and restores the full list when the filter is cleared', async () => {
    const older = product({ id: 30, sku: 'SKU_CODE-21', name: 'Older stocked item' })
    const newer = product({ id: 31, sku: 'NEW-CODE-31', name: 'Another stocked item' })
    let resolveExact!: (value: PublicData) => void
    const exactResponse = new Promise<PublicData>(resolve => { resolveExact = resolve })
    mockApi.mockReset().mockReturnValueOnce(exactResponse)
      .mockResolvedValueOnce(snapshot('th', [older, newer]))
      .mockResolvedValue(snapshot('th', [older, newer]))
    const { wrapper } = await mountShop('/th/shop?q=SKU_CODE-21&exact_sku=1', [older], snapshot('th', [older]))

    expect(mockApi.mock.calls.some(([route]) => new URLSearchParams(route.split('?')[1]).get('shop_sku') === 'SKU_CODE-21')).toBe(true)
    await wrapper.get<HTMLInputElement>('.commerce-toolbar input[type="search"]').setValue('')
    await flushPromises()
    expect(mockApi.mock.calls.some(([route]) => {
      const params = new URLSearchParams(route.split('?')[1])
      return params.get('path') === 'shop' && !params.has('shop_sku')
    })).toBe(true)
    expect(wrapper.findAll('.shop-product-grid .product-tile')).toHaveLength(2)
    resolveExact(snapshot('th', [older]))
    await flushPromises()
    expect(wrapper.findAll('.shop-product-grid .product-tile')).toHaveLength(2)
    wrapper.unmount()
  })

  it('does not expose substring SKU decoys while an exact lookup fails', async () => {
    const exact = product({ name: 'Exact stocked item' })
    const decoy = product({ id: 32, sku: 'SKU_CODE-21-EXTRA', name: 'Substring decoy' })
    mockApi.mockReset().mockRejectedValueOnce(new Error('Exact product snapshot unavailable'))
    const { wrapper } = await mountShop('/th/shop?q=SKU_CODE-21&exact_sku=1', [exact, decoy], snapshot('th', [exact, decoy]))

    const rows = wrapper.findAll('.shop-product-grid .product-tile')
    expect(rows).toHaveLength(1)
    expect(rows[0]!.text()).toContain('Exact stocked item')
    expect(rows[0]!.text()).not.toContain('Substring decoy')
    wrapper.unmount()
  })

  it('adds exact SKU intent to the product detail action', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/shop/:sku', component: DocumentDetail, props: { domain: 'shop' } }],
    })
    await router.push('/th/shop/SKU_CODE-21')
    const detail = { sku: 'SKU_CODE-21', name: 'Exact detail item' }
    const wrapper = mount(DocumentDetail, {
      props: { domain: 'shop' },
      global: {
        plugins: [createPinia(), router, await makeI18n('th')],
        components: { LocaleLink },
        provide: { [PublicKey]: shallowRef({ locale: 'th', detail } as PublicData) },
      },
    })
    expect(wrapper.get('a[href="/th/shop?q=SKU_CODE-21&exact_sku=1"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
