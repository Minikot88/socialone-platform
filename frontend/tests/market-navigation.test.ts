import { readFileSync } from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import HomepageMarketCards from '../app/components/HomepageMarketCards.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import SharedHeader from '../app/components/layout/SharedHeader.vue'
import { isMarketPathActive, marketNavigation } from '../app/components/navigation/market-navigation'
import { makeI18n } from '../app/i18n'
import { websiteSettings } from '../app/services/website'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(async () => ({ value: {} })), money: vi.fn() }))

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const storefront = source('../app/features/catalog/pages/Storefront.vue')
const styles = source('../app/components/navigation/market-navigation.css')
const headerStyles = source('../app/assets/css/styles.css')

describe('five-market navigation', () => {
  it('shares five distinct destinations between the two presentations', () => {
    expect(marketNavigation.map(item => [item.href, item.label])).toEqual([
      ['/games', 'marketTopup'], ['/services', 'marketSocial'], ['/game-accounts', 'marketGameAccounts'],
      ['/offers/gear', 'marketGear'], ['/offers/membership', 'marketMembership'],
    ])
    expect(storefront).toContain('<HomepageMarketCards')
    expect(source('../app/components/layout/SharedHeader.vue')).toContain('<CompactMarketNavigation')
    expect(source('../app/components/layout/StorefrontShell.vue')).toContain('<SharedHeader')
  })

  it('keeps the homepage market cards distinct from compact navigation inside markets', () => {
    const header = source('../app/components/layout/SharedHeader.vue')
    expect(header).toContain('<CompactMarketNavigation v-if="currentPath !== \'/\'"')
    expect(header).toContain('class="mobile-market-dock"')
    expect(headerStyles).toContain('.internal-navigation .store-nav')
    expect(styles).toContain('grid-template-columns: repeat(5, minmax(0, 1fr))')
    expect(styles).toContain('.mobile-market-dock.store-nav.market-nav-grid')
    expect(styles).toContain('position: var(--mobile-bar-position, static)')
  })

  it('keeps the mobile dock position and workspace clearance stable while search focus changes', () => {
    expect(headerStyles).toMatch(/html:has\(\.mobile-market-dock\)\s*\{\s*--mobile-bar-position:fixed;/)
    expect(headerStyles).toContain('--mobile-bar-clearance:calc(5.25rem + env(safe-area-inset-bottom))')
    expect(headerStyles).not.toContain('html:has(.mobile-market-dock):not(:has(.workspace')
  })

  it('marks only the parent of a nested path as active, respecting path boundaries', () => {
    const active = (path: string) => marketNavigation.filter(item => isMarketPathActive(path, item.href))
    for (const item of marketNavigation) {
      expect(active(item.href)).toEqual([item])
      expect(active(item.href + '/details')).toEqual([item])
      expect(active(item.href + '-other')).toEqual([])
    }
    expect(active('/')).toEqual([])
  })

  it('uses equal columns and rows and centers only partial rows on the homepage', () => {
    expect(styles).toContain('grid-template-columns: repeat(5, minmax(0, 1fr))')
    expect(styles).toContain('grid-auto-rows: 1fr')
    expect(styles).toContain('.homepage-market-navigation { grid-template-columns: repeat(6, minmax(0, 1fr))')
    expect(styles).toContain('.homepage-market-navigation > .market-nav-card { grid-column: span 2; }')
    expect(styles).toContain(':is(:only-child, :nth-child(4):last-child) { grid-column: 3 / span 2; }')
    expect(styles).toContain(':is(:first-child:nth-last-child(2), :nth-child(4):nth-last-child(2)) { grid-column: 2 / span 2; }')
    expect(styles).toContain(':is(:nth-child(2):last-child, :nth-child(5)) { grid-column: 4 / span 2; }')
    expect(styles).toContain('min-block-size: clamp(4.75rem, 6.5vw, 5.5rem)')
    expect(styles).toContain('border-radius: clamp(.75rem, 1.25vw, 1rem)')
  })

  it('updates enabled homepage links and removes the landmark when every market is disabled', async () => {
    const page = defineComponent({ template: '<main />' })
    const router = createRouter({
      history: createMemoryHistory('/v4/'),
      routes: ['/', ...marketNavigation.map(item => item.href)].map(path => ({ path: `/:locale${path}`, component: page })),
    })
    await router.push('/th/')
    const settings = websiteSettings.value
    websiteSettings.value = {
      ...settings,
      markets: { games: true, social: false, accounts: true, gear: false, membership: true },
    }
    const cards = mount(HomepageMarketCards, { global: { plugins: [router, await makeI18n('th')] } })
    try {
      expect(cards.findAll('nav a').map(link => link.attributes('href'))).toEqual([
        '/v4/th/games', '/v4/th/game-accounts', '/v4/th/offers/membership',
        '/v4/th/mobile-topup', '/v4/th/prepaid-cards',
      ])
      websiteSettings.value = { ...settings, markets: { games: false, social: false, accounts: false, gear: false, membership: false } }
      await flushPromises()
      expect(cards.findAll('nav a').map(link => link.attributes('href'))).toEqual([
        '/v4/th/mobile-topup', '/v4/th/prepaid-cards',
      ])
    } finally {
      cards.unmount()
      websiteSettings.value = settings
    }
  })

  it('uses the shared size tokens, theme-aware surfaces, wrapping and whole-link focus', () => {
    for (const token of ['market-height', 'market-icon', 'market-radius']) {
      expect(headerStyles).toContain('--' + token + ':')
      expect(styles).toContain('var(--' + token + ')')
    }
    expect(styles).toContain('background: var(--surface-raised)')
    expect(styles).toContain('color: var(--electric-strong)')
    expect(styles).toContain('color-mix(in srgb, var(--cyber-cyan) 38%, var(--border))')
    expect(styles).toContain('linear-gradient(145deg,')
    expect(styles).toContain('overflow-wrap: anywhere')
    expect(styles).toContain('[aria-current]')
    expect(styles).toContain('.market-nav-card:focus-visible')
  })

  it('provides the new market label and truthful empty status in every supported locale', () => {
    const locales = ['th', 'en', 'zh-hans', 'zh-hant', 'ja', 'ko', 'vi', 'id', 'ms', 'es', 'pt', 'fr', 'de', 'ar']
    for (const locale of locales) {
      const common = JSON.parse(source(`../i18n/locales/${locale}/common.json`)) as Record<string, string>
      expect(common.gameAccountsTitle, `${locale} title`).toBeTruthy()
      expect(common.gameAccountsUnavailable, `${locale} empty status`).toBeTruthy()
      for (const key of [
        'marketTopup', 'marketSocial', 'marketGameAccounts', 'marketGear', 'marketMembership',
        'home', 'games', 'services', 'shop', 'promotions', 'news', 'menu',
      ]) {
        expect(common[key], `${locale} ${key}`).toBeTruthy()
      }
    }
  })

  it('keeps the sample classifieds and published listings on the existing unindexed account route', () => {
    const appFactory = source('../legacy/application.ts')
    const page = source('../app/features/game-accounts/pages/GameAccounts.vue')
    const sample = source('../app/features/game-accounts/components/GameAccountClassifieds.vue')
    const published = source('../app/features/game-accounts/pages/PublishedGameAccounts.vue')
    const backend = source('../../backend/app/api/v1/international.py')
    const ssr = source('../ssr-server.mjs')
    expect(appFactory).toContain("path: 'game-accounts'")
    expect(page).toContain('<GameAccountClassifieds v-else />')
    expect(page).toContain('<PublishedGameAccounts v-if="usePublishedListings" />')
    expect(sample).toContain('labels.sampleNotice')
    expect(sample).toContain("query: { view: 'published' }")
    expect(published).toContain("t('common.gameAccountsUnavailable')")
    expect(storefront).not.toContain("$t('common.gameAccountsUnavailable')")
    expect(backend).toContain("if path == 'game-accounts':")
    expect(backend).toContain("'search_published': False")
    expect(ssr).toContain("'game-accounts'")
    expect(ssr).toContain("data.page === 'game-accounts' ? false")
  })
})

describe('desktop header services', () => {
  it('only displays the service row beyond the mobile dock breakpoint', () => {
    expect(headerStyles).toMatch(/\.header-service-nav\s*\{\s*display: none;\s*\}\s*@media \(width > 50rem\)\s*\{\s*\.header-service-nav\s*\{[^}]*display: flex;/)
    expect(styles).toMatch(/@media \(max-width: 50rem\)\s*\{\s*\.mobile-market-dock\.store-nav\.market-nav-grid/)
  })

  it.each(['th', 'ar'] as const)('uses localized existing routes, active states and market settings (%s)', async locale => {
    const servicePaths = ['/', '/games', '/services', '/game-accounts', '/offers/gear', '/offers/membership', '/events', '/promotions', '/news', '/help']
    const page = defineComponent({ template: '<main />' })
    const router = createRouter({
      history: createMemoryHistory('/v4/'),
      routes: [...servicePaths, '/shop', '/games/:id', '/news/:slug', '/admin-market', '/login', '/register', '/cart', '/notifications'].map(path => ({
        path: `/:locale${path}`, component: page,
      })),
    })
    await router.push(`/${locale}/`)
    const i18n = await makeI18n(locale)
    const header = mount(SharedHeader, {
      global: {
        plugins: [createPinia(), router, i18n],
        components: { LocaleLink },
        stubs: { LanguageSwitcher: true },
      },
    })
    await flushPromises()
    const settings = websiteSettings.value
    try {
      const row = header.get('.header-service-nav')
      expect(row.findAll('a').map(link => link.attributes('href'))).toEqual(servicePaths.map(path => `/v4/${locale}${path}`))
      expect(router.resolve(`/${locale}/shop`).matched).not.toHaveLength(0)
      expect(row.findAll('[aria-current]').map(link => link.attributes('aria-current'))).toEqual(['page'])
      expect(row.get('[aria-current]').attributes('href')).toBe(`/v4/${locale}/`)
      expect(header.find('#site-navigation nav').exists()).toBe(false)

      const accountsSelector = `a[href="/v4/${locale}/game-accounts"]`
      expect(row.get(accountsSelector).text()).toBe(i18n.global.t('common.marketGameAccounts'))
      await row.get(accountsSelector).trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(`/${locale}/game-accounts`)
      expect(row.get(accountsSelector).attributes('aria-current')).toBe('page')

      await row.get(`a[href="/v4/${locale}/news"]`).trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(`/${locale}/news`)
      expect(row.get('[aria-current="page"]').attributes('href')).toBe(`/v4/${locale}/news`)
      await router.push(`/${locale}/news/game-update`)
      expect(row.get('[aria-current="location"]').attributes('href')).toBe(`/v4/${locale}/news`)

      websiteSettings.value = { ...settings, header: { ...settings.header, games: false }, markets: { ...settings.markets, social: false } }
      await flushPromises()
      expect(row.findAll('a').map(link => link.attributes('href'))).toEqual([
        '/', '/game-accounts', '/offers/gear', '/offers/membership', '/events', '/promotions', '/news', '/help',
      ].map(path => `/v4/${locale}${path}`))

      await row.get(`a[href="/v4/${locale}/offers/gear"]`).trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(`/${locale}/offers/gear`)
      expect(row.get('[aria-current="page"]').attributes('href')).toBe(`/v4/${locale}/offers/gear`)
      websiteSettings.value = { ...settings, header: { ...settings.header, gear: false, membership: false }, markets: { ...settings.markets, gear: false, membership: false } }
      await flushPromises()
      expect(row.findAll('a').map(link => link.attributes('href'))).toEqual([
        '/', '/games', '/services', '/game-accounts', '/events', '/promotions', '/news', '/help',
      ].map(path => `/v4/${locale}${path}`))

      websiteSettings.value = { ...settings, header: { ...settings.header, accounts: false } }
      await flushPromises()
      expect(row.find(accountsSelector).exists()).toBe(false)
      websiteSettings.value = { ...settings, markets: { ...settings.markets, accounts: false } }
      await flushPromises()
      expect(row.find(accountsSelector).exists()).toBe(false)

      for (const path of ['/login/', '/register', '/recovery']) {
        await router.push(`/${locale}${path}`)
        expect(header.find('.store-header--auth').exists()).toBe(true)
        expect(header.find('.header-service-nav').exists()).toBe(true)
        expect(header.find('.mobile-market-dock').exists()).toBe(false)
      }
      for (const path of ['/admin-market']) {
        await router.push(`/${locale}${path}`)
        expect(header.find('.header-service-nav').exists()).toBe(false)
      }
    } finally {
      websiteSettings.value = settings
      header.unmount()
    }
  })
})
