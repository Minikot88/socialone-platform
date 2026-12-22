import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import GameAccounts from '../app/features/game-accounts/pages/PublishedGameAccounts.vue'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

const availableGames = Array.from({ length: 120 }, (_, index) => ({ id: index + 1, name: `Game ${index + 1}` }))
const artwork = `/v4/assets/game-media/${'a'.repeat(64)}-180.webp`
let wrapper: ReturnType<typeof mount> | undefined

async function openMarket() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/:rest(.*)*', component: GameAccounts }],
  })
  await router.push('/th/game-accounts')
  wrapper = mount(GameAccounts, {
    attachTo: document.body,
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  api.mockReset().mockImplementation(async (path: string) => {
    if (path === 'market/catalog') {
      return { games: [{ id: 60, name: 'Game 60', source: 'live', image: artwork }] }
    }
    return { items: [], total: 0, page: 1, page_size: 24, available_currencies: [], available_games: availableGames }
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
})

describe('Game Accounts game rail', () => {
  it('keeps all games in catalog order and gives each game the shared cover', async () => {
    const view = await openMarket()
    const rail = view.get('[role="toolbar"]')
    const games = rail.findAll('button')
    expect(games).toHaveLength(121)
    expect(games[1]!.get('.game-typography-name').text()).toBe('Game 1')
    expect(games[60]!.get('.game-typography-name').text()).toBe('Game 60')
    expect(rail.findAll('.game-typography-cover')).toHaveLength(120)
    expect(rail.findAll('img')).toHaveLength(0)
    expect(view.get('select').findAll('option')).toHaveLength(121)
  })

  it('moves the single tab stop through all games and filters only on activation', async () => {
    const view = await openMarket()
    const rail = view.get('[role="toolbar"]')
    const entry = rail.get<HTMLButtonElement>('button[tabindex="0"]')
    const last = rail.get<HTMLButtonElement>('li:last-child button')
    const initialCalls = api.mock.calls.length
    entry.element.focus()
    await entry.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(last.element)
    expect(rail.findAll('button[tabindex="0"]')).toHaveLength(1)
    expect(last.attributes('tabindex')).toBe('0')
    expect(last.attributes('aria-pressed')).toBe('false')
    expect(api).toHaveBeenCalledTimes(initialCalls)
    await last.trigger('click')
    await flushPromises()
    expect(last.attributes('aria-pressed')).toBe('true')
    expect(api).toHaveBeenLastCalledWith(expect.stringContaining('game_id=120'))
    await last.trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(entry.element)
    await entry.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(rail.findAll('button')[1]!.element)
  })

  it('scrolls with logical previous and next actions in right-to-left locales', async () => {
    const view = await openMarket()
    const rail = view.get<HTMLUListElement>('[role="toolbar"]')
    rail.element.style.direction = 'rtl'
    const scrollBy = vi.fn()
    Object.defineProperties(rail.element, {
      clientWidth: { value: 300 },
      scrollWidth: { value: 1000 },
      scrollBy: { value: scrollBy },
    })
    await rail.trigger('scroll')
    const [previous, forward] = view.findAll('.game-accounts-gallery-actions button')
    expect(previous!.attributes('aria-disabled')).toBe('true')
    await previous!.trigger('click')
    expect(scrollBy).not.toHaveBeenCalled()
    await forward!.trigger('click')
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -240 })
    rail.element.scrollLeft = -700
    await rail.trigger('scroll')
    expect(forward!.attributes('aria-disabled')).toBe('true')
    await previous!.trigger('click')
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 240 })
  })
})
