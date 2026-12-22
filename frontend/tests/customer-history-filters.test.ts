import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import CustomerHistory from '../app/features/orders/pages/CustomerHistory.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: vi.fn(),
}))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: null }) }))

const request = vi.mocked(api)
const social = { reference: '1', kind: 'social', name: 'Social order', status: 'completed', amount: 1000, created: '2026-12-10T17:00:00Z' }
const game = { reference: '2', kind: 'game', name: 'Game order', status: 'success', amount: 2000, created: '2026-12-10T17:00:00Z' }

async function history(only?: 'game' | 'social', attachTo?: HTMLElement) {
  const page = mount(CustomerHistory, {
    attachTo,
    props: { category: 'orders', only },
    global: { plugins: [await makeI18n('th')], stubs: { LocaleLink: true } },
  })
  await flushPromises()
  return page
}

describe('customer order history filters', () => {
  beforeEach(() => request.mockReset())
  afterEach(() => vi.unstubAllGlobals())

  it('submits both completion codes and the date range, then uses the same filters for pagination and CSV', async () => {
    request.mockResolvedValueOnce({ items: [], more: false })
      .mockResolvedValueOnce({ items: [social, game], more: true })
      .mockResolvedValueOnce({ items: [game], more: false })
    const page = await history()
    await page.findAll('select')[1]!.setValue('completed,success')
    await page.get('input[type="search"]').setValue('  order  ')
    const [start, end] = page.findAll('input[type="date"]')
    await start!.setValue('2026-12-11')
    await end!.setValue('2026-12-12')
    await page.get('form').trigger('submit')
    await flushPromises()

    const filters = 'q=order&status=completed%2Csuccess&start=2026-12-11&end=2026-12-12'
    expect(request).toHaveBeenLastCalledWith(`customer/history/orders?${filters}&page=1`)
    expect(page.findAll('.customer-history-row').map(row => row.get('h2').text())).toEqual(['Social order', 'Game order'])
    expect(page.get('.customer-filter-summary').findAll('li')).toHaveLength(4)

    await page.get('nav button:last-child').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(`customer/history/orders?${filters}&page=2`)
    expect(page.get('nav span').text()).toBe('หน้า 2')

    const fetchStatement = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) })
    vi.stubGlobal('fetch', fetchStatement)
    await page.get('input[type="search"]').setValue('draft search')
    await page.get('.customer-filter-actions button:last-child').trigger('click')
    await flushPromises()
    expect(fetchStatement).toHaveBeenCalledWith(`/api/v1/customer/history/orders/statement?${filters}`, expect.anything())
    expect(page.get('.customer-history-row h2').text()).toBe('Game order')
    page.unmount()
  })

  it('keeps equivalent status selections while changing order type and clears incompatible selections', async () => {
    request.mockResolvedValue({ items: [], more: false })
    const page = await history()
    const [kind, status] = page.findAll('select')
    expect(status!.findAll('option').filter(option => option.text() === 'ยกเลิกแล้ว')).toHaveLength(1)
    await status!.setValue('cancelled,canceled')
    await kind!.setValue('game')
    expect(status!.element.value).toBe('canceled')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('customer/history/orders?kind=game&status=canceled&page=1')
    await kind!.setValue('shop')
    expect(status!.element.value).toBe('')
    expect(status!.findAll('option').map(option => option.element.value)).toEqual(['', 'delivered', 'refunded'])
    page.unmount()
  })

  it('retries the submitted filters and keeps the order type when clearing a filtered empty result', async () => {
    request.mockResolvedValueOnce({ items: [game], more: false })
      .mockRejectedValueOnce(new Error('อ่านรายการไม่สำเร็จ'))
      .mockResolvedValueOnce({ items: [], more: false })
      .mockResolvedValueOnce({ items: [game], more: false })
    const page = await history('game')
    const initial = 'customer/history/orders?kind=game&page=1'
    expect(request).toHaveBeenLastCalledWith(initial)
    const search = page.get('input[type="search"]')
    await search.setValue('missing')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('อ่านรายการไม่สำเร็จ')
    expect(page.get('.customer-history-row h2').text()).toBe('Game order')
    expect(page.find('.customer-filter-summary').exists()).toBe(false)

    await search.setValue('different draft')
    await page.get('[role="alert"] + .button-row button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('customer/history/orders?q=missing&kind=game&page=1')
    expect(page.get('.customer-filter-summary').text()).toContain('missing')
    expect(page.get('.customer-history-empty [role="status"]').text()).toBe('ไม่พบรายการ')

    await page.get('.customer-history-empty button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(initial)
    expect(search.element.value).toBe('')
    expect(page.get('.customer-history-row h2').text()).toBe('Game order')
    page.unmount()
  })

  it('closes the mobile dialog and displays the applied filter after submitting', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })))
    request.mockResolvedValueOnce({ items: [], more: false })
      .mockResolvedValueOnce({ items: [game], more: false })
    const page = await history(undefined, document.body)
    const trigger = page.get('.filter-launcher')
    expect(page.find('form').exists()).toBe(false)

    await trigger.trigger('click')
    await flushPromises()
    const dialog = document.querySelector('[role="dialog"]')
    const search = dialog?.querySelector<HTMLInputElement>('input[type="search"]')
    expect(search).toBeTruthy()
    search!.value = 'Game'
    search!.dispatchEvent(new Event('input', { bubbles: true }))
    dialog?.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(request).toHaveBeenLastCalledWith('customer/history/orders?q=Game&page=1')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    expect(page.get('.customer-filter-summary').text()).toContain('Game')
    expect(page.get('.customer-history-row h2').text()).toBe('Game order')
    page.unmount()
  })
})
