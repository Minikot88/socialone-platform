import { createPinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import MyMarket from '../app/features/notifications/pages/MyMarket.vue'
import { api } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

vi.mock('../app/adapters/http/api', async original => ({
  ...await original<typeof import('../app/adapters/http/api')>(), api: vi.fn(),
}))

const request = vi.mocked(api)
const customer = {
  id: 1, role: 'customer' as const, name: 'Fixture', email: '', membership: '',
  balance: 0, csrf: 'fixture-csrf', permissions: [],
}
const preferences = {
  game_updates: true, restock: true, new_products: true,
  price_changes: true, promotions: false, game_reminders: true, support: true, security: true,
}
const list = 'market/notifications?limit=20'
const settings = 'market/preferences'
function inbox(event_id: number, unread = 1, next_before: number | null = null) {
  const item = { event_id, title: 'Notice ' + event_id, kind: 'ORDER', reference: '',
    published_at: '2026-12-01T00:00:00Z', read_at: null }
  return { items: [item], unread, next_before }
}
function pending<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
async function render(role: 'customer' | 'admin' = 'customer') {
  const pinia = createPinia()
  const session = useSession(pinia)
  session.account = { ...customer, role }
  const page = mount(MyMarket, {
    props: { page: 'notifications' },
    global: { plugins: [pinia, await makeI18n('en')], stubs: { LocaleLink: true } },
  })
  await flushPromises()
  const button = (text: string) => page.findAll('button').find(item => item.text() === text)!
  const promotions = () => page.findAll('label').find(label => label.text() === 'Promotions')!.get('input')
  const support = () => page.findAll('label').find(label => label.text() === 'Support replies')!.get('input')
  const security = () => page.find('.notification-security-status')
  return { page, session, button, promotions, support, security }
}

describe('Account notification interactions', () => {
  beforeEach(() => request.mockReset())

  it('keeps the inbox usable when preferences fail and retries only preferences', async () => {
    request.mockResolvedValueOnce(inbox(13)).mockRejectedValueOnce(new Error('internal details'))
      .mockResolvedValueOnce(preferences)
    const { page, button } = await render()
    expect(page.get('article').text()).toContain('Notice 13')
    expect(page.get('[role="alert"]').text()).not.toContain('internal details')
    expect(page.find('input').exists()).toBe(false)
    expect(button('Mark as read').element.disabled).toBe(false)
    await button('Try again').trigger('click')
    await flushPromises()
    expect(request.mock.calls.map(([path]) => path)).toEqual([list, settings, settings])
    expect(page.findAll('input')).toHaveLength(7)
    expect(page.find('[role="alert"]').exists()).toBe(false)
    page.unmount()
  })

  it('retains preference changes across a failed inbox load and its retry', async () => {
    request.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(preferences).mockResolvedValueOnce(inbox(8))
    const { page, button, promotions } = await render()
    await promotions().setValue(true)
    await button('Try again').trigger('click')
    await flushPromises()
    expect(page.get('article').text()).toContain('Notice 8')
    expect(promotions().element.checked).toBe(true)
    expect(request.mock.calls.map(([path]) => path)).toEqual([list, settings, list])
    page.unmount()
  })

  it('shows support and security as separate in-app preferences and saves only changed fields', async () => {
    request.mockResolvedValueOnce(inbox(9)).mockResolvedValueOnce(preferences)
      .mockResolvedValueOnce({ ...preferences, support: false, security: true })
    const { page, support, security } = await render()
    expect(support().element.checked).toBe(true)
    expect(security().text()).toContain('Account security')
    expect(security().text()).toContain('Always on · in-app only')
    expect(page.findAll('input')).toHaveLength(7)
    await support().setValue(false)
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(settings, { csrf: customer.csrf, body: { support: false } })
    expect(security().text()).toContain('Always on · in-app only')
    page.unmount()
  })

  it('saves only modified fields once, locks pending controls and clears stale success after edits', async () => {
    const response = pending<typeof preferences>()
    request.mockResolvedValueOnce(inbox(7)).mockResolvedValueOnce(preferences).mockReturnValueOnce(response.promise)
    const { page, promotions } = await render()
    await promotions().setValue(true)
    await page.get('form').trigger('submit')
    await page.get('form').trigger('submit')
    expect(request).toHaveBeenCalledTimes(3)
    expect(request).toHaveBeenLastCalledWith(settings, { csrf: customer.csrf, body: { promotions: true } })
    expect(promotions().element.disabled).toBe(true)
    response.resolve({ ...preferences, promotions: true, restock: false })
    await flushPromises()
    expect(page.get('form [role="status"]').text()).toBe('Preferences saved')
    await promotions().setValue(false)
    expect(page.text()).not.toContain('Preferences saved')
    request.mockRejectedValueOnce(new Error('private failure'))
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(page.get('form [role="alert"]').text()).not.toContain('private failure')
    expect(promotions().element.checked).toBe(false)
    expect(promotions().element.disabled).toBe(false)
    expect(page.get('form button').text()).toBe('Try again')
    request.mockResolvedValueOnce({ ...preferences, restock: false })
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(settings, { csrf: customer.csrf, body: { promotions: false } })
    expect(page.find('[role="alert"]').exists()).toBe(false)
    page.unmount()
  })

  it('discards delayed inbox and preferences from a previous account', async () => {
    const oldList = pending<ReturnType<typeof inbox>>()
    const oldSettings = pending<typeof preferences>()
    request.mockReturnValueOnce(oldList.promise).mockReturnValueOnce(oldSettings.promise)
      .mockResolvedValueOnce(inbox(20)).mockResolvedValueOnce(preferences)
    const { page, session, promotions } = await render()
    session.account = { ...customer, id: 2, csrf: 'second-fixture' }
    await flushPromises()
    oldList.resolve(inbox(10, 6))
    oldSettings.resolve({ ...preferences, promotions: true })
    await flushPromises()
    expect(page.get('article').text()).toContain('Notice 20')
    expect(session.unreadNotifications).toBe(1)
    expect(promotions().element.checked).toBe(false)
    session.account = null
    await flushPromises()
    expect(page.find('article').exists()).toBe(false)
    expect(page.find('form').exists()).toBe(false)
    page.unmount()
  })

  it('ignores unmounted inbox results and never loads customer preferences for staff', async () => {
    const response = pending<ReturnType<typeof inbox>>()
    request.mockReturnValueOnce(response.promise)
    const { page, session } = await render('admin')
    page.unmount()
    response.resolve(inbox(10, 5))
    await flushPromises()
    expect(session.unreadNotifications).toBe(0)
    expect(request.mock.calls).toEqual([[list]])
  })

  it('keeps a new account independent from pending save and mark responses', async () => {
    const save = pending<typeof preferences>()
    const read = pending<{ ok: boolean }>()
    request.mockResolvedValueOnce(inbox(11)).mockResolvedValueOnce(preferences)
      .mockReturnValueOnce(save.promise).mockReturnValueOnce(read.promise)
      .mockResolvedValueOnce(inbox(22, 3)).mockResolvedValueOnce(preferences)
    const { page, session, button, promotions } = await render()
    await promotions().setValue(true)
    await page.get('form').trigger('submit')
    await button('Mark all as read').trigger('click')
    expect(request).toHaveBeenCalledWith('market/notifications/read', { body: {}, csrf: customer.csrf })
    session.account = { ...customer, id: 2 }
    await flushPromises()
    save.resolve({ ...preferences, promotions: true })
    read.resolve({ ok: true })
    await flushPromises()
    expect(page.text()).not.toContain('Preferences saved')
    expect(page.text()).not.toContain('Notice 11')
    expect(promotions().element.checked).toBe(false)
    expect(button('Mark as read').element.disabled).toBe(false)
    expect(session.unreadNotifications).toBe(3)
    expect(request).toHaveBeenCalledTimes(6)
    page.unmount()
  })

  it('does not overwrite a newer badge with an old read reconciliation after navigation', async () => {
    const badge = pending<{ unread: number }>()
    request.mockResolvedValueOnce(inbox(11)).mockResolvedValueOnce({ ok: true }).mockReturnValueOnce(badge.promise)
    const { page, session, button } = await render('admin')
    await button('Mark as read').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('market/notifications/unread')
    page.unmount()
    session.unreadNotifications = 4
    badge.resolve({ unread: 0 })
    await flushPromises()
    expect(session.unreadNotifications).toBe(4)
  })

  it('preserves older pages on read failure and reconciles single and all read counts', async () => {
    request.mockResolvedValueOnce(inbox(42, 2, 42)).mockResolvedValueOnce(inbox(33, 2))
      .mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ unread: 1 }).mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(new Error())
    const { page, session, button } = await render('admin')
    await button('Show older notifications').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(list + '&before=42')
    expect(page.findAll('article')).toHaveLength(2)
    await button('Mark as read').trigger('click')
    await flushPromises()
    expect(page.findAll('article button')).toHaveLength(2)
    expect(session.unreadNotifications).toBe(2)
    await button('Mark as read').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('market/notifications/read', { body: { event_id: 42 }, csrf: customer.csrf })
    expect(page.findAll('article button')).toHaveLength(1)
    expect(session.unreadNotifications).toBe(1)
    await button('Mark all as read').trigger('click')
    await flushPromises()
    expect(page.findAll('article button')).toHaveLength(0)
    expect(button('Mark all as read').element.disabled).toBe(true)
    expect(session.unreadNotifications).toBe(0)
    expect(page.find('[role="alert"]').exists()).toBe(true)
    page.unmount()
  })
})
