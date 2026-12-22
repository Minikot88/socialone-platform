import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import GameDetail from '../app/features/game-topup/pages/GameDetail.vue'
import StorefrontSearch from '../app/components/StorefrontSearch.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: (amount: number) => `฿${amount}` }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: null }) }))

const dummy = { template: '<div />' }
const gameData = (id = 17): PublicData => ({
  locale: 'en', page: 'games', fixtures: false, catalog: { games: [], services: [] },
  shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  detail: { id: 8, name: 'Reviewed game', description: 'Game description', image: null, assets: [], image_credit: null,
    packages: [{ id, name: 'Reviewed package', retail: 90 }] },
})

it('keeps package result route hash and localized detail link', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: dummy }] })
  await router.push('/en/?q=package')
  const snapshot = shallowRef({
    locale: 'en', page: 'home', fixtures: false, catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    storefront_search: { q: 'package', page: 1, result: { page: 1, size: 10, total: 1, items: [
      { kind: 'package' as const, name: 'Reviewed package', route: { path: '/games/8', hash: '#package-17' }, ref: 'package:17' },
    ] } },
  } as PublicData)
  const wrapper = mount(StorefrontSearch, { props: { query: 'package', fallback: [] }, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
  } })
  await flushPromises()
  expect(wrapper.get('a[href="/en/games/8#package-17"]').text()).toContain('Reviewed package')
  wrapper.unmount()
})

it('focuses the exact package after data arrives and does not start checkout', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/games/:id', component: GameDetail }] })
  await router.push('/en/games/8#package-17')
  const provided = shallowRef<PublicData | undefined>()
  const wrapper = mount(GameDetail, { attachTo: document.body, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: provided },
  } })
  expect(wrapper.get('[role="alert"]').exists()).toBe(true)
  expect(wrapper.find('#package-17').exists()).toBe(false)
  provided.value = gameData()
  await flushPromises()
  const item = wrapper.get('#package-17').element as HTMLElement
  expect(item.textContent).toContain('Reviewed package')
  expect(document.activeElement).toBe(item)
  expect(wrapper.find('input').exists()).toBe(false)
  expect(wrapper.find('form').exists()).toBe(false)
  expect(wrapper.text()).not.toMatch(/quote|order|checkout/i)
  expect(apiMock).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('ignores malformed or unavailable package hashes', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/games/:id', component: GameDetail }] })
  await router.push('/en/games/8#package-999')
  const provided = shallowRef<PublicData | undefined>(gameData(17))
  const wrapper = mount(GameDetail, { attachTo: document.body, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: provided },
  } })
  await flushPromises()
  const packageItem = wrapper.get('#package-17').element
  expect(document.activeElement).not.toBe(packageItem)
  await router.push('/en/games/8#package-nope')
  await flushPromises()
  expect(document.activeElement).not.toBe(packageItem)
  wrapper.unmount()
})
