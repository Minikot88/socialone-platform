import { renderToString } from '@vue/server-renderer'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createSSRApp, shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n } from '../app/i18n'
import { affiliateCollectionCopy } from '../app/i18n/affiliate-collection'
import AffiliateMarketplace from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue'
import { PublicKey, type PublicAffiliateOffer, type PublicData } from '../app/public-data'
import { groupRelatedOffers } from '../app/features/affiliate/services/affiliate-collection'
import type { User } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))

const keyboard: PublicAffiliateOffer = {
  id: 1, type: 'gear', state: 'published', title: 'Keyboard A', category: 'gear_keyboard',
  destination_url: 'https://merchant.example/keyboard', price_minor: 79000, currency: 'THB',
}
const otherKeyboard: PublicAffiliateOffer = {
  ...keyboard, id: 2, title: 'Keyboard B', category: 'Ｇａｍｉｎｇ Keyboard', destination_url: 'https://merchant.example/keyboard-b',
}
const mouse: PublicAffiliateOffer = { ...keyboard, id: 3, title: 'Mouse A', category: 'gear_mouse' }
const sample: PublicAffiliateOffer = { ...keyboard, id: 4, title: 'Sample Keyboard', is_sample: true }
const hidden: PublicAffiliateOffer = { ...keyboard, id: 5, title: 'Draft Keyboard', state: 'draft' }
const membership: PublicAffiliateOffer = { ...keyboard, id: 6, type: 'membership', title: 'Membership A' }
const offers = [keyboard, otherKeyboard, mouse, sample, hidden, membership]
const empty = { favorite_ids: [], recent_ids: [], alert_ids: [] }
const customer = (id: number, role: User['role'] = 'customer'): User => ({
  id, role, name: 'Test account', email: 'customer@example.invalid', csrf: `test-token-${id}`,
  membership: '', balance: 0, permissions: [],
})
const copy = affiliateCollectionCopy('en')

async function pageContext(account: User | null) {
  const pinia = createPinia()
  const session = useSession(pinia)
  session.account = account
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)', component: { template: '<div />' } }] })
  await router.push('/en/offers/gear')
  return { plugins: [pinia, router, await makeI18n('en')], session }
}
async function mountPage(account: User | null = customer(1)) {
  const { plugins, session } = await pageContext(account)
  const wrapper = mount(AffiliateMarketplace, { attachTo: document.body, props: { market: 'gear' }, global: { plugins } })
  await flushPromises()
  return { wrapper, session }
}
function toolbar(wrapper: VueWrapper, name: string) {
  return wrapper.get('.affiliate-collection').findAll('button').find(button => button.text() === name)!
}
function offerAction(wrapper: VueWrapper, label: string, offer: PublicAffiliateOffer = keyboard) {
  return wrapper.get(`button[aria-label="${label} · ${offer.title}"]`)
}
function card(wrapper: VueWrapper, offer: PublicAffiliateOffer) {
  return wrapper.findAll('.affiliate-card').find(item => item.get('h2').text() === offer.title)!
}

beforeEach(() => {
  apiMock.mockReset()
  sessionStorage.clear()
  apiMock.mockImplementation((route: string) => Promise.resolve(route.startsWith('affiliate/offers') ? { offers } : empty))
})

describe('Affiliate collections', () => {
  it('persists favorites and opt-in alerts, supports opt-out, and consumes authoritative response state', async () => {
    const { wrapper } = await mountPage()
    try {
      expect(apiMock).toHaveBeenCalledWith('affiliate/collection?type=gear')
      expect(apiMock.mock.calls.filter(([route]) => route === 'affiliate/collection')).toHaveLength(0)
      expect(offerAction(wrapper, copy.favorite).attributes('aria-pressed')).toBe('false')
      expect(wrapper.find(`[aria-label="${copy.alerts} · ${keyboard.title}"]`).exists()).toBe(false)
      expect(card(wrapper, sample).find('.affiliate-collection-actions').exists()).toBe(false)
      expect(card(wrapper, sample).find('summary').exists()).toBe(false)

      const saved = { ...empty, favorite_ids: [1, 4, 5, 6] }
      apiMock.mockResolvedValueOnce(saved)
      await offerAction(wrapper, copy.favorite).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'save', offer_id: 1 }, csrf: 'test-token-1',
      })
      expect(offerAction(wrapper, copy.favorite).attributes('aria-pressed')).toBe('true')
      expect(offerAction(wrapper, copy.alerts).attributes('aria-pressed')).toBe('false')
      expect(wrapper.get('.affiliate-collection a').attributes('href')).toBe('/en/notifications')
      expect(wrapper.get('.affiliate-collection').text()).toContain(copy.preferenceNote)
      await toolbar(wrapper, copy.favorites).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([keyboard.title])

      apiMock.mockResolvedValueOnce({ ...saved, alert_ids: [1] })
      await offerAction(wrapper, copy.alerts).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'subscribe', offer_id: 1 }, csrf: 'test-token-1',
      })
      expect(offerAction(wrapper, copy.alerts).attributes('aria-pressed')).toBe('true')

      apiMock.mockResolvedValueOnce(saved)
      await offerAction(wrapper, copy.alerts).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'unsubscribe', offer_id: 1 }, csrf: 'test-token-1',
      })
      expect(offerAction(wrapper, copy.alerts).attributes('aria-pressed')).toBe('false')

      apiMock.mockResolvedValueOnce(empty)
      const savedButton = offerAction(wrapper, copy.favorite)
      const savedElement = savedButton.element as HTMLButtonElement
      savedElement.focus()
      await savedButton.trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'unsave', offer_id: 1 }, csrf: 'test-token-1',
      })
      expect(wrapper.get('.affiliate-empty').text()).toBe(copy.noFavorites)
      expect(document.activeElement).toBe(wrapper.get('.affiliate-results-heading h2').element)
    } finally { wrapper.unmount() }
  })

  it('records explicit views, preserves outbound navigation and server history order, then clears history', async () => {
    const { wrapper } = await mountPage()
    try {
      const first = card(wrapper, keyboard)
      expect(first.find('details[open]').exists()).toBe(false)
      apiMock.mockResolvedValueOnce({ ...empty, recent_ids: [1] })
      await first.get('summary').trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'view', offer_id: 1 }, csrf: 'test-token-1',
      })
      const related = first.get('details[open] ul')
      expect(related.findAll('li').map(item => item.text())).toEqual([expect.stringContaining(otherKeyboard.title)])
      const initialCallCount = apiMock.mock.calls.length
      await first.get('summary').trigger('click')
      expect(apiMock.mock.calls).toHaveLength(initialCallCount)

      apiMock.mockResolvedValueOnce({ ...empty, recent_ids: [3, 1, 4] })
      const outbound = card(wrapper, mouse).get('a.affiliate-outbound')
      const click = new MouseEvent('click', { bubbles: true, cancelable: true })
      outbound.element.dispatchEvent(click)
      expect(click.defaultPrevented).toBe(false)
      expect(outbound.attributes('target')).toBe('_blank')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'view', offer_id: 3 }, csrf: 'test-token-1',
      })
      await toolbar(wrapper, copy.recent).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([mouse.title, keyboard.title])
      await toolbar(wrapper, copy.clear).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'clear' }, csrf: 'test-token-1',
      })
      expect(wrapper.get('.affiliate-empty').text()).toBe(copy.noRecent)
      expect(toolbar(wrapper, copy.clear).attributes('aria-disabled')).toBe('true')
    } finally { wrapper.unmount() }
  })

  it('filters, compares, and removes older private offers missing from the public 200-row page', async () => {
    const older = {
      ...keyboard, id: 40, title: 'Older source controller', category: 'gear_controller', currency: 'USD',
      brand: 'Classic brand', last_updated: '2026-01-01T00:00:00Z', specifications: { layout: 'Arcade', internal_cost: 150 },
    }
    const publicPage = Array.from({ length: 200 }, (_, index) => ({
      ...keyboard, id: index + 100, title: `Public keyboard ${index + 100}`, last_updated: '2026-12-12T00:00:00Z',
    }))
    const current = { ...publicPage[0]!, title: 'Fresh private title' }
    const saved = {
      favorite_ids: [40, 100, 4, 5, 6], recent_ids: [40, 100], alert_ids: [40],
      offers: [older, current, sample, hidden, membership, { ...older, id: 41, title: 'Unowned recommendation' }],
    }
    apiMock.mockImplementation((route: string) => Promise.resolve(
      route.startsWith('affiliate/offers') ? { offers: publicPage } : saved,
    ))
    const { wrapper } = await mountPage()
    try {
      expect(wrapper.text()).not.toContain(older.title)
      expect(wrapper.text()).not.toContain(current.title)
      expect(wrapper.get('.affiliate-controls select').find('option[value="gear_controller"]').exists()).toBe(false)
      await toolbar(wrapper, copy.favorites).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([current.title, older.title])
      expect(wrapper.text()).not.toContain('internal_cost')

      const category = wrapper.get('.affiliate-controls select')
      await category.setValue('gear_controller')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([older.title])
      await card(wrapper, older).findAll('button').at(-1)!.trigger('click')
      expect(wrapper.get('.affiliate-comparison-table').text()).toContain(older.title)
      expect(sessionStorage.getItem('socialone:affiliate-browse:v1:gear:en')).toBeNull()
      await toolbar(wrapper, copy.all).trigger('click')
      expect(category.element.value).toBe('')
      expect(wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
      expect(wrapper.text()).not.toContain(older.title)

      await toolbar(wrapper, copy.favorites).trigger('click')
      expect(offerAction(wrapper, copy.alerts, older).attributes('aria-pressed')).toBe('true')
      apiMock.mockResolvedValueOnce({ ...saved, alert_ids: [] })
      await offerAction(wrapper, copy.alerts, older).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'unsubscribe', offer_id: older.id }, csrf: 'test-token-1',
      })
      expect(offerAction(wrapper, copy.alerts, older).attributes('aria-pressed')).toBe('false')

      await toolbar(wrapper, copy.recent).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([older.title, current.title])
      apiMock.mockResolvedValueOnce({ ...saved, favorite_ids: [100], alert_ids: [], offers: [older, current] })
      await offerAction(wrapper, copy.favorite, older).trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'gear', action: 'unsave', offer_id: older.id }, csrf: 'test-token-1',
      })
      expect(offerAction(wrapper, copy.favorite, older).attributes('aria-pressed')).toBe('false')
      await toolbar(wrapper, copy.favorites).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([current.title])
    } finally { wrapper.unmount() }
  })

  it('clears private filters and comparisons when switching customers and rejects late private results', async () => {
    const older = { ...keyboard, id: 40, title: 'Previous customer offer', category: 'gear_controller' }
    const previous = { ...empty, favorite_ids: [40], recent_ids: [40], offers: [older] }
    apiMock.mockImplementation((route: string) => Promise.resolve(
      route.startsWith('affiliate/offers') ? { offers } : previous,
    ))
    const { wrapper, session } = await mountPage()
    try {
      await toolbar(wrapper, copy.favorites).trigger('click')
      await wrapper.get('.affiliate-controls select').setValue('gear_controller')
      const search = wrapper.get('input[type="search"]')
      await search.setValue(older.title)
      await card(wrapper, older).findAll('button').at(-1)!.trigger('click')
      expect(wrapper.get('.affiliate-comparison-table').text()).toContain(older.title)
      let resolveOld!: (collection: object) => void
      apiMock.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve }))
      await card(wrapper, older).get('summary').trigger('click')
      await flushPromises()

      apiMock.mockResolvedValueOnce({ ...empty, favorite_ids: [keyboard.id], offers: [keyboard] })
      session.account = customer(2)
      await flushPromises()
      resolveOld(previous)
      await flushPromises()
      expect(search.element.value).toBe('')
      expect(wrapper.get('.affiliate-controls select').element.value).toBe('')
      expect(wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
      expect(wrapper.text()).not.toContain(older.title)
      await toolbar(wrapper, copy.favorites).trigger('click')
      expect(wrapper.findAll('.affiliate-card h2').map(heading => heading.text())).toEqual([keyboard.title])
      await toolbar(wrapper, copy.recent).trigger('click')
      expect(wrapper.get('.affiliate-empty').text()).toBe(copy.noRecent)
    } finally { wrapper.unmount() }
  })

  it('drops stale session responses and unsent views, then reads the current customer and market', async () => {
    const { wrapper, session } = await mountPage()
    try {
      let resolveOld!: (collection: object) => void
      apiMock.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve }))
      await offerAction(wrapper, copy.favorite).trigger('click')
      await card(wrapper, keyboard).get('summary').trigger('click')
      session.account = customer(2)
      await wrapper.setProps({ market: 'membership' })
      await flushPromises()
      resolveOld({ ...empty, favorite_ids: [1, 6] })
      await flushPromises()
      expect(apiMock).toHaveBeenCalledWith('affiliate/collection?type=membership')
      expect(apiMock.mock.calls.filter(([route]) => route === 'affiliate/collection')).toHaveLength(1)
      expect(offerAction(wrapper, copy.favorite, membership).attributes('aria-pressed')).toBe('false')
      await card(wrapper, membership).get('summary').trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection', {
        body: { type: 'membership', action: 'view', offer_id: 6 }, csrf: 'test-token-2',
      })
    } finally { wrapper.unmount() }
  })

  it('recovers an ambiguous write with a collection read without resending the write', async () => {
    const { wrapper } = await mountPage()
    try {
      apiMock.mockRejectedValueOnce(new Error('network unavailable'))
      await offerAction(wrapper, copy.favorite).trigger('click')
      await flushPromises()
      expect(wrapper.get('.affiliate-collection [role="alert"]').text()).toBe(copy.error)
      expect(offerAction(wrapper, copy.favorite).attributes('aria-disabled')).toBe('true')
      apiMock.mockResolvedValueOnce({ ...empty, favorite_ids: [1] })
      await toolbar(wrapper, 'Try again').trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenLastCalledWith('affiliate/collection?type=gear')
      expect(apiMock.mock.calls.filter(([route]) => route === 'affiliate/collection')).toHaveLength(1)
      expect(offerAction(wrapper, copy.favorite).attributes('aria-pressed')).toBe('true')
    } finally { wrapper.unmount() }
  })

  it.each([null, customer(1, 'admin')])('shows related public offers without any private collection calls for %j', async account => {
    const { wrapper } = await mountPage(account)
    try {
      expect(wrapper.find('.affiliate-collection').exists()).toBe(false)
      await card(wrapper, keyboard).get('summary').trigger('click')
      await flushPromises()
      expect(card(wrapper, keyboard).get('details[open]').text()).toContain(otherKeyboard.title)
      expect(apiMock.mock.calls).toEqual([['affiliate/offers?type=gear']])
    } finally { wrapper.unmount() }
  })

  it('server-renders the public catalog without reading or rendering a private collection', async () => {
    const { plugins } = await pageContext(customer(1))
    const app = createSSRApp(AffiliateMarketplace, { market: 'gear' })
    for (const plugin of plugins) app.use(plugin)
    const snapshot: PublicData = {
      locale: 'en', page: 'offers', fixtures: false, affiliate_market: 'gear', affiliate_offers: offers,
      catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    }
    app.provide(PublicKey, shallowRef(snapshot))
    const html = await renderToString(app)
    expect(html).toContain(keyboard.title)
    expect(html).toContain(copy.related)
    expect(html).not.toContain(copy.favorites)
    expect(apiMock).not.toHaveBeenCalled()
  })

  it('limits candidate groups to five latest eligible offers and handles Unicode categories', () => {
    const candidates = Array.from({ length: 8 }, (_, index) => ({
      ...keyboard, id: index + 10, category: 'ＰＣ 周辺機器', last_updated: `2026-12-0${index + 1}T00:00:00Z`,
    }))
    const groups = groupRelatedOffers([...candidates, sample, hidden, membership], 'gear', category => category.normalize('NFKC'))
    expect([...groups.keys()]).toEqual(['PC 周辺機器'])
    expect(groups.get('PC 周辺機器')?.map(offer => offer.id)).toEqual([17, 16, 15, 14, 13])
  })

  it('provides each collection label in all 14 marketplace locales', () => {
    expect(locales).toHaveLength(14)
    for (const { code } of locales) {
      const labels = affiliateCollectionCopy(code)
      expect(Object.keys(labels)).toEqual(Object.keys(copy))
      expect(Object.values(labels).every(label => label.trim())).toBe(true)
      if (code !== 'th') expect(labels).not.toBe(affiliateCollectionCopy('th'))
    }
  })
})
