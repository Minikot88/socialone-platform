import { localGameBalance, localGameHistory } from './local-game-orders'
type Preferences = Record<'game_updates' | 'restock' | 'new_products' | 'price_changes' | 'promotions' | 'game_reminders' | 'support' | 'security', boolean>
type CustomerState = { name: string; locale: string; configured: boolean; preferences: Preferences; wishlist: number[]; follows: string[]; read: boolean; checkinDay?: string; checkinDays?: number }
const defaults: Preferences = { game_updates: true, restock: false, new_products: false, price_changes: false,
  promotions: false, game_reminders: false, support: true, security: true }
function key() {
  let qa = false
  try { qa = sessionStorage.getItem('socialone-v49:qa-mode') === '1' } catch { /* Storage unavailable. */ }
  return 'socialone-local-frontend:customer:' + (qa ? 'qa' : 'local')
}
export function readLocalCustomer(): CustomerState {
  const initial: CustomerState = { name: 'Local Customer', locale: 'th', configured: false,
    preferences: { ...defaults }, wishlist: [], follows: [], read: false }
  try {
    const raw = JSON.parse(localStorage.getItem(key()) ?? '{}') as Partial<CustomerState>
    if (typeof raw.name === 'string' && raw.name.trim()) initial.name = raw.name.slice(0, 100)
    if (typeof raw.locale === 'string' && /^[a-z-]{2,10}$/.test(raw.locale)) initial.locale = raw.locale
    initial.configured = raw.configured === true
    initial.read = raw.read === true
    if (typeof raw.checkinDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.checkinDay)) initial.checkinDay = raw.checkinDay
    if (Number.isSafeInteger(raw.checkinDays) && (raw.checkinDays ?? 0) >= 0) initial.checkinDays = raw.checkinDays
    for (const name of Object.keys(defaults) as (keyof Preferences)[])
      if (typeof raw.preferences?.[name] === 'boolean') initial.preferences[name] = raw.preferences[name]
    if (Array.isArray(raw.wishlist)) initial.wishlist = raw.wishlist.filter(id => Number.isSafeInteger(id) && id > 0)
    if (Array.isArray(raw.follows)) initial.follows = raw.follows.filter(s => typeof s === 'string' && s.length < 100)
  } catch { /* Invalid or unavailable storage starts a new local session. */ }
  return initial
}
export function localCustomerResponse(path: string, body?: object): unknown {
  const state = readLocalCustomer()
  const input = (body ?? {}) as Record<string, unknown>
  const save = () => { localStorage.setItem(key(), JSON.stringify(state)) }
  if (path === 'profile' && body) {
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 100) throw new Error('Invalid name')
    state.name = input.name.trim(); save(); return { ok: true }
  }
  if (path === 'market/preferences') {
    if (body) {
      for (const name of Object.keys(defaults) as (keyof Preferences)[])
        if (typeof input[name] === 'boolean') state.preferences[name] = input[name]
      save()
    }
    return state.preferences
  }
  if (path === 'market/account/locale') {
    if (body) {
      if (typeof input.locale !== 'string' || !/^[a-z-]{2,10}$/.test(input.locale)) throw new Error('Invalid locale')
      state.locale = input.locale; state.configured = true; save()
    }
    return { locale: state.locale, configured: state.configured }
  }
  if (path === 'market/follows') {
    if (body) {
      if (typeof input.game !== 'string' || input.game.length > 99 || typeof input.enabled !== 'boolean') throw new Error('Invalid follow')
      const name = input.game.toLowerCase()
      state.follows = state.follows.filter(game => game !== name)
      if (input.enabled) state.follows.push(name)
      save()
    }
    return { games: state.follows }
  }
  const wish = /^shop\/products\/(\d+)\/wishlist$/.exec(path)
  if (wish && body) {
    const id = Number(wish[1])
    if (typeof input.enabled !== 'boolean') throw new Error('Invalid wishlist action')
    state.wishlist = state.wishlist.filter(item => item !== id)
    if (input.enabled) state.wishlist.push(id)
    save(); return { ok: true }
  }
  if (path === 'market/notifications/read' && body) {
    if (input.event_id === undefined || input.event_id === 1) { state.read = true; save() }
    return { ok: true }
  }
  if (path === 'market/notifications/unread') return { unread: state.read ? 0 : 1 }
  if (path === 'market/notifications') return { unread: state.read ? 0 : 1, next_before: null,
    items: [{ reference: 'local:1', event_id: 1, title: 'ยินดีต้อนรับสู่ SocialOne', kind: 'system',
      published_at: '2026-12-01T00:00:00Z', read_at: state.read ? '2026-12-01T00:00:00Z' : null }] }
  if (path === 'customer/dashboard') {
    const orders = localGameHistory()
    return { metrics: { balance: localGameBalance(), orders: orders.length, spent: orders.reduce((sum, order) => sum + order.retail, 0) } }
  }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  if (path === 'checkin' && body) {
    if (state.checkinDay !== today) { state.checkinDay = today; state.checkinDays = (state.checkinDays ?? 0) + 1; save() }
    return { ok: true }
  }
  if (path === 'market/account/benefits') return {
    membership: { id: 'standard', label: 'Standard', discount: 0 },
    checkin_days: state.checkinDays ?? 0, checked_in_today: state.checkinDay === today,
    referrals: 0, referral_code: 'LOCAL-MEMBER', activity_points: (state.checkinDays ?? 0) * 10,
    points_policy: 'คะแนนตัวอย่างสำหรับทดสอบ ไม่มีมูลค่าเงินจริง', coupons: [],
  }
  if (path === 'shop/wishlist') return { ids: state.wishlist, products: [] }
  if (path === 'shop/orders' || path === 'orders') return { orders: [] }
  return undefined
}
