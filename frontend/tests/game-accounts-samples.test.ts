import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import GameAccounts from '../app/features/game-accounts/pages/PublishedGameAccounts.vue'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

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
const logo = `/v4/assets/game-media/${'a'.repeat(64)}-180.webp`
const alternateArt = `/v4/assets/game-media/${'b'.repeat(64)}-180.webp`
const brandedLogo = { role: 'logo', url: logo, alt: 'VALORANT logo', owner_name: 'Riot Games' }
const liveGame = { id: 30, name: 'Valorant', source: 'live', assets: [brandedLogo] }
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
  it('keeps real contact and labels sample listings without any sample seller action', async () => {
    const view = await openMarket()
    const [realCard, sampleCard, guardedSampleCard] = view.findAll('article')
    expect(realCard!.get('a[target="_blank"]').attributes('href')).toBe(real.seller_contact_url)
    expect(realCard!.find('.game-account-sample-label').exists()).toBe(false)
    for (const card of [sampleCard!, guardedSampleCard!]) {
      expect(card.get('.game-account-sample-label').text()).toContain('ตัวอย่าง')
      expect(card.get('.game-account-cover .game-typography-name').text()).toBe(sample.game_name)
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

  it('shows the same game title in the sample card and direct detail when old assets exist', async () => {
    catalogGames = [{ ...liveGame, id: 15, assets: [{ ...brandedLogo, url: alternateArt }] }, liveGame, { ...liveGame, id: 53, name: 'Valorant Mobile', image: alternateArt }]
    const view = await openMarket('?listing=53')
    const card = view.findAll('article').at(-1)!
    expect(card.get('.game-account-cover .game-typography-name').text()).toBe(valorant.game_name)
    expect(card.get('.game-account-sample-label').text()).toContain('ตัวอย่าง')
    expect(card.find('img, [data-image-status]').exists()).toBe(false)
    expect(card.find('a[target="_blank"]').exists()).toBe(false)
    expect(view.findAll('article')[0]!.find('img').exists()).toBe(false)
    const detail = document.querySelector('[role="dialog"]')!
    expect(detail.querySelector('.game-account-cover .game-typography-name')?.textContent).toBe(valorant.game_name)
    expect(detail.querySelector('img, [data-image-status]')).toBeNull()
    expect(detail.querySelector('a[href]')).toBeNull()
  })

  it('keeps the shared cover while a delayed catalog request resolves during filtering', async () => {
    let resolveCatalog!: (value: { games: object[] }) => void
    api.mockImplementationOnce(() => new Promise(resolve => { resolveCatalog = resolve }))
    const view = await openMarket()
    expect(view.findAll('article').at(-1)!.get('.game-typography-name').text()).toBe(valorant.game_name)
    await view.get('.game-accounts-game-option').trigger('click')
    resolveCatalog({ games: [liveGame] })
    await flushPromises()
    const card = view.findAll('article').at(-1)!
    expect(card.get('.game-typography-name').text()).toBe(valorant.game_name)
    expect(card.find('img').exists()).toBe(false)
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
