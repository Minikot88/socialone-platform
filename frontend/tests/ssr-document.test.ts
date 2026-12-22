import { EventEmitter } from 'node:events'
import { beforeAll, expect, it, vi } from 'vitest'

type RequestHandler = (request: {
  method: string
  url: string
  headers: { host: string; cookie?: string }
}, response: {
  writeHead: (status: number, headers: Record<string, string>) => void
  end: (html: string) => void
}) => Promise<void>

const fixture = vi.hoisted(() => {
  const title = 'ความช่วยเหลือ $$ · SocialOne'
  const description = 'คำอธิบายที่มี $& และ $$'
  const question = 'ใช้เครื่องหมาย $$ อย่างไร'
  const answer = 'เก็บ $& และ $$ ตามข้อความต้นฉบับ'
  const snapshot = {
    locale: 'th',
    page: 'faq',
    canonical_path: 'faq',
    fixtures: false,
    faq: [{ question, answer }],
    translation: { seo_title: title, seo_description: description },
    alternates: [{ lang: 'th', code: 'th', path: 'faq' }],
    search_published: true,
    seo_policy: { emit_schema: true },
  }
  return {
    snapshot,
    title,
    description,
    question,
    answer,
    listener: vi.fn<(handler: RequestHandler) => void>(),
    heroMarkup: "",
    backendStatus: 200,
    studioStatus: 200,
    studioItem: { slug: 'news-event', kind: 'event', data_source: 'SIMULATED', title: 'Verified published event',
      summary: 'A source-backed event summary', body: 'Published body', image_url: '/v4/assets/event-cover.webp',
      image_alt: 'Event cover', source_url: 'https://publisher.example/event', source_owner: 'Publisher', region: 'TH',
      starts_at: null, ends_at: null, publish_at: '2026-12-12T00:00:00Z' },
    studioItems: [] as Record<string, unknown>[],
    configuredLocale: 'th',
    requests: [] as string[],
    renderCalls: [] as { url: string; snapshot?: Record<string, unknown> }[],
  }
})

vi.mock('node:http', () => ({
  default: {
    createServer: (_options: unknown, handler: RequestHandler) => {
      fixture.listener(handler)
      return { listen: vi.fn() }
    },
    get: (url: URL, _options: unknown, onResponse: (res: EventEmitter) => void) => {
      fixture.requests.push(url.pathname + url.search)
      const studioRequest = url.pathname.startsWith('/api/v1/studio/public/')
      const backendResponse = Object.assign(new EventEmitter(), {
        statusCode: studioRequest ? fixture.studioStatus : fixture.backendStatus, resume: vi.fn(),
      })
      queueMicrotask(() => {
        onResponse(backendResponse)
        const payload = url.pathname === '/api/v1/website'
          ? { value: { appearance: { default_locale: fixture.configuredLocale } } }
          : url.pathname === '/api/v1/studio/public/items' ? { items: fixture.studioItems }
          : studioRequest ? { item: fixture.studioItem } : fixture.snapshot
        backendResponse.emit('data', Buffer.from(JSON.stringify(payload)))
        backendResponse.emit('end')
      })
      return Object.assign(new EventEmitter(), { setTimeout: vi.fn() })
    },
  },
}))

vi.mock('node:fs/promises', () => ({
  readFile: async (path: URL) => {
    if (path.pathname.endsWith('/ssr-manifest.json')) return JSON.stringify({
      'app/features/support/pages/Help.vue': ['/v4/assets/help-hash.css', '/v4/assets/help-hash.js', '/v4/assets/help-hash.css', 'https://example.invalid/bad.css'],
      'src/pages/Admin.vue': ['/v4/assets/admin-hash.css'],
    })
    if (path.pathname.endsWith('/dist/index.html')) return '<html lang="th"><head><meta name="viewport" content="width=device-width"><title>Default</title></head><body><div id="app"></div></body></html>'
    if (path.pathname.endsWith('/affiliateMarketplace.json')) return JSON.stringify({
      titleGear: 'อุปกรณ์เกมมิ่ง', titleMembership: 'สมาชิกดิจิทัล',
      intro: 'เปรียบเทียบข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว',
      emptyTitle: 'ยังไม่มีข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว',
      empty: 'จะแสดงรายการเมื่อมีแหล่งข้อมูลที่ได้รับอนุญาต',
    })
    return JSON.stringify({ home: 'หน้าแรก', headline1: 'ร้านค้าเกม', faq: 'คำถามที่พบบ่อย', admin: 'ผู้ดูแลระบบ', notFound: 'ไม่พบหน้า', loadError: 'โหลดข้อมูลไม่สำเร็จ' })
  },
}))

vi.mock('../dist-server/entry-server.js', () => ({
  businessMeta: () => undefined,
  render: (url: string, snapshot?: Record<string, unknown>, context?: { modules?: Set<string> }) => {
    if (context) context.modules = new Set(['app/features/support/pages/Help.vue'])
    fixture.renderCalls.push({ url, snapshot })
    if (fixture.heroMarkup) return fixture.heroMarkup
    if (snapshot?.page === 'offers') {
      const offers = Array.isArray(snapshot.affiliate_offers) ? snapshot.affiliate_offers : []
      return offers.length
        ? `<main data-market="${snapshot.affiliate_market}"><h1>${offers.length} verified offers</h1></main>`
        : `<main data-market="${snapshot.affiliate_market}"><h1>ยังไม่มีข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว</h1><p>จะแสดงรายการเมื่อมีแหล่งข้อมูลที่ได้รับอนุญาต</p></main>`
    }
    if (snapshot?.page === 'published-page' && snapshot.published_item) {
      const item = snapshot.published_item as { title: string; summary: string; body: string }
      return `<main><h1>${item.title}</h1><p>${item.summary}</p><p>${item.body}</p></main>`
    }
    if (snapshot?.page === 'published-pages') {
      const items = Array.isArray(snapshot.published_items) ? snapshot.published_items : []
      return `<main><h1>Published pages</h1>${items.map((row: unknown) => `<article>${(row as { title: string }).title}</article>`).join('')}</main>`
    }
    return `<main><h2>${fixture.question}</h2><p>${fixture.answer.replaceAll('&', '&amp;')}</p></main>`
  },
}))

let documentHtml: Document
let status: number
let headers: Record<string, string>
let handler: RequestHandler
beforeAll(async () => {
  vi.stubEnv('SOCIALONE_V4_PORT', undefined)
  try {
    await import('../ssr-server.mjs')
  } finally {
    vi.unstubAllEnvs()
  }
  const [[createdHandler]] = fixture.listener.mock.calls
  handler = createdHandler
  await request('/v4/th/faq')
})

async function request(path: string, host = '127.0.0.1:8000', method = 'GET', cookie?: string) {
  await handler({
    method,
    url: path,
    headers: { host, cookie },
  }, {
    writeHead: (code, responseHeaders) => {
      status = code
      headers = responseHeaders
    },
    end: (html) => { documentHtml = new DOMParser().parseFromString(html, 'text/html') },
  })
}

it('hints only one local hero, with a matching media condition for mobile artwork', async () => {
  try {
    fixture.heroMarkup = '<picture class="hero-visual"><source media="(max-width: 767px)" srcset="/v4/assets/controller-a1.webp"><img src="/v4/assets/desktop.jpg"></picture>'
    await request('/v4/th/faq')
    const link = documentHtml.querySelector('link[as=image]')
    expect(link?.getAttribute('href')).toBe('/v4/assets/controller-a1.webp')
    expect(link?.getAttribute('media')).toBe('(max-width: 767px)')
    fixture.heroMarkup = '<div class="market-hero__art"><img src="/v4/assets/controller-a1.webp" fetchpriority="high"></div>'
    await request('/v4/th/faq')
    expect(documentHtml.querySelector('link[as=image]:not([media])')?.getAttribute('href')).toBe('/v4/assets/controller-a1.webp')
    fixture.heroMarkup = fixture.heroMarkup.replace('/v4/', 'https://example.invalid/')
    await request('/v4/th/faq')
    expect(documentHtml.querySelector('link[as=image]')).toBeNull()
  } finally {
    fixture.heroMarkup = ''
    await request('/v4/th/faq')
  }
})

it('includes each rendered component stylesheet once and excludes unrelated assets', () => {
  const links = Array.from(documentHtml.querySelectorAll('head link[rel=stylesheet]'))
  expect(links.map(link => link.getAttribute('href'))).toEqual(['/v4/assets/help-hash.css'])
})

it('preserves literal CMS text in title, description and share metadata', () => {
  expect(documentHtml.title).toBe(fixture.title)
  for (const selector of ['meta[name=description]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    expect(documentHtml.querySelector(selector)?.getAttribute('content')).toBe(fixture.description)
  }
})

it('preserves FAQ question and answer in the rendered HTML and JSON-LD', () => {
  expect(documentHtml.querySelector('#app h2')?.textContent).toBe(fixture.question)
  expect(documentHtml.querySelector('#app p')?.textContent).toBe(fixture.answer)
  const graph = JSON.parse(documentHtml.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
  const faq = graph.find((entry: { '@type': string }) => entry['@type'] === 'FAQPage')
  expect(faq.mainEntity).toEqual([
    { '@type': 'Question', name: fixture.question, acceptedAnswer: { '@type': 'Answer', text: fixture.answer } },
  ])
})

it('keeps hydration aligned with the CMS snapshot and preserves local noindex', () => {
  const { textContent } = documentHtml.querySelector('#__PUBLIC_DATA__')!
  expect(JSON.parse(textContent!)).toEqual(fixture.snapshot)
  expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  expect(status).toBe(200)
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
})

it('renders Affiliate route copy and an honest empty state from the localized snapshot while remaining noindex', async () => {
  fixture.snapshot = {
    locale: 'th', page: 'offers', affiliate_market: 'gear', affiliate_offers: [],
    canonical_path: 'offers/gear', fixtures: false, search_published: false,
    alternates: [], seo_policy: { include_in_sitemap: false, emit_schema: false },
  }
  await request('/v4/th/offers/gear')

  expect(documentHtml.title).toBe('อุปกรณ์เกมมิ่ง · SocialOne')
  expect(documentHtml.querySelector('meta[name="description"]')?.getAttribute('content'))
    .toBe('เปรียบเทียบข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว')
  expect(documentHtml.querySelector('#app h1')?.textContent).toBe('ยังไม่มีข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว')
  expect(documentHtml.querySelector('#app p')?.textContent).toBe('จะแสดงรายการเมื่อมีแหล่งข้อมูลที่ได้รับอนุญาต')
  expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  expect(documentHtml.querySelector('link[rel=canonical]')).toBeNull()
  expect(documentHtml.querySelector('link[rel=alternate][hreflang]')).toBeNull()
  expect(documentHtml.querySelector('script[type="application/ld+json"]')).toBeNull()
  expect(fixture.renderCalls.at(-1)?.snapshot).toMatchObject({ page: 'offers', affiliate_market: 'gear', affiliate_offers: [] })
  expect(fixture.requests.at(-1)).toContain('path=offers%2Fgear')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
})

it('keeps collection structured data to verified visible item names only and omits Offer, seller, and price claims', async () => {
  fixture.snapshot = {
    locale: 'en', page: 'offers', affiliate_market: 'gear',
    faq: [],
    affiliate_offers: [
      { type: 'gear', title: 'Verified mouse', price_minor: 12345, merchant: 'Merchant', destination_url: 'https://shop.example/item' },
      { type: 'membership', title: 'Wrong market row', price_minor: 500 },
    ],
    canonical_path: 'offers/gear', fixtures: false, search_published: true,
    alternates: [{ lang: 'en', code: 'en', path: 'offers/gear' }, { lang: 'th', code: 'th', path: 'offers/gear' }],
    seo_policy: { include_in_sitemap: true, emit_schema: true },
  }
  await request('/v4/en/offers/gear')

  expect(status).toBe(200)
  const graph = JSON.parse(documentHtml.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
  expect(graph.find((entry: { '@type': string }) => entry['@type'] === 'ItemList')?.itemListElement)
    .toEqual([{ '@type': 'ListItem', position: 1, name: 'Verified mouse' }])
  expect(JSON.stringify(graph)).not.toMatch(/"@type":"(?:Offer|Product)"|"price"|"seller"|"merchant"|shop\.example/)
  expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
})

it('serves the nested Affiliate admin page privately without calling the public snapshot API', async () => {
  fixture.requests.length = 0
  await request('/v4/th/admin/affiliate')

  expect(status).toBe(200)
  expect(fixture.requests).toEqual([])
  expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
})

it.each(['localhost:8000', '127.0.0.1:8000'])('renders the Thai homepage at / on %s with the original search', async host => {
  fixture.snapshot = {
    locale: 'th', page: 'home', canonical_path: '', fixtures: false,
    alternates: [{ lang: 'th', code: 'th', path: '' }],
  }
  const query = '?q=game%20code&page=2'
  await request('/' + query, host)

  expect(status).toBe(200)
  expect(documentHtml.documentElement.lang).toBe('th')
  expect(documentHtml.querySelector('#app main')).not.toBeNull()
  expect(documentHtml.querySelector('[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(fixture.renderCalls.at(-1)?.url).toBe('/th/' + query)
  expect(fixture.requests.slice(-2)).toEqual([
    '/api/v1/market/render-snapshot?locale=th&path=',
    '/api/v1/market/search?q=game+code&locale=th&page=2',
  ])
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')

  await request('/v4/th/', host)
  expect(status).toBe(200)
  expect(documentHtml.querySelector('[rel=canonical], link[hreflang]')).toBeNull()
})

it('uses the main origin in sitemap links and serves the robots block', async () => {
  fixture.snapshot = { sitemaps: { th: ['/v4/th/', '/v4/th/faq'] } }
  await request('/sitemap.xml')
  expect(documentHtml.querySelector('loc')?.textContent).toBe('http://localhost:8000/sitemaps/th.xml')

  await request('/sitemaps/th.xml')
  expect(Array.from(documentHtml.querySelectorAll('loc'), item => item.textContent)).toEqual([
    'http://localhost:8000/v4/th/', 'http://localhost:8000/v4/th/faq',
  ])

  await request('/robots.txt', 'localhost:8000')
  expect(status).toBe(200)
  expect(documentHtml.body.textContent).toContain('Disallow: /')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
})

it('SSR renders published CMS pages from the public projection with localized metadata and noindex', async () => {
  fixture.requests.length = 0
  await request('/v4/en/pages/news-event')

  expect(status).toBe(200)
  expect(fixture.requests).toContain('/api/v1/studio/public/news-event?locale=en')
  expect(fixture.renderCalls.at(-1)?.snapshot).toMatchObject({
    page: 'published-page', published_item: { title: 'Verified published event', data_source: 'SIMULATED' },
  })
  expect(documentHtml.querySelector('#app h1')?.textContent).toBe('Verified published event')
  expect(documentHtml.title).toBe('Verified published event · SocialOne')
  expect(documentHtml.querySelector('meta[name=description]')?.getAttribute('content')).toBe('A source-backed event summary')
  expect(documentHtml.querySelector('link[rel=canonical], meta[property="og:url"], link[hreflang]')).toBeNull()
  expect(documentHtml.querySelector('meta[property="og:image"]')?.getAttribute('content'))
    .toBe('http://localhost:8000/v4/assets/event-cover.webp')
  expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
})

it('returns 404 for an unpublished CMS slug instead of a generic placeholder page', async () => {
  fixture.studioStatus = 404
  try {
    await request('/v4/th/pages/not-published')
    expect(status).toBe(404)
    expect(documentHtml.querySelector('#app h1')?.textContent).toBe('404')
    expect(documentHtml.querySelector('link[rel=canonical], #__PUBLIC_DATA__')).toBeNull()
    expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  } finally {
    fixture.studioStatus = 200
  }
})

it('SSR populates the CMS listing before JavaScript and retains explicit sample provenance', async () => {
  fixture.studioItems = [fixture.studioItem]
  try {
    await request('/v4/th/pages')
    expect(status).toBe(200)
    expect(fixture.requests).toContain('/api/v1/studio/public/items?kind=page&locale=th')
    expect(fixture.renderCalls.at(-1)?.snapshot).toMatchObject({ page: 'published-pages', published_items: [fixture.studioItem] })
    expect(documentHtml.querySelector('#app article')?.textContent).toBe('Verified published event')
    expect(documentHtml.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex,nofollow,noarchive')
  } finally {
    fixture.studioItems = []
  }
})

it('keeps locale redirects relative with the query and noindex', async () => {
  await request('/v4/account?next=wallet', 'localhost:8000')
  expect(status).toBe(302)
  expect(headers.Location).toBe('/v4/th/account?next=wallet')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')

  await request('/v4/EN/faq?q=test', 'localhost:8000')
  expect(status).toBe(308)
  expect(headers.Location).toBe('/v4/en/faq?q=test')
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
})

it('serves private routes without a public snapshot and fails closed for unavailable public data', async () => {
  fixture.requests.length = 0
  fixture.backendStatus = 503
  try {
    for (const path of ['/v4/th/login', '/v4/en/history/game/25', '/v4/th/admin/affiliate']) {
      await request(path, 'localhost:8000')
      expect(status).toBe(200)
      expect(headers['Cache-Control']).toBe('no-store')
      expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
      expect(documentHtml.querySelector('#__PUBLIC_DATA__, link[rel=canonical]')).toBeNull()
    }
    expect(fixture.requests).toEqual([])

    await request('/?q=game')
    expect(status).toBe(503)
    expect(documentHtml.querySelector('main h1')?.textContent).toBe('503')
    expect(documentHtml.querySelector('#__PUBLIC_DATA__, link[rel=canonical]')).toBeNull()
    expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  } finally {
    fixture.backendStatus = 200
  }
})

it('rejects unexpected hosts, request targets and methods before the public API', async () => {
  fixture.requests.length = 0
  for (const host of ['localhost:18014', '127.0.0.1:8014', 'example.test:8000']) {
    await request('/', host)
    expect(status).toBe(403)
  }
  for (const target of ['http://localhost:8000/', '//example.test/', '/\\example.test/']) {
    await request(target)
    expect(status).toBe(400)
  }
  await request('/', 'localhost:8000', 'POST')
  expect(status).toBe(405)
  expect(headers['X-Robots-Tag']).toBe('noindex, nofollow, noarchive')
  expect(fixture.requests).toEqual([])
})

it('applies the public default only for unprefixed SSR entries and preserves query and preferences', async () => {
  try {
    fixture.configuredLocale = 'en'
    for (const [path, target] of [['/?ref=qa','/v4/en/?ref=qa'], ['/v4/games?q=one','/v4/en/games?q=one']]) {
      await request(path)
      expect(status).toBe(302)
      expect(headers.Location).toBe(target)
      expect(headers.Vary).toBe('Cookie')
    }
    await request('/v4/games', '127.0.0.1:8000', 'GET', 'socialone-display-locale=ja')
    expect(headers.Location).toBe('/v4/ja/games')
    fixture.studioStatus = 404
    await request('/v4/th/pages/owner-info')
    expect(status).toBe(404)
    expect(documentHtml.documentElement.lang).toBe('th')
    expect(documentHtml.querySelector('link[rel=canonical], #__PUBLIC_DATA__')).toBeNull()
    fixture.studioStatus = 200
    await request('/v4/th/pages/owner-info/nested')
    expect(status).toBe(404)
    fixture.configuredLocale = 'unsupported'
    await request('/v4/games')
    expect(headers.Location).toBe('/v4/th/games')
  } finally {
    fixture.configuredLocale = 'th'
    await request('/v4/th/faq')
  }
})
