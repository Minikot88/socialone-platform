import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, onMounted } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import { api, type User } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

const account: User = {
  id: 42, name: 'Local customer', role: 'customer', email: 'customer@example.test',
  csrf: 'session-one', balance: 0, membership: 'standard', permissions: [],
}
const renewed = { ...account, csrf: 'session-two' }
const guest = { user: null }
const json = (data: unknown, status = 200) => Response.json(data, { status })
const rejected = () => json({ error: 'Request unauthorized' }, 401)
const privateView = defineComponent({ template: '<h1>Private account page</h1>' })
const membership = defineComponent({
  setup() { onMounted(() => { void api('market/account/benefits').catch(() => undefined) }) },
  template: '<h1>Private membership page</h1>',
})

async function renderShell(fetcher: (endpoint: string) => Promise<Response>) {
  const transport = vi.fn(fetcher)
  vi.stubGlobal('fetch', transport)
  const pinia = createPinia()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale/sessions', component: privateView, meta: { account: true, customer: true } },
      { path: '/:locale/membership', component: membership, meta: { account: true, customer: true } },
      { path: '/:locale/:pathMatch(.*)*', component: privateView },
    ],
  })
  await router.push('/en/sessions')
  const page = mount(App, { global: {
    plugins: [pinia, router, await makeI18n('en')], components: { LocaleLink },
    stubs: { LanguageSwitcher: true, CustomerNavigation: true, SearchBreadcrumbs: true, Toaster: true },
  } })
  await flushPromises()
  return { page, router, session: useSession(pinia), transport }
}

describe('expired browser session', () => {
  beforeEach(() => { document.documentElement.lang = 'en' })
  afterEach(() => vi.unstubAllGlobals())

  it('replaces protected content and the account menu with sign-in after in-app navigation returns 401', async () => {
    let revoked = false
    const { page, router, session } = await renderShell(async endpoint => {
      if (endpoint === '/api/v1/me') return json(revoked ? guest : { user: account })
      if (endpoint === '/api/v1/market/account/benefits') return rejected()
      return json({ unread: 3 })
    })
    try {
      expect(page.find('.header-account').exists()).toBe(true)
      expect(session.unreadNotifications).toBe(3)
      revoked = true
      await router.push('/en/membership')
      await flushPromises()
      expect(page.find('.login-panel [role="alert"]').exists()).toBe(true)
      expect(page.get('.login-panel [role="alert"]').text()).toBe('Your session expired. Sign in again to continue.')
      expect(page.find('.header-account').exists()).toBe(false)
      expect(page.find('.customer-main').exists()).toBe(false)
      expect(session.unreadNotifications).toBe(0)
      expect(router.currentRoute.value.path).toBe('/en/membership')
    } finally { page.unmount() }
  })

  it('protects a newer sign-in to the same account from a late unauthorized response', async () => {
    let finishOldRequest: (result: Response) => void = () => undefined
    const deferred = new Promise<Response>(resolve => { finishOldRequest = resolve })
    const { page, session, transport } = await renderShell(async endpoint => {
      if (endpoint === '/api/v1/customer/sessions') return deferred
      if (endpoint === '/api/v1/me') return json({ user: account })
      if (endpoint === '/api/v1/login') return json({ user: renewed })
      return json({ unread: 0 })
    })
    try {
      const oldRequest = api('customer/sessions')
      await session.login(account.email, 'new-synthetic-login')
      finishOldRequest(rejected())
      await expect(oldRequest).rejects.toThrow('Sign in to continue.')
      expect(session.account?.csrf).toBe(renewed.csrf)
      expect(transport.mock.calls.filter(([endpoint]) => endpoint === '/api/v1/me')).toHaveLength(1)
      expect(page.find('.login-panel').exists()).toBe(false)
    } finally { page.unmount() }
  })

  it('keeps a valid session when identity confirmation succeeds and handles login errors normally', async () => {
    const { page, session, transport } = await renderShell(async endpoint => {
      if (endpoint === '/api/v1/me') return json({ user: account })
      if (endpoint === '/api/v1/password' || endpoint === '/api/v1/login') return rejected()
      return json({ unread: 0 })
    })
    try {
      await expect(api('password', { body: {}, csrf: account.csrf })).rejects.toThrow('Sign in to continue.')
      expect(session.account?.csrf).toBe(account.csrf)
      await expect(session.login(account.email, 'invalid-synthetic-login')).rejects.toThrow('Sign in to continue.')
      expect(transport.mock.calls.filter(([endpoint]) => endpoint === '/api/v1/me')).toHaveLength(2)
      expect(page.find('.login-panel').exists()).toBe(false)
    } finally { page.unmount() }
  })

  it('ignores an identity check that completes after a newer sign-in', async () => {
    let finishCheck: (result: Response) => void = () => undefined
    const pendingCheck = new Promise<Response>(resolve => { finishCheck = resolve })
    let firstIdentity = true
    const { page, session, transport } = await renderShell(async endpoint => {
      if (endpoint === '/api/v1/me') {
        if (!firstIdentity) return pendingCheck
        firstIdentity = false
        return json({ user: account })
      }
      if (endpoint === '/api/v1/customer/sessions') return rejected()
      if (endpoint === '/api/v1/login') return json({ user: renewed })
      return json({ unread: 0 })
    })
    try {
      const oldRequest = api('customer/sessions')
      await flushPromises()
      expect(transport.mock.calls.filter(([endpoint]) => endpoint === '/api/v1/me')).toHaveLength(2)
      await session.login(account.email, 'new-synthetic-login')
      finishCheck(json(guest))
      await expect(oldRequest).rejects.toThrow('Sign in to continue.')
      expect(session.account?.csrf).toBe(renewed.csrf)
      expect(page.find('.login-panel').exists()).toBe(false)
    } finally { page.unmount() }
  })
})
