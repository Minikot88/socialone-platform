import { buildStorefrontSearchResults, filterStorefrontSearchResults, type StorefrontSearchKind } from '../../features/catalog/services/storefront-search'
import { localeCode } from '../../i18n'
import { localAdminResponse } from './local-admin'
import { localGameAccountAdmin } from './local-game-account-admin'
import { localAffiliatePublicResponse, localAffiliateResponse } from './local-affiliate'
import type { Game } from '../http/api'
import type { PublicData } from '../../public-data'
import type { Article, Product } from '../../services/market'
import rov from '../../assets/v49/socialone-market-games.webp'
import controller from '../../assets/preview-atlas/keyboard.jpg'
import mouse from '../../assets/preview-atlas/mouse.jpg'
import headphones from '../../assets/preview-atlas/headphones.jpg'
import membership from '../../assets/preview-atlas/membership-plus.jpg'
import eventArt from '../../assets/v49/activity-esports-arena.webp'
import skinArt from '../../assets/v49/activity-rov-skin.webp'
import type { Identity } from '../http/api'
import { localGameBalance, localGameHistory, localGameOrder } from './local-game-orders'
import { localCustomerResponse, readLocalCustomer } from './local-customer'
import { localCanonicalWorkflowResponse } from './local-canonical-workflows'

export type LocalRole = 'guest' | 'customer' | 'admin'
const roleKey = 'socialone-local-frontend:role'
export function localRole(): LocalRole {
  if (typeof window === 'undefined') return 'guest'
  try {
    const role = sessionStorage.getItem(roleKey)
    return role === 'customer' || role === 'admin' ? role : 'guest'
  } catch { return 'guest' }
}
export function setLocalRole(role: LocalRole) {
  try { sessionStorage.setItem(roleKey, role) } catch { /* Storage may be unavailable. */ }
}
function localIdentity(): Identity {
  const role = localRole()
  return { demo_enabled: true, user: role === 'guest' ? null : {
    id: role === 'admin' ? 2 : 1, name: role === 'admin' ? 'Local Admin' : readLocalCustomer().name,
    email: role + '@example.test', role, membership: 'standard', balance: role === 'customer' ? localGameBalance() : 0,
    csrf: 'local-fixture', permissions: role === 'admin' ? ['catalog', 'publish', 'users', 'orders', 'finance', 'support', 'provider', 'reports', 'roles', 'backup'] : [],
  } }
}

// Local fixtures for the normal application when running without a backend.
// This adapter is enabled only by the explicit local build flag.
const games: Game[] = [
  { id: 1, name: 'RoV', description: 'เลือกแพ็กเกจคูปองสำหรับ RoV', source: 'mock', category: 'MOBA',
    image: rov, packages: [{ id: 101, name: '100 คูปอง', retail: 4900 }, { id: 102, name: '500 คูปอง', retail: 22900 }] },
  { id: 2, name: 'VALORANT', description: 'เลือกแพ็กเกจ VP สำหรับ VALORANT', source: 'mock', category: 'FPS',
    packages: [{ id: 201, name: '350 VP', retail: 14900 }, { id: 202, name: '1000 VP', retail: 39900 }] },
  { id: 3, name: 'Free Fire', description: 'เลือกแพ็กเกจ Diamonds สำหรับ Free Fire', source: 'mock', category: 'Battle Royale',
    packages: [{ id: 301, name: '600 Diamonds', retail: 19900 }] },
  { id: 4, name: 'Genshin Impact', description: 'แพ็กเกจตัวอย่าง Local QA สำหรับ Genshin Impact', source: 'mock', category: 'RPG',
    packages: [{ id: 401, name: '60 Genesis Crystals · QA', retail: 29900 }] },
  { id: 5, name: 'Magic Chess: Go Go', description: 'แพ็กเกจตัวอย่าง Local QA สำหรับ Magic Chess: Go Go', source: 'mock', category: 'Strategy',
    packages: [{ id: 501, name: '100 Diamonds · QA', retail: 4900 }] },
  { id: 6, name: 'Blood Strike', description: 'แพ็กเกจตัวอย่าง Local QA สำหรับ Blood Strike', source: 'mock', category: 'FPS',
    packages: [{ id: 601, name: '100 Gold · QA', retail: 4900 }] },
  { id: 7, name: 'PUBG Mobile', description: 'แพ็กเกจ Local QA สำหรับ PUBG Mobile', source: 'mock', category: 'Battle Royale',
    packages: [{ id: 701, name: '60 UC · QA', retail: 3609 }] },
  { id: 8, name: 'Mobile Legends: Bang Bang', description: 'แพ็กเกจ Local QA สำหรับ Mobile Legends: Bang Bang', source: 'mock', category: 'MOBA',
    packages: [{ id: 801, name: '100 Diamonds · QA', retail: 3335 }] },
  { id: 9, name: 'Dragon Raja', description: 'แพ็กเกจ Local QA สำหรับ Dragon Raja', source: 'mock', category: 'RPG',
    packages: [{ id: 901, name: '100 Diamonds · QA', retail: 2899 }] },
  { id: 10, name: 'EOS RED', description: 'แพ็กเกจ Local QA สำหรับ EOS RED', source: 'mock', category: 'RPG',
    packages: [{ id: 1001, name: '100 Diamonds · QA', retail: 5326 }] },
  { id: 11, name: 'Honkai: Star Rail', description: 'แพ็กเกจ Local QA สำหรับ Honkai: Star Rail', source: 'mock', category: 'RPG',
    packages: [{ id: 1101, name: '60 Oneiric Shards · QA', retail: 3900 }] },
  { id: 12, name: 'Call of Duty Mobile', description: 'แพ็กเกจ Local QA สำหรับ Call of Duty Mobile', source: 'mock', category: 'FPS',
    packages: [{ id: 1201, name: '80 CP · QA', retail: 3500 }] },
]
const products: Product[] = [
  { id: 1, sku: 'DEMO-KEYBOARD', name: 'Mechanical Gaming Keyboard', game: '', category: 'license', platform: 'PC',
    description: 'อุปกรณ์เกมมิ่งตัวอย่างสำหรับตรวจหน้าร้าน', region: 'TH', warranty: 'ตัวอย่าง', price: 229000, stock: 10, featured: true, is_sample: true, image: controller },
  { id: 2, sku: 'DEMO-MOUSE', name: 'Wireless Gaming Mouse', game: '', category: 'license', platform: 'PC',
    description: 'เมาส์เกมมิ่งตัวอย่าง · ข้อมูล Local QA', region: 'TH', warranty: 'ตัวอย่าง', price: 149000, stock: 8, featured: true, is_sample: true, image: mouse },
  { id: 3, sku: 'DEMO-HEADSET', name: 'Gaming Headset', game: '', category: 'license', platform: 'PC',
    description: 'ชุดหูฟังเกมมิ่งตัวอย่าง · ข้อมูล Local QA', region: 'TH', warranty: 'ตัวอย่าง', price: 189000, stock: 6, featured: true, is_sample: true, image: headphones },
  { id: 4, sku: 'DEMO-MEMBERSHIP', name: 'Digital Membership Plus', game: '', category: 'license', platform: 'Digital',
    description: 'แพ็กเกจสมาชิกดิจิทัลตัวอย่าง · ข้อมูล Local QA', region: 'TH', warranty: 'ตัวอย่าง', price: 99000, stock: 20, featured: true, is_sample: true, image: membership },
]
const articles: Article[] = [{ slug: 'sample-friends-game-night', title: 'กิจกรรมเกมประจำเดือน', summary: 'ตัวอย่างปฏิทินกิจกรรม',
  body: 'ติดตามกิจกรรมและข่าวสารเกมได้ที่นี่', category: 'event', game: 'RoV', region: 'TH', source_url: null,
  verified: false, starts_at: '2026-12-01T00:00:00Z', ends_at: '2027-12-31T23:59:00Z', publish_at: '2026-12-01T00:00:00Z', is_sample: true, image: eventArt },
  { slug: 'sample-campfire-tales', title: 'Esports Community Night', summary: 'กำหนดการกิจกรรมตัวอย่างสำหรับ Local QA',
    body: 'ตัวอย่างเนื้อหากิจกรรม ไม่มีการยืนยันว่าเป็นกิจกรรมจริง', category: 'event', game: 'VALORANT', region: 'TH', source_url: null,
    verified: false, starts_at: '2026-12-01T00:00:00Z', ends_at: '2027-12-31T23:59:00Z', publish_at: '2026-12-01T00:00:00Z', is_sample: true, image: eventArt },
  { slug: 'sample-skin-comet-pilot', title: 'Comet Pilot', summary: 'ตัวอย่างรายละเอียดสกิน', body: 'ชุดนักบินธีมดาวหาง',
    category: 'skin', game: 'RoV', region: 'TH', source_url: null, verified: false, starts_at: '2026-12-01T00:00:00Z',
    ends_at: '2027-12-31T23:59:00Z', publish_at: '2026-12-01T00:00:00Z', is_sample: true, image: skinArt },
  { slug: 'sample-skin-cloud-trail', title: 'Skyline Operative', summary: 'ตัวอย่างรายการสกินสำหรับตรวจการ์ด', body: 'เนื้อหาตัวอย่าง Local QA',
    category: 'skin', game: 'VALORANT', region: 'TH', source_url: null, verified: false, starts_at: '2026-12-01T00:00:00Z',
    ends_at: '2027-12-31T23:59:00Z', publish_at: '2026-12-01T00:00:00Z', is_sample: true, image: eventArt },
  { slug: 'sample-strategy-after-a-patch', title: 'ข่าวอัปเดตแพตช์', summary: 'รายละเอียดและข้อมูลตัวอย่าง',
    body: 'ติดตามรายละเอียดแพตช์เกมและข้อมูลตัวอย่างใน Local QA', category: 'news', game: 'RoV', region: 'TH', source_url: null,
    verified: false, starts_at: null, ends_at: null, publish_at: '2026-12-03T00:00:00Z', is_sample: true, is_featured: true, image: skinArt },
  { slug: 'sample-reviewing-a-close-match', title: 'แนะนำเกมใหม่', summary: 'รายละเอียดและข้อมูลตัวอย่าง',
    body: 'ข้อมูลแนะนำเกมสำหรับตรวจสอบหน้า Marketplace ใน Local QA', category: 'news', game: 'Free Fire', region: 'TH', source_url: null,
    verified: false, starts_at: null, ends_at: null, publish_at: '2026-12-02T00:00:00Z', is_sample: true, is_featured: true, image: eventArt },
  { slug: 'sample-monthly-game-activity', title: 'กิจกรรมประจำเดือน', summary: 'รายละเอียดและข้อมูลตัวอย่าง',
    body: 'ปฏิทินกิจกรรมเกมตัวอย่างสำหรับ Local QA', category: 'news', game: 'VALORANT', region: 'TH', source_url: null,
    verified: false, starts_at: null, ends_at: null, publish_at: '2026-12-01T00:00:00Z', is_sample: true, is_featured: true, image: eventArt }]

export function localCatalogResponse(route: string, options?: { body: object }): unknown {
  const canonicalWorkflow = localCanonicalWorkflowResponse(route, options?.body)
  if (canonicalWorkflow !== undefined) return canonicalWorkflow
  const url = new URL(route, 'http://local.invalid/')
  const path = url.pathname.slice(1)
  const catalog = {
    games: games.map(game => ({ id: game.id, name: game.name, source: game.source, category: game.category,
      price: game.packages[0]?.retail ?? null, image: game.image, popular: true })),
    services: [{ id: 'demo-content', service_id: 'demo-content', name: 'วางแผนคอนเทนต์',
      category: 'Content', platform: 'YouTube', description: 'บริการวางแผนคอนเทนต์ตัวอย่าง',
      price: 19900, rate_unit: 1000, minimum: 1000, maximum: 10000, available: false, source: '24social',
      pricing_verified: false, purchasable: false }],
  } satisfies PublicData['catalog']
  const shop = { products, recommended: products }
  const publicAffiliate = localAffiliatePublicResponse(route)
  if (publicAffiliate !== undefined && !options) return publicAffiliate
  if (localRole() === 'admin') {
    if (path === 'admin-center/provider-operations' && !options) return {
      providers: [{ id: '24term', name: '24Term' }, { id: '24social', name: '24Social' }],
      sync: { '24term': [], '24social': [] }, errors: [], price_changes: [], mode: 'LOCAL_FIXTURE', live_calls: false,
    }
    const listings = localGameAccountAdmin(route, options?.body)
    if (listings !== undefined) return listings
    const affiliate = localAffiliateResponse(route, options?.body)
    if (affiliate !== undefined) return affiliate
    const response = localAdminResponse(route, options?.body)
    if (response !== undefined) return response
  }
  if (localRole() === 'customer') {
    const orderDetail = path === 'game-order-detail' && !options ? url.searchParams.get('id') : null
    if (orderDetail?.startsWith('qa-')) {
      const state = orderDetail.slice(3)
      if (!['processing', 'success', 'failed'].includes(state)) throw new Error('Order not found')
      return { order: { id: orderDetail, status: state, game_name: 'RoV', package_name: '100 คูปอง', uid: 'QA-••••', retail: 4900,
        created: '2026-12-22T00:00:00.000Z', error: state === 'failed' ? { code: 'QA_MOCK_FAILURE', message: 'Local QA failure state.', retryable: false, outcome_known: true } : null }, events: [] }
    }
    if (orderDetail) {
      const order = localGameHistory().find(item => String(item.id) === orderDetail)
      if (!order) throw new Error('Order not found')
      return { order, events: [{ status: order.status, created: order.created }] }
    }
    if (path === 'shop/wishlist' && !options) {
      const ids = readLocalCustomer().wishlist
      return { ids, products: products.filter(product => ids.includes(product.id)) }
    }
    const response = localCustomerResponse(path, options?.body)
    if (response !== undefined) return response
  }
  if (options) {
    if (path === 'login' || path === 'register') { setLocalRole('customer'); return localIdentity() }
    if (path === 'logout') { setLocalRole('guest'); return { ok: true } }
    if ((path === 'game-quote' || path === 'game-order') && localRole() === 'customer') {
      return localGameOrder(games, path, options.body)
    }
    return undefined
  }
  if (path === 'me') return localIdentity()
  if (path === 'website') return { value: {} }
  if (path === 'market/catalog') return catalog
  if (path === 'game-store') return { games }
  if (path === 'game-history' && localRole() === 'customer') return { orders: localGameHistory() }
  if (path === 'market/notifications/unread') return { unread: 0 }
  if (path === 'customer/history/orders' && localRole() === 'customer') {
    const kind = url.searchParams.get('kind')
    const q = (url.searchParams.get('q') ?? '').toLowerCase()
    const items = (kind && kind !== 'game' ? [] : localGameHistory())
      .map(order => ({ reference: String(order.id), kind: 'game', name: order.game_name + ' · ' + order.package_name,
        status: order.status, amount: order.retail, created: order.created }))
      .filter(order => !q || order.name.toLowerCase().includes(q) || order.reference.includes(q))
      .filter(order => !url.searchParams.get('status') || url.searchParams.get('status')!.split(',').includes(order.status))
    return { items, more: false }
  }
  if (path === 'market/search') {
    const query = url.searchParams.get('q') ?? ''
    const language = localeCode(url.searchParams.get('locale'))
    const index = buildStorefrontSearchResults(catalog.games, catalog.services, shop, articles, key => key)
    const matches = filterStorefrontSearchResults(index, query, language)
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const kinds: Record<string, StorefrontSearchKind> = {
      'common.games': 'game', 'common.services': 'social', 'common.shop': 'product', 'common.news': 'news',
      'common.skins': 'skin', 'common.events': 'event', 'common.promotions': 'promotion', 'common.help': 'help',
    }
    return { items: matches.slice((page - 1) * 20, page * 20).map(item => ({
      kind: kinds[item.kind] ?? 'news', name: item.name, route: item.to,
      ref: item.gameRef ?? item.to.query?.q ?? decodeURIComponent(item.to.path.split('/').at(-1) ?? ''),
    })), page, size: 20, total: matches.length }
  }
  if (path === 'shop/products') return shop
  if (path === 'market/articles') return { articles }
  if (path === 'studio/public/items') return { items: [] }
  if (path === 'market/render-snapshot') {
    const page = url.searchParams.get('path') ?? ''
    const game = /^games\/(\d+)$/.exec(page)
    const news = /^news\/([^/]+)$/.exec(page)
    const product = /^shop\/([^/]+)$/.exec(page)
    const detail = game ? games.find(item => item.id === Number(game[1]))
      : news ? articles.find(item => item.slug === news[1] && !['event', 'skin', 'promotion'].includes(item.category))
      : product ? products.find(item => item.sku === decodeURIComponent(product[1]!)) : undefined
    return { locale: url.searchParams.get('locale') ?? 'th', page, fixtures: true, catalog, shop, articles,
      faq: [], locales: [], ...(detail ? { detail: { ...detail } } : {}) } satisfies PublicData
  }
  return undefined
}
