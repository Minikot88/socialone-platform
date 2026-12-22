import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import CustomerAccount from '../app/features/customer/pages/CustomerAccount.vue'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import { useSession } from '../app/stores/session'
import type { User } from '../app/adapters/http/api'

const apiMock = vi.hoisted(() => vi.fn())
const currentSession = { public_id: 'current', current: true, expires_at: '2026-12-20T00:00:00Z' }
const otherSession = { ...currentSession, public_id: 'other', current: false }
const refreshError = 'ยังโหลดรายการเซสชันล่าสุดไม่ได้ กรุณาโหลดรายการอีกครั้ง'
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: apiMock,
}))

beforeEach(() => {
  apiMock.mockReset()
})

async function mountSessions() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useSession().account = { id: 7, role: 'customer', csrf: 'test-csrf', permissions: [] } as User
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: CustomerAccount, props: { page: 'sessions' } }] })
  await router.push('/th/sessions')
  const wrapper = mount(CustomerAccount, { props: { page: 'sessions' }, global: {
    plugins: [router, pinia, await makeI18n('th')], components: { LocaleLink },
  } })
  await flushPromises()
  return wrapper
}

it('uses localized customer copy instead of showing raw backend errors', async () => {
  apiMock.mockRejectedValue(new Error('database connection refused'))
  const wrapper = await mountSessions()
  expect(wrapper.get('[role="alert"]').text()).toContain('อีกครั้ง')
  expect(wrapper.get('[role="alert"]').text()).not.toContain('database connection refused')
  expect(wrapper.get('button').text()).toBe('ลองอีกครั้ง')
  wrapper.unmount()
})

it('keeps the saved confirmation and retries only the read after a failed session refresh', async () => {
  apiMock.mockResolvedValueOnce({ sessions: [currentSession, otherSession] })
    .mockResolvedValueOnce({ revoked: 1 })
    .mockRejectedValueOnce(new Error('database connection refused'))
    .mockRejectedValueOnce(new Error('database connection refused'))
    .mockResolvedValueOnce({ sessions: [currentSession] })
  const wrapper = await mountSessions()

  await wrapper.get('ul button').trigger('click')
  await flushPromises()

  expect(apiMock).toHaveBeenNthCalledWith(2, 'customer/sessions/revoke', { body: { session_id: 'other' }, csrf: 'test-csrf' })
  expect(wrapper.get('[role="status"]').text()).toBe('บันทึกแล้ว')
  expect(wrapper.get('[role="alert"]').text()).toBe(refreshError)
  expect(wrapper.find('.customer-account-panel').exists()).toBe(false)
  expect(wrapper.get('button').text()).toBe('ลองอีกครั้ง')

  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role="status"]').text()).toBe('บันทึกแล้ว')
  expect(wrapper.get('[role="alert"]').text()).toBe(refreshError)
  expect(wrapper.find('.customer-account-panel').exists()).toBe(false)

  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(apiMock.mock.calls.slice(2)).toEqual([
    ['customer/sessions'], ['customer/sessions'], ['customer/sessions'],
  ])
  expect(wrapper.get('[role="status"]').text()).toBe('บันทึกแล้ว')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.findAll('.customer-list li')).toHaveLength(1)
  expect(wrapper.get('.customer-list li strong').text()).toBe('เซสชันปัจจุบัน')
  expect(wrapper.get('button').attributes()).toHaveProperty('disabled')
  wrapper.unmount()
})

it('reports a rejected revoke without showing the refresh retry', async () => {
  apiMock.mockResolvedValueOnce({ sessions: [currentSession, otherSession] })
    .mockRejectedValueOnce(new Error('database connection refused'))
  const wrapper = await mountSessions()
  await wrapper.get('ul button').trigger('click')
  await flushPromises()

  expect(apiMock).toHaveBeenCalledTimes(2)
  expect(wrapper.find('[role="status"]').exists()).toBe(false)
  expect(wrapper.get('[role="alert"]').text()).toBe('ดำเนินการนี้ไม่สำเร็จ โปรดลองอีกครั้ง')
  expect(wrapper.get('ul button').attributes()).not.toHaveProperty('disabled')
  expect(wrapper.findAll('button').map(button => button.text())).not.toContain('ลองอีกครั้ง')
  wrapper.unmount()
})

it('provides customer request-failure text in every supported locale', async () => {
  const packs = await Promise.all(locales.map(async ({ code }) => [code, (await messagesFor(code)).customer] as const))
  for (const [code, customer] of packs) {
    expect((customer as Record<string, string>).requestFailed, `${code} requestFailed`).toBeTruthy()
    expect((customer as Record<string, string>).sessionsRefreshFailed, `${code} sessionsRefreshFailed`).toBeTruthy()
  }
})
