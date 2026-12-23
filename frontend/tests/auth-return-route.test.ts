import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { defaultWebsiteSettings } from '../app/services/website'
import { makeI18n } from '../app/i18n'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, observeUnauthorized: vi.fn() }))

const view = defineComponent({ template: '<h1>Protected test view</h1>' })
const customer = {
  id: 17, name: 'QA customer', email: 'customer@example.test', role: 'customer', csrf: 'qa-csrf',
  balance: 0, membership: 'standard', permissions: [],
}

async function renderLogin(path: string) {
  localStorage.clear()
  apiMock.mockReset().mockImplementation(async (endpoint: string) => {
    if (endpoint === 'me') return { user: null }
    if (endpoint === 'website') return { value: defaultWebsiteSettings }
    if (endpoint === 'login') return { user: customer }
    if (endpoint === 'register') return { user: customer }
    if (endpoint === 'market/account/locale') return { locale: 'th', configured: false }
    if (endpoint === 'market/notifications/unread') return { unread: 0 }
    return {}
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale(th|en)/login', component: view },
      { path: '/:locale(th|en)/register', component: view },
      { path: '/:locale(th|en)/dashboard', component: view, meta: { account: true, customer: true } },
      { path: '/:locale(th|en)/account', component: view, meta: { account: true, customer: true, unifiedAccount: true } },
      { path: '/:locale(th|en)/history', component: view, meta: { account: true, customer: true } },
      { path: '/:locale(th|en)/support', component: view, meta: { account: true, customer: true } },
      { path: '/:locale(th|en)/admin', component: view, meta: { account: true } },
      { path: '/:locale/:pathMatch(.*)*', component: view },
    ],
  })
  await router.push(path)
  const wrapper = mount(App, {
    attachTo: document.body,
    global: {
      plugins: [createPinia(), router, await makeI18n('th')],
      components: { LocaleLink },
      stubs: {
        SharedHeader: true, PwaInstallPrompt: true, PwaNetworkStatus: true,
        PwaUpdateNotice: true, CustomerNavigation: true, SearchBreadcrumbs: true, Toaster: true,
      },
    },
  })
  await flushPromises()
  return { wrapper, router }
}

async function submitLogin(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('.login-panel input[type="email"]').setValue(customer.email)
  await wrapper.get('.login-panel input[type="password"]').setValue('synthetic-only-password')
  await wrapper.get('.login-panel form').trigger('submit')
  await flushPromises()
}

describe('safe customer login return routes', () => {
  beforeEach(() => { document.documentElement.lang = 'th' })
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('preserves the locale and query for an explicitly requested internal customer route', async () => {
    const { wrapper, router } = await renderLogin('/th/login?next=%2Fen%2Fhistory%3Ffilter%3Dgame')
    try {
      await submitLogin(wrapper)
      expect(router.currentRoute.value.fullPath).toBe('/en/history?filter=game')
    } finally { wrapper.unmount() }
  })

  it.each([
    'https://localhost:18014/v4/th/admin',
    '//localhost:18014/v4/th/admin',
    'http://localhost:8000/v4/en/account',
    '/th/admin',
    '/th/games',
  ])('rejects unsafe or unauthorized next values: %s', async next => {
    const { wrapper, router } = await renderLogin('/th/login?next=' + encodeURIComponent(next))
    try {
      await submitLogin(wrapper)
      expect(router.currentRoute.value.fullPath).toBe('/th/account')
    } finally { wrapper.unmount() }
  })

  it('keeps an authenticated customer on the protected page opened before sign-in', async () => {
    const { wrapper, router } = await renderLogin('/en/account?tab=security')
    try {
      await submitLogin(wrapper)
      expect(router.currentRoute.value.fullPath).toBe('/en/account?tab=security')
    } finally { wrapper.unmount() }
  })

  it('keeps an allowed account section in a login return target', async () => {
    const { wrapper, router } = await renderLogin('/th/login?next=' + encodeURIComponent('/en/account#security'))
    try {
      await submitLogin(wrapper)
      expect(router.currentRoute.value.fullPath).toBe('/en/account#security')
    } finally { wrapper.unmount() }
  })

  it('reveals the password on request and restores the concealed state without persisting the password', async () => {
    const { wrapper } = await renderLogin('/th/login')
    try {
      const password = wrapper.get<HTMLInputElement>('.login-panel input[name="password"]')
      const toggle = wrapper.get('.login-panel .auth-password-toggle')
      await password.setValue('synthetic-test-password')
      await toggle.trigger('click')
      expect(password.attributes('type')).toBe('text')
      expect(toggle.attributes('aria-pressed')).toBe('true')
      await toggle.trigger('click')
      expect(password.attributes('type')).toBe('password')
      expect(password.element.value).toBe('synthetic-test-password')
      expect(wrapper.get('.auth-remember input').attributes()).toHaveProperty('disabled')
      expect(JSON.stringify(Object.entries(localStorage))).not.toContain('synthetic-test-password')
    } finally { wrapper.unmount() }
  })

  it('carries the game and package through the registration link and clears the password input', async () => {
    const { wrapper, router } = await renderLogin('/th/login?game=5#package-11')
    try {
      await wrapper.get('.login-panel input[name="password"]').setValue('synthetic-test-password')
      const link = wrapper.get('.auth-switch a')
      expect(link.attributes('href')).toBe('/th/register?game=5#package-11')
      await link.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.fullPath).toBe('/th/register?game=5#package-11')
      expect(wrapper.get<HTMLInputElement>('form[data-auth-form="register"] input[name="password"]').element.value).toBe('')
    } finally { wrapper.unmount() }
  })

  it('checks the policies and confirmation before passing registration to the unchanged session contract', async () => {
    const { wrapper, router } = await renderLogin('/th/register')
    try {
      const form = wrapper.get('form[data-auth-form="register"]')
      await form.get('input[name="name"]').setValue('QA Customer')
      await form.get('input[name="email"]').setValue(customer.email)
      await form.get('input[name="password"]').setValue('SyntheticTestPassword42!')
      await form.get('input[name="confirm-password"]').setValue('mismatch')
      expect(Number(form.get<HTMLMeterElement>('meter').element.value)).toBe(3)
      await form.trigger('submit')
      expect(form.get('[role="alert"]').exists()).toBe(true)
      expect(apiMock.mock.calls.some(([endpoint]) => endpoint === 'register')).toBe(false)
      await form.get('input[name="confirm-password"]').setValue('SyntheticTestPassword42!')
      await form.trigger('submit')
      expect(apiMock.mock.calls.some(([endpoint]) => endpoint === 'register')).toBe(false)
      await form.get('input[type="checkbox"]').setValue(true)
      await form.trigger('submit')
      await flushPromises()
      expect(apiMock).toHaveBeenCalledWith('register', { body: {
        name: 'QA Customer', email: customer.email, password: 'SyntheticTestPassword42!', referral: '',
      } })
      expect(router.currentRoute.value.fullPath).toBe('/th/account')
    } finally { wrapper.unmount() }
  })

  it('shows a neutral credential error without exposing the backend diagnostic', async () => {
    const { wrapper } = await renderLogin('/th/login')
    try {
      apiMock.mockRejectedValueOnce(Object.assign(new Error('hidden account diagnostic'), { status: 401 }))
      await submitLogin(wrapper)
      expect(wrapper.get('.login-panel [role="alert"]').text()).not.toContain('hidden account diagnostic')
      expect(wrapper.get('.login-panel [role="alert"]').text()).toContain('เข้าสู่ระบบไม่สำเร็จ')
    } finally { wrapper.unmount() }
  })

  it('renders the expired-session state from the canonical login route', async () => {
    const { wrapper } = await renderLogin('/th/login?expired=1')
    try {
      expect(wrapper.get('.login-panel [role="alert"]').text()).toContain('เซสชันหมดอายุ')
      expect(wrapper.get('form[data-auth-form="login"]').exists()).toBe(true)
    } finally { wrapper.unmount() }
  })
})
