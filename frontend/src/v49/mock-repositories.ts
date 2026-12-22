import type {
  V49Activity, V49ActivityStatus, V49Attachment, V49AuditLog, V49CartLine, V49CatalogItem,
  V49Coupon, V49Market, V49Notification, V49Order, V49OrderStatus, V49Payment,
  V49Result, V49Role, V49Ticket, V49WalletTransaction,
} from './types'
import { isMockSnapshot, type MockAdminRow, type MockSnapshot } from './mock-persistence'

type Seed = { walletBalanceMinor?: number; now?: () => string }
type RawAttachment = { name: string; type: string; size: number }

const catalogFixture: readonly V49CatalogItem[] = [
  { id: 'game-pack-100', market: 'games', title: 'แพ็ก 100 เครดิต (RoV)', description: 'ตัวอย่างแพ็กเติมเกม RoV คูปองเข้าไว', priceMinor: 4_900, stock: null, published: true, category: 'RoV', unitLabel: '100 คูปอง', openIdOnly: true, meta: { game: 'RoV', mode: 'OpenID' } },
  { id: 'game-pack-350', market: 'games', title: 'แพ็ก 350 เครดิต (VALORANT)', description: 'ตัวอย่างแพ็ก VP สำหรับ VALORANT', priceMinor: 14_900, stock: null, published: true, category: 'VALORANT', unitLabel: '350 VP', openIdOnly: false, meta: { game: 'VALORANT', mode: 'Riot ID' } },
  { id: 'game-pack-600', market: 'games', title: 'แพ็ก 600 เครดิต (Free Fire)', description: 'ตัวอย่างแพ็กเพชร Free Fire', priceMinor: 19_900, stock: null, published: true, category: 'Free Fire', unitLabel: '600 Diamonds', openIdOnly: false, meta: { game: 'Free Fire', mode: 'UID' } },
  { id: 'social-content-plan', market: 'social', title: 'วางแผนคอนเทนต์', description: 'บริการตัวอย่างที่ไม่สร้าง engagement ปลอม', priceMinor: 19_900, stock: null, published: true, category: 'Content', unitLabel: '1,000 หน่วย', meta: { platform: 'YouTube / TikTok', eta: '24 ชม.' } },
  { id: 'social-channel-audit', market: 'social', title: 'ตรวจความพร้อมช่องทางโซเชียล', description: 'ตรวจโปรไฟล์และการตั้งค่าสาธารณะอย่างถูกต้องตามกฎแพลตฟอร์ม', priceMinor: 34_900, stock: null, published: true, category: 'Audit', unitLabel: '1 ช่องทาง', meta: { platform: 'Facebook / IG', eta: '12 ชม.' } },
  { id: 'account-rov-01', market: 'accounts', title: 'ไอดี RoV แรงก์ Conqueror (ตัวอย่าง)', description: 'ฮีโร่ 92 ตัว · สกิน 48 ชุด · ผูกอีเมลทดสอบ', priceMinor: 145_000, stock: 1, published: true, category: 'RoV', meta: { server: 'TH', level: '30', rank: 'Conqueror', delivery: 'โอนสิทธิ์อีเมลตัวอย่าง' } },
  { id: 'account-genshin-02', market: 'accounts', title: 'ไอดี Genshin Impact AR 58 (ตัวอย่าง)', description: 'ตัวละคร 5★ 14 ตัว · อาวุธประจำตัว 5 ชิ้น', priceMinor: 210_000, stock: 1, published: true, category: 'Genshin Impact', meta: { server: 'Asia', level: 'AR 58', rank: 'Spiral 12', delivery: 'นัดส่งมอบผ่านกลาง' } },
  { id: 'gear-kbd-75', market: 'gear', title: 'คีย์บอร์ด Mechanical 75% (ตัวอย่าง)', description: 'Linear Switch · Hot-swap · USB-C', priceMinor: 229_000, stock: 15, published: true, category: 'คีย์บอร์ด', meta: { switch: 'Linear', connection: 'USB-C / 2.4GHz', warranty: '2 ปี (ตัวอย่าง)', partner: 'Partner Mall' } },
  { id: 'gear-mouse-59g', market: 'gear', title: 'เมาส์เกมมิ่งไร้สาย 59 กรัม (ตัวอย่าง)', description: 'เซ็นเซอร์ 26,000 DPI · แบต 70 ชม.', priceMinor: 179_000, stock: 8, published: true, category: 'เมาส์', meta: { weight: '59g', connection: '2.4GHz / BT', warranty: '2 ปี (ตัวอย่าง)', partner: 'ProGear Store' } },
  { id: 'membership-standard', market: 'memberships', title: 'สมาชิก Standard 30 วัน', description: 'สิทธิ์ตัวอย่าง ไม่ใช่บัญชีจริง', priceMinor: 9_900, stock: 20, published: true, category: 'Streaming', meta: { duration: '30 วัน', devices: '2 จอ', quality: 'Full HD' } },
  { id: 'membership-pro-ai', market: 'memberships', title: 'สมาชิก Creative & AI Pro 30 วัน', description: 'แพ็กเกจทำงานตัวอย่าง ไม่ใช่บัญชีจริง', priceMinor: 39_900, stock: 12, published: true, category: 'AI & Creative', meta: { duration: '30 วัน', devices: '3 อุปกรณ์', quality: 'Pro Tier' } },
  { id: 'mobile-100', market: 'mobile', title: 'เติมเงินมือถือ 100 บาท', description: 'รายการจำลอง AIS / TRUE / DTAC', priceMinor: 10_000, stock: null, published: true, category: 'AIS / TRUE / DTAC', meta: { network: 'ทุกเครือข่าย' } },
  { id: 'mobile-300', market: 'mobile', title: 'เติมเงินมือถือ 300 บาท + เน็ตเสริมตัวอย่าง', description: 'รายการจำลองพร้อมโบนัสตัวอย่าง', priceMinor: 30_000, stock: null, published: true, category: 'AIS / TRUE / DTAC', meta: { network: 'ทุกเครือข่าย' } },
  { id: 'prepaid-300', market: 'prepaid', title: 'บัตรเติมเงิน 300 บาท', description: 'รหัสตัวอย่างใช้ไม่ได้จริง', priceMinor: 30_000, stock: 10, published: true, category: 'Game & Wallet Card', meta: { brand: 'SocialOne Demo Card' } },
  { id: 'prepaid-500', market: 'prepaid', title: 'บัตรเติมเงิน 500 บาท', description: 'รหัสตัวอย่างใช้ไม่ได้จริง', priceMinor: 50_000, stock: 5, published: true, category: 'Game & Wallet Card', meta: { brand: 'Global Demo Card' } },
]

const activitiesFixture: readonly V49Activity[] = [
  { id: 'ACT-01', title: 'เทศกาลสกิน RoV ฤดูกาลใหม่ (ตัวอย่าง)', market: 'games', gameTag: 'RoV', summary: 'โปรโมชันจำลองและกิจกรรมสกินประจำเดือน ไม่มีมูลค่าการค้าจริง', startDate: '2026-12-01', endDate: '2026-12-31', priority: 1, status: 'published', imageKey: 'rov' },
  { id: 'ACT-02', title: 'ทัวร์นาเมนต์ Esports ประจำสัปดาห์', market: 'all', summary: 'ติดตามตารางแข่งขันและกิจกรรมพิเศษในแพลตฟอร์มตัวอย่าง', startDate: '2026-12-10', endDate: '2026-12-28', priority: 2, status: 'published', imageKey: 'esports' },
  { id: 'ACT-03', title: 'ดีลบัตรเติมเงินและเติมมือถือส่งท้ายปี', market: 'prepaid', summary: 'รวมแพ็กเกจบัตรเติมเงินและเติมมือถือตัวอย่างในหน้าเดียว', startDate: '2026-12-15', endDate: '2027-01-05', priority: 3, status: 'published', imageKey: 'utility' },
  { id: 'ACT-04', title: 'แคมเปญอุปกรณ์เกมมิ่งไร้สาย', market: 'gear', summary: 'เปรียบเทียบสเปกและลิงก์พันธมิตรตัวอย่าง', startDate: '2026-12-05', endDate: '2026-12-30', priority: 4, status: 'draft', imageKey: 'controller' },
]

const notificationsFixture: readonly V49Notification[] = [
  { id: 'NTF-01', title: 'ยินดีต้อนรับสู่ SocialOne V49 Preview', category: 'ระบบ', detail: 'ข้อมูลทั้งหมดในหน้านี้เป็นข้อมูลจำลองเพื่อการตรวจสอบ Frontend', read: false, createdAt: '2026-12-21T09:00:00Z' },
  { id: 'NTF-02', title: 'คูปองต้อนรับ V49DEMO พร้อมใช้งาน', category: 'สิทธิประโยชน์', detail: 'ทดลองใช้ส่วนลด ฿20 เมื่อยอดสั่งซื้อตั้งแต่ ฿100', read: false, createdAt: '2026-12-21T10:00:00Z' },
]

const couponsFixture: readonly V49Coupon[] = [
  { code: 'V49DEMO', title: 'ส่วนลดทดสอบ ฿20', discountMinor: 2_000, minSpendMinor: 10_000, claimed: true },
  { code: 'GAME50', title: 'ส่วนลดเติมเกมตัวอย่าง ฿50', discountMinor: 5_000, minSpendMinor: 30_000, claimed: false },
]

function cloneLine(line: V49CartLine): V49CartLine { return { ...line } }
function cloneOrder(order: V49Order): V49Order { return { ...order, lines: order.lines.map(cloneLine) } }
function cloneItem(item: V49CatalogItem): V49CatalogItem { return { ...item, meta: item.meta ? { ...item.meta } : undefined } }
function safeBasename(name: string) { return name.replaceAll('\\', '/').split('/').at(-1)?.trim() || 'attachment' }

function nextId(prefix: string, ids: readonly string[], start = 1, width = 0) {
  let number = start
  while (ids.includes(prefix + String(number).padStart(width, '0'))) number++
  return prefix + String(number).padStart(width, '0')
}

export function createV49MockRepositories(seed: Seed = {}) {
  const initialBalance = seed.walletBalanceMinor ?? 100_000
  const now = seed.now ?? (() => '2026-12-21T00:00:00.000Z')
  let balance = initialBalance
  let catalogItems: V49CatalogItem[] = catalogFixture.map(cloneItem)
  let activitiesList: V49Activity[] = activitiesFixture.map(item => ({ ...item }))
  let notificationsList: V49Notification[] = notificationsFixture.map(item => ({ ...item }))
  let couponsList: V49Coupon[] = couponsFixture.map(item => ({ ...item }))
  let cartLines: V49CartLine[] = []
  let orders: V49Order[] = []
  let transactions: V49WalletTransaction[] = []
  let tickets: V49Ticket[] = []
  let favorites: string[] = ['game-pack-100', 'gear-kbd-75']
  let followedActivities: string[] = []
  let recentIds: string[] = ['game-pack-350', 'membership-standard']
  let loyaltyPoints = 240
  let checkedInToday = false
  let displayName = 'SocialOne Member'
  let authState: { signedIn: boolean; email: string; role: V49Role; twoFactorVerified: boolean } = {
    signedIn: true,
    email: 'sample@example.test',
    role: 'customer',
    twoFactorVerified: true,
  }
  let auditLogs: V49AuditLog[] = [
    { id: 'AUD-001', actor: 'admin@example.test', action: 'INIT_SEED', target: 'catalog-v49', createdAt: now() },
  ]
  const checkoutReplays = new Map<string, V49Result<V49Order>>()
  const ticketReplays = new Map<string, V49Result<V49Ticket>>()

  function recordAudit(action: string, target: string, actor = 'admin@example.test') {
    auditLogs.unshift({ id: `AUD-${String(auditLogs.length + 1).padStart(3, '0')}`, actor, action, target, createdAt: now() })
  }

  const catalog = {
    list: (market?: V49Market) => catalogItems.filter(item => !market || item.market === market).map(cloneItem),
    listPublished: (market?: V49Market) => catalogItems.filter(item => item.published && (!market || item.market === market)).map(cloneItem),
    find: (id: string) => {
      const item = catalogItems.find(entry => entry.id === id)
      return item ? cloneItem(item) : undefined
    },
    create(input: { market: V49Market; title: string; description?: string; priceMinor: number; stock?: number | null; published?: boolean }): V49Result<V49CatalogItem> {
      const title = input.title.trim()
      if (!title || !Number.isInteger(input.priceMinor) || input.priceMinor < 0) return { ok: false, code: 'invalid_item' }
      const item: V49CatalogItem = {
        id: nextId(`${input.market}-custom-`, catalogItems.map(item => item.id), catalogItems.length + 1),
        market: input.market,
        title,
        description: input.description?.trim() || 'รายการตัวอย่างที่สร้างจาก Admin Mock',
        priceMinor: input.priceMinor,
        stock: input.stock ?? null,
        published: input.published ?? false,
      }
      catalogItems.unshift(item)
      recordAudit('CREATE_ITEM', item.id)
      return { ok: true, value: cloneItem(item) }
    },
    update(id: string, patch: Partial<Pick<V49CatalogItem, 'title' | 'description' | 'priceMinor' | 'stock' | 'published'>>): V49Result<V49CatalogItem> {
      const item = catalogItems.find(entry => entry.id === id)
      if (!item) return { ok: false, code: 'not_found' }
      if (patch.title !== undefined && patch.title.trim()) item.title = patch.title.trim()
      if (patch.description !== undefined) item.description = patch.description.trim()
      if (patch.priceMinor !== undefined && Number.isInteger(patch.priceMinor) && patch.priceMinor >= 0) item.priceMinor = patch.priceMinor
      if (patch.stock !== undefined) item.stock = patch.stock
      if (patch.published !== undefined) item.published = patch.published
      recordAudit('UPDATE_ITEM', item.id)
      return { ok: true, value: cloneItem(item) }
    },
    togglePublish(id: string): V49Result<V49CatalogItem> {
      const item = catalogItems.find(entry => entry.id === id)
      if (!item) return { ok: false, code: 'not_found' }
      item.published = !item.published
      recordAudit(item.published ? 'PUBLISH_ITEM' : 'PAUSE_ITEM', item.id)
      return { ok: true, value: cloneItem(item) }
    },
    remove(id: string): V49Result<boolean> {
      const idx = catalogItems.findIndex(entry => entry.id === id)
      if (idx === -1) return { ok: false, code: 'not_found' }
      catalogItems.splice(idx, 1)
      recordAudit('DELETE_ITEM', id)
      return { ok: true, value: true }
    },
  }

  const wallet = {
    balanceMinor: () => balance,
    transactions: () => transactions.map(item => ({ ...item })),
    credit(amountMinor: number, requestId: string, note?: string): V49Result<V49WalletTransaction> {
      if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return { ok: false, code: 'invalid_amount' }
      const replay = transactions.find(item => item.requestId === requestId)
      if (replay) return { ok: true, value: { ...replay } }
      balance += amountMinor
      const entry = { id: `WT-V49-${transactions.length + 1}`, requestId, type: 'credit' as const, amountMinor, balanceMinor: balance, note, createdAt: now() }
      transactions.push(entry)
      return { ok: true, value: { ...entry } }
    },
    debit(amountMinor: number, requestId: string, note?: string): V49Result<V49WalletTransaction> {
      if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return { ok: false, code: 'invalid_amount' }
      const replay = transactions.find(item => item.requestId === requestId)
      if (replay) return { ok: true, value: { ...replay } }
      if (balance < amountMinor) return { ok: false, code: 'insufficient_balance' }
      balance -= amountMinor
      const entry = { id: `WT-V49-${transactions.length + 1}`, requestId, type: 'debit' as const, amountMinor, balanceMinor: balance, note, createdAt: now() }
      transactions.push(entry)
      return { ok: true, value: { ...entry } }
    },
  }

  const orderRepository = {
    cart: () => cartLines.map(cloneLine),
    list: () => orders.map(cloneOrder),
    addToCart(itemId: string, quantity: number, note?: string): V49Result<V49CartLine> {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return { ok: false, code: 'invalid_quantity' }
      const item = catalogItems.find(entry => entry.id === itemId && entry.published)
      if (!item) return { ok: false, code: 'not_found' }
      if (item.stock !== null && item.stock < quantity) return { ok: false, code: 'out_of_stock' }
      const line = cartLines.find(entry => entry.itemId === itemId)
      if (line) {
        line.quantity = Math.min(99, line.quantity + quantity)
        if (note) line.note = note
      } else {
        cartLines.push({ itemId, quantity, unitPriceMinor: item.priceMinor, note })
      }
      const saved = cartLines.find(entry => entry.itemId === itemId)!
      return { ok: true, value: cloneLine(saved) }
    },
    removeCartItem(itemId: string) {
      cartLines = cartLines.filter(line => line.itemId !== itemId)
    },
    clearCart() { cartLines = [] },
    checkout(input: { requestId: string; payment: V49Payment }): V49Result<V49Order> {
      const requestId = input.requestId.trim()
      if (!requestId) return { ok: false, code: 'invalid_request' }
      const replay = checkoutReplays.get(requestId)
      if (replay) return replay.ok ? { ok: true, value: cloneOrder(replay.value) } : replay
      if (!cartLines.length) return { ok: false, code: 'empty_cart' }
      const totalMinor = cartLines.reduce((sum, line) => sum + line.unitPriceMinor * line.quantity, 0)
      if (input.payment === 'wallet') {
        const debit = wallet.debit(totalMinor, `checkout:${requestId}`, 'ชำระคำสั่งซื้อจำลอง')
        if (!debit.ok) return debit
      }
      const hasOpenId = cartLines.some(line => catalogItems.find(item => item.id === line.itemId)?.openIdOnly)
      const order: V49Order = {
        id: `SO-V49-${String(orders.length + 1).padStart(4, '0')}`,
        requestId, payment: input.payment, lines: cartLines.map(cloneLine), totalMinor,
        status: 'pending', receiptAvailable: false, openIdOnly: hasOpenId, createdAt: now(),
      }
      orders.push(order)
      cartLines = []
      const result: V49Result<V49Order> = { ok: true, value: cloneOrder(order) }
      checkoutReplays.set(requestId, result)
      return result
    },
    advanceStatus(orderId: string, status: V49OrderStatus): V49Result<V49Order> {
      const order = orders.find(entry => entry.id === orderId)
      if (!order) return { ok: false, code: 'not_found' }
      order.status = status
      order.receiptAvailable = status === 'completed'
      recordAudit(`ORDER_STATUS_${status.toUpperCase()}`, order.id)
      return { ok: true, value: cloneOrder(order) }
    },
    requestRefund(orderId: string): V49Result<V49Order> {
      const order = orders.find(entry => entry.id === orderId)
      if (!order) return { ok: false, code: 'not_found' }
      if (order.openIdOnly) return { ok: false, code: 'openid_no_refund' }
      if (order.status === 'failed') return { ok: false, code: 'already_refunded_or_failed' }
      order.status = 'failed'
      order.receiptAvailable = false
      wallet.credit(order.totalMinor, `refund:${order.id}`, `คืนเครดิตจำลอง ${order.id}`)
      recordAudit('REFUND_ORDER', order.id)
      return { ok: true, value: cloneOrder(order) }
    },
  }

  const support = {
    list: () => tickets.map(ticket => ({ ...ticket, attachment: ticket.attachment ? { ...ticket.attachment } : undefined })),
    createTicket(input: { requestId: string; subject: string; detail: string; attachment?: RawAttachment }): V49Result<V49Ticket> {
      const requestId = input.requestId.trim()
      if (!requestId || !input.subject.trim() || !input.detail.trim()) return { ok: false, code: 'required' }
      const replay = ticketReplays.get(requestId)
      if (replay) return replay.ok ? { ok: true, value: { ...replay.value, attachment: replay.value.attachment && { ...replay.value.attachment } } } : replay
      let attachment: V49Attachment | undefined
      if (input.attachment) {
        if (input.attachment.size > 1_048_576) return { ok: false, code: 'file_too_large' }
        if (!['image/png', 'image/jpeg', 'application/pdf', 'text/plain'].includes(input.attachment.type)) return { ok: false, code: 'file_type' }
        attachment = { name: safeBasename(input.attachment.name), type: input.attachment.type, size: input.attachment.size, status: 'attached' }
      }
      const ticket: V49Ticket = {
        id: `SUP-V49-${String(tickets.length + 1).padStart(3, '0')}`,
        requestId, subject: input.subject.trim(), detail: input.detail.trim(), status: 'open', attachment,
        replies: [{ sender: 'user', text: input.detail.trim(), createdAt: now() }], createdAt: now(),
      }
      tickets.push(ticket)
      const result: V49Result<V49Ticket> = { ok: true, value: { ...ticket, attachment: attachment && { ...attachment } } }
      ticketReplays.set(requestId, result)
      return result
    },
    openAttachment(ticketId: string, role: V49Role): V49Result<V49Attachment> {
      const ticket = tickets.find(item => item.id === ticketId)
      if (!ticket?.attachment) return { ok: false, code: 'not_found' }
      if (role !== 'support' && role !== 'admin') return { ok: false, code: 'denied' }
      return { ok: true, value: { ...ticket.attachment } }
    },
  }

  const activities = {
    list: () => [...activitiesList].sort((a, b) => a.priority - b.priority).map(item => ({ ...item })),
    followed: () => [...followedActivities],
    toggleFollow(id: string) {
      if (!activitiesList.some(item => item.id === id && item.status === 'published')) return false
      followedActivities = followedActivities.includes(id) ? followedActivities.filter(item => item !== id) : [...followedActivities, id]
      return followedActivities.includes(id)
    },
    update(id: string, patch: Partial<Pick<V49Activity, 'title' | 'summary' | 'market' | 'startDate' | 'endDate' | 'imageKey'>>): V49Result<V49Activity> {
      const item = activitiesList.find(entry => entry.id === id)
      if (!item) return { ok: false, code: 'not_found' }
      if (patch.title !== undefined && !patch.title.trim()) return { ok: false, code: 'required' }
      if (patch.startDate && patch.endDate && patch.startDate > patch.endDate) return { ok: false, code: 'invalid_dates' }
      Object.assign(item, patch, patch.title === undefined ? {} : { title: patch.title.trim() })
      recordAudit('UPDATE_ACTIVITY', id)
      return { ok: true, value: { ...item } }
    },
    create(input: { title: string; market: V49Market | 'all'; summary: string; startDate: string; endDate: string; imageKey?: V49Activity['imageKey'] }): V49Result<V49Activity> {
      if (!input.title.trim()) return { ok: false, code: 'required' }
      const item: V49Activity = {
        id: nextId('ACT-', activitiesList.map(item => item.id), 1, 2),
        title: input.title.trim(),
        market: input.market,
        summary: input.summary.trim() || 'กิจกรรมตัวอย่าง',
        startDate: input.startDate || '2026-12-21',
        endDate: input.endDate || '2026-12-31',
        priority: activitiesList.length + 1,
        status: 'draft',
        imageKey: input.imageKey ?? 'hero',
      }
      activitiesList.push(item)
      recordAudit('CREATE_ACTIVITY', item.id)
      return { ok: true, value: { ...item } }
    },
    setStatus(id: string, status: V49ActivityStatus): V49Result<V49Activity> {
      const item = activitiesList.find(entry => entry.id === id)
      if (!item) return { ok: false, code: 'not_found' }
      item.status = status
      recordAudit(`ACTIVITY_${status.toUpperCase()}`, id)
      return { ok: true, value: { ...item } }
    },
    remove(id: string): V49Result<boolean> {
      const idx = activitiesList.findIndex(entry => entry.id === id)
      if (idx === -1) return { ok: false, code: 'not_found' }
      activitiesList.splice(idx, 1)
      recordAudit('DELETE_ACTIVITY', id)
      return { ok: true, value: true }
    },
  }

  const customer = {
    profile: () => ({ displayName }),
    updateProfile(name: string) {
      const value = name.trim()
      if (!value || value.length > 80) return false
      displayName = value
      return true
    },
    auth: () => ({ ...authState }),
    login(email: string, role: V49Role = 'customer') {
      authState = { signedIn: true, email: email.trim() || 'sample@example.test', role, twoFactorVerified: true }
      return { ...authState }
    },
    logout() { authState.signedIn = false; return { ...authState } },
    favorites: () => [...favorites],
    toggleFavorite(itemId: string) {
      favorites = favorites.includes(itemId) ? favorites.filter(id => id !== itemId) : [...favorites, itemId]
      return [...favorites]
    },
    recent: () => [...recentIds],
    notifications: () => notificationsList.map(item => ({ ...item })),
    markNotificationRead(id: string) {
      const n = notificationsList.find(item => item.id === id)
      if (n) n.read = true
    },
    coupons: () => couponsList.map(item => ({ ...item })),
    claimCoupon(code: string) {
      const c = couponsList.find(item => item.code === code)
      if (c) c.claimed = true
    },
    loyalty: () => ({ points: loyaltyPoints, tier: loyaltyPoints >= 500 ? 'Gold (ตัวอย่าง)' : 'Silver (ตัวอย่าง)', checkedInToday }),
    checkIn() {
      if (checkedInToday) return { ok: false as const, code: 'already_checked_in' }
      checkedInToday = true
      loyaltyPoints += 25
      return { ok: true as const, points: loyaltyPoints }
    },
  }

  const admin = {
    auditLogs: () => auditLogs.map(item => ({ ...item })),
    clearAuditLogs() { auditLogs = [] },
  }

  function snapshot(adminRows: Record<number, MockAdminRow[]> = {}): MockSnapshot {
    // UID, phone, email, attachment names, auth state and free-form notes stay in memory.
    const publicLine = (line: V49CartLine): V49CartLine => ({ itemId: line.itemId, quantity: line.quantity, unitPriceMinor: line.unitPriceMinor })
    return {
      version: 1, balance, catalog: catalogItems.map(cloneItem), activities: activitiesList.map(a => ({ ...a })),
      cart: cartLines.map(publicLine), orders: orders.map(o => ({ ...o, requestId: `restored:${o.id}`, lines: o.lines.map(publicLine) })),
      transactions: transactions.map(t => ({ id: t.id, requestId: `restored:${t.id}`, type: t.type, amountMinor: t.amountMinor, balanceMinor: t.balanceMinor, createdAt: t.createdAt })),
      favorites: [...favorites], notifications: notificationsList.map(n => ({ ...n })), coupons: couponsList.map(c => ({ ...c })),
      points: loyaltyPoints, checkedIn: checkedInToday, displayName, followedActivities: [...followedActivities],
      adminRows: Object.fromEntries(Object.entries(adminRows).map(([id, rows]) => [id, rows.map(r => ({ ...r }))])),
    }
  }

  function restore(raw: unknown): Record<number, MockAdminRow[]> | undefined {
    if (!isMockSnapshot(raw)) return
    const s = structuredClone(raw)
    balance = s.balance; catalogItems = s.catalog; activitiesList = s.activities; cartLines = s.cart
    orders = s.orders; transactions = s.transactions; favorites = s.favorites; notificationsList = s.notifications
    couponsList = s.coupons; loyaltyPoints = s.points; checkedInToday = s.checkedIn; displayName = s.displayName
    followedActivities = s.followedActivities ?? []
    checkoutReplays.clear(); ticketReplays.clear()
    return s.adminRows
  }

  function reset() {
    balance = initialBalance
    catalogItems = catalogFixture.map(cloneItem)
    activitiesList = activitiesFixture.map(item => ({ ...item }))
    notificationsList = notificationsFixture.map(item => ({ ...item }))
    couponsList = couponsFixture.map(item => ({ ...item }))
    cartLines = []
    orders = []
    transactions = []
    tickets = []
    favorites = ['game-pack-100', 'gear-kbd-75']
    followedActivities = []
    recentIds = ['game-pack-350', 'membership-standard']
    loyaltyPoints = 240
    checkedInToday = false
    displayName = 'SocialOne Member'
    authState = { signedIn: true, email: 'sample@example.test', role: 'customer', twoFactorVerified: true }
    auditLogs = [{ id: 'AUD-001', actor: 'admin@example.test', action: 'INIT_SEED', target: 'catalog-v49', createdAt: now() }]
    checkoutReplays.clear()
    ticketReplays.clear()
  }

  return { catalog, wallet, orders: orderRepository, support, activities, customer, admin, snapshot, restore, reset }
}
