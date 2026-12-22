import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef, defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import StorefrontSearch from '../app/components/StorefrontSearch.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n, messagesFor } from '../app/i18n'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { StorefrontSearchPage, StorefrontSearchResult } from '../app/features/catalog/services/storefront-search'
import { sampleLabel } from '../app/services/sample-label'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: (amount: number) => `฿${amount}` }))
const dummyPage = defineComponent({ template: '<div />' })

function reply(name: string, page = 1, total = 26): StorefrontSearchPage {
  return { items: [{ name, kind: 'product', route: { path: `/shop/sku-${page}` }, ref: `sku-${page}` }], page, size: 20, total }
}

async function mountSearch(url = '/en/?q=game', initial?: PublicData['storefront_search'], fallback: StorefrontSearchResult[] = []) {
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: dummyPage }] })
  await router.push(url)
  const snapshot = shallowRef(initial ? { locale: 'en', storefront_search: initial } as PublicData : undefined)
  const wrapper = mount(StorefrontSearch, {
    props: { query: 'game', fallback },
    global: { plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot } },
  })
  await flushPromises()
  return { router, wrapper }
}

it('navigates search pages through the URL and preserves locale in product targets', async () => {
  apiMock.mockReset().mockResolvedValueOnce(reply('First item')).mockResolvedValueOnce(reply('Beyond the initial catalog', 2))
  const { router, wrapper } = await mountSearch()
  expect(apiMock).toHaveBeenNthCalledWith(1, 'market/search?q=game&locale=en&page=1')
  expect(wrapper.get('a[href="/en/shop/sku-1"]').text()).toContain('First item')
  expect(wrapper.get('a[href="/en/?q=game&page=2"]').text()).toBe('Next')
  await router.push('/en/?q=game&page=2')
  await flushPromises()
  expect(apiMock).toHaveBeenNthCalledWith(2, 'market/search?q=game&locale=en&page=2')
  expect(wrapper.get('a[href="/en/shop/sku-2"]').text()).toContain('Beyond the initial catalog')
  expect(wrapper.get('a[href="/en/?q=game"]').text()).toBe('Previous')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.fullPath).toBe('/en/')
  wrapper.unmount()
})

it('hydrates the matching rendered search without refetching the same page', async () => {
  apiMock.mockReset()
  const { wrapper } = await mountSearch('/en/?q=game&page=2', { q: 'game', page: 2, result: reply('Rendered item', 2) })
  expect(wrapper.text()).toContain('Rendered item')
  expect(apiMock).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('keeps snapshot preview links source-qualified while waiting for the server response', async () => {
  let respond: (value: StorefrontSearchPage) => void = () => undefined
  apiMock.mockReset().mockReturnValueOnce(new Promise<StorefrontSearchPage>(resolve => { respond = resolve }))
  const { wrapper } = await mountSearch(undefined, undefined, [{ name: 'Preview game', search: 'game',
    exactTerms: ['game'], kind: 'Games', to: { path: '/games/8', query: { source_ref: '1' } }, gameRef: '8' }])
  expect(wrapper.attributes('aria-busy')).toBe('true')
  expect(wrapper.get('a[href="/en/games/8?source_ref=1"] .game-typography-name').text()).toBe('Preview game')
  respond(reply('Confirmed result'))
  await flushPromises()
  expect(wrapper.attributes('aria-busy')).toBe('false')
  expect(wrapper.text()).toContain('Confirmed result')
  expect(wrapper.text()).not.toContain('Preview game')
  wrapper.unmount()
})

it('keeps the sample label on local product search previews', async () => {
  apiMock.mockReset().mockImplementation(() => new Promise(() => {}))
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/:rest(.*)*', component: dummyPage },
  ] })
  await router.push('/en/?q=sample')
  const snapshot: PublicData = {
    locale: 'en', page: 'home', fixtures: false,
    catalog: { games: [], services: [] },
    shop: { products: [{ id: 9, sku: 'LICENSE-SAMPLE-9', name: 'Sample product', category: 'license',
      game: 'Game', platform: 'PC', description: 'Sample product description', region: 'Global',
      warranty: 'Sample terms', price: 100, stock: 0, featured: false, is_sample: true }], recommended: [] },
    articles: [], faq: [], locales: [],
  }
  const wrapper = mount(Storefront, { global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink },
    provide: { [PublicKey]: shallowRef(snapshot) },
  } })
  const search = wrapper.getComponent(StorefrontSearch)
  expect(search.get('.search-result-sample').text()).toBe(sampleLabel('en'))
  wrapper.unmount()
})

it('does not link a previous locale alias when the new snapshot fails and search is still pending', async () => {
  apiMock.mockReset().mockImplementation(() => new Promise(() => {}))
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: dummyPage }] })
  await router.push('/en/?q=game')
  const i18n = await makeI18n('en')
  i18n.global.setLocaleMessage('de', await messagesFor('de'))
  const english: PublicData = {
    locale: 'en', page: 'home', fixtures: true,
    catalog: { games: [{ id: 8, name: 'English game', category: 'RPG', source: 'test', price: null, localized_slug: 'shared-alias' }], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  }
  const snapshot = shallowRef<PublicData | undefined>(english)
  const wrapper = mount(Storefront, { global: { plugins: [router, i18n], components: { LocaleLink }, provide: { [PublicKey]: snapshot } } })
  const search = wrapper.getComponent(StorefrontSearch)
  expect(search.get('a[href="/en/games/shared-alias"]').text()).toContain('English game')
  await router.push('/de/?q=game')
  i18n.global.locale.value = 'de'
  snapshot.value = undefined
  await flushPromises()
  expect(apiMock).toHaveBeenCalledWith('market/search?q=game&locale=de&page=1')
  expect(search.attributes('aria-busy')).toBe('true')
  expect(search.find('a[href="/de/games/shared-alias"]').exists()).toBe(false)
  snapshot.value = { ...english, locale: 'de', catalog: { services: [],
    games: [{ ...english.catalog.games[0]!, id: 9, name: 'German game', localized_slug: 'neues-spiel' }] } }
  await flushPromises()
  expect(search.get('a[href="/de/games/neues-spiel"]').text()).toContain('German game')
  wrapper.unmount()
})

it('links back to available results when the requested page no longer exists', async () => {
  apiMock.mockReset().mockResolvedValueOnce({ items: [], page: 10, size: 20, total: 4 })
  const { wrapper } = await mountSearch('/en/?q=game&page=10')
  expect(wrapper.get('a[href="/en/?q=game"]').text()).toBe('Previous')
  expect(wrapper.find('[aria-current=page]').exists()).toBe(false)
  wrapper.unmount()
})

it('retries errors and discards a late response after the query changes', async () => {
  let oldResponse: (value: StorefrontSearchPage) => void = () => undefined
  const old = new Promise<StorefrontSearchPage>(resolve => { oldResponse = resolve })
  apiMock.mockReset().mockReturnValueOnce(old).mockRejectedValueOnce(new Error('Search unavailable'))
    .mockResolvedValueOnce(reply('Current result'))
  const { wrapper } = await mountSearch()
  await wrapper.setProps({ query: 'new-game' })
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('Search unavailable')
  oldResponse(reply('Outdated result'))
  await flushPromises()
  expect(wrapper.text()).not.toContain('Outdated result')
  await wrapper.get('[role=alert] button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Current result')
  wrapper.unmount()
})

it('renders typography for game and package results without requesting game media', async () => {
  const items: StorefrontSearchPage['items'] = [
    { name: 'Game', kind: 'game', route: { path: '/games/11' }, ref: '11' },
    { name: '100 coins · Game', kind: 'package', route: { path: '/games/10', query: { source_ref: '1' } }, ref: 'pack' },
    { name: 'Game without media', kind: 'game', route: { path: '/games/12' }, ref: '12' },
  ]
  const { wrapper } = await mountSearch('/en/?q=game', { q: 'game', page: 1, result: { items, total: 3, size: 20, page: 1 } })
  expect(wrapper.get('a[href="/en/games/10?source_ref=1"] .game-typography-name').text()).toBe('Game')
  const games = [{ id: 10, name: 'Package parent', image: '/old-cover.webp' }, { id: 11, name: 'Game Eleven' }]
  await wrapper.setProps({ games })
  expect(wrapper.findAll('.game-search-cover .game-typography-name').map(node => node.text())).toEqual([
    'Game Eleven', 'Package parent', 'Game without media',
  ])
  expect(wrapper.find('li img').exists()).toBe(false)
  wrapper.unmount()
})
