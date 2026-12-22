import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication, storefrontLocation } from '../legacy/application'
import type { PublicAffiliateOffer, PublicData } from '../app/public-data'
import type { StorefrontSearchPage } from '../app/features/catalog/services/storefront-search'

type RequestHandler = (
  request: { method: string; url: string; headers: Record<string, string> },
  response: { writeHead: (status: number, headers: Record<string, string>) => void; end: (body: string) => void },
) => Promise<void>

const transport = vi.hoisted(() => ({
  listen: vi.fn(),
  createServer: vi.fn<(options: unknown, handler: RequestHandler) => void>(),
  read: vi.fn<(url: URL, options: { headers: Record<string, string> }) => unknown>(),
}))

vi.mock('node:http', () => ({
  default: {
    createServer: (options: unknown, handler: RequestHandler) => {
      transport.createServer(options, handler)
      return { listen: transport.listen }
    },
    get: (url: URL, options: { headers: Record<string, string> }, respond: (response: EventEmitter) => void) => {
      const payload = transport.read(url, options)
      const response = Object.assign(new EventEmitter(), { statusCode: 200 })
      queueMicrotask(() => {
        respond(response)
        response.emit('data', Buffer.from(JSON.stringify(payload)))
        response.emit('end')
      })
      return Object.assign(new EventEmitter(), { setTimeout: vi.fn() })
    },
  },
}))

vi.mock('node:fs/promises', () => ({
  readFile: async (path: URL) => path.pathname.endsWith('/ssr-manifest.json') ? '{}'
    : path.pathname.endsWith('/dist/index.html') ? '<html lang="th"><head></head><body><div id="app"></div></body></html>'
      : readFileSync('i18n/locales/' + path.pathname.split('/i18n/locales/')[1], 'utf8'),
}))

vi.mock('../dist-server/entry-server.js', () => import('../legacy/entry-server'))

const host = '127.0.0.1:8000'
const sessionMarker = 'ssr-navigation-synthetic-session'
const home: PublicData = {
  locale: 'th', page: 'home', fixtures: false, canonical_path: '',
  catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
}
const gear = { id: 417, type: 'gear', category: 'gear_mouse', title: 'Gear navigation fixture', state: 'published' } as const
const membership = { id: 518, type: 'membership', category: 'membership_gaming', title: 'Membership navigation fixture', state: 'published' } as const

const index: StorefrontSearchPage = {
  page: 2, size: 20, total: 45,
  items: [gear, membership].map(offer => ({
    kind: offer.type === 'gear' ? 'affiliate_gear' : 'affiliate_membership',
    name: offer.title, ref: String(offer.id),
    route: { path: '/offers/' + offer.type, query: { offer: String(offer.id) } },
    ...(offer.type === 'gear' ? { is_sample: true } : {}),
  })),
}
const publicMetadata = {
  alternates: [{ lang: 'th', code: 'th', path: '' }], search_published: true,
  seo_policy: { include_in_sitemap: true, emit_schema: true },
}

let handler: RequestHandler
let app: App | undefined

beforeAll(async () => {
  vi.stubEnv('SOCIALONE_V4_PORT', '8000')
  vi.stubEnv('SOCIALONE_SSR_BIND', '127.0.0.1')
  vi.stubEnv('SOCIALONE_SSR_API', 'http://127.0.0.1:18045')
  try {
    await import('../ssr-server.mjs')
  } finally {
    vi.unstubAllEnvs()
  }
  expect(transport.listen).toHaveBeenCalledWith(expect.any(Number), '127.0.0.1')
  handler = transport.createServer.mock.calls[0]![1]
})

afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.replaceChildren()
  localStorage.clear()
  vi.unstubAllGlobals()
  transport.read.mockReset()
})

async function request(path: string, requestHost = host) {
  let status = 0
  let responseHeaders: Record<string, string> = {}
  let body = ''
  await handler({ method: 'GET', url: path, headers: { host: requestHost, cookie: `session=${sessionMarker}` } }, {
    writeHead: (code, headers) => { status = code; responseHeaders = headers },
    end: html => { body = html },
  })
  return { status, responseHeaders, body, doc: new DOMParser().parseFromString(body, 'text/html') }
}

function readArguments() {
  return transport.read.mock.calls.map(([url, options]) => [url.pathname, Object.fromEntries(url.searchParams), options])
}

function expectCleanMetadata(result: Awaited<ReturnType<typeof request>>) {
  const { doc, responseHeaders, status } = result
  expect(status).toBe(200)
  expect(responseHeaders.Location).toBeUndefined()
  expect(responseHeaders['Cache-Control']).toBe('no-store')
  expect(responseHeaders['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(doc.querySelector('link[hreflang], script[type="application/ld+json"]')).toBeNull()
  expect(result.body).not.toContain(sessionMarker)
}

function publicPayload(doc: Document): PublicData {
  return JSON.parse(doc.getElementById('__PUBLIC_DATA__')!.textContent!)
}

async function hydrate(path: string, doc: Document) {
  history.replaceState(null, '', path)
  document.body.innerHTML = doc.body.innerHTML
  const originalMain = document.querySelector('main')
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { app: application, router } = await createApplication(storefrontLocation(path), publicPayload(doc))
  app = application
  app.mount('#app')
  expect(originalMain).not.toBeNull()
  expect(document.querySelector('main')).toBe(originalMain)
  expect(errors).not.toHaveBeenCalled()
  expect(router.currentRoute.value.fullPath).toBe(storefrontLocation(path))
  expect(location.pathname + location.search).toBe(path)
}

it('renders the Thai global-search query and hydrates both result destinations from the public snapshot', async () => {
  const query = 'เมาส์ & สมาชิก'
  const path = '/v4/th/?' + new URLSearchParams({ q: query, page: '2' })
  transport.read.mockImplementation(url => url.pathname.endsWith('/search') ? index : { ...home, ...publicMetadata })
  const fetch = vi.fn<(input: string) => Promise<Response>>(async () => Response.json({ user: null }))
  vi.stubGlobal('fetch', fetch)

  const result = await request(path)
  expectCleanMetadata(result)
  expect(readArguments()).toEqual([
    ['/api/v1/market/render-snapshot', { locale: 'th', path: '' }, { headers: { Host: host } }],
    ['/api/v1/market/search', { q: query, locale: 'th', page: '2' }, { headers: { Host: host } }],
  ])
  expect(fetch).not.toHaveBeenCalled()
  expect(publicPayload(result.doc).storefront_search).toEqual({ q: query, page: 2, result: index })
  expect(result.doc.querySelector('.storefront-search-results h2')?.textContent).toContain(query)
  const links = (document: Document) => Array.from(document.querySelectorAll('.search-results li a'), link => link.getAttribute('href'))
  const paths = ['/v4/th/offers/gear?offer=417', '/v4/th/offers/membership?offer=518']
  expect(links(result.doc)).toEqual(paths)
  expect(result.doc.querySelector('.search-result-sample')?.textContent?.trim()).toBeTruthy()
  await hydrate(path, result.doc)
  expect(links(document)).toEqual(paths)
  expect(fetch.mock.calls.map(([input]) => input)).not.toContainEqual(expect.stringContaining('market/search'))
})

it.each([gear, membership] as const)('keeps the $type offer route through SSR and hydration', async offer => {
  const collection = `/v4/th/offers/${offer.type}`
  const path = `${collection}?offer=${offer.id}`
  const other: PublicAffiliateOffer = { ...offer, id: offer.id + 1, title: 'Different public offer' }
  transport.read.mockReturnValue({
    ...home, ...publicMetadata, page: 'offers', canonical_path: `offers/${offer.type}`,
    affiliate_market: offer.type, affiliate_offers: [other],
  })
  const fetch = vi.fn(async (input: string) => {
    if (input === `/api/v1/affiliate/offers/${offer.id}`) return Response.json({ offer })
    if (input.startsWith('/api/v1/affiliate/offers?')) return Response.json({ offers: [other] })
    return Response.json({ user: null })
  })
  vi.stubGlobal('fetch', fetch)

  const result = await request(path)
  expectCleanMetadata(result)
  expect(readArguments()).toEqual([
    ['/api/v1/market/render-snapshot', { locale: 'th', path: `offers/${offer.type}` }, { headers: { Host: host } }],
  ])
  expect(fetch).not.toHaveBeenCalled()
  expect(result.doc.querySelector('.affiliate-state [role=status]')).not.toBeNull()
  expect(result.doc.querySelector('.affiliate-state a')?.getAttribute('href')).toBe(collection)
  expect(result.doc.querySelector('.affiliate-card, .affiliate-collection, .affiliate-controls')).toBeNull()

  await hydrate(path, result.doc)
  await vi.waitFor(() => expect(document.querySelector(`[data-affiliate-detail="${offer.id}"] .affiliate-card h2`)?.textContent).toBe(offer.title))
  expect(fetch.mock.calls.map(([input]) => input)).toContain(`/api/v1/affiliate/offers/${offer.id}`)
  expect(fetch.mock.calls.map(([input]) => input)).not.toContainEqual(expect.stringContaining('affiliate/collection'))
  expect(document.querySelectorAll('.affiliate-card')).toHaveLength(1)
})

it('preserves the search and offer query across local path normalization without forwarding cookies', async () => {
  transport.read.mockImplementation(url => {
    if (url.pathname.endsWith('/search')) return index
    const path = url.searchParams.get('path')!
    return path ? { ...home, page: 'offers', canonical_path: path, affiliate_market: 'gear' } : home
  })
  const redirects = [
    ['/v4/th?q=sample&page=2', '/v4/th/?q=sample&page=2'],
    ['/v4/th/offers/gear/?offer=417', '/v4/th/offers/gear?offer=417'],
    ['/v4/TH/offers/membership?offer=518', '/v4/th/offers/membership?offer=518'],
  ] as const
  for (const [path, target] of redirects) {
    const result = await request(path)
    expect(result.status).toBe(308)
    expect(result.responseHeaders.Location).toBe(target)
    expect(result.responseHeaders['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  }
  expect(transport.read.mock.calls.map(([, options]) => options.headers)).toEqual([{ Host: host }, { Host: host }, { Host: host }])
  const allowedRequests = transport.read.mock.calls.length
  expect((await request('/v4/th/?q=sample', 'example.invalid')).status).toBe(403)
  expect(transport.read.mock.calls).toHaveLength(allowedRequests)
})
