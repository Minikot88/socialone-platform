import { readFileSync } from 'node:fs'
import { flushPromises, mount, enableAutoUnmount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'
import { api, money } from '../app/adapters/http/api'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import PublicCatalog from '../app/features/catalog/pages/PublicCatalog.vue'
import Games from '../app/features/game-topup/pages/Games.vue'
import GameDetail from '../app/features/game-topup/pages/GameDetail.vue'
import { useSession } from '../app/stores/session'

vi.mock('../app/adapters/http/api', async original => ({
  ...await original<typeof import('../app/adapters/http/api')>(), api: vi.fn(),
}))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  delete document.documentElement.dataset.fixtures
})

it('keeps Latin game names intact on the 390px compact selector rail', () => {
  vi.stubGlobal('innerWidth', 390)
  const source = readFileSync('app/features/catalog/pages/PublicCatalog.vue', 'utf8')
  const compactSelector = source.match(/\.public-topup-chooser \.game-options:not\(\.expanded\)\s*\{([^}]+)\}/)?.[1] ?? ''
  const compactLabel = source.match(/\.public-topup-chooser \.game-options:not\(\.expanded\) \.topup-game-card button > strong\s*\{([^}]+)\}/)?.[1] ?? ''
  expect(window.innerWidth).toBe(390)
  expect(compactSelector).toContain('grid-auto-columns: clamp(4.5rem, 18vw, 4.8rem)')
  expect(compactLabel).toContain('overflow-wrap: normal')
  expect(compactLabel).toContain('word-break: normal')
  expect(compactLabel).toContain('hyphens: manual')
})

it('starts the 390px game rail at its first card after route return and exposes the full long title', async () => {
  const options = await setup('18014', false, '/th/games', false, [{ ...first, name: 'Call of Duty Mobile' }])
  const router = options.plugins[0] as ReturnType<typeof createRouter>
  const wrapper = mount(PublicCatalog, { props: { domain: 'games', signedIn: true }, global: options })
  const rail = wrapper.get('#game-options').element as HTMLElement
  Object.defineProperty(rail, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(rail, 'scrollWidth', { configurable: true, value: 780 })
  try {
    expect(wrapper.get('.topup-game-card button').attributes('aria-label')).toBe('Call of Duty Mobile')
    expect(wrapper.get('.topup-game-card button').attributes('title')).toBe('Call of Duty Mobile')
    rail.scrollLeft = 120
    expect(rail.scrollLeft).toBe(120)
    await router.push('/th/games/returning')
    await flushPromises()
    expect(rail.scrollLeft).toBe(0)

    const button = wrapper.get('.topup-game-card button')
    const card = button.element.closest('.topup-game-card')!
    vi.spyOn(button.element, 'matches').mockReturnValue(true)
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue({ left: 0, right: 390, top: 0, bottom: 100, width: 390, height: 100, x: 0, y: 0, toJSON: () => ({}) })
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ left: 420, right: 490, top: 0, bottom: 80, width: 70, height: 80, x: 420, y: 0, toJSON: () => ({}) })
    vi.spyOn(button.element, 'getBoundingClientRect').mockReturnValue({ left: 420, right: 490, top: 0, bottom: 80, width: 70, height: 80, x: 420, y: 0, toJSON: () => ({}) })
    const scrollBy = vi.fn()
    Object.defineProperty(rail, 'scrollBy', { configurable: true, value: scrollBy })
    await button.trigger('keydown', { key: 'Tab' })
    await button.trigger('focusin')
    expect(scrollBy).toHaveBeenCalledWith({ left: 420, behavior: 'instant' })
  } finally {
    wrapper.unmount()
  }
})

const coverBase = `/v4/assets/game-media/${'b'.repeat(64)}`
const logo = { role: 'logo', url: '/test-title-logo.webp', alt: 'Test title logo', owner_name: 'Logo owner' }
const first = { id: 12, name: 'Test title', category: 'Zone A', source: 'live', price: 456,
  localized_slug: 'test-title', image: `${coverBase}-960.webp`, image_credit: 'Cover owner', assets: [logo] }
const second = { ...first, id: 13, category: 'Zone B', localized_slug: 'test-title-b', image: null, price: null, assets: [] }
const detail = { id: 12, description: 'Package info', assets: [logo, { role: 'banner', url: '/banner.webp', alt: 'Scene', owner_name: 'Banner owner' }],
  packages: [{ id: 21, name: 'Small pack', retail: 456 },
    { id: 22, name: 'Large pack', retail: 1234, image: '/pack.webp', image_alt: 'Pack artwork', image_credit: 'Pack owner' }] }

async function setup(port = '18014', fixtures = false, path = '/th/games', liveSync = false, games = [first, second]) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Games }] })
  await router.push(path)
  const snapshot = shallowRef<PublicData>({
    page: 'games', locale: 'th', fixtures,
    catalog: { games, services: [], ...(liveSync ? { term_sync: { at: null, games: games.length, packages: 3 } } : {}) },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  vi.stubGlobal('location', { hostname: '127.0.0.1', port })
  document.documentElement.dataset.fixtures = String(fixtures)
  return { plugins: [router, createPinia(), await makeI18n('th')], components: { LocaleLink }, provide: { [PublicKey]: snapshot } }
}

function authenticateCustomer(global: { plugins: unknown[] }) {
  const pinia = global.plugins[1] as ReturnType<typeof createPinia>
  useSession(pinia).account = {
    id: 8, name: 'QA customer', email: 'qa@example.test', role: 'customer', membership: 'standard',
    balance: 0, csrf: 'qa-csrf', permissions: [],
  }
}

it('selects a specific offer, uses the approved game cover and links its selected price to the localized package anchor', async () => {
  vi.mocked(api).mockResolvedValue(detail)
  const wrapper = mount(PublicCatalog, { props: { domain: 'games', signedIn: true }, global: await setup() })
  const buttons = wrapper.findAll('.topup-game-card button[aria-pressed]')
  expect(buttons).toHaveLength(2)
  expect(buttons[0]!.text()).toContain('#12')
  expect(buttons[1]!.text()).toContain('#13')
  expect(buttons[0]!.get('.topup-card-availability').text()).toContain(money(456))
  expect(buttons[1]!.get('.topup-card-availability').text()).toContain('ยังไม่มีแพ็กเกจที่เปิดขาย')
  expect(buttons[1]!.find('img').exists()).toBe(false)
  expect(buttons[1]!.get('.topup-game-cover').text()).toContain(second.name)
  const allGamesToggle = wrapper.get('.topup-game-heading button[aria-controls="game-options"]')
  await allGamesToggle.trigger('click')
  expect(allGamesToggle.attributes('aria-expanded')).toBe('true')
  expect(wrapper.get('#game-options').classes()).toContain('expanded')
  await buttons[0]!.trigger('click')
  await flushPromises()
  expect(allGamesToggle.attributes('aria-expanded')).toBe('false')
  expect(buttons[0]!.attributes('aria-pressed')).toBe('true')
  const summary = wrapper.get('.topup-game-summary')
  expect(summary.get('h2').text()).toBe(first.name)
  expect(summary.get('.topup-summary-cover').text()).toContain(first.name)
  expect(summary.find('img').exists()).toBe(false)
  expect(summary.attributes('data-game-id')).toBe('12')
  expect(summary.find('img[data-game-art-role="banner"], img[data-game-art-role="cover"]').exists()).toBe(false)
  expect(wrapper.text()).toContain('Pack owner')
  const packs = wrapper.findAll('.topup-package input[type="radio"]')
  expect(packs).toHaveLength(2)
  expect(wrapper.get('.topup-package:has(input[value="21"])').find('img, .lucide-package-open').exists()).toBe(false)
  await packs[1]!.setValue(true)
  expect(wrapper.get('.topup-package:has(input[value="22"])').text()).toContain(money(1234))
  expect(wrapper.find('a[href="/th/games/test-title#package-22"]').exists()).toBe(true)
  await wrapper.get('img[alt="Pack artwork"]').trigger('error')
  expect(wrapper.get('.topup-package [data-image-status="unavailable"]').exists()).toBe(true)
  expect(wrapper.text()).not.toContain('Pack owner')
  expect(wrapper.find('form').exists()).toBe(false)
  expect(vi.mocked(api).mock.calls).toEqual([['market/games/12']])
})

it('restores the package selected from a live game detail deep link without enabling checkout', async () => {
  vi.mocked(api).mockResolvedValue(detail)
  const wrapper = mount(PublicCatalog, {
    props: { domain: 'games' },
    global: await setup('18014', false, '/th/games?game=12#package-22', true),
  })
  await flushPromises()

  const selected = wrapper.get<HTMLInputElement>('.topup-package input[value="22"]')
  expect(selected.element.checked).toBe(true)
  expect(wrapper.get('.topup-actions a').attributes('href')).toBe('/th/games/test-title#package-22')
  expect(wrapper.find('form, input[maxlength="50"], a[href*="/login"]').exists()).toBe(false)
})

it('offers a live game detail return link that preserves the selected package anchor', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:path(.*)*', component: GameDetail }] })
  await router.push('/th/games/test-title#package-22')
  const snapshot = shallowRef<PublicData>({
    page: 'game-detail', locale: 'th', fixtures: false,
    catalog: { games: [first], services: [], term_sync: { at: null, games: 1, packages: 2 } },
    detail: { ...detail, name: first.name },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  const wrapper = mount(GameDetail, {
    global: {
      plugins: [router, createPinia(), await makeI18n('th')], components: { LocaleLink },
      provide: { [PublicKey]: snapshot },
    },
  })
  await flushPromises()

  expect(wrapper.get('.detail-package-return').attributes('href')).toBe('/th/games?game=12#package-22')
  expect(wrapper.find('form, a[href*="/login"]').exists()).toBe(false)
})

it('ignores delayed responses after changing games and permits a fresh selection after an error', async () => {
  let finish!: (data: typeof detail) => void
  vi.mocked(api).mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    .mockRejectedValueOnce(new Error('Catalog error')).mockResolvedValueOnce({ id: 13, packages: [] })
  const wrapper = mount(PublicCatalog, { props: { domain: 'games', signedIn: true }, global: await setup() })
  const buttons = wrapper.findAll('.topup-game-card button')
  await buttons[0]!.trigger('click')
  await buttons[1]!.trigger('click')
  finish(detail)
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe('Catalog error')
  expect(wrapper.text()).not.toContain('Small pack')
  await wrapper.get('.topup-selection button').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.text()).toContain('ยังไม่มีแพ็กเกจที่เผยแพร่')
  expect(wrapper.find('a[href*="/login"]').exists()).toBe(false)
})

it('allows signed-in browsing of the public live snapshot without revealing the private game-store result or enabling checkout', async () => {
  vi.mocked(api).mockResolvedValueOnce({ games: [{ ...first, name: 'Private fixture', packages: [] }] }).mockResolvedValueOnce(detail)
  const global = await setup()
  authenticateCustomer(global)
  const wrapper = mount(Games, { global })
  await flushPromises()
  await wrapper.get('.topup-game-card button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Small pack')
  expect(wrapper.text()).not.toContain('Private fixture')
  expect(wrapper.find('.topup-unavailable').exists()).toBe(true)
  expect(wrapper.find('form, a[href*="/login"]').exists()).toBe(false)
  expect(vi.mocked(api).mock.calls).toEqual([['game-store'], ['market/games/12']])
})

it('uses the selected fixture radio for the quote and clears review on a package change', async () => {
  vi.mocked(api).mockResolvedValueOnce({ games: [{ ...first, ...detail }] }).mockResolvedValueOnce({ total: 1234 })
  const global = await setup('18015', true)
  authenticateCustomer(global)
  const wrapper = mount(Games, { global })
  await flushPromises()
  expect(wrapper.get('.topup-game-cover').text()).toContain(first.name)
  expect(wrapper.get('.checkout-panel header .topup-summary-cover').text()).toContain(first.name)
  expect(wrapper.find('.checkout-panel header img').exists()).toBe(false)
  await wrapper.get('.topup-game-card button').trigger('click')
  const packs = wrapper.findAll('.topup-package input[type="radio"]')
  expect(packs).toHaveLength(2)
  await packs[1]!.setValue(true)
  expect(wrapper.get('select').element.value).toBe('22')
  await wrapper.get('input[maxlength="50"]').setValue('00034')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(vi.mocked(api).mock.calls[1]).toEqual(['game-quote', { body: { package_id: 22, uid: '00034', coupon: '' }, csrf: 'qa-csrf' }])
  expect(wrapper.get('[aria-live="polite"]').text()).toContain(money(1234))
  await packs[0]!.setValue(true)
  expect(wrapper.find('[aria-live="polite"]').exists()).toBe(false)
  expect(api).toHaveBeenCalledTimes(2)
})

it('does not show mismatched package data and clears a failed search locally', async () => {
  vi.mocked(api).mockResolvedValueOnce({ ...detail, id: 13, image: '/different-game.webp' })
  const wrapper = mount(PublicCatalog, { props: { domain: 'games', signedIn: true }, global: await setup() })
  await flushPromises()
  expect(wrapper.find('.topup-package').exists()).toBe(false)
  expect(wrapper.get('[role="alert"]').text()).toContain('เชื่อมต่อไม่สำเร็จ')
  expect(wrapper.get('.topup-selection header .topup-summary-cover').text()).toContain(first.name)
  expect(wrapper.find('.topup-selection header img').exists()).toBe(false)
  expect(wrapper.find('img[src="/different-game.webp"], img[src="/banner.webp"]').exists()).toBe(false)
  await wrapper.get('input[type="search"]').setValue('absent')
  expect(wrapper.find('.topup-selection').exists()).toBe(false)
  await wrapper.get('.empty-panel button').trigger('click')
  expect(wrapper.findAll('.topup-game-card')).toHaveLength(2)
})

it('does not silently substitute the first offer for a missing game deep link', async () => {
  const wrapper = mount(PublicCatalog, { props: { domain: 'games' }, global: await setup('18014', false, '/th/games?game=99') })
  await flushPromises()
  expect(api).not.toHaveBeenCalled()
  expect(wrapper.get('[role="status"]').text()).toContain('เกมที่เลือกไม่มีแพ็กเกจ')
  expect(wrapper.find('.topup-selection').exists()).toBe(false)
  expect(wrapper.findAll('.topup-game-card')).toHaveLength(2)
})

it('keeps read-only detail browsing for synced games without a published price', async () => {
  const pending = { ...first, price: null, synced_packages: 4 }
  vi.mocked(api).mockResolvedValue({ id: first.id, packages: [] })
  const wrapper = mount(PublicCatalog, {
    props: { domain: 'games' },
    global: await setup('18014', false, '/th/games?game=12', true, [pending, second]),
  })
  await flushPromises()

  expect(api).toHaveBeenCalledWith('market/games/12')
  expect(wrapper.get('.topup-selection h2').text()).toBe(pending.name)
  expect(wrapper.get('.topup-selection').text()).toContain('4')
  expect(wrapper.find('form, a[href*="/login"]').exists()).toBe(false)
  expect(wrapper.get('.topup-actions a').attributes('href')).toBe('/th/games/test-title')
  expect(wrapper.get('.synced-package-status').text()).toContain('4')
})

it('turns a stale detail 404 into an unavailable card and lets the customer choose another game', async () => {
  const available = { ...second, price: 789 }
  vi.mocked(api).mockRejectedValueOnce(Object.assign(new Error('Not found'), { status: 404 }))
    .mockResolvedValueOnce({ id: 13, packages: [{ id: 23, name: 'Available pack', retail: 789 }] })
  const wrapper = mount(PublicCatalog, { props: { domain: 'games' }, global: await setup('18014', false, '/th/games?game=12', false, [first, available]) })
  await flushPromises()

  expect(wrapper.find('.topup-selection').exists()).toBe(false)
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.get('[role="status"]').text()).toContain('เกมที่เลือกไม่มีแพ็กเกจ')
  const buttons = wrapper.findAll('.topup-game-card button')
  expect(buttons[0]!.attributes('disabled')).toBeDefined()
  expect(buttons[0]!.text()).not.toContain(money(first.price))
  expect(buttons[0]!.text()).toContain('เกมที่เลือกไม่มีแพ็กเกจ')
  expect(buttons[1]!.attributes('disabled')).toBeUndefined()

  await buttons[1]!.trigger('click')
  await flushPromises()
  expect(wrapper.get('.topup-selection h2').text()).toBe(available.name)
  expect(wrapper.text()).toContain('Available pack')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
})
