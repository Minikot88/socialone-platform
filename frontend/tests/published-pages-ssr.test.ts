import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import PublishedPages from '../app/components/PublishedPages.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const state = vi.hoisted(() => ({ api: vi.fn(), route: { params: { slug: 'published-page', locale: 'th' } } }))
vi.mock('../app/adapters/http/api', () => ({ api: state.api }))
vi.mock('vue-router', () => ({ useRoute: () => state.route }))
const mockApi = vi.mocked(api)
const link = { props: ['to'], template: '<a><slot /></a>' }
const item = {
  slug: 'published-page', kind: 'news', data_source: 'SIMULATED' as const, title: 'SSR title', summary: 'SSR summary',
  body: 'Rendered before client JavaScript', image_url: null, image_alt: '', source_url: 'https://publisher.example/news',
  source_owner: 'Publisher', region: 'TH', starts_at: null, ends_at: null, publish_at: '2026-12-12T00:00:00Z',
}

it('hydrates a published page from the SSR snapshot without a second API call', async () => {
  mockApi.mockReset()
  const snapshot = shallowRef<PublicData | undefined>({
    locale: 'th', page: 'published-page', fixtures: false, catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [], published_item: item,
  })
  const page = mount(PublishedPages, { global: {
    plugins: [await makeI18n('th')], stubs: { LocaleLink: link }, provide: { [PublicKey as symbol]: snapshot },
  } })
  expect(page.get('h1').text()).toBe('SSR title')
  expect(page.text()).toContain('Rendered before client JavaScript')
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  expect(mockApi).not.toHaveBeenCalled()
  page.unmount()
})

it('hydrates the published page index from its SSR snapshot without a second API call', async () => {
  mockApi.mockReset()
  const snapshot = shallowRef<PublicData | undefined>({
    locale: 'th', page: 'published-pages', fixtures: false, catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [], published_items: [item],
  })
  const page = mount(PublishedPages, { props: { mode: 'listing' }, global: {
    plugins: [await makeI18n('th')], stubs: { LocaleLink: link }, provide: { [PublicKey as symbol]: snapshot },
  } })
  expect(page.text()).toContain('SSR title')
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  expect(mockApi).not.toHaveBeenCalled()
  page.unmount()
})
