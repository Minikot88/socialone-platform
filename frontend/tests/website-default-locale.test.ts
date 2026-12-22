import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApplication, storefrontLocation } from '../legacy/application'
import type { PublicData } from '../app/public-data'
import { websiteSettings } from '../app/services/website'

vi.mock('../app/components/layout/StorefrontShell.vue', () => ({ default: { template: '<RouterView />' } }))

let application: Awaited<ReturnType<typeof createApplication>> | undefined
let requests: string[] = []
let configuredLocale = 'fr'

beforeEach(() => {
  requests = []
  configuredLocale = 'fr'
  localStorage.clear()
  history.replaceState(null, '', '/')
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    requests.push(url.pathname + url.search)
    let payload: unknown = {}
    if (url.pathname === '/api/v1/website') payload = { value: { appearance: { default_locale: configuredLocale } } }
    else if (url.pathname === '/api/v1/me') payload = { user: null }
    else if (url.pathname === '/api/v1/market/render-snapshot') payload = {
      locale: url.searchParams.get('locale'), page: url.searchParams.get('path') || 'home',
      catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    }
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
})

afterEach(() => {
  if ((application?.app as unknown as { _container?: unknown } | undefined)?._container) application?.app.unmount()
  application = undefined
  vi.unstubAllGlobals()
  localStorage.clear()
  history.replaceState(null, '', '/')
  websiteSettings.value.appearance.default_locale = 'th'
})

describe('initial website locale with the real router', () => {
  it('selects the configured locale for an unprefixed /v4 route and keeps query/hash', async () => {
    const raw = '/v4/games?q=local#offers'
    history.replaceState(null, '', raw)
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash))
    expect(application.router.currentRoute.value.fullPath).toBe('/fr/games?q=local#offers')
    expect(requests.findIndex(path => path === '/api/v1/website')).toBeLessThan(requests.findIndex(path => path.startsWith('/api/v1/market/render-snapshot?')))
  })

  it('keeps an explicit URL locale and avoids fetching the website default', async () => {
    history.replaceState(null, '', '/v4/ja/games?q=explicit#card')
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash))
    expect(application.router.currentRoute.value.fullPath).toBe('/ja/games?q=explicit#card')
    expect(requests.some(path => path === '/api/v1/website')).toBe(false)
  })

  it('uses a saved locale before the website default on an unprefixed route', async () => {
    localStorage.setItem('socialone-display-preferences', 'allow')
    localStorage.setItem('socialone-locale', 'de')
    history.replaceState(null, '', '/v4/games?q=saved#item')
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash))
    expect(application.router.currentRoute.value.fullPath).toBe('/de/games?q=saved#item')
    expect(requests.some(path => path === '/api/v1/website')).toBe(false)
  })

  it('keeps the Thai home at / when the configured default is Thai', async () => {
    configuredLocale = 'th'
    history.replaceState(null, '', '/v4/?from=home#top')
    expect(storefrontLocation(location.pathname + location.search + location.hash)).toBe('/?from=home#top')
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash))
    expect(application.router.currentRoute.value.fullPath).toBe('/th/?from=home#top')
    expect(location.pathname + location.search + location.hash).toBe('/?from=home#top')
  })

  it('hydrates a Thai SSR snapshot at /v4/ before applying the configured locale', async () => {
    configuredLocale = 'en'
    const snapshot: PublicData = {
      locale: 'th', page: 'home', fixtures: false, canonical_path: '',
      catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    }
    const raw = '/v4/?from=home#top'
    history.replaceState(null, '', raw)
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash), snapshot, false, raw)
    expect(application.router.currentRoute.value.fullPath).toBe('/th/?from=home#top')
    expect((application.app as unknown as { _props: Record<string, unknown> })._props)
      .toMatchObject({ initialLocale: 'en', initialLocaleImplicit: true })
  })

  it('falls back to Thai when website settings cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const url = new URL(input, location.origin)
      if (url.pathname === '/api/v1/website') return new Response('{}', { status: 503 })
      if (url.pathname === '/api/v1/me') return Response.json({ user: null })
      if (url.pathname === '/api/v1/market/render-snapshot') return Response.json({ locale: 'th', page: 'games', catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [] })
      return Response.json({})
    }))
    history.replaceState(null, '', '/v4/games?fallback=1#top')
    application = await createApplication(storefrontLocation(location.pathname + location.search + location.hash))
    expect(application.router.currentRoute.value.fullPath).toBe('/th/games?fallback=1#top')
  })
})
