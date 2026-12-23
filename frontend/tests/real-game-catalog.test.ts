import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication } from '../legacy/application'

const assetBase = `/v4/assets/game-media/${'a'.repeat(64)}`
const cover = `${assetBase}-960.webp`
const logo = { role: 'logo', url: '/skyward-quest-logo.webp', alt: 'Skyward Quest logo', owner_name: 'Test rights holder' }
const first = { id: 17, name: 'Skyward Quest', source: 'live', category: 'Adventure', price: null, synced_packages: 12,
  image: cover, image_alt: 'Skyward Quest artwork', image_credit: 'Test rights holder', assets: [logo], packages: [] }
const second = { id: 24, name: 'Track City', source: 'live', category: 'Racing', price: null, packages: [] }
const exerciseGame = { id: 50, name: 'QA Arena', source: 'mock', category: 'Local', price: 100,
  packages: [{ id: 60, name: 'Fixture package', retail: 100 }] }
const syncedAt = '2026-12-12T06:00:00Z'
const catalog = { games: [first, second, exerciseGame], services: [], term_sync: { at: syncedAt, games: 2, packages: 4 } }
const customer = { id: 8, name: 'Local test', role: 'customer', csrf: 'test', balance: 0, permissions: [] }
const calls: string[] = []
let app: App | undefined
let account: typeof customer | null
let snapshotAvailable: boolean
let extraCatalogGames: (typeof second)[]

beforeEach(() => {
  account = null
  snapshotAvailable = true
  extraCatalogGames = []
  calls.length = 0
  localStorage.clear()
  document.body.innerHTML = '<div id="app"></div>'
  vi.stubGlobal('fetch', async (input: string) => {
    const url = new URL(input, location.origin)
    const endpoint = url.pathname.replace('/api/v1/', '')
    calls.push(endpoint)
    const respond = (data: unknown, status = 200) => Response.json(data, {
      status, headers: { 'X-SocialOne-Fixtures': '1' },
    })
    if (endpoint === 'me') return respond({ user: account })
    if (endpoint === 'market/render-snapshot') {
      if (!snapshotAvailable) return respond({}, 503)
      const path = url.searchParams.get('path')
      const detail = path === 'games/17' ? first : path === 'games/24' ? second : null
      return respond({ locale: 'en', page: 'games', fixtures: true, catalog: { ...catalog, games: [...catalog.games, ...extraCatalogGames] }, detail,
        shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [] })
    }
    if (endpoint === 'market/catalog') return respond(catalog)
    if (endpoint === 'market/games/17') return respond(first)
    if (endpoint === 'market/games/24') return respond(second)
    if (endpoint === 'game-store') return respond({ games: [exerciseGame] })
    if (endpoint === 'market/account/locale') return respond({ locale: 'en', configured: false })
    if (endpoint === 'market/notifications/unread') return respond({ unread: 0 })
    if (endpoint === 'market/follows') return respond({ games: [] })
    throw new Error('Unexpected fixture endpoint: ' + endpoint)
  })
})

afterEach(() => {
  app?.unmount()
  app = undefined
  vi.unstubAllGlobals()
})

async function open(path = '/en/games') {
  history.replaceState({}, '', '/v4' + path)
  const application = await createApplication(path)
  vi.stubGlobal('location', { hostname: '127.0.0.1', port: '18015', origin: 'http://127.0.0.1:18015' })
  app = application.app
  app.mount('#app')
  await flushPromises()
  return application.router
}

const visibleGames = () => [...document.querySelectorAll('main .catalog-game-tile h3')].map(item => item.textContent?.trim())

it.each(['guest', 'customer'])('shows only real unpriced games with sync status to a QA %s', async (role) => {
  if (role === 'customer') account = customer
  const router = await open()
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name, second.name]))
  if (role === 'guest') expect(document.querySelector('main .topup-selection')).toBeNull()
  else await vi.waitFor(() => expect(document.querySelector('main .topup-selection h2')?.textContent).toBe(first.name))
  expect(document.querySelectorAll('main .catalog-game-heading h1')).toHaveLength(1)
  expect(calls).not.toContain('game-store')
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
  expect(document.querySelector('.catalog-game-tile .catalog-game-tile-info p')?.textContent).toContain('12')
  expect(document.querySelectorAll('.catalog-game-tile')[1]?.textContent).toContain('Not yet available')
  const [published, unpriced] = document.querySelectorAll('main .catalog-game-tile')
  expect(published?.querySelector('.game-typography-cover')?.textContent).toContain(first.name)
  expect(unpriced?.querySelector('.game-typography-cover')?.textContent).toContain(second.name)
  expect(document.querySelector('.catalog-game-grid img, .catalog-game-grid [data-image-status]')).toBeNull()
  expect(document.querySelector('main .checkout-panel')).toBeNull()

  const search = document.querySelector<HTMLInputElement>('main .catalog-game-toolbar input')!
  search.value = 'track'
  search.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(visibleGames()).toEqual([second.name]))
  search.value = ''
  search.dispatchEvent(new Event('input', { bubbles: true }))
  const category = document.querySelector<HTMLSelectElement>('main .catalog-category-select select')!
  category.value = first.category
  category.dispatchEvent(new Event('change', { bubbles: true }))
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name]))

  expect(published?.querySelector('a')?.getAttribute('href')).toMatch(/^\/v4\/en\/games\/17(?:\?|$)/)
  published?.querySelector('a')?.click()
  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe(first.name))
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
  expect(document.querySelector('main [role=status]')?.textContent).toContain('12')
  expect(document.querySelector('main a[href*="game=17"]')).toBeNull()
  expect(document.querySelector('main .game-detail-page .game-preview__mark')?.textContent).toContain(first.name)
  expect(document.querySelector(`main .game-detail-page img[src="${cover}"]`)).toBeNull()

  await router.push('/en/games/24')
  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe(second.name))
  expect(document.querySelector('main .game-detail-page .game-preview__mark img')).toBeNull()
  expect(document.querySelector('main .game-detail-page .game-preview__mark')?.textContent).toContain(second.name)
  expect(document.querySelector('main .game-detail-page .game-preview__mark [data-image-status]')).toBeNull()
  expect(document.querySelector('main .game-detail-page .game-preview__art-status')).toBeNull()
})

it('keeps game covers and catalog counts in sync when moving between pages and searching', async () => {
  extraCatalogGames = Array.from({ length: 9 }, (_, index) => ({ ...second, id: 80 + index, name: `Track City ${index + 1}` }))
  await open()
  await vi.waitFor(() => expect(visibleGames()).toHaveLength(10))
  expect(document.querySelectorAll('main .catalog-game-grid .game-typography-cover')).toHaveLength(10)
  expect(document.querySelector('main .catalog-game-pagination p')?.textContent).toContain('of 11 games')
  document.querySelector<HTMLButtonElement>('main .catalog-game-pagination nav button:last-child')?.click()
  await vi.waitFor(() => expect(visibleGames()).toEqual(['Track City 9']))
  const search = document.querySelector<HTMLInputElement>('main .catalog-game-toolbar input')!
  search.value = 'skyward'
  search.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name]))
  expect(document.querySelector('main .catalog-game-pagination p')?.textContent).toContain('1 – 1 of 1 games')
})

it('keeps a query-selected game ahead of synced package auto-selection', async () => {
  const router = await open('/en/games?game=24')
  await vi.waitFor(() => expect(document.querySelector('main .topup-selection h2')?.textContent).toBe(second.name))
  expect(document.querySelector('main .topup-game-card button[aria-pressed="true"] strong')?.textContent).toBe(second.name)
  expect(document.querySelector('main .topup-selection header img')).toBeNull()
  expect(document.querySelector('main .topup-selection input[type=radio]')).toBeNull()
  await router.push('/en/games')
  expect(document.querySelector('main .topup-selection')).toBeNull()
  expect(visibleGames()).toEqual([first.name, second.name])
})

it.each(['guest', 'customer'])('uses the real-first market catalog when a %s snapshot is unavailable', async (role) => {
  if (role === 'customer') account = customer
  snapshotAvailable = false
  await open()
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name, second.name]))
  expect(calls).toContain('market/catalog')
  expect(document.querySelectorAll('main .catalog-game-heading h1')).toHaveLength(1)
  expect(calls).not.toContain('game-store')
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
})
