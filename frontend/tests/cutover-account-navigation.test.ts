import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication } from '../legacy/application'
import type { User } from '../app/adapters/http/api'

const customer: User = { id: 8, name: 'Local customer', email: 'customer@example.test', role: 'customer',
  membership: 'Member', balance: 0, csrf: 'fixture', permissions: [] }
const staff: User = { ...customer, id: 10, name: 'Local staff', role: 'admin', permissions: ['catalog'] }
let app: App | undefined
let account: User | null
let loginAccount: User

const fetchApi = vi.fn(async (input: string, request?: RequestInit) => {
  const endpoint = input.split('?')[0]
  const json = (data: unknown) => Response.json(data, { headers: { 'X-SocialOne-Fixtures': '1' } })
  if (endpoint === '/api/v1/login' && request?.method === 'POST') {
    account = loginAccount
    return json({ user: account })
  }
  if (endpoint === '/api/v1/me') return json({ user: account })
  if (endpoint === '/api/v1/market/account/locale') return json({ configured: false })
  if (endpoint === '/api/v1/market/notifications/unread') return json({ unread: 0 })
  if (endpoint === '/api/v1/customer/dashboard') {
    return json({ metrics: { name: customer.name, membership: customer.membership, orders: 0, unread: 0, balance: 0, spent: 0 },
      recent: [], announcements: [] })
  }
  if (endpoint === '/api/v1/market/account/benefits') return json({ activity_points: 0 })
  if (endpoint === '/api/v1/market/preferences') return json({ game_updates: true, promotions: false })
  if (endpoint === '/api/v1/customer/history/orders') return json({ items: [], more: false })
  if (endpoint === '/api/v1/admin-center/menus') return json({ menus: [], review: false, approve: false })
  if (endpoint === '/api/v1/admin-center/lists/dashboard') return json({ rows: [], total: 0, page: 1, size: 25 })
  if (endpoint === '/api/v1/affiliate/staff/offers') return json({ offers: [] })
  throw new Error('Unexpected fixture endpoint: ' + input)
})

beforeEach(() => {
  account = null
  loginAccount = customer
  fetchApi.mockClear()
  vi.stubGlobal('fetch', fetchApi)
  localStorage.clear()
  document.body.innerHTML = '<div id="app"></div>'
})

afterEach(() => {
  app?.unmount()
  app = undefined
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.fixtures
})

async function open(path: string) {
  history.replaceState({}, '', '/v4' + path)
  const application = await createApplication(path)
  app = application.app
  app.mount('#app')
  await flushPromises()
  return application.router
}

it('keeps login disabled on an early identity failure and retries with a fresh request', async () => {
  fetchApi.mockRejectedValueOnce(new Error('connection lost'))
  await open('/th/login')
  const checks = () => fetchApi.mock.calls.filter(([url]) => url === '/api/v1/me').length
  const submit = document.querySelector<HTMLButtonElement>('.login-panel form button[type="submit"]')!
  expect(checks()).toBe(1)
  expect(submit.disabled).toBe(true)
  expect(document.querySelector('.login-panel [role="alert"]')).toBeTruthy()
  document.querySelector<HTMLButtonElement>('.login-panel [data-auth-retry]')!.click()
  await flushPromises()
  expect(checks()).toBe(2)
  expect(submit.disabled).toBe(false)
  expect(document.querySelector('.login-panel [role="alert"]')).toBeNull()
})

function submitLogin() {
  const form = document.querySelector<HTMLFormElement>('.login-panel form')!
  expect(form.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
}

function accountLinks(locale: string) {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.account-nav a')]
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) expect(link.getAttribute('href')).toMatch(new RegExp(`^/v4/${locale}/`))
  return links
}

it('keeps customer sign-in and Social order history in Vue even with an old destination in the query', async () => {
  const previousDestination = encodeURIComponent('http://localhost:18014/legacy/')
  const router = await open('/th/login?next=' + previousDestination)
  submitLogin()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/th/account'))
  expect(accountLinks('th').some(link => link.getAttribute('href') === '/v4/th/account')).toBe(true)
  const orders = accountLinks('th').find(link => link.getAttribute('href') === '/v4/th/orders')
  expect(orders).toBeDefined()
  orders!.click()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/th/orders'))
  await vi.waitFor(() => expect(fetchApi).toHaveBeenCalledWith(expect.stringContaining('/api/v1/customer/history/orders?kind=social'), expect.anything()))
})

it.each(['catalog', 'support'])('keeps staff sign-in and allowed account destinations in Vue for %s', async permission => {
  loginAccount = { ...staff, permissions: [permission] }
  const router = await open('/en/login')
  submitLogin()
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/en/admin'))
  const affiliate = accountLinks('en').find(link => link.getAttribute('href') === '/v4/en/admin/affiliate')
  if (permission === 'catalog') {
    expect(affiliate).toBeDefined()
    affiliate!.click()
    await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/en/admin/affiliate'))
    await vi.waitFor(() => expect(fetchApi).toHaveBeenCalledWith('/api/v1/affiliate/staff/offers', expect.anything()))
  } else {
    expect(affiliate).toBeUndefined()
  }
})

it('keeps service simulation unavailable on port 8000 even when fixtures are reported', async () => {
  account = customer
  const router = await open('/th/dashboard')
  vi.stubGlobal('location', { ...location, hostname: '127.0.0.1', port: '8000' })
  expect(document.documentElement.dataset.fixtures).toBe('true')
  await router.push('/th/service-simulation')
  await vi.waitFor(() => expect(document.querySelector('main .surface[role="status"]')?.textContent).toBe('ไม่พร้อมให้บริการ'))
  expect(document.querySelector('main form')).toBeNull()
  expect(fetchApi.mock.calls.some(([url]) => ['/api/v1/services', '/api/v1/quote', '/api/v1/mock-orders'].includes(url))).toBe(false)
})
