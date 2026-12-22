import { afterEach, expect, it, vi } from 'vitest'

const art = {
  file: 'valorant-logo.webp', sha256: 'a'.repeat(64), credit: 'Riot Games',
  sourceUrl: 'https://example.test/logo.webp', permissionUrl: 'https://example.test/rights',
  permission: 'Local review', localReview: true, production: false, background: 'dark',
}
const game = { id: 30, name: 'Valorant', source: 'live' }

async function setup(enabled: boolean) {
  vi.resetModules()
  vi.stubEnv('VITE_SOCIALONE_LOCAL_GAME_ART', enabled ? '1' : '0')
  const fetchMock = vi.fn(async () => Response.json({ games: [
    { id: 30, name: game.name, productCode: '22', assets: {
      logo: art, banner: { ...art, file: '../wrong.webp' }, currency: { ...art, production: true },
    } },
  ] }))
  vi.stubGlobal('fetch', fetchMock)
  const api = await import('../app/features/game-topup/services/game-art')
  return { ...api, fetchMock }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('does not request local images on a build with the local gate off', async () => {
  const api = await setup(false)
  expect(api.resolveGameArt({ ...game, image: '/qa.webp', image_preview: true })).toEqual({})
  expect(api.resolveSampleGameArt('valorant')).toEqual({})
  expect(api.fetchMock).not.toHaveBeenCalled()
})

it('serves a validated asset for the exact live ID and name and shares the same match with the sample', async () => {
  const api = await setup(true)
  expect(api.resolveGameArt(game)).toEqual({})
  await vi.waitFor(() => expect(api.resolveGameArt(game).logo?.url).toBe('/v4/assets/game-media-local/valorant-logo.webp?v=aaaaaaaaaaaaaaaa'))
  expect(api.resolveGameArt(game)).not.toHaveProperty('banner')
  expect(api.resolveGameArt(game)).not.toHaveProperty('currency')
  expect(api.resolveGameArt({ ...game, name: 'Free Fire' })).toEqual({})
  expect(api.resolveGameArt({ ...game, id: 31 })).toEqual({})
  expect(api.resolveGameArt({ ...game, source: 'mock' })).toEqual({})
  expect(api.resolveSampleGameArt('valorant')).toEqual(api.resolveGameArt(game))
  expect(api.resolveSampleGameArt('prototype')).toEqual({})
  expect(api.fetchMock).toHaveBeenCalledOnce()
})

it('preserves the published cover and prefers artwork when choosing recommendations', async () => {
  const api = await setup(false)
  const live = { ...game, image: '/approved-cover.webp', assets: [
    { role: 'cover', url: '/old.webp', alt: 'Old cover' },
    { role: 'cover', url: '/approved-cover.webp', alt: 'Current cover' },
  ] }
  expect(api.resolveGameArt(live).cover).toMatchObject({ url: '/approved-cover.webp', scope: 'public' })
  const unillustrated = { id: 14, name: 'Free Fire' }
  expect(api.featuredGamesWithArt([unillustrated], [live], 2)).toEqual([live, unillustrated])
})
