import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import InventoryManager from '../app/features/admin/components/InventoryManager.vue'
import { api } from '../app/adapters/http/api'
import { locales, makeI18n, messagesFor } from '../app/i18n'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/services/market', () => ({ thaiDate: (value: string) => `localized:${value}` }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf' } }) }))

const mockApi = vi.mocked(api)
const row = (id: number) => ({ id, order_id: null, withdrawn: false, reserved: false,
  withdrawal_reason: null, withdrawal_actor_id: null, withdrawn_at: null })
const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

async function mountInventory(productId: number, locale = 'th') {
  const page = mount(InventoryManager, {
    props: { productId },
    global: { plugins: [await makeI18n(locale)] },
  })
  return page
}

describe('admin inventory audit view', () => {
  beforeEach(() => mockApi.mockReset())

  it.each(['success', 'failure'])('discards stale inventory %s after switching products', async (outcome) => {
    const oldRequest = deferred<{ inventory: ReturnType<typeof row>[] }>()
    mockApi.mockReturnValueOnce(oldRequest.promise).mockResolvedValueOnce({ inventory: [row(202)] })
    const page = await mountInventory(1)

    await page.setProps({ productId: 2 })
    expect(page.text()).not.toContain('#101')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledWith('shop/staff/inventory/2?include_withdrawal_audit=true')
    expect(page.text()).toContain('#202')

    if (outcome === 'success') oldRequest.resolve({ inventory: [row(101)] })
    else oldRequest.reject(new Error('stale product request failed'))
    await flushPromises()
    expect(page.text()).toContain('#202')
    expect(page.text()).not.toContain('#101')
    expect(page.find('[role="alert"]').exists()).toBe(false)
    page.unmount()
  })

  it('does not refresh the previous product or keep its busy state after a switch', async () => {
    const withdrawal = deferred<unknown>()
    mockApi.mockResolvedValueOnce({ inventory: [row(11)] }).mockReturnValueOnce(withdrawal.promise)
      .mockResolvedValueOnce({ inventory: [row(22)] }).mockResolvedValueOnce({ inventory: [row(23)] })
    const page = await mountInventory(1)
    await flushPromises()
    await page.find('input').setValue('Synthetic adjustment reason')
    await page.find('button').trigger('click')
    expect(mockApi).toHaveBeenLastCalledWith('shop/staff/inventory/11/withdraw', expect.any(Object))

    await page.setProps({ productId: 2 })
    await flushPromises()
    expect(page.text()).toContain('#22')
    expect(page.text()).not.toContain('#11')
    await page.find('input').setValue('Another synthetic reason')
    expect((page.find('button').element as HTMLButtonElement).disabled).toBe(false)

    withdrawal.resolve({ withdrawn: true })
    await flushPromises()
    expect(mockApi.mock.calls.filter(([path]) => path === 'shop/staff/inventory/1?include_withdrawal_audit=true')).toHaveLength(1)
    expect(page.text()).toContain('#22')
    page.unmount()
  })

  it('renders audit metadata only when reason, actor and time are all present', async () => {
    mockApi.mockResolvedValueOnce({ inventory: [
      { ...row(31), withdrawn: true, withdrawal_reason: 'Synthetic reason', withdrawal_actor_id: 7, withdrawn_at: '2026-12-11T00:00:00Z' },
      { ...row(32), withdrawn: true, withdrawal_reason: 'Legacy row', withdrawal_actor_id: null, withdrawn_at: null },
    ] })
    const page = await mountInventory(3)
    await flushPromises()
    expect(page.text()).toContain('Synthetic reason')
    expect(page.text()).toContain('localized:2026-12-11T00:00:00Z')
    expect(page.text()).not.toContain('Legacy row')
    page.unmount()
  })

  it.each(['th', 'en', 'ar'])('renders translated inventory labels and the active language tag in %s', async (locale) => {
    mockApi.mockResolvedValueOnce({ inventory: [
      { ...row(41), withdrawn: true, withdrawal_reason: 'Owner requested removal', withdrawal_actor_id: 8, withdrawn_at: '2026-12-11T00:00:00Z' },
      { ...row(42), order_id: 500 },
      { ...row(43), reserved: true },
      row(44),
    ] })
    const page = await mountInventory(4, locale)
    await flushPromises()
    const admin = (await messagesFor(locale)).admin as Record<string, string>

    expect(page.get('section').attributes('lang')).toBe(locale)
    for (const key of ['stockTitle', 'stockHelp', 'stockReason', 'withdrawalAudit', 'withdrawalActor',
      'withdrawn', 'delivered', 'reserved', 'available', 'withdraw']) {
      expect(page.text()).toContain(admin[key])
    }
    expect(page.text()).toContain('Owner requested removal')
    expect(page.text()).toContain('localized:2026-12-11T00:00:00Z')
    await page.get('input').setValue('  Preserve user reason  ')
    expect((page.get('input').element as HTMLInputElement).value).toBe('  Preserve user reason  ')
    page.unmount()
  })

  it('provides inventory and SEO labels in each locale without falling back to Thai', async () => {
    const inventoryKeys = ['stockTitle', 'stockHelp', 'stockReason', 'withdrawalAudit', 'withdrawalActor',
      'withdrawn', 'delivered', 'reserved', 'available', 'withdraw']
    const resources = await Promise.all(locales.map(async ({ code }) => ({
      code,
      admin: (await messagesFor(code)).admin as Record<string, string>,
    })))
    for (const resource of resources) {
      for (const key of inventoryKeys) expect(resource.admin[key], `${resource.code}.${key}`).toBeTruthy()
    }
    const [arabic, thai] = await Promise.all([makeI18n('ar'), makeI18n('th')])
    expect(arabic.global.t('admin.seoCenter')).toBe('مركز تحسين محركات البحث والترجمة')
    expect(arabic.global.t('admin.seoCenter')).not.toBe(thai.global.t('admin.seoCenter'))
    expect(arabic.global.te('admin.seoCenter', 'ar')).toBe(true)
  })
})
