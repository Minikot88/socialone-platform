import type {
  V49Attachment, V49CatalogItem, V49CartLine, V49Order, V49Payment, V49Result,
  V49Role, V49Ticket, V49WalletTransaction,
} from './types'

type Seed = { walletBalanceMinor?: number; now?: () => string }
type RawAttachment = { name: string; type: string; size: number }

const catalogFixture: readonly V49CatalogItem[] = [
  { id: 'game-pack-100', market: 'games', title: 'แพ็ก 100 เครดิต', description: 'ตัวอย่างแพ็กเติมเกม', priceMinor: 4_900, stock: null, published: true },
  { id: 'social-content-plan', market: 'social', title: 'วางแผนคอนเทนต์', description: 'บริการตัวอย่างที่ไม่สร้าง engagement ปลอม', priceMinor: 19_900, stock: null, published: true },
  { id: 'membership-standard', market: 'memberships', title: 'สมาชิก Standard 30 วัน', description: 'สิทธิ์ตัวอย่าง ไม่ใช่บัญชีจริง', priceMinor: 9_900, stock: 20, published: true },
  { id: 'mobile-100', market: 'mobile', title: 'เติมเงินมือถือ 100 บาท', description: 'รายการจำลอง', priceMinor: 10_000, stock: null, published: true },
  { id: 'prepaid-300', market: 'prepaid', title: 'บัตรเติมเงิน 300 บาท', description: 'รหัสตัวอย่างใช้ไม่ได้จริง', priceMinor: 30_000, stock: 10, published: true },
]

function cloneLine(line: V49CartLine): V49CartLine { return { ...line } }
function cloneOrder(order: V49Order): V49Order { return { ...order, lines: order.lines.map(cloneLine) } }
function safeBasename(name: string) { return name.replaceAll('\\', '/').split('/').at(-1)?.trim() || 'attachment' }

export function createV49MockRepositories(seed: Seed = {}) {
  const initialBalance = seed.walletBalanceMinor ?? 100_000
  const now = seed.now ?? (() => '2026-12-21T00:00:00.000Z')
  let balance = initialBalance
  let cartLines: V49CartLine[] = []
  let orders: V49Order[] = []
  let transactions: V49WalletTransaction[] = []
  let tickets: V49Ticket[] = []
  const checkoutReplays = new Map<string, V49Result<V49Order>>()
  const ticketReplays = new Map<string, V49Result<V49Ticket>>()

  const catalog = {
    list: () => catalogFixture.map(item => ({ ...item })),
    find: (id: string) => {
      const item = catalogFixture.find(entry => entry.id === id)
      return item ? { ...item } : undefined
    },
  }

  const wallet = {
    balanceMinor: () => balance,
    transactions: () => transactions.map(item => ({ ...item })),
    credit(amountMinor: number, requestId: string): V49Result<V49WalletTransaction> {
      if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return { ok: false, code: 'invalid_amount' }
      const replay = transactions.find(item => item.requestId === requestId)
      if (replay) return { ok: true, value: { ...replay } }
      balance += amountMinor
      const entry = { id: `WT-V49-${transactions.length + 1}`, requestId, type: 'credit' as const, amountMinor, balanceMinor: balance, createdAt: now() }
      transactions.push(entry)
      return { ok: true, value: { ...entry } }
    },
    debit(amountMinor: number, requestId: string): V49Result<V49WalletTransaction> {
      if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return { ok: false, code: 'invalid_amount' }
      const replay = transactions.find(item => item.requestId === requestId)
      if (replay) return { ok: true, value: { ...replay } }
      if (balance < amountMinor) return { ok: false, code: 'insufficient_balance' }
      balance -= amountMinor
      const entry = { id: `WT-V49-${transactions.length + 1}`, requestId, type: 'debit' as const, amountMinor, balanceMinor: balance, createdAt: now() }
      transactions.push(entry)
      return { ok: true, value: { ...entry } }
    },
  }

  const orderRepository = {
    cart: () => cartLines.map(cloneLine),
    list: () => orders.map(cloneOrder),
    addToCart(itemId: string, quantity: number): V49Result<V49CartLine> {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return { ok: false, code: 'invalid_quantity' }
      const item = catalogFixture.find(entry => entry.id === itemId && entry.published)
      if (!item) return { ok: false, code: 'not_found' }
      if (item.stock !== null && item.stock < quantity) return { ok: false, code: 'out_of_stock' }
      const line = cartLines.find(entry => entry.itemId === itemId)
      if (line) line.quantity = Math.min(99, line.quantity + quantity)
      else cartLines.push({ itemId, quantity, unitPriceMinor: item.priceMinor })
      const saved = cartLines.find(entry => entry.itemId === itemId)!
      return { ok: true, value: cloneLine(saved) }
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
        const debit = wallet.debit(totalMinor, `checkout:${requestId}`)
        if (!debit.ok) return debit
      }
      const order: V49Order = {
        id: `SO-V49-${String(orders.length + 1).padStart(4, '0')}`,
        requestId, payment: input.payment, lines: cartLines.map(cloneLine), totalMinor,
        status: 'pending', receiptAvailable: false, createdAt: now(),
      }
      orders.push(order)
      cartLines = []
      const result: V49Result<V49Order> = { ok: true, value: cloneOrder(order) }
      checkoutReplays.set(requestId, result)
      return result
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
        requestId, subject: input.subject.trim(), detail: input.detail.trim(), status: 'open', attachment, createdAt: now(),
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

  function reset() {
    balance = initialBalance
    cartLines = []
    orders = []
    transactions = []
    tickets = []
    checkoutReplays.clear()
    ticketReplays.clear()
  }

  return { catalog, wallet, orders: orderRepository, support, reset }
}
