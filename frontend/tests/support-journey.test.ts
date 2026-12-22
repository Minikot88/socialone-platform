import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SupportDesk from '../app/features/support/components/SupportDesk.vue'
import { locales, makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const session = reactive({ account: { id: 7, role: 'customer', permissions: [] as string[] } })
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => session }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: { kind: 'game', order: '27' } }) }))

const mockApi = vi.mocked(api)
const ticket = { id: 21, subject: 'Delivery question', status: 'open', priority: 'normal' }

async function mountDesk(locale = 'th', staffDesk = false) {
  const wrapper = mount(SupportDesk, { props: { staffDesk }, global: { plugins: [await makeI18n(locale)], stubs: { LocaleLink: true } } })
  await flushPromises()
  return wrapper
}

describe('support ticket recovery', () => {
  beforeEach(() => {
    mockApi.mockReset()
    session.account = { id: 7, role: 'customer', permissions: [] }
  })

  it('retries a failed list without losing the draft or linked order', async () => {
    mockApi.mockRejectedValueOnce(new Error('โหลดคำร้องไม่ได้'))
      .mockResolvedValueOnce({ tickets: [ticket], next_before: null })
    const page = await mountDesk()
    expect(page.get('[role="alert"]').text()).toContain('โหลดคำร้องไม่ได้')
    expect(page.text()).not.toContain('ยังไม่มีรายการ')
    await page.get('textarea').setValue('รายละเอียดคำร้อง')
    const retry = page.get('[role="alert"] button')
    expect(retry.text()).toBe('ลองอีกครั้ง')
    await retry.trigger('click')
    await flushPromises()

    expect(mockApi.mock.calls).toEqual([['market/support/tickets'], ['market/support/tickets']])
    expect(page.get('ul button').text()).toContain(ticket.subject)
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.get('textarea').element.value).toBe('รายละเอียดคำร้อง')
    expect(page.get('select').element.value).toBe('game')
    expect(page.get('input[type="number"]').element).toHaveProperty('value', '27')
    page.unmount()
  })

  it('keeps the retry available after another failure and only shows empty on success', async () => {
    mockApi.mockRejectedValueOnce(new Error('First failure'))
      .mockRejectedValueOnce(new Error('Second failure'))
      .mockResolvedValueOnce({ tickets: [], next_before: null })
    const page = await mountDesk('en')
    expect(page.get('[role="alert"] button').text()).toBe('Try again')
    await page.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toContain('Second failure')
    expect(page.text()).not.toContain('No records found')
    await page.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.text()).toContain('No records found')
    page.unmount()
  })

  it('ignores a late list failure from a previous account during retry', async () => {
    let rejectRetry!: (reason: Error) => void
    mockApi.mockRejectedValueOnce(new Error('First failure'))
      .mockReturnValueOnce(new Promise((_, reject) => { rejectRetry = reject }))
      .mockResolvedValueOnce({ tickets: [ticket], next_before: null })
    const page = await mountDesk('en')
    await page.get('[role="alert"] button').trigger('click')
    expect(page.get('[role="status"]').text()).toBe('Loading')
    session.account.id = 8
    await flushPromises()
    rejectRetry(new Error('Old account error'))
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.get('ul button').text()).toContain(ticket.subject)
    page.unmount()
  })

  it('keeps the queue visible when the assignee lookup fails and retries both reads', async () => {
    session.account = { id: 9, role: 'admin', permissions: ['support'] }
    const list = { tickets: [ticket], next_before: null }
    mockApi.mockResolvedValueOnce(list)
      .mockRejectedValueOnce(new Error('Staff unavailable'))
      .mockResolvedValueOnce(list)
      .mockResolvedValueOnce({ assignees: [] })
    const page = await mountDesk('en', true)
    expect(page.get('ul button').text()).toContain(ticket.subject)
    await page.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(mockApi).toHaveBeenNthCalledWith(4, 'market/staff/support-assignees')
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.get('ul button').text()).toContain(ticket.subject)
    page.unmount()
  })

  it.each(locales.map(item => item.code))('renders localized retry and empty states in %s', async code => {
    mockApi.mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce({ tickets: [], next_before: null })
    const i18n = await makeI18n(code)
    const page = mount(SupportDesk, { global: { plugins: [i18n], stubs: { LocaleLink: true } } })
    await flushPromises()
    const { t } = i18n.global
    const retry = page.get('[role="alert"] button')
    expect(retry.text()).toBe(t('ui.retry'))
    await retry.trigger('click')
    await flushPromises()
    expect(i18n.global.te('customer.empty', code)).toBe(true)
    expect(page.get('h3 + p').text()).toBe(t('customer.empty'))
    page.unmount()
  })
})
