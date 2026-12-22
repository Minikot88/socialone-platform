import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { beforeEach, expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import CustomerAccount from '../app/features/customer/pages/CustomerAccount.vue'
import { makeI18n } from '../app/i18n'
import { useSession } from '../app/stores/session'
import type { User } from '../app/adapters/http/api'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: apiMock,
}))

beforeEach(() => apiMock.mockReset())

it('loads the newly selected account section when Vue Router reuses the same page component', async () => {
  apiMock.mockResolvedValue({ sessions: [{ public_id: 'current', current: true, expires_at: '2026-12-20T00:00:00Z' }] })
  const pinia = createPinia()
  setActivePinia(pinia)
  useSession().account = { id: 7, role: 'customer', csrf: 'test-csrf', permissions: [] } as User
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/profile', component: CustomerAccount, props: { page: 'profile' } },
    { path: '/sessions', component: CustomerAccount, props: { page: 'sessions' } },
  ] })
  await router.push('/profile')
  const wrapper = mount({ components: { RouterView }, template: '<RouterView />' }, {
    global: { plugins: [router, pinia, await makeI18n('th')], components: { LocaleLink } },
  })
  await flushPromises()
  expect(apiMock).not.toHaveBeenCalled()

  await router.push('/sessions')
  await flushPromises()

  expect(apiMock).toHaveBeenCalledOnce()
  expect(apiMock).toHaveBeenCalledWith('customer/sessions')
  expect(wrapper.text()).toContain('เซสชันปัจจุบัน')
  wrapper.unmount()
})
