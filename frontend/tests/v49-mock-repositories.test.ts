import { beforeEach, describe, expect, it } from 'vitest'
import { createV49MockRepositories } from '../app/features/reference-review/v49/mock-repositories'

describe('V49 frontend-only mock repositories', () => {
  let repos: ReturnType<typeof createV49MockRepositories>

  beforeEach(() => { repos = createV49MockRepositories({ walletBalanceMinor: 50_000 }) })

  it('debits a wallet atomically and replays the same checkout without a second charge', () => {
    expect(repos.orders.addToCart('game-pack-100', 1).ok).toBe(true)

    const first = repos.orders.checkout({ requestId: 'checkout-001', payment: 'wallet' })
    const replay = repos.orders.checkout({ requestId: 'checkout-001', payment: 'wallet' })

    expect(first.ok).toBe(true)
    expect(replay).toEqual(first)
    expect(repos.wallet.balanceMinor()).toBe(45_100)
    expect(repos.orders.list()).toHaveLength(1)
    expect(repos.wallet.transactions()).toHaveLength(1)
  })

  it('keeps the cart and wallet unchanged when the balance is insufficient', () => {
    repos = createV49MockRepositories({ walletBalanceMinor: 1_000 })
    repos.orders.addToCart('game-pack-100', 1)

    const result = repos.orders.checkout({ requestId: 'checkout-low', payment: 'wallet' })

    expect(result).toEqual({ ok: false, code: 'insufficient_balance' })
    expect(repos.wallet.balanceMinor()).toBe(1_000)
    expect(repos.orders.cart()).toHaveLength(1)
    expect(repos.orders.list()).toHaveLength(0)
  })

  it('rejects malformed cart quantities and unknown products', () => {
    expect(repos.orders.addToCart('game-pack-100', 0)).toEqual({ ok: false, code: 'invalid_quantity' })
    expect(repos.orders.addToCart('missing-item', 1)).toEqual({ ok: false, code: 'not_found' })
    expect(repos.orders.cart()).toEqual([])
  })

  it('preserves safe attachment metadata and enforces preview permission', () => {
    const created = repos.support.createTicket({
      requestId: 'ticket-001',
      subject: 'ตรวจสอบรายการตัวอย่าง',
      detail: 'รายละเอียดสำหรับทดสอบ Frontend เท่านั้น',
      attachment: { name: 'C:\\fakepath\\หลักฐาน ทดสอบ.png', type: 'image/png', size: 512_000 },
    })

    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected a ticket')
    expect(created.value.attachment).toEqual({ name: 'หลักฐาน ทดสอบ.png', type: 'image/png', size: 512_000, status: 'attached' })
    expect(repos.support.openAttachment(created.value.id, 'customer')).toEqual({ ok: false, code: 'denied' })
    expect(repos.support.openAttachment(created.value.id, 'support')).toEqual({ ok: true, value: created.value.attachment })
  })

  it('rejects oversized or unsupported support files without creating a ticket', () => {
    const oversized = repos.support.createTicket({
      requestId: 'ticket-large', subject: 'ไฟล์ใหญ่', detail: 'รายละเอียด',
      attachment: { name: 'large.png', type: 'image/png', size: 1_048_577 },
    })
    const executable = repos.support.createTicket({
      requestId: 'ticket-exe', subject: 'ไฟล์ผิดชนิด', detail: 'รายละเอียด',
      attachment: { name: 'unsafe.exe', type: 'application/octet-stream', size: 100 },
    })

    expect(oversized).toEqual({ ok: false, code: 'file_too_large' })
    expect(executable).toEqual({ ok: false, code: 'file_type' })
    expect(repos.support.list()).toEqual([])
  })

  it('resets every mutable collection to the deterministic fixture', () => {
    repos.orders.addToCart('game-pack-100', 2)
    repos.orders.checkout({ requestId: 'checkout-reset', payment: 'wallet' })
    repos.support.createTicket({ requestId: 'ticket-reset', subject: 'Reset', detail: 'Reset fixture' })

    repos.reset()

    expect(repos.wallet.balanceMinor()).toBe(50_000)
    expect(repos.wallet.transactions()).toEqual([])
    expect(repos.orders.cart()).toEqual([])
    expect(repos.orders.list()).toEqual([])
    expect(repos.support.list()).toEqual([])
  })
})
