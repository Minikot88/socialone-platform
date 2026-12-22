import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import PublishedPages from '../app/components/PublishedPages.vue'
import { api } from '../app/adapters/http/api'
import { makeI18n, locales } from '../app/i18n'

const state = vi.hoisted(() => ({ api: vi.fn(), route: { params: { slug:'rights-page', locale:'en' } } }))
vi.mock('../app/adapters/http/api', () => ({ api: state.api }))
vi.mock('vue-router', () => ({ useRoute: () => state.route }))
const mockApi = vi.mocked(api)
const localeLink = { props:['to'], template:'<a :href="typeof to === \'string\' ? to : to.path"><slot /></a>' }

beforeEach(() => { mockApi.mockReset(); state.route.params={slug:'rights-page',locale:'en'} })

it('loads only published page data using the selected locale and preserves safe source link attributes', async () => {
  mockApi.mockResolvedValue({ item:{ slug:'rights-page',kind:'page',data_source:'SIMULATED',title:'Translated title',summary:'Summary',body:'Body',image_url:null,image_alt:'',source_url:'https://publisher.example/official',source_owner:'Publisher',region:'TH',starts_at:null,ends_at:null,publish_at:'2026-12-12T00:00:00Z' } })
  const page=mount(PublishedPages,{global:{plugins:[await makeI18n('en')],stubs:{LocaleLink:localeLink}}})
  await flushPromises()
  expect(mockApi).toHaveBeenCalledWith('studio/public/rights-page?locale=en')
  expect(page.get('h1').text()).toBe('Translated title')
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  expect(page.findAll('a[href="/pages"]')).toHaveLength(1)
  expect(page.get('a[href="/pages"]').text()).toBe('Published pages')
  expect(page.get('a[target="_blank"]').text()).toContain('Source')
  expect(page.get('a[target="_blank"]').attributes('rel')).toBe('noopener noreferrer')
  page.unmount()
})

it('renders active banners as links to their published content pages', async () => {
  mockApi.mockResolvedValue({ items:[{slug:'summer-event',title:'Event',summary:'Details',image_url:null,image_alt:'',kind:'banner',data_source:'SIMULATED'}] })
  const page=mount(PublishedPages,{props:{mode:'banner'},global:{plugins:[await makeI18n('en')],stubs:{LocaleLink:localeLink}}})
  await flushPromises()
  expect(mockApi).toHaveBeenCalledWith('studio/public/banners?locale=en')
  expect(page.get('a').attributes('href')).toBe('/pages/summer-event')
  expect(page.text()).toContain('Event')
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  page.unmount()
})

it('labels simulated content in the published page index', async () => {
  mockApi.mockResolvedValue({ items:[{slug:'public-page',title:'Public page',summary:'Summary',image_url:null,image_alt:'',kind:'page',data_source:'SIMULATED'}] })
  const page=mount(PublishedPages,{props:{mode:'listing'},global:{plugins:[await makeI18n('en')],stubs:{LocaleLink:localeLink}}})
  await flushPromises()
  expect(mockApi).toHaveBeenCalledWith('studio/public/items?kind=page&locale=en')
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  expect(page.get('a').attributes('href')).toBe('/pages/public-page')
  page.unmount()
})

it('uses the active language for empty page listings in every supported locale', async () => {
  for (const { code } of locales) {
    state.route.params.locale = code
    const i18n = await makeI18n(code)
    mockApi.mockResolvedValue({ items: [] })
    const page = mount(PublishedPages, { props: { mode: 'listing' }, global: {
      plugins: [i18n], stubs: { LocaleLink: localeLink },
    } })
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('studio/public/items?kind=page&locale=' + code)
    for (const key of ['pages', 'noPublishedPages', 'publishedAnnouncements', 'publishedSource', 'loadingPage',
      'publishedStart', 'publishedEnd', 'browsePublishedCategory']) {
      expect(i18n.global.te('common.' + key, code)).toBe(true)
    }
    expect(page.get('h1').text()).toBe(i18n.global.t('common.pages'))
    expect(page.get('[role="status"]').text()).toBe(i18n.global.t('common.noPublishedPages'))
    if (code !== 'th') expect(page.text()).not.toMatch(/[ก-๛]/)
    page.unmount()
  }
}, 20000)

it('links an event to its calendar and displays a deadline even when there is no start time', async () => {
  const end = '2026-12-15T08:30:00Z'
  mockApi.mockResolvedValue({ item: { slug: 'rights-page', kind: 'event', title: 'Review',
    source_url: 'https://publisher.example/event', source_owner: 'Publisher', ends_at: end } })
  const page = mount(PublishedPages, { global: {
    plugins: [await makeI18n('en')], stubs: { LocaleLink: localeLink },
  } })
  await flushPromises()
  expect(page.get('a[href="/events"]').text()).toBe('More in this category')
  expect(page.get('time').attributes('datetime')).toBe(end)
  expect(page.get('.published-window').text()).toContain('Ends')
  expect(page.get('time').text()).not.toBe(end)
  page.unmount()
})
