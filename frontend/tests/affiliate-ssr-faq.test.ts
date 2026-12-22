import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { beforeAll, expect, it, vi } from 'vitest'
import locales from '../i18n/locales/manifest.json'
import type { PublicAffiliateOffer, PublicData } from '../app/public-data'

type Headers = Record<string, string>
type RequestHandler = (
  request: { method: string; url: string; headers: Headers },
  response: { writeHead: (status: number, headers: Headers) => void; end: (body: string) => void },
) => Promise<void>

const transport = vi.hoisted(() => ({
  createServer: vi.fn<(options: unknown, handler: RequestHandler) => void>(),
  read: vi.fn<(url: URL, options: { headers: Headers }) => PublicData>(),
}))

vi.mock('node:http', () => ({
  default: {
    createServer: (options: unknown, handler: RequestHandler) => {
      transport.createServer(options, handler)
      return { listen: vi.fn() }
    },
    get: (url: URL, options: { headers: Headers }, respond: (response: EventEmitter) => void) => {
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

type Market = PublicAffiliateOffer['type']
type Locale = typeof locales[number]['code']
type FAQ = { question: string; answer: string }
type FAQCopy = { heading: string } & Record<'price' | Market, FAQ>

const origin = 'http://127.0.0.1:18045'
const host = '127.0.0.1:18045'
let handler: RequestHandler

beforeAll(async () => {
  vi.stubEnv('SOCIALONE_V4_PORT', '18045')
  vi.stubEnv('SOCIALONE_SSR_API', origin)
  try {
    await import('../ssr-server.mjs')
  } finally {
    vi.unstubAllEnvs()
  }
  handler = transport.createServer.mock.calls[0]![1]
})

function offer(market: Market, fields: Partial<PublicAffiliateOffer> = {}): PublicAffiliateOffer {
  return { type: market, id: 1, title: 'Synthetic test offer', category: market === 'gear' ? 'gear_mouse' : 'membership_gaming', state: 'published', ...fields }
}

async function renderCollection(market: Market, locale: Locale, {
  offers = [offer(market)], fixtures = false, published = true, include = true, emit = true, query = '',
} = {}) {
  const path = `offers/${market}`
  const snapshot = {
    locale, page: 'offers', fixtures, canonical_path: path,
    affiliate_market: market, affiliate_offers: offers,
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    search_published: published, seo_policy: { include_in_sitemap: include, emit_schema: emit },
    alternates: [{ lang: locales.find(item => item.code === locale)!.htmlLang, code: locale, path }],
  } satisfies PublicData & Record<string, unknown>
  const cookie = 'session=synthetic-private-affiliate-session'
  transport.read.mockReset().mockReturnValue(snapshot)

  let status = 0
  let headers: Headers = {}
  let body = ''
  await handler({ method: 'GET', url: `/v4/${locale}/${path}${query}`, headers: { host, cookie } }, {
    writeHead: (code, values) => { status = code; headers = values },
    end: value => { body = value },
  })
  expect(status).toBe(200)
  const doc = new DOMParser().parseFromString(body, 'text/html')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  const calls = transport.read.mock.calls
  expect(calls.map(([url, options]) => [url.pathname, Object.fromEntries(url.searchParams), options])).toEqual([
    ['/api/v1/market/render-snapshot', { locale, path }, { headers: { Host: host } }],
  ])
  expect(body).not.toContain(cookie.split('=')[1])
  expect(doc.querySelector('.affiliate-collection')).toBeNull()
  return doc
}

function faqCopy(locale: Locale): FAQCopy {
  return JSON.parse(readFileSync(`i18n/locales/${locale}/affiliateMarketplace.json`, 'utf8')).faq
}

it.each(locales.map(({ code, htmlLang }) => ({ code, htmlLang })))('renders matching localized FAQ markup and schema for both $code collections', async ({ code, htmlLang }) => {
  const copy = faqCopy(code)
  expect(Object.keys(copy).sort()).toEqual(['gear', 'heading', 'membership', 'price'])
  if (code !== 'en') expect(copy).not.toEqual(faqCopy('en'))
  for (const market of ['gear', 'membership'] as const) {
    const doc = await renderCollection(market, code)
    expect(doc.documentElement.lang).toBe(htmlLang)
    const section = doc.querySelector('.affiliate-faq')!
    expect(section.querySelector('h2')?.textContent).toBe(copy.heading)
    const entries = [...section.querySelectorAll('.affiliate-faq__entry')]
    const visible = entries.map(entry => ({ question: entry.querySelector('h3')?.textContent, answer: entry.querySelector('p')?.textContent }))
    expect(visible).toEqual([copy.price, copy[market]])
    expect(visible.every(({ question, answer }) => question?.trim() && answer?.trim())).toBe(true)
    const references = entries.map(entry => entry.querySelector('a')?.getAttribute('href'))
    expect(references).toEqual(['#affiliate-disclosure', '#affiliate-results'])
    expect(references.every(reference => reference && doc.querySelector(reference))).toBe(true)

    const script = doc.querySelector('script[type="application/ld+json"]')!
    const graph = JSON.parse(script.textContent!)['@graph']
    const web = graph.find((entry: { '@type': string | string[] }) => entry['@type'].includes('FAQPage'))
    expect(web['@type']).toEqual(['CollectionPage', 'FAQPage'])
    expect(web.url).toBe(`${origin}/v4/${code}/offers/${market}`)
    expect(web.inLanguage).toBe(htmlLang)
    expect(web.mainEntity).toEqual(visible.map(({ question, answer }) => ({
      '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
    })))
    expect(graph.find((entry: { '@type': string }) => entry['@type'] === 'ItemList')).toBeDefined()
  }
})

it.each([
  { label: 'empty', options: { offers: [] }, canonical: false, visible: true },
  { label: 'draft only', options: { offers: [offer('gear', { state: 'draft' })] }, canonical: false, visible: true },
  { label: 'sample only', options: { offers: [offer('gear', { is_sample: true })] }, canonical: false, visible: true },
  { label: 'fixture collection', options: { fixtures: true }, canonical: false, visible: true },
  { label: 'unpublished locale', options: { published: false }, canonical: false, visible: true },
  { label: 'sitemap exclusion', options: { include: false }, canonical: false, visible: true },
  { label: 'schema exclusion', options: { emit: false }, visible: true },
  { label: 'collection query', options: { query: '?q=keyboard' }, visible: true },
  { label: 'offer detail', options: { query: '?offer=1' }, visible: false },
])('omits schema for $label and obeys the local noindex contract', async ({ options, visible }) => {
  const doc = await renderCollection('gear', 'th', options)
  expect(doc.querySelector('script[type="application/ld+json"]')).toBeNull()
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  expect(Boolean(doc.querySelector('.affiliate-faq'))).toBe(visible)
})
