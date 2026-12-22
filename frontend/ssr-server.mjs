import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { businessMeta, render } from './dist-server/entry-server.js'
import locales from './i18n/locales/manifest.json' with { type: 'json' }
const port = Number(process.env.PORT || 3000)
const sitePort = process.env.SOCIALONE_V4_PORT || '8000'
const localHosts = new Set([`localhost:${sitePort}`, `127.0.0.1:${sitePort}`])
const siteOrigin = `http://${sitePort === '8000' ? 'localhost' : '127.0.0.1'}:${sitePort}`
const apiBase = process.env.SOCIALONE_SSR_API || 'http://backend:8000'
if (!['http://backend:8000','http://127.0.0.1:18015','http://127.0.0.1:18045'].includes(apiBase)) throw new Error('SSR requires the registered local backend')
const template = await readFile(new URL('./dist/index.html', import.meta.url), 'utf8')
const pwaAssets = new Map([
 ['sw.js', 'application/javascript; charset=utf-8'],
 ['manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
 ['offline.html', 'text/html; charset=utf-8'],
 ['icons/icon-192.png', 'image/png'],
 ['icons/icon-512.png', 'image/png'],
 ['icons/icon-maskable-512.png', 'image/png'],
 ['icons/apple-touch-icon.png', 'image/png'],
])
const stylesByModule = JSON.parse(await readFile(new URL('./dist/.vite/ssr-manifest.json', import.meta.url), 'utf8')
 .catch(error => {
  // Older client builds predate the manifest and still load styles during hydration.
  if (error.code === 'ENOENT') return '{}'
  throw error
 }))
// Include the CSS for the modules rendered on this request before hydration.
function renderedStyles(modules) {
 const styles = new Set()
 for (const id of modules ?? []) {
  for (const href of stylesByModule[id] ?? []) {
   if (/^\/v4\/assets\/[\w.-]+\.css$/.test(href) && !template.includes('href="'+href+'"')) styles.add(href)
  }
 }
 return [...styles].map(href => '<link rel="stylesheet" crossorigin href="'+href+'">').join('')
}
const escape = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const json = x => JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
const rootRoutes = new Set(['','preview','pages','games','services','shop','promotions','news','skins','events','offers','game-accounts','help','faq','knowledge','guides','game-guides','payment-guides'])
const privateRoutes = {
 login: 'login', account: 'account', wallet: 'testWallet', orders: 'socialHistory',
 history: 'orderHistory', 'game-history': 'topupHistory', purchases: 'myPurchases',
 notifications: 'notifications', admin: 'admin', 'admin-market': 'manageStore',
 register: 'account', recovery: 'account', profile: 'account', settings: 'account', security: 'account',
 sessions: 'account', 'change-password': 'account', dashboard: 'account', deposit: 'testWallet',
 cart: 'account', payments: 'orderHistory', refunds: 'orderHistory', membership: 'account',
 wishlist: 'account', 'followed-games': 'games', support: 'help', 'service-simulation': 'services',
}
const privatePathRoutes = { 'admin/affiliate': 'admin' }
const docs = new Map()
const ui = new Map()
const affiliateDocs = new Map()
const businessDocs = new Map()
for (const item of locales) docs.set(item.code, JSON.parse(await readFile(new URL(`./i18n/locales/${item.code}/common.json`,import.meta.url),'utf8')))
for (const item of locales) ui.set(item.code, JSON.parse(await readFile(new URL(`./i18n/locales/${item.code}/ui.json`,import.meta.url),'utf8')))
for (const item of locales) affiliateDocs.set(item.code, JSON.parse(await readFile(new URL(`./i18n/locales/${item.code}/affiliateMarketplace.json`,import.meta.url),'utf8')))
for (const item of locales) businessDocs.set(item.code, JSON.parse(await readFile(new URL(`./i18n/locales/${item.code}/businessPages.json`,import.meta.url),'utf8')))
function readLocal(path, params = {}) {
 const url = new URL(path, apiBase)
 url.search = new URLSearchParams(params).toString()
 return new Promise((resolve,reject)=>{
  const request=http.get(url,{headers:{Host:'127.0.0.1:'+sitePort}},response=>{
   if(response.statusCode!==200){response.resume();reject(Object.assign(new Error('Public data unavailable'),{status:response.statusCode}));return}
   let size=0;const chunks=[]
   response.on('data',chunk=>{size+=chunk.length;if(size>4*1024*1024){request.destroy();reject(new Error('Snapshot too large'))}else chunks.push(chunk)})
   response.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reject(new Error('Invalid snapshot'))}})
   response.on('error',reject)
  })
  request.setTimeout(15000,()=>request.destroy(new Error('Snapshot timeout')))
  request.on('error',reject)
 })
}
function readPublic(endpoint, params = {}) {
 return readLocal(endpoint === 'website' ? '/api/v1/website' : '/api/v1/market/' + endpoint, params)
}
function readStudioPublic(path, params = {}) {
 return readLocal('/api/v1/studio/public/' + path, params)
}

async function displayLocale(cookie) {
 const preferred = /(?:^|;\s*)socialone-display-locale=([a-z-]+)(?:;|$)/.exec(cookie || '')?.[1]
 if (docs.has(preferred)) return preferred
 const settings = await readPublic('website').catch(() => undefined)
 const configured = settings?.value?.appearance?.default_locale
 return docs.has(configured) ? configured : 'th'
}

const encodePath = path => path.split('/').map(encodeURIComponent).join('/')

async function readStorefrontSearch(code, values) {
 const queries = values.getAll('q')
 if (queries.length !== 1) return undefined
 const q = queries[0].trim()
 if (!q || [...q].length > 120) return undefined
 const pages = values.getAll('page')
 const rawPage = pages.length === 1 ? pages[0] : ''
 const page = /^[1-9]\d{0,4}$/.test(rawPage) && Number(rawPage) <= 10_000 ? Number(rawPage) : 1
 const result = await readPublic('search', { q, locale: code, page }).catch(() => null)
 return { q, page, result }
}
function exactShopSku(values, path) {
 if (path !== 'shop') return undefined
 const queries = values.getAll('q')
 const exactMarkers = values.getAll('exact_sku')
 if (queries.length !== 1 || exactMarkers.length !== 1 || exactMarkers[0] !== '1') return undefined
 const sku = queries[0]
 return /^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(sku) ? sku : undefined
}
function labelOf(data, common) {
 if (data.page === 'offers') {
  const copy = affiliateDocs.get(data.locale)
  return data.affiliate_market === 'gear' ? copy.titleGear : copy.titleMembership
 }
 const marketLabel = data.page === 'games' ? common.marketTopup
  : data.page === 'services' ? common.marketSocial
  : data.page === 'game-accounts' ? common.gameAccountsTitle : undefined
 return data.detail?.name || data.detail?.title || data.guide?.title || data.translation?.title ||
  data.heading || marketLabel || common[data.page] || common.help
}
function visibleAffiliateNames(data) {
 if (data.page !== 'offers' || !Array.isArray(data.affiliate_offers)) return []
 // Match AffiliateMarketplace's anonymous opening page: latest first, then numeric ID.
 // Samples occupy card slots in the page, but do not describe public inventory in the schema.
 return data.affiliate_offers
  .filter(item => item?.type === data.affiliate_market &&
   (item.is_sample === true || item.state === undefined || item.state === 'published'))
  .map(item => {
   const date = item.is_sample === true ? NaN : Date.parse(item.last_updated)
   return { item, updated: Number.isFinite(date) ? date : -Infinity }
  })
  .sort((left, right) => right.updated - left.updated ||
   String(left.item.id).localeCompare(String(right.item.id), data.locale, { numeric: true }))
  .slice(0, 12)
  .map(({ item }) => item)
  .filter(item => !item.is_sample && typeof item.title === 'string' && item.title.trim())
  .map(item => item.title)
}
const ogLocale = tag => {
 const locale = new Intl.Locale(tag).maximize()
 return locale.language + '_' + locale.region
}
const chooseImage = (detail, canonical) => {
 if (!detail?.image) return undefined
 try {
  const image = new URL(detail.image, canonical)
  if (!['http:', 'https:'].includes(image.protocol) || image.username || image.password) return undefined
  return { url: image.href, alt: detail.image_alt || detail.name || detail.title }
 } catch { return undefined }
}
function schema(data, canonical, title, description, image, affiliateNames) {
 const base = canonical.split('/v4/')[0]
 const common = docs.get(data.locale)
 const localeRoot = base + '/v4/' + data.locale + '/'
 const web = {'@type':'WebPage','@id':canonical+'#page',url:canonical,name:title,description,inLanguage:locales.find(x=>x.code===data.locale).htmlLang}
 const graph = [ {'@type':'Organization','@id':base+'/#organization',name:'SocialOne',url:base+'/v4/th/'}, {'@type':'WebSite','@id':base+'/#website',name:'SocialOne',url:base+'/v4/th/'},web ]
 const collection = data.page==='games'?data.catalog.games:data.page==='shop'?data.shop.products:[]
 if (!data.detail && collection.length) {
  web['@type']='CollectionPage'
  const itemListElement = collection.map((x,i) => ({'@type':'ListItem',position:i+1,name:x.name,
   url:base+`/v4/${data.locale}/${data.page}/`+encodeURIComponent(x.localized_slug||(data.page==='shop'?x.sku:x.id))}))
  graph.push({'@type':'ItemList',itemListElement})
 }
 if (affiliateNames.length) {
  const faq = affiliateDocs.get(data.locale).faq
  const entries = [faq?.price, faq?.[data.affiliate_market]]
  web['@type'] = 'CollectionPage'
  if (entries.every(entry => entry?.question?.trim() && entry?.answer?.trim())) {
   web['@type'] = ['CollectionPage', 'FAQPage']
   web.mainEntity = entries.map(({ question, answer }) => ({
    '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
   }))
  }
  graph.push({'@type':'ItemList',itemListElement:affiliateNames.map((name, i) => ({
   '@type':'ListItem',position:i+1,name,
  }))})
 }
 const cover = image ? { image: { '@type':'ImageObject', contentUrl:image.url, caption:image.alt } } : {}
 if (data.detail && data.page==='games') graph.push({'@type':'VideoGame',name:data.detail.name,url:canonical,description:data.detail.description,...cover})
 if (data.detail && data.page==='news') graph.push({'@type':data.detail.category==='news'?'NewsArticle':'Article',headline:data.detail.title,description:data.detail.summary,datePublished:data.detail.publish_at,url:canonical,...cover,...(data.detail.source_url?{citation:data.detail.source_url}:{})})
 if (data.detail && data.page==='shop') graph.push({'@type':'Product',name:data.detail.name,sku:data.detail.sku,description:data.detail.description,url:canonical,...cover})
 if (data.guide) graph.push({'@type':'Article',headline:data.guide.title,description:data.guide.summary,articleBody:data.guide.steps.join('\n'),url:canonical,inLanguage:web.inLanguage,publisher:{'@id':base+'/#organization'}})
 const faq = data.faq.filter(q => data.locale === 'th' || q.translation?.locale === data.locale)
 if (data.page === 'faq' && faq.length) {
  web['@type'] = 'FAQPage'
  web.mainEntity = faq.map(q=>({'@type':'Question',name:q.translation?.title || q.question,acceptedAnswer:{'@type':'Answer',text:q.translation?.body || q.answer}}))
 }
 if (data.canonical_path) {
  const crumbs = [{ name: common.home, item: localeRoot }]
  if (data.detail || data.guide) crumbs.push({ name: common[data.page], item: localeRoot + data.page })
  crumbs.push({ name: labelOf(data, common), item: canonical })
  graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map((crumb, i) => ({'@type':'ListItem',position:i+1,...crumb}))})
  web.breadcrumb = {'@type':'BreadcrumbList', '@id':canonical+'#breadcrumb'}
  graph.at(-1)['@id'] = canonical+'#breadcrumb'
 }
 return {'@context':'https://schema.org','@graph':graph}
}
// Discover the actual responsive hero before Vite's module graph. Only local build assets
// qualify. On phones the picture source replaces the desktop JPEG, never fetch both.
function heroHint(html) {
 const mobile = html.match(/<picture class="hero-visual"[^>]*><source media="\(max-width: 767px\)" srcset="(\/v4\/assets\/[\w-]+\.webp)"/)
 const market = html.match(/<div class="market-hero__art"[^>]*><img src="(\/v4\/assets\/[\w-]+\.(?:webp|jpg))"[^>]*fetchpriority="high"/)
 const url = mobile?.[1] || market?.[1]
 if (!url) return ''
 const media = mobile ? ' media="(max-width: 767px)"' : ''
 return '<link rel="preload" as="image" fetchpriority="high" href="'+url+'"'+media+'>'
}
function documentHtml({html='',modules,data,code='th',title='SocialOne',description='',canonical,alternates=[],image,graph}) {
 const locale = locales.find(x=>x.code===code)
 let head = renderedStyles(modules) + `<title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="noindex,nofollow,noarchive">`
 // This SSR service accepts loopback hosts only and marks every response noindex.
 // Do not publish localhost canonical, Open Graph URL, or hreflang metadata.
 head += `<meta property="og:site_name" content="SocialOne"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="${data?.guide || (data?.page === 'news' && data.detail) ? 'article' : 'website'}"><meta property="og:locale" content="${escape(ogLocale(locale.htmlLang))}"><meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}">`
 if (image) head += `<meta property="og:image" content="${escape(image.url)}"><meta property="og:image:alt" content="${escape(image.alt)}"><meta name="twitter:image" content="${escape(image.url)}"><meta name="twitter:image:alt" content="${escape(image.alt)}">`
 if (graph) head += `<script type="application/ld+json">${json(graph)}</script>`
 const clean = template.replace(/<title>[\s\S]*?<\/title>/,'').replace(/<meta name="description"[^>]*>/,'')
  .replace(/<meta name="viewport"[^>]*>/, tag => tag + heroHint(html))
  .replaceAll('<link rel="modulepreload" ', '<link rel="modulepreload" fetchpriority="low" ')
 const publicData = data ? `<script type="application/json" id="__PUBLIC_DATA__">${json(data)}</script>` : ''
 // Replacement callbacks keep dollar sequences in rendered content literal.
 return clean
  .replace('<html lang="th">', `<html lang="${locale.htmlLang}" dir="${locale.dir}" data-fixtures="${data?.fixtures ? 'true' : 'false'}">`)
  .replace('</head>', () => head + '</head>')
  .replace('<div id="app"></div>', () => `<div id="app">${html}</div>`)
  .replace('</body>', () => publicData + '</body>')
}
const server = http.createServer({maxHeaderSize:8192}, async(req,res)=>{
 const send=(status,body,type='text/html; charset=utf-8',headers={})=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive',...headers});res.end(body)}
 const redirect=(status,location,headers={})=>send(status,'','text/plain; charset=utf-8',{Location:location,...headers})
 if (!['GET','HEAD'].includes(req.method)) return send(405,'Method not allowed')
 if (req.url==='/health') return send(200,'{"status":"ok"}','application/json')
 if (!localHosts.has(req.headers.host)) return send(403,'Local host only')
 if (req.url.length>2048) return send(414,'URI too long')
 if (!req.url.startsWith('/') || req.url.startsWith('//')) return send(400,'Invalid request target')
 let code = 'th'
 try {
  const url = new URL(req.url,siteOrigin)
  if (url.origin !== siteOrigin) return send(400,'Invalid request target')
  if (url.pathname.startsWith('/v4/')) {
   const asset = url.pathname.slice('/v4/'.length)
   const type = pwaAssets.get(asset)
   if (type) {
    const content = await readFile(new URL('./dist/' + asset, import.meta.url)).catch(error => {
     if (error.code === 'ENOENT') return undefined
     throw error
    })
    if (content === undefined) return send(404,'Not found','text/plain; charset=utf-8')
    const headers = asset === 'sw.js' ? {'Service-Worker-Allowed':'/v4/'} : undefined
    return send(200,content,type,headers)
   }
  }
  if (url.pathname === '/') {
   code = await displayLocale(req.headers.cookie)
   if (code !== 'th') return redirect(302, '/v4/' + code + '/' + url.search, {Vary:'Cookie','Cache-Control':'private, no-store'})
   url.pathname = '/v4/th/'
  }
  if (url.pathname==='/robots.txt') return send(200,'User-agent: *\nDisallow: /\n','text/plain; charset=utf-8')
  const sitemap = /^\/sitemaps\/([a-z-]+)(?:\.([1-9]\d*))?\.xml$/.exec(url.pathname)
  if (url.pathname === '/sitemap.xml' || sitemap) {
   const { sitemaps } = await readPublic('search-inventory')
   const names = []
   const size = 5000
   for (const [locale, paths] of Object.entries(sitemaps)) {
    for (let i = 0; i < Math.ceil(paths.length / size); i++) {
     names.push(`/sitemaps/${locale}${i ? '.' + (i + 1) : ''}.xml`)
    }
   }
   const xml = (root, row, entries) => `<?xml version="1.0" encoding="UTF-8"?><${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(p => `<${row}><loc>${escape(siteOrigin + p)}</loc></${row}>`).join('')}</${root}>`
   if (!sitemap) return send(200,xml('sitemapindex','sitemap',names),'application/xml; charset=utf-8')
   if (!names.includes(url.pathname)) return send(404,'Sitemap not found','text/plain; charset=utf-8')
   const offset = (Number(sitemap[2] || 1) - 1) * size
   return send(200,xml('urlset','url',sitemaps[sitemap[1]].slice(offset, offset + size).map(encodePath)),'application/xml; charset=utf-8')
  }
  const parts=url.pathname.replace(/^\/v4\/?/,'').split('/').filter(Boolean)
  if (url.pathname !== '/v4' && !url.pathname.startsWith('/v4/')) return send(404,'Not found')
  const explicit = locales.find(item => item.code === parts[0]?.toLowerCase())
  if (!explicit) {
   if (parts.length && !rootRoutes.has(parts[0]) && !Object.hasOwn(privateRoutes, parts[0]) &&
       !businessMeta(parts.join('/')) && !['support','policies'].includes(parts.join('/'))) return send(404,documentHtml({title:'404 · SocialOne',html:'<main><h1>404</h1><a href="/v4/th/">SocialOne</a></main>'}))
   code = await displayLocale(req.headers.cookie)
   return redirect(302,`/v4/${code}/`+parts.join('/')+url.search,{Vary:'Cookie','Cache-Control':'private, no-store'})
  }
  code = explicit.code
  if (parts.shift() !== code) {
   return redirect(308,`/v4/${code}/`+parts.join('/')+url.search)
  }
  const decoded = parts.map(decodeURIComponent)
  if (decoded.some(part => part.includes('/') || part.includes('\\'))) throw new URIError('Invalid path segment')
  const path=decoded.join('/'),kind=parts[0]||''
  if (kind === 'preview' && /^preview(?:\/[a-z0-9-]+){0,2}$/.test(path)) {
   return send(200,documentHtml({code,title: (code === 'th' ? 'ทดลองหน้าตาเว็บไซต์' : 'Design preview') + ' · SocialOne'}))
  }
  if (kind === 'pages') {
   const canonicalPath = `/v4/${code}/` + encodePath(path)
   const canonical = siteOrigin + canonicalPath
   const context = {}
   if (path === 'pages') {
    const result = await readStudioPublic('items', { kind: 'page', locale: code })
    const pages = Array.isArray(result.items) ? result.items : []
    const data = { page: 'published-pages', locale: code, fixtures: false, catalog: { games: [], services: [] },
     shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [], published_items: pages }
    const html = await render('/' + code + '/pages' + url.search, data, context)
    const title = (docs.get(code).pages || docs.get(code).faq) + ' · SocialOne'
    const description = docs.get(code).subtitle
    return send(200,documentHtml({code,html,modules:context.modules,data,title,description,canonical}))
   }
   if (!/^pages\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)) return send(404,documentHtml({code,title:'404 · SocialOne'}))
   const slug = path.slice('pages/'.length)
   const result = await readStudioPublic(encodeURIComponent(slug), { locale: code })
   const item = result.item
   if (!item || item.slug !== slug) return send(404,documentHtml({code,title:'404 · SocialOne'}))
   const data = { page: 'published-page', locale: code, fixtures: false, catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [], published_item: item }
   const html = await render('/' + code + '/' + canonicalPath.slice(`/v4/${code}/`.length) + url.search, data, context)
   const title = item.title + ' · SocialOne'
   const description = item.summary || item.body
   const image = chooseImage({ image: item.image_url, image_alt: item.image_alt, name: item.title }, canonical)
   return send(200,documentHtml({code,html,modules:context.modules,data,title,description,canonical,image}))
  }
  if (path === 'support') return send(200,documentHtml({code,title:'คำร้องของฉัน · SocialOne'}))
  const business = businessMeta(path)
  if (business || path === 'policies') {
   const canonicalPath = `/v4/${code}/` + encodePath(path)
   if (url.pathname !== canonicalPath) {
    return redirect(308,canonicalPath+url.search)
   }
   const data = business ? await readPublic('render-snapshot', { locale: code, path }).catch(() => undefined) : undefined
   const context = {}
   const html = await render('/'+code+'/'+path+url.search,data,context)
   const businessId = ({about:'about',contact:'contact','policies/terms':'terms','policies/privacy':'privacy',
    'policies/cookies':'cookies','policies/refunds':'refunds','policies/warranty':'warranty',
    'policies/payments':'payments','policies/game-code-delivery':'gameCodeDelivery'})[path]
   const copy = businessDocs.get(code)?.page?.[businessId] || businessDocs.get('th')?.page?.[businessId]
   const title = data?.translation?.seo_title || (data?.translation?.title || copy?.title || business?.title || docs.get(code).faq)+' · SocialOne'
   const description = data?.translation?.seo_description || data?.translation?.description || copy?.description || business?.description || docs.get(code).subtitle
   return send(200,documentHtml({code,html,modules:context.modules,data,title,description,canonical:siteOrigin+canonicalPath}))
  }
  if (['about','contact','policies'].includes(kind)) return send(404,documentHtml({code,title:'404 · SocialOne',html:'<main><h1>404</h1><a href="/v4/th/">SocialOne</a></main>'}))
  if (Object.hasOwn(privatePathRoutes, path) || (Object.hasOwn(privateRoutes,kind) && parts.length===1) ||
      (kind==='history' && parts.length===3 && /^(social|game|shop)$/.test(parts[1]) && /^\d+$/.test(parts[2]))) {
   const key = privatePathRoutes[path] || privateRoutes[kind]
   return send(200,documentHtml({code,title:(docs.get(code)[key] || ui.get(code)[key] || ui.get('th')[key])+' · SocialOne'}))
  }
  const sourceReferences = url.searchParams.getAll('source_ref')
  const sourceReference = sourceReferences.length === 1 && sourceReferences[0] === '1' && /^(games|news|shop)\/[^/]+$/.test(path)
  const shopSku = exactShopSku(url.searchParams, path)
  const [data, storefrontSearch] = await Promise.all([
   readPublic('render-snapshot', { locale: code, path, ...(sourceReference ? { source_ref: '1' } : {}), ...(shopSku ? { shop_sku: shopSku } : {}) }),
   path ? undefined : readStorefrontSearch(code, url.searchParams),
  ])
  if (data.page === 'offers' && (path !== 'offers/gear' && path !== 'offers/membership' ||
      data.affiliate_market !== (path === 'offers/gear' ? 'gear' : 'membership'))) {
   return send(404,documentHtml({code,title:(docs.get(code).notFound || ui.get(code).notFound)+' · SocialOne'}))
  }
  if (data.redirect) return redirect(data.redirect.status,encodeURI(data.redirect.target_path))
  const encodedPath=encodePath(data.canonical_path || '')
  if (url.pathname !== `/v4/${code}/` + encodedPath) {
   if (sourceReference && data.canonical_path !== path) url.searchParams.delete('source_ref')
   return redirect(308,`/v4/${code}/`+encodedPath+url.search)
  }
  const common=docs.get(code)
  const affiliateNames = visibleAffiliateNames(data)
  const label=labelOf(data,common)
  const title=data.translation?.seo_title||(data.page==='home'?common.headline1+' · SocialOne':label.endsWith('SocialOne') ? label : label+' · SocialOne')
  const description=data.translation?.seo_description||(data.page === 'offers' ? affiliateDocs.get(code).intro
   : data.page==='game-accounts' ? common.gameAccountContactOnlyNotice
   : data.detail?.description||data.detail?.summary||data.summary||label+' · '+common.subtitle)
  const searchAllowed = data.page === 'game-accounts' ? false
   : data.page !== 'offers' || (!data.fixtures && affiliateNames.length > 0 &&
     data.search_published === true && data.seo_policy?.include_in_sitemap === true)
  const canonical=searchAllowed ? siteOrigin+`/v4/${code}/`+encodedPath+(sourceReference ? '?source_ref=1' : '') : undefined
  const alternates=url.search || !searchAllowed ? [] : data.alternates.map(x=>({lang:x.lang,url:siteOrigin+`/v4/${x.code}/`+encodePath(x.path)}))
  const thai=alternates.find(x=>x.lang==='th')
  if(thai) alternates.push({lang:'x-default',url:thai.url})
  if (storefrontSearch) data.storefront_search = storefrontSearch
  const context = {}
  const html=await render('/'+code+'/'+encodedPath+url.search,data,context)
  const image=data.fixtures ? undefined : chooseImage(data.detail,canonical)
  const graph=canonical && !url.search && data.search_published && data.seo_policy.emit_schema
   ? schema(data,canonical,title,description,image,affiliateNames) : undefined
  return send(200,documentHtml({html,modules:context.modules,data,code,title,description,canonical,alternates,image,graph}))
 } catch(error) {
  const status=error.status===404||error instanceof URIError?404:503
  const label=docs.get(code)[status===404?'notFound':'loadError']
  return send(status,documentHtml({code,title:label+' · SocialOne',html:`<main><h1>${status}</h1><p>${escape(label)}</p></main>`}))
 }
})
server.listen(port,process.env.SOCIALONE_SSR_BIND || '127.0.0.1')
