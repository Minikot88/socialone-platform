import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import Help from '../app/features/support/pages/Help.vue'
import StorefrontSearch from '../app/components/StorefrontSearch.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'
import { api } from '../app/adapters/http/api'

vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: null }) }))
vi.mock('../app/features/support/components/SupportDesk.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))

const dummy = { template: '<div />' }
const faqData = (id: number | string): PublicData => ({
  locale: 'en', page: 'faq', fixtures: false, catalog: { games: [], services: [] },
  shop: { products: [], recommended: [] }, articles: [], faq: [
    { id, question: 'Source question', answer: 'Source answer', translation: { locale: 'en', title: 'Localized question', body: 'Localized answer' } },
    { id: 'faq-hidden-target', question: 'Another question', answer: 'Another answer' },
  ], locales: [],
})

it.each([['numeric', 17], ['curated', 'payment-methods']] as const)(
  'renders and focuses the matching %s FAQ anchor from an initial or changed hash', async (_kind, id) => {
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/faq', component: Help }, { path: '/:locale/:pathMatch(.*)*', component: dummy },
    ] })
    await router.push(`/en/faq#faq-${id}`)
    const snapshot = shallowRef<PublicData | undefined>(faqData(id))
    const wrapper = mount(Help, { attachTo: document.body, global: {
      plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
    } })
    await flushPromises()
    const target = wrapper.get(`#faq-${id}`).element as HTMLElement
    expect(target.textContent).toContain('Localized question')
    expect(target.textContent).toContain('Localized answer')
    expect(document.activeElement).toBe(target)
    await router.push('/en/faq')
    await router.push(`/en/faq#faq-${id}`)
    await flushPromises()
    expect(document.activeElement).toBe(target)
    await router.push('/en/faq#faq-missing')
    await flushPromises()
    expect(document.activeElement).toBe(target)
    wrapper.unmount()
  },
)

it('does not steal focus while filtering and reveals a filtered FAQ for a fresh valid hash', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/faq', component: Help }, { path: '/:locale/:pathMatch(.*)*', component: dummy },
  ] })
  await router.push('/en/faq')
  const snapshot = shallowRef<PublicData | undefined>(faqData(17))
  const wrapper = mount(Help, { attachTo: document.body, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
  } })
  const input = wrapper.get('input[type="search"]')
  input.element.focus()
  await input.setValue('no matching question')
  expect(document.activeElement).toBe(input.element)
  expect(wrapper.find('#faq-faq-hidden-target').exists()).toBe(false)
  await router.push('/en/faq#faq-faq-hidden-target')
  await flushPromises()
  expect(wrapper.get('#faq-faq-hidden-target').text()).toContain('Another question')
  expect(document.activeElement).toBe(wrapper.get('#faq-faq-hidden-target').element)
  wrapper.unmount()
})

it('keeps a backend FAQ search route hash when rendering a result link', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: dummy }] })
  await router.push('/en/?q=payment')
  const result = { q: 'payment', page: 1, result: { items: [
    { kind: 'faq' as const, name: 'Payment question', route: { path: '/faq', hash: '#faq-17' }, ref: 'faq:17' },
  ], page: 1, size: 10, total: 1 } }
  const snapshot = shallowRef({ ...faqData(17), page: 'home', storefront_search: result })
  const wrapper = mount(StorefrontSearch, { props: { query: 'payment', fallback: [] }, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
  } })
  await flushPromises()
  expect(wrapper.get('a[href="/en/faq#faq-17"]').text()).toContain('Payment question')
  wrapper.unmount()
})

it('uses the active locale for the full-answer link on a curated FAQ', async () => {
  vi.mocked(api).mockImplementation(async <T,>(path: string) => {
    return { items: path.includes('kind=faq')
      ? [{ slug: 'payment-methods', title: 'Payment options', body: 'Available options' }]
      : [] } as T
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/faq', component: Help }, { path: '/:locale/:pathMatch(.*)*', component: dummy },
  ] })
  await router.push('/en/faq')
  const snapshot = shallowRef<PublicData | undefined>(faqData('payment-methods'))
  const wrapper = mount(Help, { attachTo: document.body, global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
  } })
  await flushPromises()
  expect(wrapper.get('a[href="/en/pages/payment-methods"]').text()).toBe('View details')
  wrapper.unmount()
})

it('reloads curated help and FAQ content when the active locale changes', async () => {
  vi.mocked(api).mockImplementation(async <T,>(path: string) => {
    const locale = new URLSearchParams(path.split('?')[1]).get('locale')
    const kind = new URLSearchParams(path.split('?')[1]).get('kind')
    if (kind === 'faq') return { items: [{ slug: 'localized', title: `FAQ ${locale}`, body: `Answer ${locale}` }] } as T
    return { items: [{ slug: 'localized-guide', title: `Guide ${locale}`, summary: 'Summary', body: 'Body' }] } as T
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/help', component: Help }, { path: '/:locale/:pathMatch(.*)*', component: dummy },
  ] })
  await router.push('/en/help')
  const snapshot = shallowRef<PublicData | undefined>({ ...faqData('localized'), page: 'help' })
  const wrapper = mount(Help, { global: {
    plugins: [router, await makeI18n('en')], components: { LocaleLink }, provide: { [PublicKey]: snapshot },
  } })
  await flushPromises()
  expect(wrapper.text()).toContain('FAQ en')
  expect(wrapper.text()).toContain('Guide en')

  await router.push('/th/help')
  await flushPromises()
  expect(wrapper.text()).toContain('FAQ th')
  expect(wrapper.text()).toContain('Guide th')
  expect(wrapper.text()).not.toContain('FAQ en')
  expect(wrapper.text()).not.toContain('Guide en')
  expect(vi.mocked(api).mock.calls.slice(-2).map(([path]) => path)).toEqual([
    'studio/public/items?kind=help&locale=th', 'studio/public/items?kind=faq&locale=th',
  ])
  wrapper.unmount()
})
