import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LocaleLink from '../src/components/LocaleLink.vue'
import { makeI18n } from '../src/i18n'
import GameAccounts from '../src/pages/GameAccounts.vue'

const api = vi.hoisted(() => vi.fn())
vi.mock('../src/services/api', () => ({ api }))

const endpoint = 'market/game-accounts/listings'
const real = {
  id: 35, game_id: 8, game_code: 'real', game_name: 'Real game', title: 'Real listing',
  description: 'Real listing description', price_minor: 900, currency: 'THB',
  level: 20, rank: 'Gold', skin_count: 1, image_url: null, image_alt: null,
  seller_contact_kind: 'line', seller_contact_url: 'https://line.me/R/ti/p/abc',
  published_at: '2026-12-01T00:00:00Z', is_sample: false,
}
const sample = {
  ...real, id: 51, game_id: 22, game_code: 'fixture', game_name: 'Fixture game', title: 'Example listing',
  seller_contact_kind: null, seller_contact_url: null, published_at: null, is_sample: true,
}
const otherSample = { ...sample, id: 52, seller_contact_kind: real.seller_contact_kind, seller_contact_url: real.seller_contact_url }
const valorant = {
  ...otherSample, id: 53, game_id: 9000000000001001, game_code: 'VALORANT', game_name: 'VALORANT',
  image_url: 'https://seller.example/account.png', image_alt: 'Seller screenshot',
}
const cover = `/v4/assets/game-media/${'a'.repeat(64)}-180.webp`
const liveGame = { name: 'Valorant', source: 'live', image: cover, image_alt: 'VALORANT game artwork', image_credit: '24term', image_preview: true }
const alternateCover = `/v4/assets/game-media/${'b'.repeat(64)}-180.webp`
const availableGames = [{ id: 8, code: 'real', name: 'Real game' }, { id: 22, code: 'fixture', name: 'Fixture game' }]
let catalogGames: object[]

let wrapper: ReturnType<typeof mount> | undefined

async function openMarket(query = '') {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/game-accounts', component: GameAccounts }] })
  await router.push('/th/game-accounts' + query)
  wrapper = mount(GameAccounts, {
    attachTo: document.body,
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  catalogGames = [{ id: 90, name: 'Unlisted catalog game', source: 'live' }]
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  api.mockReset().mockImplementation(async (path: string) => {
    if (path === 'market/catalog') return { games: catalogGames }
    if (path === `${endpoint}/51`) return { listing: sample }
    if (path === `${endpoint}/52`) return { listing: otherSample }
    if (path === `${endpoint}/53`) return { listing: valorant }
    const selected = new URLSearchParams(path.split('?')[1]).get('game_id')
    const items = selected === '22' ? [sample, otherSample] : [real, sample, otherSample, valorant]
    return { items, total: items.length, page: 1, page_size: 24, available_currencies: ['THB'], available_games: availableGames }
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
})

describe('Game account examples', () => {
  it('keeps real contact and renders clearly marked sample art without any sample seller action', async () => {
    const view = await openMarket()
    const [realCard, sampleCard, guardedSampleCard] = view.findAll('article')
    expect(realCard!.get('a[target="_blank"]').attributes('href')).toBe(real.seller_contact_url)
    expect(realCard!.find('.game-account-sample-label').exists()).toBe(false)
    for (const card of [sampleCard!, guardedSampleCard!]) {
      expect(card.get('.game-account-sample-label').text()).toContain('ตัวอย่าง')
      expect(card.get('.game-account-art--sample .game-account-motif').attributes('aria-hidden')).toBe('true')
      expect(card.find('img').exists()).toBe(false)
      expect(card.find('a[target="_blank"], button').exists()).toBe(false)
      const details = card.get('a')
      expect(details.classes()).toContain('game-account-details')
      expect(details.attributes('href')).toContain('listing=')
    }
  })

  it('keeps listing details as the sample CTA without exposing seller contact copy', async () => {
    const view = await openMarket()
    const sampleCard = view.findAll('article')[1]!
    const details = sampleCard.get('.game-account-details')
    expect(details.text()).toContain('รายละเอียด')
    expect(sampleCard.text()).not.toContain('ติดต่อผู้ขาย')
    expect(sampleCard.find('a[target="_blank"]').exists()).toBe(false)
  })

  it('keeps the disclosure and suppresses seller contact in a shared sample detail URL', async () => {
    await openMarket('?listing=52')
    const detail = document.querySelector('[role="dialog"]')!
    expect(detail.textContent).toContain('ตัวอย่าง')
    expect(detail.textContent).toContain(sample.title)
    expect(detail.querySelector('a[href], time')).toBeNull()
  })

  it('shows one credited brand image for exact catalog matches in both the sample card and direct detail', async () => {
    catalogGames = [{ ...liveGame, id: 999 }, { ...liveGame, id: 1000 }, { ...liveGame, id: 53, name: 'Valorant Mobile', image: alternateCover }]
    const view = await openMarket('?listing=53')
    const card = view.findAll('article').at(-1)!
    expect(card.get('img').attributes('src')).toBe(cover)
    expect(card.get('.game-account-sample-label').text()).toContain('ภาพประกอบ')
    expect(card.get('.media-cover-credit').text()).toBe('24term')
    expect(card.find('a[target="_blank"]').exists()).toBe(false)
    expect(view.findAll('article')[0]!.find('img').exists()).toBe(false)
    const detail = document.querySelector('[role="dialog"]')!
    expect(detail.querySelector('img')?.getAttribute('src')).toBe(cover)
    expect(detail.querySelector('img')?.getAttribute('alt')).toBe(liveGame.image_alt)
    expect(detail.querySelector('a[href]')).toBeNull()
  })

  it.each([
    [{ ...liveGame, id: 1 }, { ...liveGame, id: 2, image: alternateCover }],
    [{ ...liveGame, id: 1, image: 'https://seller.example/account.png' }],
    [{ ...liveGame, id: 1, name: 'VALORANT Mobile' }],
    [{ ...liveGame, id: 1, source: 'mock' }],
    [{ ...liveGame, id: 1, image_preview: false }],
  ].map(games => [games]))('uses the disclosed fallback when catalog art is ambiguous or unapproved', async games => {
    catalogGames = games
    const view = await openMarket()
    const card = view.findAll('article').at(-1)!
    expect(card.get('.game-account-sample-label').text()).toContain('ภาพประกอบ')
    expect(card.get('.game-account-motif').exists()).toBe(true)
    expect(card.find('img').exists()).toBe(false)
  })

  it('keeps pending catalog art when the customer refreshes listing filters', async () => {
    let resolveCatalog!: (value: { games: object[] }) => void
    api.mockImplementationOnce(() => new Promise(resolve => { resolveCatalog = resolve }))
    const view = await openMarket()
    expect(view.findAll('article').at(-1)!.find('img').exists()).toBe(false)
    await view.get('.game-accounts-game-option').trigger('click')
    resolveCatalog({ games: [{ ...liveGame, id: 999 }] })
    await flushPromises()
    expect(view.findAll('article').at(-1)!.get('img').attributes('src')).toBe(cover)
  })

  it('uses the global listings games in both filters and immediately applies a gallery selection', async () => {
    const view = await openMarket()
    const gameSelect = view.get('select')
    const gameButton = view.findAll('.game-accounts-game-option').find(button => button.text().includes('Fixture game'))!
    expect(gameSelect.text()).toContain('Fixture game')
    expect(gameSelect.text()).not.toContain('Unlisted catalog game')
    expect(gameButton.attributes('aria-pressed')).toBe('false')
    await gameButton.trigger('click')
    await flushPromises()
    expect(api).toHaveBeenLastCalledWith(expect.stringContaining('game_id=22'))
    expect(gameButton.attributes('aria-pressed')).toBe('true')
    expect((gameSelect.element as HTMLSelectElement).value).toBe('22')
    expect(view.findAll('.game-accounts-game-option')).toHaveLength(3)
    expect(view.findAll('article')).toHaveLength(2)
  })
})
