import type { V49Activity, V49CartLine, V49CatalogItem, V49Coupon, V49Notification, V49Order, V49WalletTransaction } from './types'

export type MockAdminRow = { id: string; name: string; status: 'ร่าง' | 'เผยแพร่'; updated: string; catalogId?: string; activityId?: string; market?: V49CatalogItem['market']; priceMinor?: number; fields?: Record<string, string> }
export type MockSnapshot = {
  version: 1; balance: number; catalog: V49CatalogItem[]; activities: V49Activity[]; cart: V49CartLine[]
  orders: V49Order[]; transactions: V49WalletTransaction[]; favorites: string[]; notifications: V49Notification[]
  coupons: V49Coupon[]; points: number; checkedIn: boolean; displayName: string; followedActivities?: string[]; adminRows: Record<number, MockAdminRow[]>
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const str = (v: unknown) => typeof v === 'string' && v.length <= 5000
const integer = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0
const bool = (v: unknown) => typeof v === 'boolean'
const one = (v: unknown, options: readonly string[]) => typeof v === 'string' && options.includes(v)
const markets = ['games', 'social', 'accounts', 'gear', 'memberships', 'mobile', 'prepaid']
const list = (v: unknown, check: (item: Record<string, unknown>) => boolean) =>
  Array.isArray(v) && v.length <= 2000 && v.every(item => record(item) && check(item))
const line = (r: Record<string, unknown>) => str(r.itemId) && integer(r.quantity) && Number(r.quantity) > 0 && Number(r.quantity) <= 99 && integer(r.unitPriceMinor)

// Validate untrusted browser storage before restoring any of it.
export function isMockSnapshot(v: unknown): v is MockSnapshot {
  if (!record(v) || v.version !== 1 || !integer(v.balance) || !integer(v.points) || !bool(v.checkedIn) || !str(v.displayName)) return false
  return list(v.catalog, r => str(r.id) && one(r.market, markets) && str(r.title) && str(r.description) && integer(r.priceMinor) && (r.stock === null || integer(r.stock)) && bool(r.published) &&
    (r.category === undefined || str(r.category)) && (r.unitLabel === undefined || str(r.unitLabel)) && (r.openIdOnly === undefined || bool(r.openIdOnly)) && (r.badge === undefined || str(r.badge)) &&
    (r.meta === undefined || (record(r.meta) && Object.values(r.meta).every(str)))) &&
    list(v.activities, r => str(r.id) && str(r.title) && one(r.market, [...markets, 'all']) && str(r.summary) && str(r.startDate) && str(r.endDate) && integer(r.priority) && one(r.status, ['published','draft','paused','expired']) && one(r.imageKey, ['rov','esports','hero','controller','membership','utility']) && (r.gameTag === undefined || str(r.gameTag))) &&
    list(v.cart, line) && list(v.orders, r => str(r.id) && str(r.requestId) && one(r.payment, ['wallet','qr']) && Array.isArray(r.lines) && r.lines.length <= 2000 && r.lines.every(l => record(l) && line(l)) && integer(r.totalMinor) && one(r.status, ['pending','processing','completed','failed']) && bool(r.receiptAvailable) && str(r.createdAt) && (r.openIdOnly === undefined || bool(r.openIdOnly))) &&
    list(v.transactions, r => str(r.id) && str(r.requestId) && one(r.type, ['credit','debit']) && integer(r.amountMinor) && integer(r.balanceMinor) && str(r.createdAt)) &&
    Array.isArray(v.favorites) && v.favorites.length <= 2000 && v.favorites.every(str) &&
    list(v.notifications, r => str(r.id) && str(r.title) && str(r.category) && str(r.detail) && bool(r.read) && str(r.createdAt)) &&
    list(v.coupons, r => str(r.code) && str(r.title) && integer(r.discountMinor) && integer(r.minSpendMinor) && bool(r.claimed)) &&
    (v.followedActivities === undefined || (Array.isArray(v.followedActivities) && v.followedActivities.length <= 2000 && v.followedActivities.every(str))) &&
    record(v.adminRows) && Object.entries(v.adminRows).every(([id, rows]) => /^\d{1,3}$/.test(id) && list(rows, r => str(r.id) && str(r.name) && one(r.status, ['ร่าง','เผยแพร่']) && str(r.updated) && (r.catalogId === undefined || str(r.catalogId)) && (r.activityId === undefined || str(r.activityId)) && (r.market === undefined || one(r.market, markets)) && (r.priceMinor === undefined || integer(r.priceMinor)) && (r.fields === undefined || (record(r.fields) && Object.values(r.fields).every(str)))))
}

export function mockStorageKey(): string | undefined {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return
  try {
    const qa = new URLSearchParams(window.location.search).get('qa')
    if (qa === '1' || qa === '0') window.sessionStorage.setItem('socialone-v49:qa-mode', qa)
    return window.sessionStorage.getItem('socialone-v49:qa-mode') === '1' ? 'socialone-v49:qa:v1' : 'socialone-v49:local:v1'
  } catch { return }
}
