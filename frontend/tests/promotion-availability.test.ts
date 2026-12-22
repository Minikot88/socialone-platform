import { renderToString } from '@vue/server-renderer'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createSSRApp, defineComponent, nextTick, shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import Content from '../app/features/activities/pages/Content.vue'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { Article } from '../app/services/market'

const boundary = '2026-12-11T08:00:00Z'
const previousDay = '2026-12-10T08:00:00Z'
const nextDay = '2026-12-12T08:00:00Z'
const fixturePage = defineComponent({ template: '<div />' })

function promotion(title: string, availability: string | undefined, overrides: Partial<Article> = {}): Article {
  return {
    slug: title.toLowerCase().replaceAll(' ', '-'), title, summary: '', body: '', category: 'promotion',
    game: '', region: '', source_url: null, verified: true, starts_at: previousDay, ends_at: nextDay,
    publish_at: previousDay, availability, ...overrides,
  }
}

async function setup(url: string, articles: Article[]) {
  const page = url.includes('/promotions') ? 'promotions' : url.includes('/skins') ? 'skins' : 'home'
  const snapshot = shallowRef<PublicData>({
    page, locale: 'en', fixtures: true, articles,
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, faq: [], locales: [],
  })
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: fixturePage }] })
  await router.push(url)
  return { router, snapshot, plugins: [router, createPinia(), await makeI18n('en')] }
}

it('shows the first three available promotions from the same SSR and browser snapshot', async () => {
  const articles = [
    promotion('End boundary', 'ended', { ends_at: boundary }),
    promotion('Future start', 'upcoming', { starts_at: nextDay, ends_at: null }),
    promotion('Unverified offer', 'available', { verified: false }),
    promotion('No status', undefined),
    promotion('Start boundary', 'available', { starts_at: boundary }),
    promotion('Second live offer', 'available'),
    promotion('Third live offer', 'available'),
    promotion('Fourth live offer', 'available'),
  ]
  const { plugins, snapshot } = await setup('/en/', articles)
  const browser = mount(Storefront, { global: { plugins, components: { LocaleLink }, provide: { [PublicKey]: snapshot } } })
  const serverSetup = await setup('/en/', articles)
  const server = createSSRApp(Storefront).component('LocaleLink', LocaleLink).provide(PublicKey, serverSetup.snapshot)
  for (const plugin of serverSetup.plugins) server.use(plugin)
  const ssr = document.createElement('div')
  ssr.innerHTML = await renderToString(server)
  const titles = (selector: Iterable<Element>) => Array.from(selector, item => item.textContent)
  const expected = ['Start boundary', 'Second live offer', 'Third live offer']
  expect(titles(browser.element.querySelectorAll('article h3'))).toEqual(expected)
  expect(titles(ssr.querySelectorAll('article h3'))).toEqual(expected)
  browser.unmount()
})

it('keeps promotion history and its open panel and localized detail link', async () => {
  const articles = [
    promotion('Previous campaign', 'ended', { ends_at: boundary, localized_slug: 'past-campaign-en' }),
    promotion('Upcoming campaign', 'upcoming', { starts_at: nextDay, ends_at: null }),
    promotion('Unscheduled campaign', 'unverified'),
    promotion('Active campaign', 'available'),
  ]
  const { plugins, snapshot } = await setup('/en/promotions?article=previous-campaign', articles)
  const wrapper = mount(Content, {
    props: { section: 'promotions' }, global: { plugins, components: { LocaleLink }, provide: { [PublicKey]: snapshot } },
  })
  expect(wrapper.findAll('.editorial-card')).toHaveLength(4)
  const previous = wrapper.findAll('.editorial-card')[0]!
  expect(previous.get('[data-availability="ended"]').text()).toBe('Ended')
  expect(previous.get('details').attributes()).toHaveProperty('open')
  expect(previous.get('h2 a').attributes('href')).toBe('/en/promotions/past-campaign-en')
  expect(wrapper.get('[data-availability="upcoming"]').text()).toBe('Upcoming')
  expect(wrapper.find('[data-availability="unverified"]').exists()).toBe(true)
  expect(wrapper.find('[data-availability="available"]').exists()).toBe(true)
  wrapper.unmount()
})

it('uses localized editorial labels and one unverified status while keeping the skin and event filter', async () => {
  const articles = [
    promotion('Unverified skin', undefined, { category: 'skin', verified: false }),
    promotion('Verified event', undefined, { category: 'event', game: 'Example Game' }),
    promotion('Other category', 'available'),
  ]
  const { plugins, snapshot } = await setup('/en/skins', articles)
  const wrapper = mount(Content, {
    props: { section: 'skins' }, global: { plugins, components: { LocaleLink }, provide: { [PublicKey]: snapshot } },
  })

  expect(wrapper.get('.page-heading h1').text()).toBe('Skins & events')
  expect(wrapper.find('.page-heading .eyebrow').exists()).toBe(false)
  const [skin, event] = wrapper.findAll('.editorial-card')
  expect(skin!.get('.eyebrow').text()).toBe('Skins & events')
  expect(skin!.get('[data-availability="unverified"]').text()).toBe('Unverified')
  expect(event!.get('.eyebrow').text()).toContain('Source verified')
  expect(wrapper.findAll('.editorial-card')).toHaveLength(2)

  await wrapper.get('.skin-gallery-tools select').setValue('event')
  expect(wrapper.findAll('.editorial-card h2').map(heading => heading.text())).toEqual(['Verified event'])
  wrapper.unmount()
})

it('lists filter options from the active section and preserves valid selections in a new locale snapshot', async () => {
  const skin = promotion('Skin story', undefined, { category: 'skin', game: 'Skin game', region: 'Asia' })
  const event = promotion('Event story', undefined, { category: 'event', game: 'Event game', region: 'Europe' })
  const news = promotion('News story', undefined, { category: 'news', game: 'News game', region: 'Americas' })
  const { plugins, router, snapshot } = await setup('/en/skins', [skin, event, news])
  const wrapper = mount(Content, {
    props: { section: 'skins' }, global: { plugins, components: { LocaleLink }, provide: { [PublicKey]: snapshot } },
  })
  const [game, region] = wrapper.findAll<HTMLSelectElement>('.form-grid select')
  const options = (select: HTMLSelectElement) => Array.from(select.options, option => option.value)
  const visibleTitles = () => wrapper.findAll('.editorial-card h2').map(heading => heading.text())

  expect(options(game!.element)).toEqual(['', 'Skin game', 'Event game'])
  expect(options(region!.element)).toEqual(['', 'Asia', 'Europe'])
  await game!.setValue('Skin game')
  expect(options(region!.element)).toEqual(['', 'Asia', 'Europe'])
  await region!.setValue('Asia')
  expect(visibleTitles()).toEqual(['Skin story'])

  await router.push('/ar/skins')
  snapshot.value = { ...snapshot.value, locale: 'ar', articles: [{ ...skin, title: 'Localized skin' }, event, news] }
  await nextTick()
  expect(game!.element.value).toBe('Skin game')
  expect(region!.element.value).toBe('Asia')
  expect(visibleTitles()).toEqual(['Localized skin'])

  snapshot.value = { ...snapshot.value, articles: [event, news] }
  await nextTick()
  expect(game!.element.value).toBe('')
  expect(region!.element.value).toBe('')
  expect(visibleTitles()).toEqual(['Event story'])
  wrapper.unmount()
})
