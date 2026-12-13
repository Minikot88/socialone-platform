// @vitest-environment node

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

const workerPath = resolve('public/sw.js')
const workerSource = readFileSync(workerPath, 'utf8')
const offlinePage = readFileSync(resolve('public/offline.html'), 'utf8')
const origin = 'https://socialone.example.test'
const scope = origin + '/v4/'
const offlineUrl = scope + 'offline.html'

type WorkerRequest = Pick<Request, 'method' | 'mode' | 'url'>
type WorkerClient = { type: string; url: string }
type WaitUntil = (promise: Promise<unknown>) => void
type WorkerEvents = {
  install: { waitUntil: WaitUntil }
  activate: { waitUntil: WaitUntil }
  fetch: { request: WorkerRequest; respondWith: (response: Promise<Response>) => void }
  message: { data: unknown; source: WorkerClient | null; waitUntil: WaitUntil }
}

function cacheStorage() {
  const buckets = new Map<string, Map<string, Response>>()
  async function put(cacheName: string, url: string, value: Response) {
    let entries = buckets.get(cacheName)
    if (!entries) {
      entries = new Map()
      buckets.set(cacheName, entries)
    }
    entries.set(url, value.clone())
  }

  return {
    buckets,
    put,
    cache: {
      open: vi.fn(async (name: string) => ({
        put: (url: string, value: Response) => put(name, url, value),
      })),
      match: vi.fn(async (url: string, { cacheName }: { cacheName: string }) =>
        buckets.get(cacheName)?.get(url)?.clone(),
      ),
      keys: vi.fn(async () => [...buckets.keys()]),
      delete: vi.fn(async (name: string) => buckets.delete(name)),
    },
  }
}

function loadWorker(storage = cacheStorage()) {
  const listeners: { [K in keyof WorkerEvents]?: (event: WorkerEvents[K]) => void } = {}
  const network = vi.fn<(request: WorkerRequest | string, init?: RequestInit) => Promise<Response>>()
    .mockRejectedValue(new TypeError('Network unavailable'))
  const skipWaiting = vi.fn(async () => undefined)
  const claim = vi.fn(async () => undefined)
  runInNewContext(workerSource, {
    self: {
      registration: { scope },
      clients: { claim },
      skipWaiting,
      addEventListener<K extends keyof WorkerEvents>(type: K, listener: (typeof listeners)[K]) {
        listeners[type] = listener
      },
    },
    fetch: network,
    caches: storage.cache,
    URL,
    Response,
  }, { filename: workerPath })

  function lifecycle(type: 'install' | 'activate') {
    const waitUntil = vi.fn<WaitUntil>()
    listeners[type]?.({ waitUntil })
    expect(waitUntil).toHaveBeenCalledTimes(1)
    return waitUntil.mock.calls[0]![0]
  }

  function request(path: string, mode: RequestMode = 'navigate', method = 'GET') {
    // Browsers set navigate mode internally. Simulate the fetch event with the fields the worker reads.
    const request = { url: new URL(path, origin).href, mode, method }
    const respondWith = vi.fn<WorkerEvents['fetch']['respondWith']>()
    listeners.fetch?.({ request, respondWith })
    return { request, respondWith, response: respondWith.mock.calls[0]?.[0] }
  }

  function message(data: unknown, source: WorkerClient | null) {
    const waitUntil = vi.fn<WaitUntil>()
    listeners.message?.({ data, source, waitUntil })
    return waitUntil.mock.calls[0]?.[0]
  }

  async function install() {
    network.mockResolvedValueOnce(new Response(offlinePage, { headers: { 'Content-Type': 'text/html' } }))
    await lifecycle('install')
  }

  return { claim, install, lifecycle, message, network, request, skipWaiting, storage }
}

describe('PWA service worker', () => {
  it('installs with exactly one anonymous static offline document', async () => {
    const worker = loadWorker()
    await worker.install()

    expect(worker.network).toHaveBeenCalledExactlyOnceWith(offlineUrl, {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
    })
    const cachedUrls = [...worker.storage.buckets.values()].map(entries => [...entries.keys()])
    expect(cachedUrls).toEqual([[offlineUrl]])
  })

  it.each([
    [401, 'text/html'],
    [200, 'application/json'],
  ])('rejects an offline document response with status %s and type %s', async (status, contentType) => {
    const worker = loadWorker()
    worker.network.mockResolvedValueOnce(new Response('Wrong document', {
      status,
      headers: { 'Content-Type': contentType },
    }))

    await expect(worker.lifecycle('install')).rejects.toThrow('SocialOne offline page is unavailable')
    expect(worker.storage.buckets.size).toBe(0)
    expect(worker.skipWaiting).not.toHaveBeenCalled()
  })

  it('returns the current online SSR document and preserves a server error from the same navigation', async () => {
    const worker = loadWorker()
    await worker.install()
    worker.network.mockClear()
    const online = new Response('<main>Current synthetic price: ฿200</main>')
    const unavailable = new Response('Server maintenance', { status: 503 })
    worker.network.mockResolvedValueOnce(online).mockResolvedValueOnce(unavailable)

    const first = worker.request('/v4/th/games/sample')
    const second = worker.request('/v4/th/games/sample')

    await expect(first.response).resolves.toBe(online)
    await expect(second.response).resolves.toBe(unavailable)
    expect(worker.network.mock.calls).toEqual([
      [first.request, { cache: 'no-store' }],
      [second.request, { cache: 'no-store' }],
    ])
    expect(worker.storage.cache.match).not.toHaveBeenCalled()
    expect([...worker.storage.buckets.values()].map(entries => [...entries.keys()])).toEqual([[offlineUrl]])
  })

  it('returns a static, localized 503 when an account navigation loses connectivity', async () => {
    const worker = loadWorker()
    await worker.install()
    const path = '/v4/th/account'
    const lastPage = '<main>SYNTHETIC_ACCOUNT · ฿98765</main><script src="/v4/assets/old-app.js"></script>'
    const connected = new Response(lastPage, { headers: { 'Content-Type': 'text/html' } })
    worker.network.mockResolvedValueOnce(connected)
    await expect(worker.request(path).response).resolves.toBe(connected)

    const [cacheName] = worker.storage.buckets.keys()
    await worker.storage.put('legacy-application-cache', origin + path, new Response(lastPage))
    await worker.storage.put('legacy-application-cache', offlineUrl, new Response('Wrong cached fallback'))
    const response = await worker.request(path).response

    expect(response?.status).toBe(503)
    expect(response?.headers.get('Cache-Control')).toBe('no-store')
    expect(response?.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(response?.headers.get('X-Robots-Tag')).toBe('noindex, nofollow, noarchive')
    expect(response?.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
    await expect(response?.text()).resolves.toBe(offlinePage.replaceAll('__LOCALE__', 'th'))
    expect(worker.storage.cache.match).toHaveBeenCalledTimes(1)
    expect(worker.storage.cache.match).toHaveBeenCalledWith(offlineUrl, { cacheName })
  })

  it.each([
    'th', 'en', 'ar', 'de', 'es', 'fr', 'id', 'ja', 'ko', 'ms', 'pt', 'vi', 'zh-hans', 'zh-hant',
  ])('sets the offline document locale to %s from the navigation path', async (locale) => {
    const worker = loadWorker()
    await worker.install()

    const response = await worker.request(`/v4/${locale.toUpperCase()}/games?locale=ignored`).response

    await expect(response?.text()).resolves.toBe(offlinePage.replaceAll('__LOCALE__', locale))
  })

  it.each([
    '/v4/',
    '/v4/not-a-locale/games?locale=th',
    '/v4/th%22/games',
  ])('uses the English fallback without reflecting unrecognized locale input from %s', async (path) => {
    const worker = loadWorker()
    await worker.install()

    const response = await worker.request(path).response

    await expect(response?.text()).resolves.toBe(offlinePage.replaceAll('__LOCALE__', 'en'))
  })

  it('uses the content security policy stored alongside the cached offline document', async () => {
    const worker = loadWorker()
    await worker.install()
    const [cacheName] = worker.storage.buckets.keys()
    expect(cacheName).toBeDefined()
    const cachedPolicy = "default-src 'none'; script-src 'none'; base-uri 'none'"
    await worker.storage.put(cacheName!, offlineUrl, new Response(offlinePage, {
      headers: { 'Content-Security-Policy': cachedPolicy },
    }))

    const response = await worker.request('/v4/th/').response

    expect(response?.headers.get('Content-Security-Policy')).toBe(cachedPolicy)
    await expect(response?.text()).resolves.toBe(offlinePage.replaceAll('__LOCALE__', 'th'))
  })

  it.each(['missing', 'unavailable'])('returns a text 503 when the fallback cache is %s', async (condition) => {
    const worker = loadWorker()
    if (condition === 'unavailable') worker.storage.cache.match.mockRejectedValueOnce(new Error('Storage unavailable'))

    const response = await worker.request('/v4/th/checkout').response

    expect(response?.status).toBe(503)
    expect(response?.headers.get('Cache-Control')).toBe('no-store')
    expect(response?.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
    await expect(response?.text()).resolves.toContain('You are offline.')
  })

  it.each([
    ['/api/v1/me', 'cors', 'GET'],
    ['/api/v1/market/checkout', 'same-origin', 'POST'],
    ['/api/v1/market/prices', 'navigate', 'GET'],
    ['/v4/assets/app.js', 'cors', 'GET'],
    ['/v4/assets/style.css', 'no-cors', 'GET'],
    ['/v4/th/checkout', 'navigate', 'POST'],
    ['/v4-unrelated/th/', 'navigate', 'GET'],
    ['https://other.example.test/v4/th/', 'navigate', 'GET'],
  ] as const)('leaves %s (%s, %s) to browser networking without reading or writing a cache', (path, mode, method) => {
    const worker = loadWorker()
    const { respondWith } = worker.request(path, mode, method)

    expect(respondWith).not.toHaveBeenCalled()
    expect(worker.network).not.toHaveBeenCalled()
    expect(worker.storage.cache.match).not.toHaveBeenCalled()
    expect(worker.storage.cache.open).not.toHaveBeenCalled()
  })

  it('claims clients on activation after a first install and keeps an installed update waiting for confirmation', async () => {
    const active = loadWorker()
    await active.install()

    expect(active.skipWaiting).not.toHaveBeenCalled()
    expect(active.claim).not.toHaveBeenCalled()
    await active.lifecycle('activate')
    expect(active.claim).toHaveBeenCalledTimes(1)

    const update = loadWorker(active.storage)
    await update.install()
    const client = { type: 'window', url: scope + 'th/' }
    expect(update.message({ type: 'LATER' }, client)).toBeUndefined()
    expect(update.skipWaiting).not.toHaveBeenCalled()
    expect(update.claim).not.toHaveBeenCalled()

    await expect(update.message({ type: 'SKIP_WAITING' }, client)).resolves.toBeUndefined()
    expect(update.skipWaiting).toHaveBeenCalledTimes(1)
    expect(update.claim).not.toHaveBeenCalled()
    expect(active.skipWaiting).not.toHaveBeenCalled()
    await update.lifecycle('activate')
    expect(update.claim).toHaveBeenCalledTimes(1)
  })

  it.each([
    null,
    { type: 'worker', url: scope },
    { type: 'window', url: 'https://other.example.test/v4/' },
    { type: 'window', url: origin + '/v4-unrelated/' },
  ])('ignores SKIP_WAITING from an unrelated client (%j)', (client) => {
    const worker = loadWorker()

    expect(worker.message({ type: 'SKIP_WAITING' }, client)).toBeUndefined()
    expect(worker.skipWaiting).not.toHaveBeenCalled()
  })
})
