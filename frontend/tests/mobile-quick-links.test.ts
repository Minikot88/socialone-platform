import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, shallowRef, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'
import { readFileSync } from 'node:fs'
import Storefront from '../app/features/catalog/pages/Storefront.vue'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const fixturePage = defineComponent({ template: '<div />' })

vi.mock('../app/adapters/http/api', () => ({
  api: vi.fn(async () => ({ user: null })), money: vi.fn(), observeUnauthorized: vi.fn(() => () => undefined),
}))

function homeSnapshot() {
  return shallowRef<PublicData>({
    page: 'home', locale: 'th', fixtures: true, articles: [],
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, faq: [], locales: [],
  })
}

afterEach(() => vi.restoreAllMocks())

it('keeps the homepage viewport clear at the top, then restores fixed navigation with end clearance', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 })
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 })
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/', component: Storefront },
    { path: '/:locale/:rest(.*)*', component: fixturePage },
  ] })
  await router.push('/th/')
  const wrapper = mount(App, { attachTo: document.body, global: {
    plugins: [router, createPinia(), await makeI18n('th')], components: { LocaleLink },
    provide: { [PublicKey]: homeSnapshot() },
    stubs: { CustomerNavigation: true, LanguageSwitcher: true, Toaster: true },
  } })
  try {
    await flushPromises()
    const quickLinks = wrapper.get('.market-quick-links')
    expect(quickLinks.attributes('inert')).toBeDefined()
    expect(quickLinks.attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('.homepage-market-navigation').findAll('a.market-nav-card')).toHaveLength(7)

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(quickLinks.attributes('inert')).toBeUndefined()
    expect(quickLinks.attributes('aria-hidden')).toBe('false')

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 3000 })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(quickLinks.attributes('inert')).toBeUndefined()

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(quickLinks.attributes('inert')).toBeDefined()

    await router.push('/th/games')
    await flushPromises()
    expect(wrapper.get('.market-quick-links').attributes('inert')).toBeUndefined()
    expect(wrapper.get('.market-quick-links').attributes('aria-hidden')).toBe('false')
  } finally {
    wrapper.unmount()
  }
})

it('renders all five markets in the mobile bottom dock on the homepage', async () => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 })
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/', component: Storefront },
    { path: '/:locale/:rest(.*)*', component: fixturePage },
  ] })
  await router.push('/th/')
  const wrapper = mount(App, { attachTo: document.body, global: {
    plugins: [router, createPinia(), await makeI18n('th')], components: { LocaleLink },
    provide: { [PublicKey]: homeSnapshot() },
    stubs: { CustomerNavigation: true, LanguageSwitcher: true, Toaster: true },
  } })
  try {
    await flushPromises()
    const marketDock = wrapper.get('.mobile-market-dock')
    expect(marketDock.findAll('a.market-nav-card').map(link => link.attributes('href'))).toEqual([
      '/th/games', '/th/services', '/th/game-accounts', '/th/offers/gear', '/th/offers/membership',
    ])
    expect(marketDock.attributes('aria-label')).toBe('บริการหลัก')
  } finally {
    wrapper.unmount()
  }
})

it('reserves the safe-area navigation clearance only while the mobile bar is active', () => {
  const styles = source('../app/assets/css/styles.css')
  expect(styles).toContain('.mobile-market-dock')
  expect(styles).toContain('html:has(.mobile-market-dock)')
  expect(styles).toContain('.market-quick-links { display:none; }')
  expect(styles).toContain('--mobile-bar-clearance:calc(5.25rem + env(safe-area-inset-bottom))')
  expect(styles).toContain('scroll-padding-block-end:var(--mobile-bar-clearance)')
  expect(styles).toContain('.brand-footer:has(+ .market-quick-links)')
})
