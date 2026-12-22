import type { Article, Catalog } from '../../../services/market'
import type { SocialOffer } from '../../social-services/services/social-catalog'

type GameSearchItem = { id: number; name: string; category: string | null; localized_slug?: string }
type SearchRoute = { path: string; query?: Record<string, string>; hash?: string }
export type StorefrontSearchKind = 'affiliate_gear' | 'affiliate_membership' | 'game' | 'social' | 'product' | 'news' | 'skin' | 'event' | 'promotion' | 'help' | 'faq' | 'package'
export interface StorefrontSearchPage {
  items: { kind: StorefrontSearchKind; name: string; route: SearchRoute; ref: string; is_sample?: true }[]
  page: number
  size: number
  total: number
}
export const storefrontSearchPageLimit = 10_000
export const storefrontSearchQueryLimit = 120

export function storefrontSearchPage(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,4}$/.test(value)) return 1
  const page = Number(value)
  return page <= storefrontSearchPageLimit ? page : 1
}
export interface StorefrontSearchResult {
  name: string
  search: string
  exactTerms: string[]
  kind: string
  to: SearchRoute
  is_sample?: true
  gameRef?: string
}

const editorialKindKey: Record<string, string> = {
  skin: 'common.skins',
  event: 'common.events',
  promotion: 'common.promotions',
  help: 'common.help',
}

export function publicDetailRoute(page: 'games' | 'shop' | 'news', reference: number | string, slug?: string): SearchRoute {
  const path = `/${page}/${encodeURIComponent(slug || reference)}`
  return slug ? { path } : { path, query: { source_ref: '1' } }
}

export function gameSearchCoverName(item: StorefrontSearchPage['items'][number], games?: readonly Omit<GameSearchItem, 'category'>[]) {
  if (item.kind === 'game') return games?.find(entry => String(entry.id) === item.ref)?.name ?? item.name
  if (item.kind !== 'package') return undefined

  const reference = item.route.query?.source_ref === '1' ? /^\/games\/(\d+)$/.exec(item.route.path)?.[1] : undefined
  const game = reference ? games?.find(entry => String(entry.id) === reference)
    : games?.find(entry => publicDetailRoute('games', entry.id, entry.localized_slug).path === item.route.path)
  // Search supplies package names as "package · game" even before the catalog arrives.
  return game?.name ?? item.name.split(' · ').at(-1)
}

export function buildStorefrontSearchResults(
  games: GameSearchItem[],
  services: SocialOffer[],
  catalog: Catalog | undefined,
  articles: (Article & { is_sample?: boolean })[],
  translate: (key: string) => string,
): StorefrontSearchResult[] {
  return [
    ...games.map(x => ({ name: x.name, search: [x.name, x.category, x.localized_slug, x.id].join(' '), exactTerms: [x.name, x.localized_slug || '', String(x.id)], kind: translate('common.games'), to: publicDetailRoute('games', x.id, x.localized_slug), gameRef: String(x.id) })),
    ...services.map(x => ({ name: x.name, search: x.service_id + ' ' + x.name + ' ' + x.category + ' ' + x.platform, exactTerms: [x.name, x.service_id], kind: translate('common.services'), to: { path: '/services', query: { q: x.service_id, exact_id: 'true' } } })),
    ...(catalog?.products ?? []).map(x => ({ name: x.name, search: [x.name, x.sku, x.game, x.platform, x.localized_slug].join(' '), exactTerms: [x.name, x.sku, x.localized_slug || ''], kind: translate('common.shop'), to: publicDetailRoute('shop', x.sku, x.localized_slug) })),
    ...articles.map(x => ({
      name: x.title,
      search: [x.title, x.game, x.localized_slug, x.slug].join(' '),
      exactTerms: [x.title, x.localized_slug || '', x.slug],
      kind: translate(editorialKindKey[x.category] ?? 'common.news'),
      to: publicDetailRoute('news', x.slug, x.localized_slug),
      ...(x.is_sample === true ? { is_sample: true as const } : {}),
    })),
  ]
}

export function matchesSocialOfferSearch(offer: SocialOffer, term: string, exactId = false): boolean {
  const query = term.trim()
  if (exactId) return offer.service_id === query
  const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return terms.every(value => [offer.service_id, offer.name, offer.platform, offer.category, offer.description]
    .join(' ').toLocaleLowerCase().includes(value))
}

export function filterStorefrontSearchResults(results: StorefrontSearchResult[], term: string, locale: string) {
  const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase(locale)
  const terms = normalize(term).trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const normalizedTerm = terms.join(' ')
  return results
    .map((item, index) => ({
      item,
      index,
      exact: item.exactTerms.some(value => normalize(value).trim().split(/\s+/).filter(Boolean).join(' ') === normalizedTerm),
    }))
    // Search terms may be entered in any order and with repeated whitespace.
    // Thai/CJK text without spaces remains one substring token and still matches.
    .filter(({ item }) => {
      const searchable = normalize(item.search)
      return terms.every(value => searchable.includes(value))
    })
    .sort((a, b) => Number(b.exact) - Number(a.exact) || a.index - b.index)
    .slice(0, 20)
    .map(({ item }) => item)
}
