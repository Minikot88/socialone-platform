import { readFileSync } from 'node:fs'
import { URL as NodeURL } from 'node:url'
import axe from 'axe-core'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, nextTick, shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import CompactMarketNavigation from '../app/components/navigation/CompactMarketNavigation.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import { PublicKey, type PublicData } from '../app/public-data'

const fixturePage = defineComponent({ template: '<div />' })
const marketPaths = ['/games', '/services', '/game-accounts', '/offers/gear', '/offers/membership']
const utilityPaths = ['/mobile-topup', '/prepaid-cards']
const marketNavigationCss = readFileSync(new NodeURL('../app/components/navigation/market-navigation.css', import.meta.url), 'utf8')

vi.mock('../app/adapters/http/api', () => ({
  api: vi.fn(async () => ({ user: null })), money: vi.fn(), observeUnauthorized: vi.fn(),
}))

function homeSnapshot(locale: string) {
  return shallowRef<PublicData>({
    page: 'home', locale, fixtures: true, articles: [],
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, faq: [], locales: [],
  })
}

it('has no axe-core violations in the rendered seven-market homepage navigation', async () => {
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: fixturePage }] })
  await router.push('/en/')
  const wrapper = mount(Storefront, {
    global: { plugins: [router, createPinia(), await makeI18n('en')], components: { LocaleLink },
      provide: { [PublicKey]: homeSnapshot('en') } }, attachTo: document.body,
  })
  try {
    const navigation = wrapper.element.querySelector('.homepage-market-navigation')
    expect(navigation).not.toBeNull()
    const results = await axe.run(navigation as HTMLElement)
    expect(results.violations.map(({ id, help }) => ({ id, help }))).toEqual([])
    expect(navigation?.querySelectorAll('a.market-nav-card')).toHaveLength(7)
  } finally {
    wrapper.unmount()
  }
})

it('keeps seven homepage market cards and the five-market mobile dock without duplicating a compact header row', async () => {
  const router = createRouter({ history: createMemoryHistory(),
    routes: [
      { path: '/:locale/', component: Storefront },
      { path: '/:locale/:rest(.*)*', component: fixturePage },
    ] })
  await router.push('/en/')
  const wrapper = mount(App, { attachTo: document.body, global: {
    plugins: [router, createPinia(), await makeI18n('en')], components: { LocaleLink },
    provide: { [PublicKey]: homeSnapshot('en') },
    stubs: { CustomerNavigation: true, LanguageSwitcher: true, Toaster: true },
  } })
  try {
    await flushPromises()
    expect(wrapper.find('#site-navigation nav.market-nav-grid').exists()).toBe(false)
    expect(wrapper.get('.mobile-market-dock').findAll('a.market-nav-card')).toHaveLength(5)
    expect(wrapper.get('.homepage-market-navigation').findAll('a.market-nav-card')).toHaveLength(7)
  } finally {
    wrapper.unmount()
  }
})

it.each([
  ['light', 'en', 'ltr'], ['light', 'ar', 'rtl'],
  ['dark', 'en', 'ltr'], ['dark', 'ar', 'rtl'],
] as const)('marks mobile current links without relying on color in %s (%s, %s)', async (theme, locale, direction) => {
  const router = createRouter({ history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: fixturePage }] })
  await router.push(`/${locale}/games`)
  const style = document.createElement('style')
  style.textContent = marketNavigationCss
  document.head.append(style)
  const root = document.documentElement
  const oldTheme = root.getAttribute('data-theme')
  const oldDirection = root.getAttribute('dir')
  root.setAttribute('data-theme', theme)
  root.setAttribute('dir', direction)
  const dock = mount(CompactMarketNavigation, { attachTo: document.body,
    attrs: { class: 'mobile-market-dock' }, global: { plugins: [router, await makeI18n(locale)] } })
  try {
    for (const card of dock.findAll<HTMLAnchorElement>('a')) {
      card.element.style.color = 'black'
      card.element.style.backgroundColor = 'white'
    }
    const decoration = (selector: string) => getComputedStyle(dock.get(`${selector} .market-nav-label`).element).textDecorationLine
    expect(decoration('a[aria-current="page"]')).toBe('underline')
    expect(decoration('a:not([aria-current])')).not.toBe('underline')
    await router.push(`/${locale}/games/valorant`)
    expect(decoration('a[aria-current="location"]')).toBe('underline')
  } finally {
    dock.unmount()
    style.remove()
    if (oldTheme === null) root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', oldTheme)
    if (oldDirection === null) root.removeAttribute('dir')
    else root.setAttribute('dir', oldDirection)
  }
})

it.each(['th', 'en', 'ar', 'ja'] as const)('renders a single home grid, with matching header cards on other routes (%s)', async (locale) => {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/', component: Storefront },
    { path: '/:locale/:rest(.*)*', component: fixturePage },
  ] })
  await router.push(`/${locale}/`)
  const wrapper = mount(App, { attachTo: document.body, global: {
    plugins: [router, createPinia(), await makeI18n(locale)], components: { LocaleLink },
    provide: { [PublicKey]: homeSnapshot(locale) },
    stubs: { CustomerNavigation: true, LanguageSwitcher: true, Toaster: true },
  } })
  try {
    await flushPromises()
    const hrefs = marketPaths.map(path => `/${locale}${path}`)
    const homepage = wrapper.get('.homepage-market-navigation')
    const homepageCards = homepage.findAll('a.market-nav-card')
    function expectIconCards(cards: typeof homepageCards, expectedHrefs = hrefs, descriptions = false) {
      expect(cards.map(card => card.attributes('href'))).toEqual(expectedHrefs)
      for (const card of cards) {
        expect(Array.from(card.element.children, child => child.className)).toEqual(descriptions
          ? ['market-nav-icon', 'market-nav-label', 'market-nav-description']
          : ['market-nav-icon', 'market-nav-label'])
        expect(card.get('svg').attributes('aria-hidden')).toBe('true')
        expect(card.find('img, picture').exists()).toBe(false)
      }
    }
    expect(wrapper.findAll('#site-navigation nav.market-nav-grid')).toHaveLength(0)
    expect(wrapper.get('.mobile-market-dock').findAll('a.market-nav-card')).toHaveLength(5)
    expectIconCards(homepageCards, [...hrefs, ...utilityPaths.map(path => `/${locale}${path}`)], true)
    const marketLabels = homepageCards.map(card => card.get('.market-nav-label').text())
    expect(wrapper.get(`.brand-footer a[href="${hrefs[1]}"]`).text()).toBe(marketLabels[1])
    if (locale === 'th') {
      expect(marketLabels.slice(0, 3)).toEqual(['เติมเกม', 'บริการโซเชียล', 'ตลาดไอดีเกม'])
    }

    const toggle = wrapper.get('button[aria-controls="site-navigation"]')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.homepage-market-navigation')).toHaveLength(1)
    expect(wrapper.find('#site-navigation nav.market-nav-grid').exists()).toBe(false)
    expect(wrapper.find('#site-navigation .header-search').exists()).toBe(true)

    await homepageCards[2]!.trigger('click')
    await flushPromises()
    await nextTick()
    expect(router.currentRoute.value.path).toBe(hrefs[2])
    expect(wrapper.find('.homepage-market-navigation').exists()).toBe(false)
    const headerCards = wrapper.get('#site-navigation nav.market-nav-grid').findAll('a.market-nav-card')
    expectIconCards(headerCards, hrefs)
    expect(headerCards.map(card => card.text())).toEqual(marketLabels.slice(0, 5))
    expect(headerCards[2]?.attributes('aria-current')).toBe('page')
    expect(wrapper.findAll('.brand-footer .footer-markets a').map(a => a.attributes('href'))).toEqual(hrefs)
    const quickLinks = wrapper.get('.market-quick-links')
    expect(quickLinks.findAll('a').map(a => a.attributes('href'))).toEqual([
      `/${locale}/`, hrefs[0], hrefs[2], `/${locale}/promotions`, `/${locale}/help`,
    ])
    expect(quickLinks.get('a[aria-current="page"]').text()).toBe(marketLabels[2])
    expect(wrapper.find('.breadcrumbs a[href$="/offers"]').exists()).toBe(false)
    expect(wrapper.get('.breadcrumbs [aria-current="page"]').text()).toBe(marketLabels[2])

    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    await headerCards[2].trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe(hrefs[2])
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(wrapper.get('#main-content').element)

    await router.push('/' + locale + '/games/valorant')
    await flushPromises()
    const headerCurrent = wrapper.findAll('#site-navigation .store-nav [aria-current]')
    const dockCurrent = wrapper.findAll('.mobile-market-dock [aria-current]')
    expect(headerCurrent).toHaveLength(1)
    expect(dockCurrent).toHaveLength(1)
    expect(headerCurrent[0]?.attributes('aria-current')).toBe('location')
    expect(headerCurrent[0]?.attributes('href')).toBe(hrefs[0])
    expect(dockCurrent[0]?.attributes('aria-current')).toBe('location')
    expect(dockCurrent[0]?.attributes('href')).toBe(hrefs[0])
  } finally {
    wrapper.unmount()
  }
})
