import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ShopCart from '../app/features/cart/components/ShopCart.vue'
import { api } from '../app/adapters/http/api'
import { makeI18n } from '../app/i18n'
import { sampleLabel } from '../app/services/sample-label'

vi.mock('../app/adapters/http/api', () => ({
  api: vi.fn(),
  displayLocale: () => 'th',
  money: (amount: number) => String(amount / 100),
}))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', balance: 5000 }, refresh: vi.fn() }) }))
const mockApi = vi.mocked(api)
const cart = { items: [{ id: 1, name: 'Synthetic product', price: 1000, quantity: 1, stock: 1 }] }
const quote = { ...cart, quote_hash: 'a'.repeat(64), subtotal: 1000, total: 900, discount: 100, coupon: '' }
const mountCart = async (props: { externalBusy?: boolean } = {}, locale: 'th' | 'en' = 'th') => mount(ShopCart, {
  props: { standalone: true, ...props }, global: { plugins: [await makeI18n(locale)], stubs: { LocaleLink: true } },
})

describe('Customer cart confirmation', () => {
  beforeEach(() => mockApi.mockReset())
  afterEach(() => vi.useRealTimers())
  it('shows loading before the first cart response and an empty state only after an empty response', async () => {
    let complete: (value: unknown) => void = () => {}
    mockApi.mockReturnValueOnce(new Promise(resolve => { complete = resolve }))
    const page = await mountCart()
    expect(page.get('[data-test="cart-load-status"]').text()).not.toBe('')
    expect(page.text()).not.toContain('ตะกร้ายังว่าง')
    complete({ items: [] }); await flushPromises()
    expect(page.text()).toContain('ตะกร้ายังว่าง')
    expect(page.find('[data-test="cart-load-status"]').exists()).toBe(false)
    page.unmount()
  })
  it('shows an initial cart error without misreporting the cart as empty', async () => {
    mockApi.mockRejectedValueOnce(new Error('Cart unavailable'))
    const page = await mountCart()
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Cart unavailable')
    expect(page.text()).not.toContain('ตะกร้ายังว่าง')
    page.unmount()
  })
  it('invalidates the reviewed quote when the coupon changes', async () => {
    mockApi.mockResolvedValueOnce(cart).mockResolvedValueOnce(quote)
    const page = await mountCart()
    await flushPromises()
    expect(page.get('[data-test="cart-count-status"]').text().trim()).toBe('')
    await page.findAll('button').find(b => b.text() === 'ตรวจราคาตะกร้า')!.trigger('click')
    await flushPromises()
    expect(page.text()).toContain('ยืนยันชำระตะกร้า')
    await page.find('input').setValue('NEWCOUPON')
    expect(page.text()).not.toContain('ยืนยันชำระตะกร้า')
    page.unmount()
  })
  it('submits only once while checkout is pending and binds the exact quote and CSRF', async () => {
    let complete: (value: unknown) => void = () => {}
    const pending = new Promise(resolve => { complete = resolve })
    mockApi.mockResolvedValueOnce(cart).mockResolvedValueOnce(quote).mockReturnValueOnce(pending)
    const page = await mountCart()
    await flushPromises()
    await page.findAll('button').find(b => b.text() === 'ตรวจราคาตะกร้า')!.trigger('click')
    await flushPromises()
    const confirm = page.findAll('button').find(b => b.text() === 'ยืนยันชำระตะกร้า')!
    await confirm.trigger('click'); await confirm.trigger('click')
    const calls = mockApi.mock.calls.filter(c => c[0] === 'shop/cart-checkout')
    expect(calls).toHaveLength(1)
    expect(calls[0]![1]).toMatchObject({ body: { expected_total: 900, quote_hash: quote.quote_hash }, csrf: 'fixture-csrf' })
    mockApi.mockResolvedValueOnce({ items: [] })
    complete({ id: 42 }); await flushPromises()
    expect(page.emitted('purchased')).toHaveLength(1)
    page.unmount()
  })
  it('keeps the cart intact and presents the server error after a rejected checkout', async () => {
    mockApi.mockResolvedValueOnce(cart).mockResolvedValueOnce(quote).mockRejectedValueOnce(new Error('ราคาเปลี่ยน'))
    const page = await mountCart()
    await flushPromises()
    await page.findAll('button').find(b => b.text() === 'ตรวจราคาตะกร้า')!.trigger('click')
    await flushPromises()
    await page.findAll('button').find(b => b.text() === 'ยืนยันชำระตะกร้า')!.trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').text()).toBe('ราคาเปลี่ยน')
    expect(page.text()).toContain('Synthetic product')
    expect(page.emitted('purchased')).toBeUndefined()
    page.unmount()
  })
  it('binds an ambiguous reservation retry to its original wallet choice and gives a changed choice a new ID', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-11T08:00:00Z'))
    let rejectFirst: (reason: Error) => void = () => {}
    const firstRequest = new Promise((_resolve, reject) => { rejectFirst = reject })
    mockApi.mockResolvedValueOnce(cart).mockResolvedValueOnce(quote).mockReturnValueOnce(firstRequest)
      .mockRejectedValueOnce(new Error('Reservation retry response lost'))
      .mockResolvedValueOnce({ expires_at: '2026-12-11T08:05:00Z' })
      .mockResolvedValueOnce({ ...cart, reservation_expires: '2026-12-11T08:05:00Z', wallet_hold: { amount: 900 } })
    const page = await mountCart({}, 'en')
    await flushPromises()
    const reviewButton = page.findAll('button').find(button => button.text() === 'Review cart price')!
    const reserveButton = () => page.findAll('button').find(button => button.text() === 'Hold stock for 5 minutes')!
    await reviewButton.trigger('click'); await flushPromises()
    const walletChoice = page.get('input[type="checkbox"]')

    await reserveButton().trigger('click')
    expect((walletChoice.element as HTMLInputElement).disabled).toBe(true)
    expect((walletChoice.element as HTMLInputElement).checked).toBe(false)
    rejectFirst(new Error('Reservation request timed out')); await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Reservation request timed out')

    await reserveButton().trigger('click'); await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Reservation retry response lost')
    await walletChoice.setValue(true)
    await reserveButton().trigger('click'); await flushPromises()
    const attempts = mockApi.mock.calls.filter(call => call[0] === 'shop/cart-reserve')
    expect(attempts).toHaveLength(3)
    const original = attempts[0]?.[1]?.body as { request_id: string; reserve_wallet: boolean }
    const unchangedRetry = attempts[1]?.[1]?.body as { request_id: string; reserve_wallet: boolean }
    const changedChoice = attempts[2]?.[1]?.body as { request_id: string; reserve_wallet: boolean }
    expect(original).toMatchObject({ request_id: expect.any(String), reserve_wallet: false })
    expect(unchangedRetry).toEqual(original)
    expect(changedChoice).toMatchObject({ request_id: expect.any(String), reserve_wallet: true })
    expect(changedChoice.request_id).not.toBe(original.request_id)
    expect(page.text()).toContain('Stock and test credit are on hold.')
    page.unmount()
  })
  it('expires the stock guarantee without a request and preserves a retryable checkout and held credit', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-11T08:00:00Z'))
    const cartWithHold = { ...cart, reservation_expires: '2026-12-11T08:00:05Z', wallet_hold: { amount: 900 } }
    mockApi.mockResolvedValueOnce(cartWithHold).mockResolvedValueOnce(quote)
      .mockRejectedValueOnce(new Error('Connection interrupted'))

    const page = await mountCart()
    await flushPromises()
    expect(page.text()).toContain('พักสต็อกถึง')
    await page.findAll('button').find(b => b.text() === 'ตรวจราคาตะกร้า')!.trigger('click')
    await flushPromises()
    const confirm = page.findAll('button').find(b => b.text() === 'ยืนยันชำระตะกร้า')!
    await confirm.trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Connection interrupted')

    await vi.advanceTimersByTimeAsync(5000)
    expect(page.text()).not.toContain('พักสต็อกถึง')
    const holdStatus = page.get('[data-test="cart-stock-hold-status"]')
    expect(holdStatus.attributes('role')).toBe('status')
    expect(holdStatus.text()).toBe('หมดเวลาพักสต็อกแล้ว จำนวนสินค้าที่พร้อมขายอาจเปลี่ยนแปลง')
    expect(page.get('[data-test="cart-held-test-credit"]').text()).toBe('ยอดเครดิตทดลองที่ระบบรายงานว่าพักไว้ครั้งล่าสุด 9')
    expect(mockApi.mock.calls.map(call => call[0])).toEqual(['shop/cart', 'shop/cart-quote', 'shop/cart-checkout'])

    mockApi.mockResolvedValueOnce({ id: 42 }).mockResolvedValueOnce({ items: [] })
    await confirm.trigger('click')
    await flushPromises()
    const attempts = mockApi.mock.calls.filter(call => call[0] === 'shop/cart-checkout')
    expect(attempts).toHaveLength(2)
    expect(attempts[1]).toEqual(attempts[0])
    expect(page.emitted('purchased')).toHaveLength(1)
    expect(page.find('[data-test="cart-stock-hold-status"]').exists()).toBe(false)
    page.unmount()
  })
  it('renews an expired wallet hold directly and keeps each request ID stable on retry', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-11T08:00:00Z'))
    const firstDeadline = '2026-12-11T08:00:05Z'
    const renewedDeadline = '2026-12-11T08:05:05Z'
    const wallet_hold = { amount: 900 }
    mockApi.mockResolvedValueOnce(cart).mockResolvedValueOnce(quote)
      .mockResolvedValueOnce({ expires_at: firstDeadline })
      .mockResolvedValueOnce({ ...cart, reservation_expires: firstDeadline, wallet_hold })
      .mockRejectedValueOnce(new Error('Payment response interrupted'))
      .mockRejectedValueOnce(new Error('Reservation response interrupted'))
      .mockResolvedValueOnce({ expires_at: renewedDeadline })
      .mockResolvedValueOnce({ ...cart, reservation_expires: renewedDeadline, wallet_hold })
      .mockResolvedValueOnce({ id: 43 }).mockResolvedValueOnce({ items: [] })

    const page = await mountCart({}, 'en')
    await flushPromises()
    const reserve = () => page.findAll('button').find(button => button.text() === 'Hold stock for 5 minutes')!
    const confirm = () => page.findAll('button').find(button => button.text() === 'Confirm cart payment')!
    await page.findAll('button').find(button => button.text() === 'Review cart price')!.trigger('click')
    await flushPromises()
    await page.get('input[type="checkbox"]').setValue(true)
    await reserve().trigger('click')
    await flushPromises()
    expect(page.text()).toContain('Stock and test credit are on hold.')
    const holdStatus = page.get('[data-test="cart-stock-hold-status"]')
    expect(holdStatus.text()).toContain('Stock held until')
    expect(page.get('[data-test="cart-held-test-credit"]').text()).toBe('Test credit on hold: 9')
    await confirm().trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Payment response interrupted')

    await vi.advanceTimersByTimeAsync(5000)
    expect(holdStatus.text()).toBe('Stock hold expired. Availability may change.')
    expect(page.text()).not.toContain('Stock and test credit are on hold.')
    expect(page.get('[data-test="cart-held-test-credit"]').text()).toBe('Last reported test credit on hold: 9')
    expect(mockApi).toHaveBeenCalledTimes(5)

    await reserve().trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Reservation response interrupted')
    await reserve().trigger('click')
    await flushPromises()
    expect(holdStatus.text()).toContain('Stock held until')
    expect(page.get('[data-test="cart-held-test-credit"]').text()).toBe('Test credit on hold: 9')

    const reservations = mockApi.mock.calls.filter(call => call[0] === 'shop/cart-reserve')
    expect(reservations).toHaveLength(3)
    const first = reservations[0]?.[1]?.body as { request_id: string } | undefined
    const renewed = reservations[1]?.[1]?.body as { request_id: string } | undefined
    expect(first).toMatchObject({ request_id: expect.any(String), reserve_wallet: true })
    expect(renewed).toMatchObject({ request_id: expect.any(String), reserve_wallet: true })
    expect(renewed?.request_id).not.toBe(first?.request_id)
    expect(reservations[2]).toEqual(reservations[1])
    expect(mockApi.mock.calls.filter(call => call[0] === 'shop/cart-quote')).toHaveLength(1)

    await confirm().trigger('click')
    await flushPromises()
    const checkouts = mockApi.mock.calls.filter(call => call[0] === 'shop/cart-checkout')
    expect(checkouts).toHaveLength(2)
    const checkout = checkouts[0]?.[1]?.body as { request_id: string } | undefined
    expect(checkout).toMatchObject({ request_id: expect.any(String) })
    expect([first?.request_id, renewed?.request_id]).not.toContain(checkout?.request_id)
    expect(checkouts[1]).toEqual(checkouts[0])
    expect(page.emitted('purchased')).toHaveLength(1)
    page.unmount()
  })
  it('clears the stock deadline timer when the cart is unmounted', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-11T08:00:00Z'))
    mockApi.mockResolvedValueOnce({ ...cart, reservation_expires: '2026-12-11T08:05:00Z' })
    const page = await mountCart()
    await flushPromises()
    expect(vi.getTimerCount()).toBe(1)
    page.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000)
    expect(mockApi).toHaveBeenCalledTimes(1)
  })
  it('disables all quantity increases at the aggregate cart limit and re-enables after reducing quantity', async () => {
    const fullCart = { items: [
      { id: 1, name: 'First synthetic product', price: 1000, quantity: 10, stock: 20 },
      { id: 2, name: 'Second synthetic product', price: 1200, quantity: 10, stock: 20 },
    ] }
    const reducedCart = { items: [
      { ...fullCart.items[0]!, quantity: 9 },
      fullCart.items[1]!,
    ] }
    const removedCart = { items: [{ ...fullCart.items[0]!, quantity: 9 }] }
    mockApi.mockResolvedValueOnce(fullCart).mockResolvedValueOnce(undefined).mockResolvedValueOnce(reducedCart)
      .mockResolvedValueOnce(undefined).mockResolvedValueOnce(removedCart)
    const page = await mountCart()
    await flushPromises()
    expect(page.get('[data-test="cart-count-status"]').text().trim()).toBe('')

    const increases = () => page.findAll('button[aria-label^="เพิ่มจำนวน"]')
    expect(increases()).toHaveLength(2)
    expect(increases().every(button => (button.element as HTMLButtonElement).disabled)).toBe(true)

    await page.find('button[aria-label="ลดจำนวน First synthetic product"]').trigger('click')
    await flushPromises()
    expect(page.get('[data-test="cart-count-status"]').text()).toContain('19')
    expect(increases().every(button => (button.element as HTMLButtonElement).disabled)).toBe(false)

    await page.findAll('button').find(button => button.text() === 'นำออก')!.trigger('click')
    await flushPromises()
    expect(page.text()).not.toContain('Second synthetic product')
    expect(page.get('[data-test="cart-count-status"]').text()).toContain('9')
    expect(increases()).toHaveLength(1)
    expect((increases()[0]!.element as HTMLButtonElement).disabled).toBe(false)
    page.unmount()
  })
  it('blocks cart quantity mutation while the parent Shop action is busy', async () => {
    mockApi.mockResolvedValueOnce(cart)
    const page = await mountCart({ externalBusy: true })
    await flushPromises()
    const increase = page.find('button[aria-label="เพิ่มจำนวน Synthetic product"]')
    expect((increase.element as HTMLButtonElement).disabled).toBe(true)
    await increase.trigger('click')
    expect(mockApi).toHaveBeenCalledTimes(1)
    page.unmount()
  })
  it('discloses sample cart items with the active locale', async () => {
    mockApi.mockResolvedValueOnce({ items: [{ ...cart.items[0], is_sample: true }] })
    const page = await mountCart({}, 'en')
    await flushPromises()
    expect(page.text()).toContain(sampleLabel('en'))
    expect(page.text()).not.toContain('QA_SAMPLE_FIXTURE_V1')
    page.unmount()
  })
})
