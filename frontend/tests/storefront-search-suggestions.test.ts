import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import SharedHeader from '../app/components/layout/SharedHeader.vue'
import { makeI18n } from '../app/i18n'
import { sampleLabel } from '../app/services/sample-label'
import type { StorefrontSearchPage } from '../app/features/catalog/services/storefront-search'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: vi.fn(() => '฿0') }))

const item = (name: string, path: string, ref: string): StorefrontSearchPage['items'][number] => ({
  kind: 'game', name, route: { path, query: { source_ref: '1' } }, ref,
})
const page = (...items: StorefrontSearchPage['items']): StorefrontSearchPage => ({ items, page: 1, size: 5, total: items.length })

async function mountHeader() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: { template: '<main />' } }],
  })
  await router.push('/en/')
  apiMock.mockImplementation(async (request: string) => request === 'website' ? { value: {} } : page())
  const wrapper = mount(SharedHeader, {
    global: {
      plugins: [createPinia(), router, await makeI18n('en')],
      components: { LocaleLink },
      stubs: { LanguageSwitcher: true },
    },
  })
  await flushPromises()
  return { wrapper, router }
}

afterEach(() => {
  vi.useRealTimers()
  apiMock.mockReset()
})

it('uses only the bounded public search endpoint after a short debounce', async () => {
  vi.useFakeTimers()
  const { wrapper } = await mountHeader()
  apiMock.mockImplementation(async (request: string) => request === 'website' ? { value: {} } : page(item('Genshin Impact', '/games/genshin', 'genshin')))
  const input = wrapper.get('#header-search-input')
  await input.setValue('g')
  await vi.advanceTimersByTimeAsync(250)
  expect(apiMock.mock.calls.some(([request]) => String(request).startsWith('market/search?'))).toBe(false)

  await input.setValue('ge')
  await vi.advanceTimersByTimeAsync(180)
  await flushPromises()
  expect(apiMock).toHaveBeenCalledWith('market/search?q=ge&locale=en&page=1&size=5')
  expect(wrapper.get('[role="combobox"]').attributes('aria-expanded')).toBe('true')
  expect(wrapper.get('[role="listbox"] [role="option"]').text()).toContain('Genshin Impact')
  expect(wrapper.get('[role="listbox"] [role="option"]').text()).toContain('Game top-up')
  expect(wrapper.get('.header-suggestion-cover .game-typography-name').text()).toBe('Genshin Impact')
  wrapper.unmount()
})

it('ignores stale responses and selects the active suggestion with the keyboard', async () => {
  vi.useFakeTimers()
  const { wrapper, router } = await mountHeader()
  const pending: Array<(value: StorefrontSearchPage) => void> = []
  apiMock.mockImplementation((request: string) => request === 'website' ? Promise.resolve({ value: {} })
    : new Promise(resolve => pending.push(resolve)))
  const input = wrapper.get<HTMLInputElement>('#header-search-input')

  await input.setValue('ge')
  await vi.advanceTimersByTimeAsync(180)
  await input.setValue('gens')
  await vi.advanceTimersByTimeAsync(180)
  expect(pending).toHaveLength(2)
  pending[0]!(page(item('Stale result', '/games/stale', 'stale')))
  await flushPromises()
  expect(wrapper.find('[role="option"]').exists()).toBe(false)
  pending[1]!(page(item('Genshin Impact', '/games/genshin', 'genshin')))
  await flushPromises()

  await input.trigger('keydown', { key: 'ArrowDown' })
  expect(input.attributes('aria-activedescendant')).toContain('option-0')
  await input.trigger('keydown.enter')
  await flushPromises()
  expect(router.currentRoute.value.fullPath).toBe('/en/games/genshin?source_ref=1')
  wrapper.unmount()
})

it('closes suggestions on Escape without leaving an active option', async () => {
  vi.useFakeTimers()
  const { wrapper } = await mountHeader()
  apiMock.mockImplementation(async (request: string) => request === 'website' ? { value: {} } : page(item('Genshin Impact', '/games/genshin', 'genshin')))
  const input = wrapper.get('#header-search-input')
  await input.setValue('ge')
  await vi.advanceTimersByTimeAsync(180)
  await flushPromises()
  await input.trigger('keydown', { key: 'ArrowDown' })
  await input.trigger('keydown', { key: 'Escape' })
  expect(input.attributes('aria-expanded')).toBe('false')
  expect(input.attributes('aria-activedescendant')).toBeUndefined()
  expect(wrapper.get('[role="listbox"]').element.hasAttribute('hidden')).toBe(true)
  wrapper.unmount()
})

it('does not reopen dismissed suggestions when a request finishes afterward', async () => {
  vi.useFakeTimers()
  const { wrapper } = await mountHeader()
  let respond: (value: StorefrontSearchPage) => void = () => undefined
  apiMock.mockImplementation((request: string) => request === 'website' ? Promise.resolve({ value: {} })
    : new Promise(resolve => { respond = resolve }))
  const input = wrapper.get('#header-search-input')
  await input.setValue('ge')
  await vi.advanceTimersByTimeAsync(180)
  expect(input.attributes('aria-busy')).toBe('true')
  await input.trigger('keydown', { key: 'Escape' })
  expect(input.attributes('aria-busy')).toBe('false')
  respond(page(item('Late result', '/games/late', 'late')))
  await flushPromises()
  expect(input.attributes('aria-expanded')).toBe('false')
  expect(wrapper.find('[role="option"]').exists()).toBe(false)
  wrapper.unmount()
})

it('does not reopen suggestions after navigation or outside dismissal', async () => {
  vi.useFakeTimers()
  const { wrapper, router } = await mountHeader()
  const pending: Array<(value: StorefrontSearchPage) => void> = []
  apiMock.mockImplementation((request: string) => request === 'website' ? Promise.resolve({ value: {} })
    : new Promise(resolve => pending.push(resolve)))
  const input = wrapper.get('#header-search-input')

  await input.setValue('ge')
  await vi.advanceTimersByTimeAsync(180)
  expect(pending).toHaveLength(1)
  expect(input.attributes('aria-busy')).toBe('true')
  await router.push('/en/games/current')
  expect(input.attributes('aria-busy')).toBe('false')
  pending[0]!(page(item('Late route result', '/games/late', 'late-route')))
  await flushPromises()
  expect(input.attributes('aria-expanded')).toBe('false')

  await router.push('/en/')
  await input.setValue('gens')
  await vi.advanceTimersByTimeAsync(180)
  expect(pending).toHaveLength(2)
  expect(input.attributes('aria-busy')).toBe('true')
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  await flushPromises()
  expect(input.attributes('aria-busy')).toBe('false')
  pending[1]!(page(item('Late outside result', '/games/late', 'late-outside')))
  await flushPromises()
  expect(input.attributes('aria-expanded')).toBe('false')
  expect(wrapper.find('[role="option"]').exists()).toBe(false)
  wrapper.unmount()
})

it('labels sample suggestions explicitly in the active locale', async () => {
  vi.useFakeTimers()
  const { wrapper } = await mountHeader()
  apiMock.mockImplementation(async (request: string) => request === 'website' ? { value: {} }
    : page({ ...item('Illustrative game', '/games/sample', 'sample-game'), is_sample: true }))
  const input = wrapper.get('#header-search-input')
  await input.setValue('il')
  await vi.advanceTimersByTimeAsync(180)
  await flushPromises()
  expect(wrapper.get('[role="option"]').text()).toContain(sampleLabel('en'))
  wrapper.unmount()
})
