import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { vi, expect, it } from 'vitest'
import { makeI18n } from '../src/i18n'
import PublicCatalog from '../src/pages/PublicCatalog.vue'
import LocaleLink from '../src/components/LocaleLink.vue'
import { PublicKey, type PublicData } from '../src/public-data'
import { shallowRef } from 'vue'

vi.mock('../src/services/api', async importOriginal => ({
  ...await importOriginal<typeof import('../src/services/api')>(),
  api: vi.fn(),
}))

it('keeps unapproved remote game artwork out of guest catalog cards', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: PublicCatalog, props: { domain: 'games' } }] })
  await router.push('/th/games')
  await router.isReady()
  const data = shallowRef<PublicData>({
    page: 'games', locale: 'th', fixtures: false,
    catalog: { games: [{ id: 17, name: 'Catalog game', category: 'Live', source: 'live', price: 100,
      image: 'https://cdn.24term.in.th/game.webp', image_alt: 'Game artwork', image_credit: 'Rights holder',
      description: 'Live catalog item', packages: [] }], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  const wrapper = mount(PublicCatalog, {
    props: { domain: 'games' },
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink }, provide: { [PublicKey]: data } },
  })
  try {
    await flushPromises()
    expect(wrapper.get('.topup-game-card .game-typography-cover').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.topup-game-card img[src="https://cdn.24term.in.th/game.webp"]').exists()).toBe(false)
  } finally {
    wrapper.unmount()
  }
})
