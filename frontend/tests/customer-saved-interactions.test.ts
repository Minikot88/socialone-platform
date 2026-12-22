import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import CustomerSaved from '../app/features/favorites/pages/CustomerSaved.vue'
import type { User } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'
import { sampleLabel } from '../app/services/sample-label'

const request = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: request,
}))

enableAutoUnmount(afterEach)
beforeEach(() => { request.mockReset() })

const customer = (id: number) => ({ id, role: 'customer', csrf: 'test-' + id } as User)
const empty = { ids: [], products: [] }
const saved = { ids: [12, 18], products: [{ id: 12, name: 'Test item', sku: 'TEST-12', price: 800 }] }

async function openPage(page: 'wishlist' | 'followedGames' = 'wishlist', locale = 'th') {
  const pinia = createPinia()
  const session = useSession(pinia)
  session.account = customer(1)
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/:rest(.*)*', component: CustomerSaved },
  ] })
  await router.push('/' + locale + '/' + page)
  const wrapper = mount(CustomerSaved, { props: { page }, global: {
    plugins: [router, pinia, await makeI18n(locale)], components: { LocaleLink },
  } })
  await flushPromises()
  return { wrapper, session }
}

it('localizes failed reads without leaking details or claiming the list is empty, then retries', async () => {
  request.mockRejectedValueOnce(new Error('internal error detail')).mockResolvedValueOnce(saved)
  const { wrapper } = await openPage('wishlist', 'en')
  expect(wrapper.get('[role="alert"]').text()).toContain('Please try again')
  expect(wrapper.text()).not.toContain('internal error detail')
  expect(wrapper.text()).not.toContain('No records found')
  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.get('li a').attributes('href')).toBe('/en/shop/TEST-12')
  expect(wrapper.findAll('li')).toHaveLength(2)
})

it('discloses saved sample products with the active locale', async () => {
  request.mockResolvedValueOnce({
    ids: [12], products: [{ id: 12, name: 'Sample item', sku: 'LICENSE-12', price: 800, is_sample: true }],
  })
  const { wrapper } = await openPage('wishlist', 'en')
  expect(wrapper.get('li').text()).toContain(sampleLabel('en'))
  expect(wrapper.text()).not.toContain('QA_SAMPLE_FIXTURE_V1')
})

it('retries the failed removal of the unavailable ID and keeps the published item', async () => {
  request.mockResolvedValueOnce(saved).mockRejectedValueOnce(new Error('private details'))
    .mockResolvedValueOnce({ enabled: false }).mockResolvedValueOnce({ ...saved, ids: [12] })
  const { wrapper } = await openPage()
  const unavailable = wrapper.findAll('li')[1]!
  expect(unavailable.text()).toContain('สินค้าไม่พร้อมจำหน่าย')
  expect(unavailable.find('a').exists()).toBe(false)
  await unavailable.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('ดำเนินการนี้ไม่สำเร็จ')
  expect(wrapper.text()).not.toContain('private details')
  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()
  for (const n of [2, 3]) expect(request).toHaveBeenNthCalledWith(n, 'shop/products/18/wishlist', {
    body: { enabled: false }, csrf: 'test-1',
  })
  expect(wrapper.findAll('li')).toHaveLength(1)
  expect(wrapper.get('li a').text()).toBe('Test item')
})

it('hides stale rows after a successful removal and retries only the failed refresh', async () => {
  request.mockResolvedValueOnce(saved).mockResolvedValueOnce({ enabled: false })
    .mockRejectedValueOnce(new Error('refresh')).mockResolvedValueOnce(empty)
  const { wrapper } = await openPage()
  await wrapper.get('li button').trigger('click')
  await flushPromises()
  expect(wrapper.find('li').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('ยังไม่มีรายการ')
  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()
  expect(request.mock.calls.map(([path]) => path)).toEqual([
    'shop/wishlist', 'shop/products/12/wishlist', 'shop/wishlist', 'shop/wishlist',
  ])
  expect(wrapper.text()).toContain('ยังไม่มีรายการ')
})

it('does not expose the previous account or replay a late write when customers change', async () => {
  let finish!: () => void
  request.mockResolvedValueOnce(saved).mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve }))
    .mockResolvedValueOnce(empty)
  const { wrapper, session } = await openPage()
  await wrapper.get('li button').trigger('click')
  session.account = customer(2)
  await flushPromises()
  expect(wrapper.text()).not.toContain('Test item')
  expect(wrapper.text()).toContain('ยังไม่มีรายการ')
  finish()
  await flushPromises()
  expect(request).toHaveBeenCalledTimes(3)
  expect(wrapper.text()).toContain('ยังไม่มีรายการ')
})

it('ignores an old read after logout and makes no signed-out request', async () => {
  let finish!: (value: typeof saved) => void
  request.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const { wrapper, session } = await openPage()
  session.account = null
  finish(saved)
  await flushPromises()
  expect(wrapper.find('li').exists()).toBe(false)
  expect(wrapper.text()).toContain('เข้าสู่ระบบด้วยบัญชีลูกค้า')
  expect(request).toHaveBeenCalledTimes(1)
})

it('allows unfollowing without a catalog and recovers without replaying the change', async () => {
  request.mockResolvedValueOnce({ games: ['retired'] }).mockRejectedValueOnce(new Error('internal detail'))
    .mockRejectedValueOnce(new Error('catalog unavailable'))
    .mockResolvedValueOnce({ enabled: false }).mockResolvedValueOnce({ games: [] })
    .mockResolvedValueOnce({ games: [{ id: 3, name: 'Available' }] })
  const { wrapper } = await openPage('followedGames')
  expect(wrapper.get('[role="alert"]').text()).not.toContain('internal detail')
  expect(wrapper.get('li').text()).toContain('retired')
  expect(request).toHaveBeenNthCalledWith(3, 'market/catalog')
  await wrapper.get('li button').trigger('click')
  await flushPromises()
  expect(request).toHaveBeenNthCalledWith(4, 'market/follows', { body: { game: 'retired', enabled: false }, csrf: 'test-1' })
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.text()).toContain('ยังไม่มีรายการ')
  expect(wrapper.get('select').text()).toContain('Available')
})

it('locks pending changes, ignores duplicate submits and reflects the saved game from the API', async () => {
  let finish!: () => void
  const catalog = { games: [{ id: 3, name: 'Available' }] }
  request.mockResolvedValueOnce({ games: [] }).mockResolvedValueOnce(catalog)
    .mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve }))
    .mockResolvedValueOnce({ games: ['available'] }).mockResolvedValueOnce(catalog)
  const { wrapper } = await openPage('followedGames')
  await wrapper.get('select').setValue('Available')
  await wrapper.get('form').trigger('submit')
  await wrapper.get('form').trigger('submit')
  expect(wrapper.get('select').attributes('disabled')).toBeDefined()
  expect(request).toHaveBeenCalledTimes(3)
  expect(request).toHaveBeenLastCalledWith('market/follows', { body: { game: 'Available', enabled: true }, csrf: 'test-1' })
  finish()
  await flushPromises()
  expect(wrapper.get('li a').attributes('href')).toBe('/th/games?game=3')
  expect(wrapper.findAll('option')).toHaveLength(1)
})

it('dismisses a failed follow when the customer chooses a different game', async () => {
  const catalog = { games: [{ id: 3, name: 'First' }, { id: 4, name: 'Second' }] }
  request.mockResolvedValueOnce({ games: [] }).mockResolvedValueOnce(catalog)
    .mockRejectedValueOnce(new Error('private details')).mockResolvedValueOnce({ enabled: true })
    .mockResolvedValueOnce({ games: ['second'] }).mockResolvedValueOnce(catalog)
  const { wrapper } = await openPage('followedGames')
  await wrapper.get('select').setValue('First')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('ลองอีกครั้ง')
  await wrapper.get('select').setValue('Second')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(request).toHaveBeenNthCalledWith(4, 'market/follows', { body: { game: 'Second', enabled: true }, csrf: 'test-1' })
  expect(wrapper.get('li a > span').text()).toBe('Second')
  expect(wrapper.get('li a .game-typography-name').text()).toBe('Second')
})
