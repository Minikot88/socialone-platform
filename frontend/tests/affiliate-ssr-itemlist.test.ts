import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { beforeAll, expect, it, vi } from 'vitest'
import type { PublicAffiliateOffer, PublicData } from '../app/public-data'

type RequestHandler = (
  request: { method: string; url: string; headers: { host: string } },
  response: { writeHead: (status: number, headers: Record<string, string>) => void; end: (body: string) => void },
) => Promise<void>

const transport = vi.hoisted(() => ({
  createServer: vi.fn<(options: unknown, handler: RequestHandler) => void>(),
  read: vi.fn<(url: URL) => PublicData>(),
}))

vi.mock('node:http', () => ({
  default: {
    createServer: (options: unknown, handler: RequestHandler) => {
      transport.createServer(options, handler)
      return { listen: vi.fn() }
    },
    get: (url: URL, _options: unknown, respond: (response: EventEmitter) => void) => {
      const payload = transport.read(url)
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

type Market = PublicAffiliateOffer['type']
const localPort = '18045'
let handler: RequestHandler

beforeAll(async () => {
  vi.stubEnv('SOCIALONE_V4_PORT', localPort)
  vi.stubEnv('SOCIALONE_SSR_API', `http://127.0.0.1:${localPort}`)
  try {
    await import('../ssr-server.mjs')
  } finally {
    vi.unstubAllEnvs()
  }
  handler = transport.createServer.mock.calls[0]![1]
})

function offer(market: Market, id: number, fields: Partial<PublicAffiliateOffer> = {}): PublicAffiliateOffer {
  return { type: market, id, title: `Offer ${id}`, category: market === 'gear' ? 'gear_mouse' : 'membership_gaming', ...fields }
}

async function renderCollection(market: Market, offers: PublicAffiliateOffer[], { fixtures = false, query = '' } = {}) {
  const path = `offers/${market}`
  const snapshot = {
    locale: 'th', page: 'offers', fixtures, canonical_path: path,
    affiliate_market: market, affiliate_offers: offers,
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    search_published: true, seo_policy: { include_in_sitemap: true, emit_schema: true },
    alternates: [{ lang: 'th', code: 'th', path }],
  } satisfies PublicData & Record<string, unknown>
  transport.read.mockImplementation(url => {
    expect(url.pathname).toBe('/api/v1/market/render-snapshot')
    expect(url.searchParams.get('path')).toBe(path)
    return snapshot
  })

  let status = 0
  let headers: Record<string, string> = {}
  let body = ''
  await handler({ method: 'GET', url: `/v4/th/${path}${query}`, headers: { host: `127.0.0.1:${localPort}` } }, {
    writeHead: (code, values) => { status = code; headers = values },
    end: value => { body = value },
  })
  const doc = new DOMParser().parseFromString(body, 'text/html')
  expect(status).toBe(200)
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  return doc
}

function itemList(doc: Document) {
  const script = doc.querySelector('script[type="application/ld+json"]')
  return script ? JSON.parse(script.textContent!)['@graph'].find((entry: Record<string, unknown>) => entry['@type'] === 'ItemList') : undefined
}

it.each(['gear', 'membership'] as const)('matches the order and length of the initial %s cards', async market => {
  const offers = Array.from({ length: 16 }, (_, index) => offer(market, index + 1, {
    last_updated: index <= 2 ? '2026-12-10T00:00:00Z' : '2026-12-12T00:00:00Z',
  })).reverse()
  const drafts = offer(market, 23, { state: 'draft', last_updated: '2026-12-13T00:00:00Z' })
  const wrongMarket = offer(market === 'gear' ? 'membership' : 'gear', 24, { last_updated: '2026-12-13T00:00:00Z' })
  const doc = await renderCollection(market, [drafts, wrongMarket, ...offers])
  const visible = [...doc.querySelectorAll('.affiliate-card h2')].map(heading => heading.textContent)
  expect(visible).toEqual(Array.from({ length: 12 }, (_, i) => `Offer ${i + 4}`))
  expect(itemList(doc)?.itemListElement).toEqual(visible.map((name, i) => ({ '@type': 'ListItem', position: i + 1, name })))
})

it('keeps sample slots on the rendered page and excludes samples and off-page offers from the schema', async () => {
  const offers = Array.from({ length: 16 }, (_, index) => offer('gear', index + 3, {
    last_updated: index < 10 ? '2026-12-12T00:00:00Z' : 'not-a-date',
  }))
  const samples = [1, 2].map(id => offer('gear', id, { is_sample: true, title: `Sample ${id}`, last_updated: '2026-12-13T00:00:00Z' }))
  const doc = await renderCollection('gear', [...samples, ...offers])
  const cards = [...doc.querySelectorAll('.affiliate-card')]
  expect(cards).toHaveLength(12)
  expect(cards.slice(-2).map(card => card.querySelector('h2')?.textContent)).toEqual(['Sample 1', 'Sample 2'])
  const visible = cards.filter(card => !card.querySelector('.affiliate-sample-label')).map(card => card.querySelector('h2')?.textContent)
  expect(itemList(doc)?.itemListElement).toEqual(visible.map((name, i) => ({ '@type': 'ListItem', position: i + 1, name })))
})

it.each([
  { fixtures: false, query: '', offer: offer('gear', 1, { is_sample: true }) },
  { fixtures: true, query: '', offer: offer('gear', 1) },
  { fixtures: false, query: '?offer=1', offer: offer('gear', 1) },
])('suppresses structured data for samples, fixtures and detail queries ($query)', async ({ offer, fixtures, query }) => {
  const doc = await renderCollection('gear', [offer], { fixtures, query })
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(doc.querySelector('script[type="application/ld+json"]')).toBeNull()
})
