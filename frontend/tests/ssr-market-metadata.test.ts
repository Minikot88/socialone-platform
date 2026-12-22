import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { beforeAll, expect, it, vi } from 'vitest'
import { renderToString } from '@vue/server-renderer'
import { createSSRApp } from 'vue'
import MarketHero from '../app/components/MarketHero.vue'
import locales from '../i18n/locales/manifest.json'

type Handler = (
  request: { method: string; url: string; headers: { host: string } },
  response: { writeHead: (code: number, headers: Record<string, string>) => void; end: (html: string) => void },
) => Promise<void>

const fixture = vi.hoisted(() => ({
  handler: vi.fn<(handler: Handler) => void>(),
  snapshot: {} as Record<string, unknown>,
}))

vi.mock('node:http', () => ({
  default: {
    createServer: (_options: unknown, handler: Handler) => {
      fixture.handler(handler)
      return { listen: vi.fn() }
    },
    get: (_url: URL, _options: unknown, respond: (res: EventEmitter) => void) => {
      const response = Object.assign(new EventEmitter(), { statusCode: 200 })
      queueMicrotask(() => {
        respond(response)
        response.emit('data', Buffer.from(JSON.stringify(fixture.snapshot)))
        response.emit('end')
      })
      return Object.assign(new EventEmitter(), { setTimeout: vi.fn() })
    },
  },
}))
vi.mock('node:fs/promises', () => ({
  readFile: async (path: URL) => path.pathname.endsWith('/ssr-manifest.json') ? '{}' : path.pathname.endsWith('/dist/index.html')
    ? '<html lang="th"><head></head><body><div id="app"></div></body></html>'
    : readFileSync('i18n/locales/' + path.pathname.split('/i18n/locales/')[1], 'utf8'),
}))
vi.mock('../dist-server/entry-server.js', () => ({ businessMeta: () => undefined, render: () => '' }))

let handler: Handler
beforeAll(async () => {
  await import('../ssr-server.mjs')
  handler = fixture.handler.mock.calls[0]![0]
})

const sitePort = process.env.SOCIALONE_V4_PORT || '8000'
const host = `127.0.0.1:${sitePort}`
const siteOrigin = `http://${sitePort === '8000' ? 'localhost' : '127.0.0.1'}:${sitePort}`

it.each(locales)('server renders the localized games and account market hero headings for $code', async ({ code }) => {
  const common = JSON.parse(readFileSync(`i18n/locales/${code}/common.json`, 'utf8'))
  for (const [market, key] of [['games', 'marketTopup'], ['accounts', 'gameAccountsTitle']] as const) {
    const html = await renderToString(createSSRApp(MarketHero, {
      market,
      title: common[key],
      ...(market === 'accounts' ? { headingId: 'game-accounts-title' } : {}),
    }))
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.querySelector(`header.market-hero[data-market="${market}"] h1`)?.textContent, `${code}/${market}`).toBe(common[key])
    if (market === 'accounts') expect(doc.querySelector('h1')?.id).toBe('game-accounts-title')
  }
})

async function request(path: string, overrides: Record<string, unknown> = {}, query = '', locale = 'th') {
  const [page, market] = path.split('/')
  fixture.snapshot = {
    locale, page, canonical_path: path, fixtures: false, faq: [], catalog: { games: [], services: [] },
    affiliate_market: market, affiliate_offers: market ? [{ type: market, title: 'Visible' }] : [],
    search_published: true, seo_policy: { include_in_sitemap: true, emit_schema: true },
    alternates: [{ lang: 'th', code: 'th', path }],
    ...overrides,
  }
  let body = ''
  await handler({ method: 'GET', url: '/v4/' + locale + '/' + path + query, headers: { host } }, {
    writeHead: (status, headers) => {
      expect(status).toBe(200)
      expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
    },
    end: html => { body = html },
  })
  const doc = new DOMParser().parseFromString(body, 'text/html')
  expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  return doc
}

function expectHidden(doc: Document) {
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang], script[type="application/ld+json"]')).toBeNull()
}

it.each(locales)('uses the requested $code market copy in HTML and sharing metadata', async ({ code, htmlLang, dir }) => {
  const read = (name: string) => JSON.parse(readFileSync(`i18n/locales/${code}/${name}.json`, 'utf8'))
  const common = read('common')
  const affiliate = read('affiliateMarketplace')
  const markets = {
    games: common.marketTopup, services: common.marketSocial, 'game-accounts': common.gameAccountsTitle,
    'offers/gear': affiliate.titleGear, 'offers/membership': affiliate.titleMembership,
  }
  for (const [path, label] of Object.entries(markets)) {
    const doc = await request(path, { search_published: false, alternates: [] }, '', code)
    expect(doc.documentElement.lang).toBe(htmlLang)
    expect(doc.documentElement.dir).toBe(dir)
    expect(doc.title, path).toBe(label + ' · SocialOne')
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(doc.title)
    const description = doc.querySelector('meta[name=description]')?.getAttribute('content')
    expect(description?.trim()).toBeTruthy()
    expect(doc.querySelector('meta[name="twitter:description"]')?.getAttribute('content')).toBe(description)
    if (path === 'game-accounts') expect(description).toBe(common.gameAccountContactOnlyNotice)
    if (path.startsWith('offers/')) expect(description).toBe(affiliate.intro)
  }
})

it.each(['games', 'services', 'offers/gear', 'offers/membership'])('omits local indexing links while retaining the rendered breadcrumb on %s', async path => {
  const doc = await request(path)
  const canonical = siteOrigin + '/v4/th/' + path
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
  const crumbs = graph.find((entry: { '@type': string }) => entry['@type'] === 'BreadcrumbList')
  expect(crumbs.itemListElement.at(-1)).toMatchObject({ name: doc.title.split(' · ')[0], item: canonical })
  const filtered = await request(path, {}, '?q=sample&category=one')
  expect(filtered.querySelector('link[rel=canonical], meta[property="og:url"]')).toBeNull()
  expect(filtered.querySelector('link[hreflang], script[type="application/ld+json"]')).toBeNull()
})

it('keeps account listings out of search even if the snapshot advertises publication', async () => {
  expectHidden(await request('game-accounts'))
})

it('preserves reviewed CMS metadata and suppresses schema independently of canonical visibility', async () => {
  const doc = await request('services', {
    translation: { locale: 'th', seo_title: 'บริการที่ตรวจสอบแล้ว', seo_description: 'ดูเงื่อนไขบริการ' },
    seo_policy: { include_in_sitemap: true, emit_schema: false },
  })
  expect(doc.title).toBe('บริการที่ตรวจสอบแล้ว')
  expect(doc.querySelector('meta[name=description]')?.getAttribute('content')).toBe('ดูเงื่อนไขบริการ')
  expect(doc.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(doc.querySelector('script[type="application/ld+json"]')).toBeNull()
})

it.each([
  { affiliate_offers: [] },
  { affiliate_offers: [{ type: 'membership', title: 'Wrong collection' }] },
  { affiliate_offers: [{ type: 'gear', title: 'Draft', state: 'draft' }] },
  { affiliate_offers: [{ type: 'gear', title: '  ' }] },
  { search_published: false },
  { fixtures: true },
  { seo_policy: { include_in_sitemap: false, emit_schema: true } },
])('withholds discovery metadata when offers are unavailable or excluded (%#)', async overrides => {
  expectHidden(await request('offers/gear', overrides))
})

it('limits the membership list to the same published states as the visible marketplace', async () => {
  const doc = await request('offers/membership', { affiliate_offers: [
    { type: 'membership', title: 'Draft', state: 'draft' },
    { type: 'membership', title: 'Visible', state: 'published' },
  ] })
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
  const list = graph.find((entry: { '@type': string }) => entry['@type'] === 'ItemList')
  expect(list.itemListElement).toEqual([{ '@type': 'ListItem', position: 1, name: 'Visible' }])
})
