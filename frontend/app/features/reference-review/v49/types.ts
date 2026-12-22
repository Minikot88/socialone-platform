export type V49Market = 'games' | 'social' | 'accounts' | 'gear' | 'memberships' | 'mobile' | 'prepaid'
export type V49OrderStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type V49Payment = 'wallet' | 'qr'
export type V49Role = 'customer' | 'support' | 'admin'
export type V49ActivityStatus = 'published' | 'draft' | 'paused' | 'expired'

export type V49Result<T> = { ok: true; value: T } | { ok: false; code: string }

export type V49CatalogItem = {
  id: string
  market: V49Market
  title: string
  description: string
  priceMinor: number
  stock: number | null
  published: boolean
  category?: string
  badge?: string
  unitLabel?: string
  openIdOnly?: boolean
  meta?: Readonly<Record<string, string>>
}

export type V49CartLine = { itemId: string; quantity: number; unitPriceMinor: number; note?: string }

export type V49Order = {
  id: string
  requestId: string
  payment: V49Payment
  lines: readonly V49CartLine[]
  totalMinor: number
  status: V49OrderStatus
  receiptAvailable: boolean
  openIdOnly?: boolean
  createdAt: string
}

export type V49WalletTransaction = {
  id: string
  requestId: string
  type: 'debit' | 'credit'
  amountMinor: number
  balanceMinor: number
  note?: string
  createdAt: string
}

export type V49Attachment = {
  name: string
  type: string
  size: number
  status: 'attached'
}

export type V49Ticket = {
  id: string
  requestId: string
  subject: string
  detail: string
  status: 'open' | 'answered' | 'closed'
  attachment?: V49Attachment
  replies?: readonly { sender: 'user' | 'support'; text: string; createdAt: string }[]
  createdAt: string
}

export type V49Activity = {
  id: string
  title: string
  market: V49Market | 'all'
  gameTag?: string
  summary: string
  startDate: string
  endDate: string
  priority: number
  status: V49ActivityStatus
  imageKey: 'rov' | 'esports' | 'hero' | 'controller' | 'membership' | 'utility'
}

export type V49Notification = {
  id: string
  title: string
  category: string
  detail: string
  read: boolean
  createdAt: string
}

export type V49Coupon = {
  code: string
  title: string
  discountMinor: number
  minSpendMinor: number
  claimed: boolean
}

export type V49AuditLog = {
  id: string
  actor: string
  action: string
  target: string
  createdAt: string
}
