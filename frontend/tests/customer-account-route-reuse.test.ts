import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { beforeEach, expect, it, vi } from 'vitest'
import LocaleLink from '../src/components/LocaleLink.vue'
import CustomerAccount from '../src/pages/CustomerAccount.vue'
import { makeI18n } from '../src/i18n'
import { useSession } from '../src/stores/session'
import type { User } from '../src/services/api'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../src/services/api', async importOriginal => ({
  ...await importOriginal<typeof import('../src/services/api')>(), api: apiMock,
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
