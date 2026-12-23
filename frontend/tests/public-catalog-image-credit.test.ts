import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { vi, expect, it } from 'vitest'
import { makeI18n } from '../app/i18n'
import PublicCatalog from '../app/features/catalog/pages/PublicCatalog.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import { shallowRef } from 'vue'

vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(),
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
    expect(wrapper.get('.catalog-game-tile .game-typography-cover').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.catalog-game-tile img[src="https://cdn.24term.in.th/game.webp"]').exists()).toBe(false)
  } finally {
    wrapper.unmount()
  }
})
