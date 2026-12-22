import type { Game } from './api'
import type { PublicData } from '../public-data'
import type { Article, Product } from './market'
import rov from '../assets/v49/socialone-market-games.webp'
import controller from '../assets/preview-atlas/keyboard.jpg'
import type { Identity } from './api'
import { localGameBalance, localGameHistory, localGameOrder } from './local-game-orders'
import { localCustomerResponse, readLocalCustomer } from './local-customer'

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
    csrf: '', permissions: role === 'admin' ? ['catalog', 'publish'] : [],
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
]
const products: Product[] = [{ id: 1, sku: 'DEMO-KEYBOARD', name: 'Mechanical Gaming Keyboard',
  game: '', category: 'license', platform: 'PC', description: 'สินค้าแสดงตัวอย่างสำหรับตรวจหน้าร้าน',
  region: 'TH', warranty: 'ตัวอย่าง', price: 229000, stock: 10, featured: true, is_sample: true, image: controller }]
const articles: Article[] = [{ slug: 'demo-events', title: 'กิจกรรมเกมประจำเดือน', summary: 'ตัวอย่างปฏิทินกิจกรรม',
  body: 'ติดตามกิจกรรมและข่าวสารเกมได้ที่นี่', category: 'event', game: 'RoV', region: 'TH', source_url: null,
  verified: false, starts_at: '2026-12-01T00:00:00Z', ends_at: '2027-12-31T23:59:00Z', publish_at: '2026-12-01T00:00:00Z', is_sample: true, image: rov }]

export function localCatalogResponse(route: string, options?: { body: object }): unknown {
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
  if (localRole() === 'customer') {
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
  if (path === 'shop/products') return shop
  if (path === 'market/articles') return { articles }
  if (path === 'studio/public/items') return { items: [] }
  if (path === 'market/render-snapshot') {
    const page = url.searchParams.get('path') ?? ''
    const game = /^games\/(\d+)$/.exec(page)
    const detail = game ? games.find(item => item.id === Number(game[1])) : undefined
    return { locale: url.searchParams.get('locale') ?? 'th', page, fixtures: true, catalog, shop, articles,
      faq: [], locales: [], ...(detail ? { detail: { ...detail } } : {}) } satisfies PublicData
  }
  return undefined
}
