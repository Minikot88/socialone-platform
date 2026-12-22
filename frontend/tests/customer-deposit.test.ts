import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CustomerDeposit from '../app/features/wallet/pages/CustomerDeposit.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const state = vi.hoisted(() => ({
  account: { role: 'customer', csrf: 'fixture-csrf', balance: 0 },
  refresh: vi.fn(),
}))
vi.mock('../app/adapters/http/api', async importOriginal => {
  const actual = await importOriginal<typeof import('../app/adapters/http/api')>()
  return { ...actual, api: vi.fn(), money: (amount: number) => String(amount / 100) }
})
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const session = reactive(state)
  return { useSession: () => session }
})
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))
vi.mock('../app/features/admin/components/WalletDeposits.vue', () => ({ default: { template: '<div data-test="wallet-deposits" />' } }))

const mockApi = vi.mocked(api)
const mountDeposit = async () => mount(CustomerDeposit, {
  global: { plugins: [await makeI18n('th')], stubs: { LocaleLink: true } },
})

function setEnvironment(port: string, fixtures: boolean, hostname = '127.0.0.1') {
  vi.stubGlobal('location', { hostname, port })
  document.documentElement.dataset.fixtures = String(fixtures)
}

describe('TEST deposit retry handling', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    mockApi.mockReset()
    state.refresh.mockReset()
    setEnvironment('18015', true)
    vi.stubGlobal('crypto', { randomUUID: vi.fn().mockReturnValueOnce('deposit-a').mockReturnValueOnce('deposit-b') })
  })

  it('shows test controls only on the loopback QA port with fixtures enabled', async () => {
    const page = await mountDeposit()
    expect(page.find('form').exists()).toBe(true)
    expect(page.text()).toContain('เครดิตทดลองบนเครื่อง')
    expect(page.find('[data-test="wallet-deposits"]').exists()).toBe(true)
    page.unmount()
  })

  it.each(['8000', '18014'])('hides test controls and reports unavailable payment on port %s', async port => {
    setEnvironment(port, true)
    const page = await mountDeposit()
    expect(page.find('form').exists()).toBe(false)
    expect(page.text()).toContain('ไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ')
    expect(page.find('[data-test="wallet-deposits"]').exists()).toBe(false)
    expect(mockApi).not.toHaveBeenCalled()
    page.unmount()
  })

  it('hides test controls when the QA port is not in fixture mode', async () => {
    setEnvironment('18015', false)
    const page = await mountDeposit()
    expect(page.find('form').exists()).toBe(false)
    expect(page.text()).toContain('ไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ')
    expect(page.find('[data-test="wallet-deposits"]').exists()).toBe(false)
    expect(mockApi).not.toHaveBeenCalled()
    page.unmount()
  })

  it('announces a pending request and ignores repeat submissions while it is in flight', async () => {
    let complete!: (result: { ok: boolean }) => void
    mockApi.mockReturnValueOnce(new Promise(resolve => { complete = resolve }))
    state.refresh.mockResolvedValue(undefined)
    const page = await mountDeposit()

    await page.get('form').trigger('submit')
    expect(page.get('[role="status"]').text()).toBe('กำลังดำเนินการ')
    expect(page.get('button').text()).toBe('กำลังดำเนินการ')
    expect(page.get('button').attributes('disabled')).toBeDefined()
    await page.get('form').trigger('submit')
    expect(mockApi).toHaveBeenCalledTimes(1)

    complete({ ok: true })
    await flushPromises()
    expect(page.get('[role="status"]').text()).toBe('บันทึกแล้ว')
    expect(page.get('button').attributes('disabled')).toBeUndefined()
    page.unmount()
  })

  it.each(['', '0.99', '10000.01', '1.001'])('keeps the form editable after an invalid amount (%s)', async amount => {
    const page = await mountDeposit()
    const input = page.get('input[type="number"]')
    await input.setValue(amount)
    await page.get('form').trigger('submit')

    expect(mockApi).not.toHaveBeenCalled()
    expect(crypto.randomUUID).not.toHaveBeenCalled()
    expect(input.attributes('disabled')).toBeUndefined()
    expect(page.get('[role="alert"]').text()).toBe('กรุณาตรวจสอบค่าที่กรอก')
    page.unmount()
  })

  it('retries only the balance refresh after payment succeeded', async () => {
    mockApi.mockResolvedValue({ ok: true })
    state.refresh.mockRejectedValueOnce(new Error('balance refresh failed'))
      .mockRejectedValueOnce(new Error('balance refresh failed again')).mockResolvedValueOnce(undefined)
    const page = await mountDeposit()
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(1)
    expect(page.get('[role="status"]').text()).toBe('บันทึกแล้ว')
    expect(page.get('button').text()).toBe('โหลดใหม่')
    expect(page.get('[role="alert"]').text()).toBe('balance refresh failed')
    expect(mockApi).toHaveBeenLastCalledWith('payment', expect.objectContaining({
      body: { amount: 10000, channel: 'demo-wallet', request_id: 'deposit-a' },
    }))

    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(1)
    expect(page.get('[role="status"]').text()).toBe('บันทึกแล้ว')

    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(1)
    expect(page.get('[role="status"]').text()).toBe('บันทึกแล้ว')
    expect(page.get('input[type="number"]').attributes('disabled')).toBeUndefined()

    await page.get('input[type="number"]').setValue('150')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(2)
    expect(mockApi).toHaveBeenLastCalledWith('payment', expect.objectContaining({
      body: { amount: 15000, channel: 'demo-wallet', request_id: 'deposit-b' },
    }))
    page.unmount()
  })

  it('reuses the same request ID and attempted amount after an ambiguous POST failure', async () => {
    mockApi.mockRejectedValueOnce(new Error('connection lost')).mockResolvedValueOnce({ ok: true })
    state.refresh.mockResolvedValue(undefined)
    const page = await mountDeposit()
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(1)
    expect(page.get('input[type="number"]').attributes('disabled')).toBeDefined()
    expect(page.get('button').text()).toBe('ลองอีกครั้ง')

    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledTimes(2)
    expect(mockApi.mock.calls[0][1]?.body).toEqual(mockApi.mock.calls[1][1]?.body)
    expect(mockApi.mock.calls[1][1]?.body).toEqual({ amount: 10000, channel: 'demo-wallet', request_id: 'deposit-a' })
    page.unmount()
  })

  it('unlocks the simulator form after the first POST is definitively rejected', async () => {
    mockApi.mockRejectedValueOnce(Object.assign(new Error('invalid amount'), { status: 422 }))
      .mockResolvedValueOnce({ ok: true })
    state.refresh.mockResolvedValue(undefined)
    const page = await mountDeposit()
    await page.get('form').trigger('submit')
    await flushPromises()

    expect(page.get('[role="alert"]').text()).toBe('invalid amount')
    const input = page.get('input[type="number"]')
    expect(input.attributes('disabled')).toBeUndefined()
    await input.setValue('150')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi.mock.calls[1][1]?.body).toEqual({ amount: 15000, channel: 'demo-wallet', request_id: 'deposit-b' })
    page.unmount()
  })
})
