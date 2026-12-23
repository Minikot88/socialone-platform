import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import Games from '../app/features/game-topup/pages/Games.vue'
import PublicCatalog from '../app/features/catalog/pages/PublicCatalog.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import { api } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

vi.mock('../app/adapters/http/api', async original => ({
  ...await original<typeof import('../app/adapters/http/api')>(), api: vi.fn(),
}))

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.fixtures
})

const game = { id: 47, name: 'Test game', source: 'live', category: 'Test category',
  price: null, localized_slug: 'test-game', synced_packages: 3 }

async function market(catalog: PublicData['catalog'], fixtures = false, locale = 'en', path = `/${locale}/games`) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/:path(.*)*', component: Games }],
  })
  await router.push(path)
  const snapshot = shallowRef<PublicData>({
    page: 'games', locale, fixtures, catalog,
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  vi.stubGlobal('location', { hostname: '127.0.0.1', port: '18015' })
  document.documentElement.dataset.fixtures = String(fixtures)
  const i18n = await makeI18n(locale)
  return { i18n, global: { plugins: [router, createPinia(), i18n], components: { LocaleLink }, provide: { [PublicKey]: snapshot } } }
}

function authenticateCustomer(global: { plugins: unknown[] }) {
  const pinia = global.plugins[1] as ReturnType<typeof createPinia>
  useSession(pinia).account = {
    id: 8, name: 'QA customer', email: 'qa@example.test', role: 'customer', membership: 'standard',
    balance: 0, csrf: 'qa-csrf', permissions: [],
  }
}

it.each(['en', 'ar'])('uses a localized %s guide with a read-only detail action while live prices are pending', async locale => {
  const { i18n, global } = await market({
    games: [game], services: [], term_sync: { at: null, games: 1, packages: 3 },
  }, false, locale, `/${locale}/games?game=${game.id}`)
  vi.mocked(api).mockResolvedValue({ ...game, packages: [] })
  const wrapper = mount(PublicCatalog, { props: { domain: 'games' }, global })
  await flushPromises()
  const guide = wrapper.get('.topup-flow > ol')
  expect(guide.attributes('aria-label')).toBe(i18n.global.t('common.guides'))
  expect(guide.get('[aria-current="step"]').text()).toBe('2' + i18n.global.t('ui.package'))
  expect(wrapper.get('.topup-selection [role="status"]').text()).toContain('3')
  expect(wrapper.get('.topup-selection footer a').attributes('href')).toBe('/' + locale + '/games/test-game')
  expect(wrapper.find('.topup-flow form, .topup-flow input, .topup-flow a[href*="/login"]').exists()).toBe(false)
  expect(api).toHaveBeenCalledExactlyOnceWith('market/games/47')
})

it('tracks entry, package selection and pending review through the existing mock checkout controls', async () => {
  const { global } = await market({ games: [], services: [] }, true, 'th')
  authenticateCustomer(global)
  vi.mocked(api).mockResolvedValueOnce({ games: [{
    ...game, source: 'mock', packages: [{ id: 21, name: 'First pack', retail: 110 }, { id: 22, name: 'Second pack', retail: 220 }],
  }] })
  let finishQuote!: (price: { total: number }) => void
  vi.mocked(api).mockReturnValueOnce(new Promise(resolve => { finishQuote = resolve }))
  const wrapper = mount(Games, { global })
  await flushPromises()
  const currentStep = () => wrapper.get('.topup-steps [aria-current="step"] .topup-step-number').text()
  expect(currentStep()).toBe('1')
  await wrapper.get('input[maxlength="50"]').setValue('00042')
  expect(currentStep()).toBe('2')
  await wrapper.get('.topup-package input[value="22"]').setValue(true)
  await wrapper.get('form').trigger('submit')
  expect(currentStep()).toBe('3')
  expect(wrapper.get('form > fieldset').attributes('disabled')).toBeDefined()
  expect(wrapper.find('.topup-review').exists()).toBe(false)
  finishQuote({ total: 220 })
  await flushPromises()
  expect(wrapper.get('.topup-review').text()).toContain('00042')
  expect(wrapper.get('.topup-review').text()).toContain('Second pack')
  expect(currentStep()).toBe('3')
  await wrapper.get('.topup-package input[value="21"]').setValue(true)
  expect(currentStep()).toBe('2')
  expect(wrapper.find('.topup-review').exists()).toBe(false)
  expect(vi.mocked(api).mock.calls).toEqual([
    ['game-store'], ['game-quote', { body: { package_id: 22, uid: '00042', coupon: '' }, csrf: 'qa-csrf' }],
  ])
})

it.each([
  { fixtures: false, direction: 'ltr', clippedLeft: 352, expectedOffset: 334 },
  { fixtures: true, direction: 'rtl', clippedLeft: -40, expectedOffset: -334 },
])('aligns a clipped $direction game button with its snap point only during visible keyboard focus', async ({
  fixtures, direction, clippedLeft, expectedOffset,
}) => {
  const { global } = await market({ games: [game], services: [] }, fixtures)
  if (fixtures) authenticateCustomer(global)
  const detail = { ...game, packages: [{ id: 21, name: 'First pack', retail: 110 }] }
  vi.mocked(api).mockResolvedValue(fixtures ? { games: [detail] } : detail)
  const mountOptions = { global, attachTo: document.body }
  const wrapper = fixtures ? mount(Games, mountOptions) : mount(PublicCatalog, { props: { domain: 'games', signedIn: true }, ...mountOptions })
  await flushPromises()

  const rail = wrapper.get<HTMLElement>('.game-options').element
  const card = wrapper.get<HTMLElement>('.topup-game-card').element
  const button = wrapper.get<HTMLButtonElement>('.topup-game-card button')
  const scrollBy = vi.fn()
  rail.style.direction = direction
  rail.style.padding = '6px'
  Object.defineProperties(rail, {
    clientWidth: { value: 366 },
    scrollWidth: { value: 600 },
    scrollBy: { value: scrollBy },
  })
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(new DOMRect(12, 0, 366, 182))
  vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(clippedLeft, 0, 78, 182))
  const buttonBounds = vi.spyOn(button.element, 'getBoundingClientRect').mockReturnValue(new DOMRect(clippedLeft, 0, 78, 182))
  const visibleFocus = vi.spyOn(button.element, 'matches').mockReturnValue(false)

  await button.trigger('focusin')
  expect(scrollBy).not.toHaveBeenCalled()

  visibleFocus.mockReturnValue(true)
  await button.trigger('focusin')
  expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: expectedOffset, behavior: 'instant' })

  buttonBounds.mockReturnValue(new DOMRect(100, 0, 78, 182))
  await button.trigger('focusin')
  expect(scrollBy).toHaveBeenCalledTimes(1)
})
