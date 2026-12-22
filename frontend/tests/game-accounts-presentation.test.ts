import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { makeI18n } from '../app/i18n'
import GameAccounts from '../app/features/game-accounts/pages/PublishedGameAccounts.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

const game = { id: 42, name: 'Test game', source: 'live', image: 'https://unapproved.example/test.png' }
const listing = {
  id: 27, game_id: game.id, game_name: game.name, title: 'Test listing',
  price_minor: 3000, currency: 'THB', rank: 'Gold', level: 3, skin_count: 0,
  image_url: 'https://cdn.24term.in.th/qa/listing.png', image_alt: 'Test screenshot',
  seller_contact_kind: 'facebook', seller_contact_url: 'https://www.facebook.com/abc',
}
let view: ReturnType<typeof mount>

beforeEach(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  api.mockImplementation(async (path: string) => {
    if (path === 'market/catalog') return { games: [game] }
    if (path === 'market/game-accounts/listings/27') return { listing }
    return { items: [listing], total: 1, page: 1, page_size: 24, available_currencies: ['THB'] }
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/game-accounts', component: GameAccounts }] })
  await router.push('/th/game-accounts')
  view = mount(GameAccounts, { attachTo: document.body, global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } } })
  await flushPromises()
})

afterEach(() => {
  view.unmount()
  vi.unstubAllGlobals()
})

describe('Game account mobile market presentation', () => {
  it('uses shared game typography and keeps seller evidence in the detail', async () => {
    const card = view.get('article')
    expect(card.find('img').exists()).toBe(false)
    expect(card.get('.game-account-cover .game-typography-name').text()).toBe(game.name)
    expect(view.get('.account-filter-art .game-typography-name').text()).toBe(game.name)
    expect(view.get('[role="toolbar"]').find('img').exists()).toBe(false)
    expect(card.findAll('a[target="_blank"]')).toHaveLength(1)
    const contact = card.get('a[target="_blank"]')
    expect(contact.attributes('data-channel')).toBe('facebook')
    expect(contact.attributes('href')).toBe(listing.seller_contact_url)
    expect(contact.text()).not.toContain('LINE')
    await card.get('.game-account-details').trigger('click')
    await flushPromises()
    const detail = document.querySelector('[role="dialog"]')!
    expect(detail.querySelector('.game-account-cover .game-typography-name')?.textContent).toBe(game.name)
    const photo = detail.querySelector('figure img')!
    expect(photo.getAttribute('src')).toBe(listing.image_url)
    expect(photo.hasAttribute('data-game-art-role')).toBe(false)
    expect(detail.querySelector('figcaption')?.textContent).toBe('ภาพจากผู้ลงประกาศ')
    photo.dispatchEvent(new Event('error'))
    await flushPromises()
    expect(detail.querySelector('figure img')).toBeNull()
    expect(detail.querySelector('.game-account-cover .game-typography-name')?.textContent).toBe(game.name)
  })

  it('keeps mobile search and filters together and resets the applied game from results', async () => {
    const controls = view.get('.game-accounts-search-row')
    expect(controls.get('input').attributes('type')).toBe('search')
    expect(controls.get('[aria-haspopup="dialog"]').attributes('aria-expanded')).toBe('false')
    await view.get('[role="toolbar"] li:last-child button').trigger('click')
    await flushPromises()
    expect(api).toHaveBeenLastCalledWith(expect.stringContaining('game_id=42'))
    await view.get('.game-accounts-clear').trigger('click')
    await flushPromises()
    expect(api).toHaveBeenLastCalledWith('market/game-accounts/listings?page=1&page_size=24')
    expect(view.find('.game-accounts-clear').exists()).toBe(false)
  })
})
