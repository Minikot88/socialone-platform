import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SupportDesk from '../app/features/support/components/SupportDesk.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const state = vi.hoisted(() => ({ account: { id: 7, role: 'customer', csrf: 'fixture-csrf', permissions: [] as string[] } }))
const reactiveState = reactive(state)
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => reactiveState }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))

const mockApi = vi.mocked(api)
const ticket = (id: number, subject: string) => ({ id, subject, message: 'ข้อความสังเคราะห์', reply: null,
  status: 'open' as const, priority: 'normal' as const, assigned_to: null, order_kind: null, order_id: null })
const thread = (item: ReturnType<typeof ticket>) => ({ ticket: item,
  messages: [{ id: item.id * 10, message: `รายละเอียด ${item.id}`, role: 'customer' as const, created: '2026-12-10T10:00:00Z' }],
  next_messages_before: null, attachments: [], history: [],
  sla: { first_response: { due_at: '2026-12-11T10:00:00Z', achieved_at: null, status: 'pending' as const },
    resolution: { due_at: '2026-12-12T10:00:00Z', achieved_at: null, status: 'pending' as const } }, feedback: null })

async function mountDesk(locale = 'th', props: { staffDesk?: boolean } = {}) {
  const page = mount(SupportDesk, { props, global: { plugins: [await makeI18n(locale)], stubs: { LocaleLink: true } } })
  await flushPromises()
  return page
}

describe('customer support desk', () => {
  beforeEach(() => {
    mockApi.mockReset()
    state.account = { id: 7, role: 'customer', csrf: 'fixture-csrf', permissions: [] }
  })

  it('clears the prior conversation when loading a selected ticket fails', async () => {
    mockApi.mockResolvedValueOnce({ tickets: [ticket(1, 'คำร้องแรก'), ticket(2, 'คำร้องถัดไป')], next_before: null })
      .mockResolvedValueOnce(thread(ticket(1, 'คำร้องแรก')))
      .mockRejectedValueOnce(new Error('อ่านคำร้องไม่ได้'))
    const page = await mountDesk()
    await page.get('ul button').trigger('click')
    await flushPromises()
    expect(page.text()).toContain('รายละเอียด 1')

    await page.findAll('ul button')[1]!.trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toContain('อ่านคำร้องไม่ได้')
    expect(page.get('[role="alert"] button').text()).toBe('ลองอีกครั้ง')
    expect(page.text()).not.toContain('รายละเอียด 1')
    page.unmount()
  })

  it('offers a retry after the selected ticket thread fails to load', async () => {
    mockApi.mockResolvedValueOnce({ tickets: [ticket(3, 'คำร้องที่ลองใหม่ได้')], next_before: null })
      .mockRejectedValueOnce(new Error('อ่านคำร้องไม่ได้'))
      .mockResolvedValueOnce(thread(ticket(3, 'คำร้องที่ลองใหม่ได้')))
    const page = await mountDesk()
    await page.get('ul button').trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toContain('ลองอีกครั้ง')

    await page.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(page.text()).toContain('รายละเอียด 3')
    expect(mockApi).toHaveBeenNthCalledWith(3, 'market/support/tickets/3')
    page.unmount()
  })

  it('clears customer ticket data when the signed-in account changes', async () => {
    mockApi.mockResolvedValueOnce({ tickets: [ticket(1, 'บัญชีแรก')], next_before: null })
      .mockResolvedValueOnce(thread(ticket(1, 'บัญชีแรก')))
      .mockResolvedValueOnce({ tickets: [], next_before: null })
    const page = await mountDesk()
    await page.get('ul button').trigger('click')
    await flushPromises()
    expect(page.text()).toContain('รายละเอียด 1')

    reactiveState.account = { id: 8, role: 'customer', csrf: 'other-csrf', permissions: [] }
    await flushPromises()
    expect(page.text()).not.toContain('บัญชีแรก')
    expect(page.text()).not.toContain('รายละเอียด 1')
    expect(page.text()).toContain('ยังไม่มีรายการ')
    page.unmount()
  })

  it('submits a support ticket with an optional order link and refreshes its thread', async () => {
    mockApi.mockResolvedValueOnce({ tickets: [], next_before: null })
      .mockResolvedValueOnce({ id: 31 })
      .mockResolvedValueOnce(thread(ticket(31, 'ปัญหาการส่งมอบ')))
      .mockResolvedValueOnce({ tickets: [ticket(31, 'ปัญหาการส่งมอบ')], next_before: null })
    const page = await mountDesk()
    await page.get('input').setValue('ปัญหาการส่งมอบ')
    await page.get('select').setValue('shop')
    await page.find('input[type="number"]').setValue('19')
    await page.get('textarea').setValue('รายละเอียดปัญหาสังเคราะห์')
    await page.get('form').trigger('submit')
    await flushPromises()

    expect(mockApi).toHaveBeenNthCalledWith(2, 'market/support/tickets', {
      body: { subject: 'ปัญหาการส่งมอบ', message: 'รายละเอียดปัญหาสังเคราะห์', order_kind: 'shop', order_id: 19, attachment: undefined },
      csrf: 'fixture-csrf',
    })
    expect(page.get('[role="status"]').text()).toBe('สร้างคำร้องแล้ว')
    expect(page.text()).toContain('#31 ปัญหาการส่งมอบ')
    page.unmount()
  })

  it('rejects an oversized attachment before sending a ticket request', async () => {
    mockApi.mockResolvedValueOnce({ tickets: [], next_before: null })
    const page = await mountDesk()
    const file = new File([new Uint8Array(1_048_577)], 'fixture.png', { type: 'image/png' })
    Object.defineProperty(page.get('input[type="file"]').element, 'files', { value: [file] })
    await page.get('input').setValue('ปัญหา')
    await page.get('textarea').setValue('รายละเอียดสังเคราะห์')
    await page.get('form').trigger('submit')
    await flushPromises()

    expect(mockApi).toHaveBeenCalledTimes(1)
    expect(page.get('[role="alert"]').text()).toContain('ไม่เกิน 1 MiB')
    page.unmount()
  })

  it('localizes staff queue and assignment controls in English', async () => {
    state.account = { id: 7, role: 'admin', csrf: 'staff-csrf', permissions: ['support'] }
    mockApi.mockResolvedValueOnce({ tickets: [ticket(41, 'Account issue')], next_before: null })
      .mockResolvedValueOnce({ assignees: [{ id: 7, name: 'Support Agent' }] })
      .mockResolvedValueOnce(thread(ticket(41, 'Account issue')))
    const page = await mountDesk('en', { staffDesk: true })
    await page.get('ul button').trigger('click')
    await flushPromises()

    expect(page.text()).toContain('Support queue')
    expect(page.text()).toContain('Only tickets assigned to me')
    expect(page.text()).toContain('Save status and assignment')
    expect(page.text()).toContain('Unassigned')
    const selects = page.findAll('form select')
    expect(await selects[0]!.text()).toContain('High')
    expect(await selects[1]!.text()).toContain('Awaiting your reply')
    expect(page.findAll('form').at(-1)?.text()).not.toMatch(/[ก-๙]/)
    page.unmount()
  })

  it('saves staff assignment, priority, and status and refreshes the ticket', async () => {
    state.account = { id: 7, role: 'admin', csrf: 'staff-csrf', permissions: ['support'] }
    const open = ticket(42, 'Assignment fixture')
    const assigned = { ...open, assigned_to: 8, priority: 'high' as const, status: 'in_progress' as const }
    mockApi.mockResolvedValueOnce({ tickets: [open], next_before: null })
      .mockResolvedValueOnce({ assignees: [{ id: 8, name: 'Agent' }] })
      .mockResolvedValueOnce(thread(open))
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce(thread(assigned))
      .mockResolvedValueOnce({ tickets: [assigned], next_before: null })
    const page = await mountDesk('en', { staffDesk: true })
    await page.get('ul button').trigger('click')
    await flushPromises()
    const forms = page.findAll('form')
    await forms[1]!.findAll('select')[0]!.setValue('high')
    await forms[1]!.findAll('select')[1]!.setValue('in_progress')
    await forms[1]!.findAll('select')[2]!.setValue('8')
    await forms[1]!.trigger('submit')
    await flushPromises()

    expect(mockApi).toHaveBeenNthCalledWith(4, 'market/support/tickets/42/assignment', {
      body: { priority: 'high', status: 'in_progress', assigned_to: 8 }, csrf: 'staff-csrf',
    })
    expect(page.get('[role="status"]').text()).toBe('Ticket updated')
    expect(page.get('article h3').text()).toContain('Assignment fixture')
    page.unmount()
  })

  it('submits customer feedback for a closed ticket and reports API failure', async () => {
    const closed = { ...ticket(43, 'Closed fixture'), status: 'closed' as const }
    mockApi.mockResolvedValueOnce({ tickets: [closed], next_before: null })
      .mockResolvedValueOnce(thread(closed))
      .mockRejectedValueOnce(new Error('Feedback unavailable'))
    const page = await mountDesk('en')
    await page.get('ul button').trigger('click')
    await flushPromises()
    const feedback = page.findAll('form').at(-1)!
    await feedback.find('select').setValue('4')
    await feedback.find('textarea').setValue('Helpful resolution')
    await feedback.trigger('submit')
    await flushPromises()

    expect(mockApi).toHaveBeenNthCalledWith(3, 'market/support/tickets/43/feedback', {
      body: { rating: 4, comment: 'Helpful resolution' }, csrf: 'fixture-csrf',
    })
    expect(page.get('[role="alert"]').text()).toContain('Feedback unavailable')
    expect(feedback.find('textarea').element).toHaveProperty('value', 'Helpful resolution')
    page.unmount()
  })
})
