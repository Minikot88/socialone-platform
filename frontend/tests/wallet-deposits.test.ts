import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import WalletDeposits from '../app/features/admin/components/WalletDeposits.vue'
import { api } from '../app/adapters/http/api'

const refresh = vi.hoisted(() => vi.fn())
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture' }, refresh }) }))
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount) }))

const mockApi = vi.mocked(api)
const pending = {
  reference: 'synthetic-reference', amount: 10000, method: 'promptpay', status: 'pending',
  can_verify: true, qr_url: null, authorize_url: null, expires_at: null,
}
const history = {
  items: [pending], next_before: null,
  methods: [{ id: 'promptpay', label: 'PromptPay TEST' }, { id: 'mobile', label: 'Mobile TEST' }],
}

async function open() {
  mockApi.mockResolvedValueOnce({ ...history, items: [pending] })
  const page = mount(WalletDeposits, { global: { mocks: { $t: (key: string) => key } } })
  await flushPromises()
  return page
}

beforeEach(() => {
  refresh.mockReset()
  mockApi.mockReset()
})

it('lets the customer retry a failed history read and shows unavailable methods on an empty response', async () => {
  mockApi.mockRejectedValueOnce(new Error('history unavailable'))
  const page = mount(WalletDeposits, { global: { mocks: { $t: (key: string) => key } } })
  await flushPromises()
  expect(page.get('[role=alert]').text()).toBe('history unavailable')
  mockApi.mockResolvedValueOnce({ items: [], methods: [], next_before: null })
  await page.get('button').trigger('click')
  await flushPromises()
  expect(page.text()).toContain('walletDeposits.003')
  expect(page.find('form').exists()).toBe(false)
  expect(mockApi.mock.calls).toEqual([['wallet/deposits'], ['wallet/deposits']])
  page.unmount()
})

it('keeps an invalid amount editable without issuing a creation request', async () => {
  const page = await open()
  await page.get('input').setValue('20.001')
  await page.get('form').trigger('submit')
  expect(page.get('[role=alert]').text()).toBe('validation.invalid')
  expect(page.get('input').attributes('disabled')).toBeUndefined()
  expect(mockApi).toHaveBeenCalledTimes(1)
  page.unmount()
})

it('lets the customer correct a definitively rejected first attempt using the methods still available', async () => {
  const page = await open()
  mockApi.mockRejectedValueOnce(Object.assign(new Error('method unavailable'), { status: 422 }))
    .mockResolvedValueOnce({ ...history, methods: history.methods.slice(1) })
  await page.get('form').trigger('submit')
  await flushPromises()

  expect(page.get('select').attributes('disabled')).toBeUndefined()
  expect(page.get('input').attributes('disabled')).toBeUndefined()
  await page.get('input').setValue('150')
  mockApi.mockResolvedValueOnce({ ...pending, amount: 15000, method: 'mobile' })
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(mockApi.mock.calls[3][1]?.body).toMatchObject({ amount: 15000, method: 'mobile' })
  const rejected = mockApi.mock.calls[1][1]?.body as { request_id: string }
  expect(mockApi.mock.calls[3][1]?.body).not.toHaveProperty('request_id', rejected.request_id)
  page.unmount()
})

it('resumes an ambiguous attempt with the original id once the original method becomes available', async () => {
  const page = await open()
  mockApi.mockRejectedValueOnce(new Error('timed out'))
    .mockResolvedValueOnce({ ...history, methods: [] })
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(page.get('form button').attributes('disabled')).toBeDefined()
  mockApi.mockResolvedValueOnce(history)
  await page.get('section > button').trigger('click')
  await flushPromises()
  expect(page.get('form button').attributes('disabled')).toBeUndefined()

  mockApi.mockResolvedValueOnce(pending)
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(mockApi.mock.calls[4][1]?.body).toEqual(mockApi.mock.calls[1][1]?.body)
  page.unmount()
})

it('retries the original amount, method and id after an ambiguous payment timeout', async () => {
  const page = await open()
  mockApi.mockRejectedValueOnce(new Error('timed out')).mockResolvedValueOnce(history)
  await page.get('form').trigger('submit')
  await flushPromises()

  expect(page.get('[role=alert]').text()).toBe('timed out')
  expect(page.get('input').attributes('disabled')).toBeDefined()
  expect(page.get('select').attributes('disabled')).toBeDefined()
  expect(page.get('form button').text()).toBe('customer.retry')
  expect(page.findAll('article')).toHaveLength(1)
  mockApi.mockRejectedValueOnce(Object.assign(new Error('method was rejected'), { status: 422 }))
    .mockResolvedValueOnce(history)
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(page.get('input').attributes('disabled')).toBeDefined()

  mockApi.mockResolvedValueOnce(pending)
  await page.get('form').trigger('submit')
  await flushPromises()

  expect(mockApi.mock.calls[3][1]?.body).toEqual(mockApi.mock.calls[1][1]?.body)
  expect(mockApi.mock.calls[5][1]?.body).toEqual(mockApi.mock.calls[1][1]?.body)
  expect(page.get('input').attributes('disabled')).toBeUndefined()
  expect(page.findAll('article')).toHaveLength(1)
  page.unmount()
})

it('announces in-flight creation, ignores duplicate submit and does not claim a pending item is paid', async () => {
  const page = await open()
  let finish!: (result: typeof pending) => void
  mockApi.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  await page.get('form').trigger('submit')
  await page.get('form').trigger('submit')

  expect(page.get('[role=status]').text()).toBe('customer.processing')
  expect(mockApi).toHaveBeenCalledTimes(2)
  finish(pending)
  await flushPromises()
  expect(page.get('article').text()).toContain('รอชำระ')
  expect(page.get('article').text()).not.toContain('เพิ่มเครดิต TEST แล้ว')
  expect(refresh).not.toHaveBeenCalled()
  page.unmount()
})

it.each(['paid', 'refunded'] as const)('refreshes the balance when a retried create returns an already %s deposit', async status => {
  const page = await open()
  mockApi.mockRejectedValueOnce(new Error('timed out')).mockResolvedValueOnce({ ...history, items: [pending] })
  await page.get('form').trigger('submit')
  await flushPromises()

  mockApi.mockResolvedValueOnce({ ...pending, status, can_verify: status !== 'refunded' })
  refresh.mockRejectedValueOnce(new Error('balance unavailable')).mockResolvedValueOnce(undefined)
  await page.get('form').trigger('submit')
  await flushPromises()

  expect(mockApi.mock.calls[3][1]?.body).toEqual(mockApi.mock.calls[1][1]?.body)
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(page.get('[role=alert]').text()).toBe('balance unavailable')
  expect(page.get('article button').text()).toBe('customer.refresh')
  await page.get('article button').trigger('click')
  await flushPromises()

  expect(mockApi).toHaveBeenCalledTimes(4)
  expect(refresh).toHaveBeenCalledTimes(2)
  expect(page.emitted('balance-changed')).toHaveLength(1)
  page.unmount()
})

it('retries just the balance read when the verification POST already completed', async () => {
  const page = await open()
  mockApi.mockResolvedValueOnce({ ...pending, status: 'paid' })
  refresh.mockRejectedValueOnce(new Error('refresh failed')).mockResolvedValueOnce(undefined)
  await page.get('article button').trigger('click')
  await flushPromises()

  expect(page.get('article').text()).toContain('เพิ่มเครดิต TEST แล้ว')
  expect(page.get('[role=alert]').text()).toBe('refresh failed')
  await page.get('article button').trigger('click')
  await flushPromises()
  expect(mockApi).toHaveBeenCalledTimes(2)
  expect(refresh).toHaveBeenCalledTimes(2)
  expect(page.emitted('balance-changed')).toHaveLength(1)
  page.unmount()
})
