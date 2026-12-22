import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Article } from '../app/services/market'
import { buildStorefrontSearchResults, filterStorefrontSearchResults, matchesSocialOfferSearch } from '../app/features/catalog/services/storefront-search'
import { localizedPath } from '../app/i18n'

const article = (category: string, slug: string, localized_slug?: string, title = `Synthetic ${category}`): Article => ({
  slug, localized_slug, title, summary: 'Synthetic public fixture', body: 'private-search-marker synthetic fixture',
  category, game: 'เกมทดสอบ', region: 'TH', source_url: null, verified: false,
  starts_at: null, ends_at: null, publish_at: '2026-01-01T00:00:00Z',
})
const messages: Record<string, string> = {
  'common.skins': 'Skins', 'common.events': 'Events', 'common.promotions': 'Promotions',
  'common.help': 'Help', 'common.news': 'News', 'common.games': 'Games',
  'common.services': 'Services', 'common.shop': 'Shop',
}
const translate = (key: string) => messages[key] ?? key
const build = (articles: Article[]) => buildStorefrontSearchResults([], [], undefined, articles, translate)

describe('storefront editorial search navigation', () => {
  it('routes skin, event, promotion, help and news hits to canonical localized detail paths with category labels', () => {
    const results = build([
      article('skin', 'skin-source', 'skin-th'), article('event', 'event-source', 'event-th'),
      article('promotion', 'offer-source', 'offer-th'), article('help', 'help-source', 'help-th'),
      article('news', 'news-source', 'news-th'),
    ])
    expect(results.map(({ kind, to }) => [kind, to.path])).toEqual([
      ['Skins', '/news/skin-th'], ['Events', '/news/event-th'], ['Promotions', '/news/offer-th'],
      ['Help', '/news/help-th'], ['News', '/news/news-th'],
    ])
    expect(results).toHaveLength(5) // Excluded from the news list is not excluded from search.
  })

  it('falls back to the source slug and safely resolves Unicode and Arabic slug paths', async () => {
    const slugs = ['skin-來源', 'حدث-عربي & guide']
    const results = build([article('skin', slugs[0]), article('event', 'source-ar', slugs[1])])
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/news/:slug', component: { template: '<div />' } }] })
    expect(results[0]?.to).toEqual({ path: '/news/skin-%E4%BE%86%E6%BA%90', query: { source_ref: '1' } })
    expect(results[1]?.to.path).toBe('/news/%D8%AD%D8%AF%D8%AB-%D8%B9%D8%B1%D8%A8%D9%8A%20%26%20guide')
    expect(router.resolve(results[0]!.to).params.slug).toBe('skin-來源')
    expect(router.resolve(results[1]!.to).params.slug).toBe(slugs[1])
    expect(localizedPath(results[1]!.to.path, 'ar')).toBe('/ar/news/%D8%AD%D8%AF%D8%AB-%D8%B9%D8%B1%D8%A8%D9%8A%20%26%20guide')
    await router.push(results[1]!.to)
    expect(router.currentRoute.value.params.slug).toBe(slugs[1])
  })

  it('normalizes Unicode search text and keeps snapshot preview links aligned with server results', () => {
    const results = build([
      article('news', 'thai', undefined, 'Ｆｏｏ ข่าว'),
    ])
    expect(filterStorefrontSearchResults(results, 'foo', 'th')).toHaveLength(1)
    const [game, service, product] = buildStorefrontSearchResults(
      [{ id: 8, name: 'Synthetic game', category: 'RPG', localized_slug: 'เกม-สังเคราะห์' }],
      [{ id: 'local-1', service_id: 'service-9', name: 'Synthetic service', category: 'social', platform: 'X', description: '', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' }],
      { products: [{ id: 1, sku: 'TEST-SKU', name: 'Synthetic product', game: 'Synthetic game', category: 'gift', platform: 'PC', description: '', region: 'TH', warranty: '', price: 0, stock: 0, featured: false }], recommended: [] },
      [], translate,
    )
    expect(game?.to).toEqual({ path: '/games/%E0%B9%80%E0%B8%81%E0%B8%A1-%E0%B8%AA%E0%B8%B1%E0%B8%87%E0%B9%80%E0%B8%84%E0%B8%A3%E0%B8%B2%E0%B8%B0%E0%B8%AB%E0%B9%8C' })
    expect(service?.to).toEqual({ path: '/services', query: { q: 'service-9', exact_id: 'true' } })
    expect(product?.to).toEqual({ path: '/shop/TEST-SKU', query: { source_ref: '1' } })
  })

  it('matches all normalized words regardless of order or repeated spacing', () => {
    const results = buildStorefrontSearchResults(
      [{ id: 8, name: 'Frozen Star', category: 'RPG' }], [], undefined, [], translate,
    )
    expect(filterStorefrontSearchResults(results, '  ＲＰＧ   frozen  ', 'en').map(item => item.name))
      .toEqual(['Frozen Star'])
  })

  it('ranks exact public titles and identifiers before broad matches and keeps them inside the result cap', () => {
    const broadGames = Array.from({ length: 24 }, (_, index) => ({
      id: index + 1, name: `GIFT-CODE edition ${index + 1}`, category: 'RPG',
    }))
    const results = buildStorefrontSearchResults(
      broadGames,
      [{ id: 'local-exact', service_id: 'GIFT-CODE', name: 'Provider item', category: 'social', platform: 'X', description: '', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' }],
      { products: [{ id: 3, sku: 'GIFT-CODE', name: 'Gift code', game: 'Game', category: 'gift', platform: 'PC', description: '', region: 'TH', warranty: '', price: 0, stock: 0, featured: false }], recommended: [] },
      [article('news', 'gift-code-news', undefined, 'Ｇｉｆｔ－Ｃｏｄｅ')], translate,
    )
    const visible = filterStorefrontSearchResults(results, 'GIFT-CODE', 'en')
    expect(visible).toHaveLength(20)
    expect(visible.slice(0, 3).map(item => item.kind)).toEqual(['Services', 'Shop', 'News'])
    expect(visible.slice(0, 3).map(item => item.name)).toEqual(['Provider item', 'Gift code', 'Ｇｉｆｔ－Ｃｏｄｅ'])
  })

  it('indexes and ranks an exact localized game slug without changing its detail route', () => {
    const results = buildStorefrontSearchResults(
      Array.from({ length: 22 }, (_, index) => ({ id: index + 1, name: 'Arcade collection', category: 'Action' }))
        .concat([{ id: 99, name: 'Other game', category: 'Action', localized_slug: 'neon-英雄' }]),
      [], undefined, [], translate,
    )
    const visible = filterStorefrontSearchResults(results, 'Ｎｅｏｎ-英雄', 'en')
    expect(visible[0]?.name).toBe('Other game')
    expect(visible[0]?.to).toEqual({ path: '/games/neon-%E8%8B%B1%E9%9B%84' })
  })

  it('routes global social hits in exact service-id mode while keeping editable text search', () => {
    const services = [
      { id: 'local-1', service_id: '42', name: 'Synthetic exact', category: 'social', platform: 'X', description: '', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' as const },
      { id: 'local-2', service_id: '420', name: 'Synthetic prefix', category: 'social', platform: 'X', description: 'service 42 related', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' as const },
    ]
    const result = buildStorefrontSearchResults([], services, undefined, [], translate)
    expect(result.map(item => item.to)).toEqual([
      { path: '/services', query: { q: '42', exact_id: 'true' } },
      { path: '/services', query: { q: '420', exact_id: 'true' } },
    ])
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/services', component: { template: '<div />' } }] })
    expect(router.resolve(result[0]!.to).fullPath).toBe('/services?q=42&exact_id=true')
    expect(router.resolve(result[0]!.to).query).toEqual({ q: '42', exact_id: 'true' })
    expect(matchesSocialOfferSearch(services[0]!, '42', true)).toBe(true)
    expect(matchesSocialOfferSearch(services[1]!, '42', true)).toBe(false)
    expect(matchesSocialOfferSearch(services[1]!, '42', false)).toBe(true)
    expect(matchesSocialOfferSearch(services[1]!, '', false)).toBe(true)
  })

  it('targets duplicate game and service names by their stable catalog identifiers', async () => {
    const results = buildStorefrontSearchResults(
      [
        { id: 8, name: 'Same game', category: 'RPG' },
        { id: 9, name: 'Same game', category: 'RPG', localized_slug: 'same-game-th' },
      ],
      [
        { id: 'local-1', service_id: 'provider-11', name: 'Same service', category: 'social', platform: 'X', description: '', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' },
        { id: 'local-2', service_id: 'provider-22', name: 'Same service', category: 'social', platform: 'X', description: '', price: 0, rate_unit: 1, minimum: 1, maximum: 2, available: true, source: '24social' },
      ], undefined, [], translate,
    )
    expect(results.map(result => result.to)).toEqual([
      { path: '/games/8', query: { source_ref: '1' } }, { path: '/games/same-game-th' },
      { path: '/services', query: { q: 'provider-11', exact_id: 'true' } }, { path: '/services', query: { q: 'provider-22', exact_id: 'true' } },
    ])
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale?/games/:id', component: { template: '<div />' } }] })
    const localizedGame = localizedPath(results[1]!.to.path, 'th')
    expect(localizedGame).toBe('/th/games/same-game-th')
    expect(router.resolve(localizedGame).params.id).toBe('same-game-th')
    await router.push(localizedGame)
    expect(router.currentRoute.value.params.id).toBe('same-game-th')
  })

  it('searches only the established editorial title/game fields, not body text or private cost fields', () => {
    const result = build([article('news', 'public-slug', undefined, 'Public title')])
    expect(filterStorefrontSearchResults(result, 'public-search-marker', 'en')).toEqual([])
    expect(JSON.stringify(result)).not.toMatch(/private-search-marker|cost|secret/i)
  })
})
