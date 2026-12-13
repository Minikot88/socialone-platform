import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.vue'
import LocaleLink from '../src/components/LocaleLink.vue'
import { defaultWebsiteSettings } from '../src/services/website'
import { makeI18n } from '../src/i18n'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../src/services/api', () => ({ api: apiMock, observeUnauthorized: vi.fn() }))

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
    if (endpoint === 'market/account/locale') return { locale: 'th', configured: false }
    if (endpoint === 'market/notifications/unread') return { unread: 0 }
    return {}
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale(th|en)/login', component: view },
      { path: '/:locale(th|en)/dashboard', component: view, meta: { account: true, customer: true } },
      { path: '/:locale(th|en)/account', component: view, meta: { account: true, customer: true } },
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
      expect(router.currentRoute.value.fullPath).toBe('/th/dashboard')
    } finally { wrapper.unmount() }
  })

  it('keeps an authenticated customer on the protected page opened before sign-in', async () => {
    const { wrapper, router } = await renderLogin('/en/account?tab=security')
    try {
      await submitLogin(wrapper)
      expect(router.currentRoute.value.fullPath).toBe('/en/account?tab=security')
    } finally { wrapper.unmount() }
  })
})
