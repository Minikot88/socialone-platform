import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication } from '../src/app-factory'

const assetBase = `/v4/assets/game-media/${'a'.repeat(64)}`
const cover = `${assetBase}-960.webp`
const first = { id: 17, name: 'Skyward Quest', source: 'live', category: 'Adventure', price: null, synced_packages: 12,
  image: cover, image_alt: 'Skyward Quest artwork', image_credit: 'Test rights holder', packages: [] }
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

beforeEach(() => {
  account = null
  snapshotAvailable = true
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
      return respond({ locale: 'en', page: 'games', fixtures: true, catalog, detail,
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

const visibleGames = () => [...document.querySelectorAll('main .topup-game-card strong')].map(item => item.textContent)

it.each(['guest', 'customer'])('shows only real unpriced games with sync status to a QA %s', async (role) => {
  if (role === 'customer') account = customer
  const router = await open()
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name, second.name]))
  await vi.waitFor(() => expect(document.querySelector('main .topup-selection h2')?.textContent).toBe(first.name))
  expect(document.querySelectorAll('main .market-hero[data-market="games"] h1')).toHaveLength(1)
  expect(calls).not.toContain('game-store')
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
  expect(document.querySelector('.topup-game-card .synced-package-status')?.textContent).toContain('12')
  expect(document.querySelectorAll('.topup-game-card')[1]?.textContent).toContain('Not yet available')
  const [approved, pending] = document.querySelectorAll('main .topup-game-card')
  expect(approved?.querySelector('img')?.getAttribute('src')).toBe(cover)
  expect(approved?.querySelector('img')?.getAttribute('alt')).toBe(first.image_alt)
  expect(approved?.querySelector('img')?.getAttribute('loading')).toBe('lazy')
  expect(approved?.querySelector('img')?.getAttribute('srcset')).toContain(`${assetBase}-320.webp 320w`)
  expect(approved?.querySelector('img')?.getAttribute('sizes')).toBeTruthy()
  expect(approved?.textContent).toContain(first.image_credit)
  expect(pending?.querySelector('img, bdi')).toBeNull()
  expect(pending?.querySelector('.media-cover--compact')).not.toBeNull()
  expect(pending?.querySelector('[data-image-status="pending"]')?.textContent).toContain('Image awaiting permission review')
  expect(document.querySelector('main .checkout-panel')).toBeNull()

  const search = document.querySelector<HTMLInputElement>('main .catalog-tools input')!
  search.value = 'track'
  search.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(visibleGames()).toEqual([second.name]))
  search.value = ''
  search.dispatchEvent(new Event('input', { bubbles: true }))
  const category = document.querySelector<HTMLSelectElement>('main .catalog-tools select')!
  category.value = first.category
  category.dispatchEvent(new Event('change', { bubbles: true }))
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name]))

  document.querySelector<HTMLButtonElement>('main .topup-game-card button')!.click()
  await vi.waitFor(() => expect(document.querySelector('main .topup-selection .synced-package-status')?.textContent).toContain('12'))
  expect(document.querySelector('main .topup-selection header img')?.getAttribute('src')).toBe(cover)
  expect(document.activeElement).toBe(document.querySelector('main .topup-selection'))
  expect(document.querySelector('main .topup-selection input[type=radio]')).toBeNull()

  await router.push('/en/games/17')
  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe(first.name))
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
  expect(document.querySelector('main [role=status]')?.textContent).toContain('12')
  expect(document.querySelector('main a[href*="game=17"]')).toBeNull()
  expect(document.querySelector('main .game-detail-page img')?.getAttribute('src')).toBe(cover)
  expect(document.querySelector('main .game-detail-page img')?.getAttribute('srcset')).toContain(`${assetBase}-640.webp 640w`)

  await router.push('/en/games/24')
  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe(second.name))
  expect(document.querySelector('main .game-detail-page img')).toBeNull()
  expect(document.querySelector('main .game-detail-page [data-image-status="pending"]')?.textContent).toContain('Image awaiting permission review')
})

it('keeps a query-selected game ahead of synced package auto-selection', async () => {
  const router = await open('/en/games?game=24')
  await vi.waitFor(() => expect(document.querySelector('main .topup-selection h2')?.textContent).toBe(second.name))
  expect(document.querySelector('main .topup-game-card button[aria-pressed="true"] strong')?.textContent).toBe(second.name)
  expect(document.querySelector('main .topup-selection header img')).toBeNull()
  expect(document.querySelector('main .topup-selection header [data-image-status="pending"]')).not.toBeNull()
  await router.push('/en/games')
  await vi.waitFor(() => expect(document.querySelector('main .topup-selection h2')?.textContent).toBe(first.name))
})

it.each(['guest', 'customer'])('uses the real-first market catalog when a %s snapshot is unavailable', async (role) => {
  if (role === 'customer') account = customer
  snapshotAvailable = false
  await open()
  await vi.waitFor(() => expect(visibleGames()).toEqual([first.name, second.name]))
  expect(calls).toContain('market/catalog')
  expect(document.querySelectorAll('main .market-hero[data-market="games"] h1')).toHaveLength(1)
  expect(calls).not.toContain('game-store')
  expect(document.querySelector('main time')?.getAttribute('datetime')).toBe(syncedAt)
})
