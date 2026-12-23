import { renderToString } from '@vue/server-renderer'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createSSRApp, defineComponent, shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import EditorialSample from '../app/components/EditorialSample.vue'
import { makeI18n } from '../app/i18n'
import Content from '../app/features/activities/pages/Content.vue'
import DocumentDetail from '../app/features/activities/pages/DocumentDetail.vue'
import EventCalendar from '../app/features/activities/pages/EventCalendar.vue'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { User } from '../app/adapters/http/api'
import type { Article } from '../app/services/market'
import { sampleLabel } from '../app/services/sample-label'
import { useSession } from '../app/stores/session'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api,
}))

const routePlaceholder = defineComponent({ template: '<div />' })
function article(category: string, overrides: Partial<Article> = {}): Article {
  return {
    slug: 'sample-' + category, title: 'Example ' + category, summary: 'Example summary', body: 'Example details',
    category, game: 'Example Game', region: 'TH', is_sample: true, verified: false,
    source_url: null, image: null, assets: [], starts_at: '2026-12-10T08:00:00Z',
    ends_at: '2026-12-14T08:00:00Z', publish_at: '2026-12-09T08:00:00Z', availability: 'available',
    ...overrides,
  }
}

const realPromotion = article('promotion', { slug: 'real-promotion', title: 'Real promotion', is_sample: false, verified: true })

async function setup(path: string, data: Partial<PublicData>, locale = 'en', customer = false) {
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: routePlaceholder }] })
  await router.push(path)
  const snapshot = shallowRef<PublicData>({
    locale, page: 'home', fixtures: true, articles: [], faq: [], locales: [],
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, ...data,
  })
  const pinia = createPinia()
  if (customer) useSession(pinia).account = { id: 1, role: 'customer', csrf: 'qa', permissions: [] } as User
  const plugins = [router, pinia, await makeI18n(locale)]
  const global = { plugins, components: { LocaleLink }, provide: { [PublicKey]: snapshot } }
  return { global, plugins, snapshot }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-12T08:00:00Z'))
  api.mockReset()
})
afterEach(() => vi.useRealTimers())

it('shows active samples in each homepage section in the browser and SSR', async () => {
  const sampleProduct = {
    id: 701, sku: 'LICENSE-SAMPLE-701', name: 'Sample shop product', category: 'license',
    game: 'Example Game', platform: 'PC', description: 'Illustrative product', region: 'Global',
    warranty: 'Sample terms', price: 100, stock: 0, featured: true, is_sample: true,
  }
  const data = { articles: [
    realPromotion, article('promotion'), article('event'), article('skin'), article('news'),
    article('promotion', { slug: 'ended', title: 'Ended sample promotion', availability: 'ended' }),
    article('promotion', { slug: 'upcoming', title: 'Upcoming sample promotion', availability: 'upcoming' }),
    article('event', { slug: 'ended-event', title: 'Ended sample event', availability: 'ended' }),
    { ...realPromotion, slug: 'unverified', title: 'Unverified real promotion', verified: false },
  ], shop: { products: [sampleProduct], recommended: [] } }
  const { global } = await setup('/en/', data)
  const page = mount(Storefront, { global })
  const { plugins, snapshot } = await setup('/en/', data)
  const server = createSSRApp(Storefront).component('LocaleLink', LocaleLink).provide(PublicKey, snapshot)
  for (const plugin of plugins) server.use(plugin)
  const ssr = document.createElement('div')
  ssr.innerHTML = await renderToString(server)

  for (const root of [page.element, ssr]) {
    expect(root.querySelector('.shop-gallery-card .product-sample-label')?.textContent?.trim()).toBe(sampleLabel('en'))
    const headingsWithLabels = Array.from(root.querySelectorAll('.editorial-sample'), badge => {
      expect(badge.textContent?.trim()).toBe(sampleLabel('en'))
      return badge.closest('.tile-grid article, .tile-grid .visual-card')?.querySelector('h3')?.textContent
    })
    expect(headingsWithLabels).toEqual(['Example promotion', 'Example skin', 'Example event', 'Example news'])
    expect(root.textContent).toContain('Real promotion')
    expect(root.textContent).not.toMatch(/Unverified real promotion|Ended sample promotion|Upcoming sample promotion|Ended sample event/)
  }
  page.unmount()
})

it.each([false, true])('discloses samples and suppresses editorial actions for guest or customer (%s)', async customer => {
  api.mockResolvedValue({ games: [], follows: [] })
  const source = 'https://example.test/source'
  const image = 'https://example.test/preview.jpg'
  const skin = article('skin', {
    source_url: source, image, assets: [{ role: 'gallery', url: image, alt: 'Unexpected photo' }],
    game_id: 12, character_name: 'Example character',
  })
  const realSkin = { ...skin, slug: 'real-skin', title: 'Real skin', is_sample: false, verified: true }
  const { global } = await setup('/th/skins', { page: 'skins', articles: [skin, realSkin] }, 'th', customer)
  const page = mount(Content, { props: { section: 'skins' }, global })
  await flushPromises()

  const [sample, real] = page.findAll('.editorial-card')
  expect(sample!.get('.editorial-sample').text()).toBe(sampleLabel('th'))
  expect(sample!.get('[data-availability]').attributes('data-availability')).toBe('available')
  expect(sample!.get('h2 a').attributes('href')).toBe('/th/skins/sample-skin?source_ref=1')
  expect(sample!.find('button, a[href*="login"], a[href^="https:"], img').exists()).toBe(false)
  expect(real!.find('.editorial-sample').exists()).toBe(false)
  expect(real!.find('a[href^="https:"]').exists()).toBe(true)
  expect(real!.find(customer ? 'button' : 'a[href*="login"]').exists()).toBe(true)
  await page.get('.form-grid label:last-child select').setValue('available')
  expect(page.findAll('.editorial-card')).toHaveLength(2)
  expect(api.mock.calls.every(call => call.length === 1)).toBe(true)
  page.unmount()
})

it('labels matching calendar samples and keeps the localized details route', async () => {
  const { global } = await setup('/en/events', { page: 'events', articles: [article('event'), article('skin'), article('promotion')] })
  const page = mount(EventCalendar, { global })
  expect(page.findAll('.editorial-sample').map(badge => badge.text())).toEqual([sampleLabel('en'), sampleLabel('en')])
  expect(page.findAll('.event-card [data-availability="available"]')).toHaveLength(2)
  expect(page.get('.event-card h2').text()).toBe('Example event')
  expect(page.get('.event-card a').attributes('href')).toBe('/en/events/sample-event?source_ref=1')
  await page.get('select').setValue('01')
  expect(page.find('.event-card').exists()).toBe(false)
  page.unmount()
})

it('uses the V49 branded card design for simulated news items', async () => {
  const { global } = await setup('/en/news', { page: 'news', articles: [article('news', { slug: 'sample-unmapped-editorial' })] })
  const page = mount(Content, { props: { section: 'news' }, global })
  await flushPromises()
  const card = page.get('.editorial-card')
  expect(card.get('.news-v49-art strong').text()).toBe('Example news')
  expect(card.find('img').exists()).toBe(false)
  page.unmount()
})

it('keeps the non-game abstract fallback for editorial samples without reviewed artwork', async () => {
  const page = mount(EditorialSample, { props: { slug: 'sample-unmapped-editorial', cover: true }, global: { plugins: [await makeI18n('en')] } })
  expect(page.find('.editorial-sample-art[aria-hidden="true"]').exists()).toBe(true)
  expect(page.get('.editorial-sample').text()).toContain(sampleLabel('en'))
  expect(page.find('img').exists()).toBe(false)
  page.unmount()
})

it('shows an accessible cover placeholder for a real event without cleared artwork', async () => {
  const realEvent = article('event', {
    slug: 'real-event-no-art', title: 'Published event without cleared art', is_sample: false,
    verified: true, image: null, availability: 'available',
  })
  const { global } = await setup('/en/events', { page: 'events', articles: [realEvent] })
  const page = mount(EventCalendar, { global })
  const placeholder = page.get('.event-card-cover [data-image-status="pending"]')
  expect(placeholder.attributes('role')).toBe('img')
  expect(placeholder.attributes('aria-label')).toContain('Published event without cleared art')
  expect(page.find('.event-card-cover img').exists()).toBe(false)
  page.unmount()
})

it('discloses a direct editorial detail and omits external media and links on browser and SSR', async () => {
  const detail = article('promotion', { source_url: 'https://example.test/source', image: 'https://example.test/promo.jpg' })
  const data = { page: 'news', detail: { ...detail } }
  const { global } = await setup('/ar/news/sample-promotion', data, 'ar')
  const page = mount(DocumentDetail, { global, props: { domain: 'news' } })
  const { plugins, snapshot } = await setup('/ar/news/sample-promotion', data, 'ar')
  const server = createSSRApp(DocumentDetail, { domain: 'news' }).component('LocaleLink', LocaleLink).provide(PublicKey, snapshot)
  for (const plugin of plugins) server.use(plugin)
  const ssr = document.createElement('div')
  ssr.innerHTML = await renderToString(server)

  for (const root of [page.element, ssr]) {
    expect(root.querySelector('.editorial-sample')?.textContent?.trim()).toBe(sampleLabel('ar'))
    expect(root.querySelector('h1')?.textContent).toBe(detail.title)
    expect(root.querySelector('a, button, img')).toBeNull()
  }
  page.unmount()
})
