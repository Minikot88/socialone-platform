import { afterEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication, storefrontLocation } from '../legacy/application'
import { render } from '../legacy/entry-server'
import type { PublicData } from '../app/public-data'
import { loadWebsiteSettings } from '../app/services/website'

const snapshot: PublicData = {
  locale: 'th', page: 'home', fixtures: true, canonical_path: '',
  catalog: { games: [], services: [] }, shop: { products: [], recommended: [] },
  articles: [], faq: [], locales: [],
}

let app: App | undefined

afterEach(() => {
  app?.unmount()
  app = undefined
  localStorage.clear()
  document.cookie = 'socialone-display-locale=; Path=/v4/; Max-Age=0'
  vi.unstubAllGlobals()
})

it('hydrates the Thai root in place and preserves locale deep links and browser history', async () => {
  history.replaceState(null, '', '/?ref=local#main-content')
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    if (url.pathname === '/api/v1/me') return Response.json({ user: null })
    const path = url.searchParams.get('path') || ''
    return Response.json({ ...snapshot, locale: url.searchParams.get('locale'),
      page: path || 'home', canonical_path: path })
  })
  vi.stubGlobal('fetch', fetch)
  const hydrationErrors = vi.spyOn(console, 'error').mockImplementation(() => {})
  document.body.innerHTML = `<div id="app">${await render('/th/?ref=local', snapshot)}</div>`
  const serverHeading = document.querySelector('h1')
  const url = storefrontLocation(location.pathname + location.search + location.hash)
  const application = await createApplication(url, snapshot)
  const { router, i18n } = application
  app = application.app
  app.mount('#app')

  expect(serverHeading).toBeTruthy()
  expect(document.querySelector('h1')).toBe(serverHeading)
  expect(hydrationErrors).not.toHaveBeenCalled()
  expect(fetch.mock.calls.some(([input]) => input.includes('market/render-snapshot'))).toBe(false)
  expect(location.pathname + location.search + location.hash).toBe('/?ref=local#main-content')
  expect(router.currentRoute.value.fullPath).toBe('/th/?ref=local#main-content')
  expect(i18n.global.locale.value).toBe('th')
  expect(document.querySelector('.wordmark')?.getAttribute('href')).toBe('/v4/th/')

  await router.push('/th/shop?ref=local#main-content')
  expect(location.pathname + location.search + location.hash).toBe('/v4/th/shop?ref=local#main-content')
  await vi.waitFor(() => expect(document.activeElement?.id).toBe('main-content'))
  history.back()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/th/?ref=local#main-content'))
  expect(location.pathname).toBe('/')
  history.forward()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/th/shop?ref=local#main-content'))
  history.back()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/th/?ref=local#main-content'))

  document.querySelector<HTMLButtonElement>('.language-control > button')!.click()
  await vi.waitFor(() => expect(document.querySelector('.language-list bdi[lang="ar"]')).toBeTruthy())
  document.querySelector('.language-list bdi[lang="ar"]')!.closest('button')!.click()
  await vi.waitFor(() => expect(i18n.global.locale.value).toBe('ar'))
  expect(document.documentElement.dir).toBe('rtl')
  expect(location.pathname + location.search + location.hash).toBe('/v4/ar/?ref=local#main-content')
  expect(document.activeElement?.matches('.language-control > button')).toBe(true)
})

it('hydrates a Thai root before restoring an explicitly selected guest locale', async () => {
  history.replaceState(null, '', '/?from=home#top')
  localStorage.setItem('socialone-locale', 'ar')
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    if (url.pathname === '/api/v1/me') return Response.json({ user: null })
    const path = url.searchParams.get('path') || ''
    return Response.json({ ...snapshot, locale: url.searchParams.get('locale') || 'th', page: path || 'home', canonical_path: path })
  })
  vi.stubGlobal('fetch', fetch)
  const hydrationErrors = vi.spyOn(console, 'error').mockImplementation(() => {})
  document.body.innerHTML = `<div id="app">${await render('/th/?from=home#top', snapshot)}</div>`
  const serverHeading = document.querySelector('h1')
  const raw = location.pathname + location.search + location.hash
  const application = await createApplication(storefrontLocation(raw), snapshot, false, raw)
  const { router } = application
  app = application.app

  expect(router.currentRoute.value.fullPath).toBe('/th/?from=home#top')
  expect((app as unknown as { _props: Record<string, unknown> })._props).toMatchObject({ initialLocaleImplicit: true })
  app.mount('#app')

  expect(document.querySelector('h1')).toBe(serverHeading)
  expect(hydrationErrors).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/ar/?from=home#top'))
  expect(location.pathname + location.search + location.hash).toBe('/v4/ar/?from=home#top')
  expect(document.documentElement.dir).toBe('rtl')

  await router.push('/th/games')
  expect(router.currentRoute.value.fullPath).toBe('/th/games')
  expect(document.documentElement.lang).toBe('th')
  expect(document.documentElement.dir).toBe('ltr')
})

it('restores the saved guest locale from a Thai SSR root when website settings return 404', async () => {
  history.replaceState(null, '', '/?from=home#top')
  localStorage.setItem('socialone-locale', 'ar')
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    if (url.pathname === '/api/v1/me') return Response.json({ user: null })
    if (url.pathname === '/api/v1/website') return Response.json({}, { status: 404 })
    const path = url.searchParams.get('path') || ''
    return Response.json({ ...snapshot, locale: url.searchParams.get('locale') || 'th', page: path || 'home', canonical_path: path })
  })
  vi.stubGlobal('fetch', fetch)
  await loadWebsiteSettings(true).catch(() => undefined)
  const hydrationErrors = vi.spyOn(console, 'error').mockImplementation(() => {})
  document.body.innerHTML = `<div id="app">${await render('/th/?from=home#top', snapshot)}</div>`
  const serverHeading = document.querySelector('h1')
  const raw = location.pathname + location.search + location.hash
  const application = await createApplication(storefrontLocation(raw), snapshot, false, raw)
  const { router } = application
  app = application.app

  expect(router.currentRoute.value.fullPath).toBe('/th/?from=home#top')
  app.mount('#app')

  expect(document.querySelector('h1')).toBe(serverHeading)
  expect(hydrationErrors).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/ar/?from=home#top'))
  expect(location.pathname + location.search + location.hash).toBe('/v4/ar/?from=home#top')
  expect(document.documentElement.dir).toBe('rtl')
  expect(fetch.mock.calls.some(([input]) => new URL(input, location.origin).pathname.endsWith('/website'))).toBe(true)
})
