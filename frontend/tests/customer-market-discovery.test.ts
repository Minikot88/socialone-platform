import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { makeI18n } from '../app/i18n'
import CustomerDashboard from '../app/features/customer/pages/CustomerDashboard.vue'
import CustomerSaved from '../app/features/favorites/pages/CustomerSaved.vue'
import Portal from '../app/features/admin-operations/pages/Portal.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import { api, money, type User } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: vi.fn(),
}))

const request = vi.mocked(api)
const stubs = { LocaleLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' } }
const customer = (id: number, csrf = 'test-' + id) => ({ id, role: 'customer', csrf } as User)
const catalog = {
  games: [{ id: 17, name: 'Skyward Quest' }, { id: 18, name: 'Track City' }],
  term_sync: { at: '2026-12-12T06:00:00Z', games: 2, packages: 4 },
}

async function openFollowedGames(snapshot?: PublicData) {
  const pinia = createPinia()
  const session = useSession(pinia)
  session.account = customer(1)
  const wrapper = mount(CustomerSaved, {
    props: { page: 'followedGames' },
    global: { plugins: [pinia, await makeI18n('en')], stubs, provide: { [PublicKey]: shallowRef(snapshot) } },
  })
  await flushPromises()
  return { wrapper, session }
}

enableAutoUnmount(afterEach)
beforeEach(() => { request.mockReset() })
afterEach(() => {
  delete document.documentElement.dataset.fixtures
  vi.unstubAllGlobals()
})

it.each([
  { hostname: '127.0.0.1', port: '18014', marker: 'true', visible: false },
  { hostname: '127.0.0.1', port: '18015', marker: 'false', visible: false },
  { hostname: 'socialone.example', port: '18015', marker: 'true', visible: false },
  { hostname: '127.0.0.1', port: '18015', marker: 'true', visible: true },
])('gates wallet activity on $hostname:$port with fixture marker $marker', async ({ hostname, port, marker, visible }) => {
  vi.stubGlobal('location', { hostname, port })
  document.documentElement.dataset.fixtures = marker
  request.mockResolvedValue({
    metrics: { name: 'Customer', balance: 0, membership: 'Member', orders: 0, spent: 0, unread: 0 },
    recent: [{ kind: 'game_order', reference: '1', amount: 876543, created: '2026-12-12T00:00:00Z' }],
    announcements: [],
  })
  const wrapper = mount(CustomerDashboard, { global: { plugins: [await makeI18n('th')], stubs } })
  await flushPromises()

  expect(wrapper.text().includes(money(876543))).toBe(visible)
  expect(wrapper.find('.customer-wallet-activity').exists()).toBe(visible)
  if (visible) expect(wrapper.get('.customer-wallet-activity').text()).toContain('เครดิตทดลองบนเครื่อง')
  expect(wrapper.get('a[href="/history"]').text()).toBeTruthy()
  expect(wrapper.get('.customer-discover').findAll('a').map(link => link.attributes('href'))).toEqual([
    '/games', '/services', '/shop', '/game-accounts', '/offers/gear', '/offers/membership',
  ])
  expect(request).toHaveBeenCalledExactlyOnceWith('customer/dashboard')
})

it('loads synced games without writes and follows only the selected game on submit', async () => {
  request.mockImplementation(async endpoint => {
    if (endpoint === 'market/follows') return { games: [] }
    if (endpoint === 'game-store') return { games: [] }
    if (endpoint === 'market/catalog') return catalog
    throw new Error('Unexpected request: ' + endpoint)
  })
  const { wrapper } = await openFollowedGames()

  expect(wrapper.get('a[href="/games"]').text()).toBeTruthy()
  expect(wrapper.get('select').attributes('disabled')).toBeUndefined()
  expect(wrapper.findAll('option').map(option => option.text())).toContain('Skyward Quest')
  expect(request.mock.calls).toEqual([['market/follows'], ['game-store'], ['market/catalog']])
  await wrapper.get('select').setValue('Skyward Quest')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(request).toHaveBeenNthCalledWith(4, 'market/follows', {
    body: { game: 'Skyward Quest', enabled: true }, csrf: 'test-1',
  })
})

it('uses the hydrated synced catalog even if the legacy read fails', async () => {
  request.mockResolvedValueOnce({ games: [] }).mockRejectedValueOnce(new Error('legacy failed'))
  const { wrapper } = await openFollowedGames({
    locale: 'en', page: 'followedGames', fixtures: true,
    catalog: {
      ...catalog,
      games: catalog.games.map(game => ({ ...game, source: 'live', category: null, price: null })),
      services: [],
    },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  expect(request.mock.calls).toEqual([['market/follows'], ['game-store']])
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.get('select').text()).toContain('Skyward Quest')
})

it.each([false, true])('retries a failed synced read after a legacy read (rejected: %s)', async legacyRejected => {
  let syncedReads = 0
  request.mockImplementation(async endpoint => {
    if (endpoint === 'market/follows') return { games: [] }
    if (endpoint === 'game-store') {
      if (legacyRejected) throw new Error('private legacy error')
      return { games: [] }
    }
    if (endpoint === 'market/catalog' && ++syncedReads > 1) return catalog
    throw new Error('private sync error')
  })
  const reads = [['market/follows'], ['game-store'], ['market/catalog']]
  const { wrapper } = await openFollowedGames()

  expect(request.mock.calls).toEqual(reads)
  expect(wrapper.get('[role="alert"]').text()).toContain('Please try again')
  expect(wrapper.text()).not.toContain('private sync error')
  expect(wrapper.text()).not.toContain('No records found')
  expect(wrapper.get('select').attributes('disabled')).toBeDefined()
  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()

  expect(request.mock.calls).toEqual([...reads, ...reads])
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.get('select').attributes('disabled')).toBeUndefined()
  expect(wrapper.get('select').text()).toContain('Skyward Quest')
})

it.each([
  { source: 'without a sync marker', syncedCatalog: { games: [] } },
  { source: 'with a sync marker', syncedCatalog: { games: [], term_sync: { at: null, games: 0, packages: 0 } } },
])('shows the empty state when both catalog reads succeed $source', async ({ syncedCatalog }) => {
  request.mockResolvedValueOnce({ games: [] })
    .mockResolvedValueOnce({ games: [] }).mockResolvedValueOnce(syncedCatalog)
  const { wrapper } = await openFollowedGames()
  expect(request.mock.calls).toEqual([['market/follows'], ['game-store'], ['market/catalog']])
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.text()).toContain('No records found')
  expect(wrapper.get('select').attributes('disabled')).toBeDefined()
})

it('needs a synced catalog when the legacy read fails', async () => {
  request.mockResolvedValueOnce({ games: [] })
    .mockRejectedValueOnce(new Error('legacy failed'))
    .mockResolvedValueOnce({ games: [{ id: 20, name: 'Unverified in this catalog' }] })
  const { wrapper } = await openFollowedGames()
  expect(request.mock.calls).toEqual([['market/follows'], ['game-store'], ['market/catalog']])
  expect(wrapper.get('[role="alert"] button').exists()).toBe(true)
  expect(wrapper.text()).not.toContain('Unverified in this catalog')
})

it('retries catalog reads after a confirmed follow without repeating the write', async () => {
  request.mockResolvedValueOnce({ games: [] }).mockResolvedValueOnce(catalog)
    .mockResolvedValueOnce({ enabled: true })
    .mockResolvedValueOnce({ games: ['skyward quest'] }).mockResolvedValueOnce({ games: [] })
    .mockRejectedValueOnce(new Error('sync failed'))
    .mockResolvedValueOnce({ games: ['skyward quest'] }).mockResolvedValueOnce({ games: [] })
    .mockResolvedValueOnce(catalog)
  const { wrapper } = await openFollowedGames()

  await wrapper.get('select').setValue('Skyward Quest')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('Please try again')
  expect(wrapper.get('li').text()).toContain('skyward quest')
  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()

  expect(request.mock.calls.filter(([, options]) => options?.body)).toEqual([
    ['market/follows', { body: { game: 'Skyward Quest', enabled: true }, csrf: 'test-1' }],
  ])
  expect(wrapper.get('li a > span').text()).toBe('Skyward Quest')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
})

it.each([
  { identity: 'another customer', nextCustomer: customer(2) },
  { identity: 'a new session for the same customer', nextCustomer: customer(1, 'rotated') },
])('ignores a late catalog response after switching to $identity', async ({ nextCustomer }) => {
  let finishCatalog!: (value: typeof catalog) => void
  const pendingCatalog = new Promise<typeof catalog>(resolve => { finishCatalog = resolve })
  request.mockResolvedValueOnce({ games: ['skyward quest'] }).mockResolvedValueOnce({ games: [] })
    .mockReturnValueOnce(pendingCatalog)
    .mockResolvedValueOnce({ games: ['current game'] }).mockResolvedValueOnce({ games: [{ id: 9, name: 'Current Game' }] })
  const { wrapper, session } = await openFollowedGames()
  expect(request).toHaveBeenLastCalledWith('market/catalog')

  session.account = nextCustomer
  await flushPromises()
  finishCatalog(catalog)
  await flushPromises()

  expect(request.mock.calls).toEqual([['market/follows'], ['game-store'], ['market/catalog'], ['market/follows'], ['game-store']])
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.get('li a > span').text()).toBe('Current Game')
  expect(wrapper.text()).not.toContain('Skyward Quest')
})

it('uses the service-unavailable message in Portal outside the fixture environment', async () => {
  vi.stubGlobal('location', { hostname: '127.0.0.1', port: '18014' })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/services', component: Portal }],
  })
  await router.push('/services')
  const wrapper = mount(Portal, {
    props: { page: 'services' },
    global: { plugins: [router, createPinia(), await makeI18n('en')], stubs },
  })
  await flushPromises()
  expect(wrapper.get('[role="status"]').text()).toBe('Service unavailable')
  expect(request).not.toHaveBeenCalled()
})
