import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { pwaRegistrationOptions } from '../src/services/pwa-registration'

const origin = 'http://localhost:8000'
const scope = `${origin}/v4/`
const offlineUrl = `${scope}offline.html`
const publicCache = 'socialone-pwa-public-v1'
const readAsset = (name: string) => readFileSync(resolve('public', name), 'utf8')
const workerScript = readAsset('sw.js')
const offlineHtml = readAsset('offline.html')

type WorkerEvent = {
  data?: { type: string }
  source?: { type: string; url: string } | null
  request?: { url: string; mode: string; method: string }
  waitUntil: (operation: Promise<unknown>) => void
  respondWith: (response: Promise<Response>) => void
}

function loadWorker() {
  const handlers = new Map<string, (event: WorkerEvent) => void>()
  const stored = new Map<string, Response>()
  const put = vi.fn(async (url: string, response: Response) => {
    stored.set(url, response)
  })
  const caches = {
    open: vi.fn(async () => ({ put })),
    match: vi.fn(async (url: string) => stored.get(url)?.clone()),
    keys: vi.fn<() => Promise<string[]>>().mockResolvedValue([]),
    delete: vi.fn<(key: string) => Promise<boolean>>().mockResolvedValue(true),
  }
  const fetch = vi.fn()
  const skipWaiting = vi.fn().mockResolvedValue(undefined)
  runInNewContext(workerScript, {
    self: {
      registration: { scope },
      clients: { claim: vi.fn().mockResolvedValue(undefined) },
      skipWaiting,
      addEventListener: (name: string, handler: (event: WorkerEvent) => void) => handlers.set(name, handler),
    },
    caches, fetch, URL, Response,
  }, { filename: 'public/sw.js' })

  function dispatch(name: string, fields: Pick<WorkerEvent, 'data' | 'source' | 'request'> = {}) {
    const event = { ...fields, waitUntil: vi.fn<WorkerEvent['waitUntil']>(), respondWith: vi.fn<WorkerEvent['respondWith']>() }
    const handler = handlers.get(name)
    if (!handler) throw new Error(`Missing worker handler for ${name}`)
    handler(event)
    return event
  }

  function request(path: string, mode = 'navigate', method = 'GET') {
    return dispatch('fetch', { request: { url: new URL(path, scope).href, mode, method } })
  }

  return { caches, dispatch, fetch, put, request, skipWaiting, stored }
}

describe('SocialOne worker cache isolation', () => {
  it.each([
    '/v4/ar/shop?reference=synthetic',
    '/v4/ar/account?reference=synthetic',
    '/v4/ar/admin/affiliate?reference=synthetic',
    '/v4/ar/payments?reference=synthetic',
  ])('stores only the anonymous offline document when navigating to %s', async path => {
    const worker = loadWorker()
    const serverDocument = new Response('Synthetic storefront HTML, price and account data')
    worker.fetch
      .mockResolvedValueOnce(new Response(offlineHtml, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
      .mockResolvedValueOnce(serverDocument)
      .mockRejectedValueOnce(new TypeError('Offline'))

    const install = worker.dispatch('install')
    expect(install.waitUntil).toHaveBeenCalledTimes(1)
    await install.waitUntil.mock.calls[0]?.[0]
    expect(worker.fetch).toHaveBeenNthCalledWith(1, offlineUrl, {
      cache: 'no-store', credentials: 'omit', redirect: 'error',
    })

    const online = worker.request(path)
    expect(online.respondWith).toHaveBeenCalledTimes(1)
    expect(await online.respondWith.mock.calls[0]?.[0]).toBe(serverDocument)
    expect(worker.fetch).toHaveBeenNthCalledWith(2, online.request, { cache: 'no-store' })
    expect(worker.caches.match).not.toHaveBeenCalled()

    const offline = worker.request(path)
    expect(offline.respondWith).toHaveBeenCalledTimes(1)
    const fallback = await offline.respondWith.mock.calls[0]?.[0]
    expect(fallback?.status).toBe(503)
    expect(fallback?.headers.get('Cache-Control')).toBe('no-store')
    expect(fallback?.headers.get('X-Robots-Tag')).toContain('noindex')
    expect(fallback?.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
    expect(await fallback?.text()).toBe(offlineHtml.replaceAll('__LOCALE__', 'ar'))
    expect(worker.caches.open).toHaveBeenCalledExactlyOnceWith(publicCache)
    expect(worker.caches.match).toHaveBeenCalledExactlyOnceWith(offlineUrl, { cacheName: publicCache })
    expect(worker.put).toHaveBeenCalledTimes(1)
    expect([...worker.stored.keys()]).toEqual([offlineUrl])
  })

  it.each([
    ['error status', 500, 'text/html'],
    ['non-HTML response', 200, 'application/json'],
  ])('rejects an offline document with %s before opening the cache', async (_label, status, contentType) => {
    const worker = loadWorker()
    worker.fetch.mockResolvedValue(new Response('Synthetic test response', { status, headers: { 'Content-Type': contentType } }))
    const install = worker.dispatch('install')
    await expect(install.waitUntil.mock.calls[0]?.[0]).rejects.toThrow('SocialOne offline page is unavailable')
    expect(worker.caches.open).not.toHaveBeenCalled()
    expect(worker.put).not.toHaveBeenCalled()
  })

  it.each([
    ['/api/v1/me', 'same-origin', 'GET'],
    ['/api/v1/market/shop/products', 'cors', 'GET'],
    ['/api/v1/me', 'navigate', 'GET'],
    ['/api/v1/market/shop/products/1/checkout-quote', 'same-origin', 'GET'],
    ['/api/v1/market/wallet/deposits', 'same-origin', 'POST'],
    ['/v4/th/shop', 'navigate', 'POST'],
    ['/api/v1/admin/providers', 'navigate', 'GET'],
    ['https://provider.example.test/v4/th/shop', 'navigate', 'GET'],
    ['/v4/assets/app.js', 'no-cors', 'GET'],
    ['/v4/assets/app.css', 'no-cors', 'GET'],
    ['/v4/other.html', 'same-origin', 'GET'],
    ['/v40/th/shop', 'navigate', 'GET'],
    ['/', 'navigate', 'GET'],
  ])('leaves %s (%s %s) outside worker fetch and cache handling', (path, mode, method) => {
    const worker = loadWorker()
    const event = worker.request(path, mode, method)
    expect(event.respondWith).not.toHaveBeenCalled()
    expect(worker.fetch).not.toHaveBeenCalled()
    expect(worker.caches.open).not.toHaveBeenCalled()
    expect(worker.caches.match).not.toHaveBeenCalled()
    expect(worker.put).not.toHaveBeenCalled()
  })
})

describe('SocialOne worker scope and message authorization', () => {
  it('uses the same exact app path for the manifest and registration', () => {
    const manifest = JSON.parse(readAsset('manifest.webmanifest'))
    expect(manifest.scope).toBe('/v4/')
    expect(manifest.start_url).toBe('/v4/')
    expect(manifest.id).toBe('/v4/')
    const location = { protocol: 'http:', hostname: 'localhost', port: '8000', origin }
    expect(pwaRegistrationOptions(location, '/v4/')).toEqual({ script: `${scope}sw.js`, scope: '/v4/', updateViaCache: 'none' })
    for (const base of ['/', '/v40/', '//example.test/', '/v4']) {
      expect(pwaRegistrationOptions(location, base)).toBeUndefined()
    }
  })

  it.each([
    null,
    { type: 'worker', url: `${scope}th/` },
    { type: 'window', url: 'https://other.example.test/v4/th/' },
    { type: 'window', url: 'http://localhost:18014/v4/th/' },
    { type: 'window', url: `${origin}/v40/th/` },
  ])('ignores update and cache messages from an untrusted source (%j)', source => {
    const worker = loadWorker()
    for (const type of ['SKIP_WAITING', 'CLEAR_SESSION_CACHES']) {
      expect(worker.dispatch('message', { source, data: { type } }).waitUntil).not.toHaveBeenCalled()
    }
    expect(worker.skipWaiting).not.toHaveBeenCalled()
    expect(worker.caches.keys).not.toHaveBeenCalled()
    expect(worker.caches.delete).not.toHaveBeenCalled()
  })

  it('accepts app messages and clears only SocialOne private and session caches', async () => {
    const worker = loadWorker()
    const privateName = 'socialone-pwa-private-v2'
    const sessionName = 'socialone-pwa-session-v1'
    worker.caches.keys.mockResolvedValue([publicCache, privateName, sessionName, 'socialone-pwa-privateish-v1', 'other-app-session-v1'])
    const source = { type: 'window', url: `${scope}th/account` }

    const cleanup = worker.dispatch('message', { source, data: { type: 'CLEAR_SESSION_CACHES' } })
    expect(cleanup.waitUntil).toHaveBeenCalledTimes(1)
    await cleanup.waitUntil.mock.calls[0]?.[0]
    expect(worker.caches.delete.mock.calls).toEqual([[privateName], [sessionName]])

    const update = worker.dispatch('message', { source, data: { type: 'SKIP_WAITING' } })
    expect(update.waitUntil).toHaveBeenCalledTimes(1)
    await update.waitUntil.mock.calls[0]?.[0]
    expect(worker.skipWaiting).toHaveBeenCalledTimes(1)
  })

  it('ignores unknown messages even from an app window', () => {
    const worker = loadWorker()
    const source = { type: 'window', url: `${scope}th/` }
    expect(worker.dispatch('message', { source, data: { type: 'UNKNOWN' } }).waitUntil).not.toHaveBeenCalled()
    expect(worker.skipWaiting).not.toHaveBeenCalled()
    expect(worker.caches.keys).not.toHaveBeenCalled()
  })

  it('keeps worker code standalone without script imports or dynamic evaluation', () => {
    expect(workerScript).not.toMatch(/\b(?:eval|Function|importScripts|import)\s*\(/)
    expect(workerScript).not.toMatch(/^\s*import\s+.+$/m)
  })
})
