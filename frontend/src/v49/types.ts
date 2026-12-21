export type V49Market = 'games' | 'social' | 'accounts' | 'gear' | 'memberships' | 'mobile' | 'prepaid'
export type V49OrderStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type V49Payment = 'wallet' | 'qr'
export type V49Role = 'customer' | 'support' | 'admin'

export type V49Result<T> = { ok: true; value: T } | { ok: false; code: string }

export type V49CatalogItem = {
  id: string
  market: V49Market
  title: string
  description: string
  priceMinor: number
  stock: number | null
  published: boolean
}

export type V49CartLine = { itemId: string; quantity: number; unitPriceMinor: number }

export type V49Order = {
  id: string
  requestId: string
  payment: V49Payment
  lines: readonly V49CartLine[]
  totalMinor: number
  status: V49OrderStatus
  receiptAvailable: boolean
  createdAt: string
}

export type V49WalletTransaction = {
  id: string
  requestId: string
  type: 'debit' | 'credit'
  amountMinor: number
  balanceMinor: number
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
  createdAt: string
}
