import type { Game, GameOrder } from '../http/api'

type SavedOrder = GameOrder & { reference: string }
function storageKey() {
  let qa = false
  try { qa = sessionStorage.getItem('socialone-v49:qa-mode') === '1' } catch { /* Storage unavailable. */ }
  return 'socialone-local-frontend:game-orders:' + (qa ? 'qa' : 'local')
}
function read(): SavedOrder[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey()) ?? '[]')
    if (!Array.isArray(data)) return []
    return data.filter((r): r is SavedOrder => !!r && Number.isSafeInteger(r.id) &&
      typeof r.reference === 'string' && typeof r.game_name === 'string' && typeof r.package_name === 'string' &&
      typeof r.uid === 'string' && Number.isSafeInteger(r.retail) && r.retail >= 0 && typeof r.created === 'string')
  } catch { return [] }
}
export function localGameBalance() {
  return Math.max(0, 100000 - read().reduce((sum, order) => sum + order.retail, 0))
}
export function localGameOrder(games: Game[], path: string, body: object): unknown {
  const input = body as Record<string, unknown>
  const game = games.find(g => g.packages.some(p => p.id === input.package_id))
  const pack = game?.packages.find(p => p.id === input.package_id)
  if (!game || !pack || typeof input.uid !== 'string' || !input.uid.trim() || input.uid.length > 50)
    throw new Error('กรุณาระบุ UID และแพ็กเกจให้ถูกต้อง')
  if (input.coupon) throw new Error('คูปองนี้ไม่พร้อมใช้งานในข้อมูลจำลอง')
  if (path === 'game-quote') return { total: pack.retail }
  if (path !== 'game-order' || input.mode !== 'MOCK' || input.expected_total !== pack.retail ||
      typeof input.reference !== 'string' || !input.reference) throw new Error('รายการจำลองไม่ถูกต้อง')
  const orders = read()
  const existing = orders.find(order => order.reference === input.reference)
  if (existing) return { id: existing.id }
  if (localGameBalance() < pack.retail) throw new Error('เครดิตจำลองไม่เพียงพอ')
  const id = Math.max(0, ...orders.map(order => order.id)) + 1
  orders.unshift({ id, reference: input.reference, game_name: game.name, package_name: pack.name,
    uid: '••••' + input.uid.slice(-4), status: 'pending', retail: pack.retail, created: new Date().toISOString() })
  localStorage.setItem(storageKey(), JSON.stringify(orders))
  return { id }
}
export function localGameHistory(): GameOrder[] {
  return read().map(order => ({ id: order.id, game_name: order.game_name, package_name: order.package_name,
    uid: order.uid, status: order.status, retail: order.retail, created: order.created }))
}
