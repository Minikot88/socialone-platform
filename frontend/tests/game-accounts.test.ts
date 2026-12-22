import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  buildGameAccountListingsQuery,
  formatGameAccountPrice,
  LatestRequestGate,
  normalizeAvailableCurrencies,
  snapshotGameAccountFilters,
  validateGameAccountImageUrl,
  validateSellerContactUrl,
} from '../app/features/game-accounts/services/game-accounts'

const source = () => readFileSync('app/features/game-accounts/pages/PublishedGameAccounts.vue', 'utf8')
const filtersSource = () => readFileSync('app/features/game-accounts/components/GameAccountFilterFields.vue', 'utf8')

describe('Game Accounts classifieds storefront contract', () => {
  it('loads only public listing data and exposes the catalog filters', () => {
    const page = source()
    expect(page).toContain("market/game-accounts/listings${suffix}")
    expect(page).toContain('buildGameAccountListingsQuery')
    expect(page).toContain("game.source === 'live'")
    expect(page).toContain('result.items')
    expect(page).toContain('available_currencies: string[]')
    expect(page).toContain("t('common.gameAccountPreviousPage')")
    expect(page).toContain("t('common.gameAccountNextPage')")
    expect(filtersSource()).toContain('v-model="currency" :required="hasPriceFilter"')
    expect(page).toContain('total.value = result.total')
    expect(page).toContain('page.value = result.page')
    expect(page).toContain('normalizeAvailableCurrencies(result.available_currencies)')
    expect(page).toContain('requestGate.isLatest(requestId)')
  })

  it('renders seller contacts as constrained external links with opener protection', () => {
    const page = source()
    expect(page).toContain('target="_blank" rel="noopener noreferrer"')
    expect(page).toContain('validContactUrl(item)')
    expect(page).toContain('safeImageUrl(item)')
  })

  it('keeps truthful loading, failure, and empty states with no commerce controls', () => {
    const page = source()
    expect(page).toContain("t('common.gameAccountsUnavailable')")
    expect(page).toContain('role="alert"')
    expect(page).toContain('ui.loadingGames')
    expect(page).toContain("error.value = t('common.loadError')")
    expect(page).not.toContain('(failure as Error).message')
    expect(page).not.toContain('checkout')
    expect(page).not.toContain('payment')
    expect(page).not.toContain('delivery')
  })

  it('uses a desktop filter sidebar and responsive results column without hiding filters', () => {
    const page = source()
    expect(page).toMatch(/\.game-accounts-market\s*\{[^}]*grid-template-columns:\s*minmax\(15rem,\s*20rem\)\s+minmax\(0,\s*1fr\)/s)
    expect(page).toContain('class="game-accounts-filter-sidebar"')
    expect(page).toContain('<DialogContent id="mobile-game-account-filters" class="game-accounts-mobile-sheet" aria-modal="true">')
    expect(page).toContain('aria-haspopup="dialog" aria-controls="mobile-game-account-filters" :aria-expanded="mobileFiltersOpen"')
    expect(page).toMatch(/class="game-accounts-listings"[\s\S]*?class="game-accounts-results"/)
    expect(page).toMatch(/@media\s*\(max-width:\s*1100px\)[\s\S]*?\.game-accounts-market\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/)
  })
})

describe('Game Accounts URL and filter helpers', () => {
  it('allows only direct HTTPS LINE/Facebook hosts and matching contact kinds', () => {
    expect(validateSellerContactUrl('https://line.me/R/ti/p/abc', 'line')).toBe('https://line.me/R/ti/p/abc')
    expect(validateSellerContactUrl('https://lin.ee/abc', 'line')).toBe('https://lin.ee/abc')
    expect(validateSellerContactUrl('https://facebook.com/abc', 'facebook')).toBe('https://facebook.com/abc')
    expect(validateSellerContactUrl('https://www.facebook.com/abc', 'facebook')).toBe('https://www.facebook.com/abc')
    for (const url of [
      'https://line.me.attacker.example/abc', 'https://m.facebook.com/abc',
      'https://line.me@attacker.example/abc', 'https://user:pass@line.me/abc',
      'http://line.me/abc', 'https://line.me:8443/abc', 'https://line.me/',
    ]) expect(validateSellerContactUrl(url, 'line')).toBeUndefined()
    expect(validateSellerContactUrl('https://www.facebook.com/abc', 'line')).toBeUndefined()
  })

  it('allows images only from the site asset allowlist and requires useful alt text', () => {
    expect(validateGameAccountImageUrl('https://cdn.24term.in.th/qa/listing.png', 'Listing image'))
      .toBe('https://cdn.24term.in.th/qa/listing.png')
    for (const [url, alt] of [
      ['https://cdn.24term.in.th/qa/listing.png', null],
      ['https://unapproved.example/listing.png', 'Listing image'],
      ['https://cdn.24term.in.th.attacker.example/listing.png', 'Listing image'],
      ['https://user:pass@cdn.24term.in.th/listing.png', 'Listing image'],
      ['http://cdn.24term.in.th/listing.png', 'Listing image'],
      ['https://cdn.24term.in.th:8443/listing.png', 'Listing image'],
    ] as const) expect(validateGameAccountImageUrl(url, alt)).toBeUndefined()
  })

  it('encodes filter values and sends all supported API bounds', () => {
    const query = buildGameAccountListingsQuery({
      query: 'Genshin /+&', currency: 'USD', page: 2, pageSize: 24,
      gameId: '73', minPrice: '12.34', maxPrice: '99.99', rank: 'Gold /+&',
      minLevel: '10', maxLevel: '80', minSkinCount: '2', maxSkinCount: '30',
    })
    const params = new URLSearchParams(query)
    expect(params.get('q')).toBe('Genshin /+&')
    expect(params.get('page')).toBe('2')
    expect(params.get('page_size')).toBe('24')
    expect(params.get('game_id')).toBe('73')
    expect(params.get('rank')).toBe('Gold /+&')
    expect(params.get('min_price_minor')).toBe('1234')
    expect(params.get('max_price_minor')).toBe('9999')
    expect(params.get('currency')).toBe('USD')
    expect(params.get('min_level')).toBe('10')
    expect(params.get('max_level')).toBe('80')
    expect(params.get('min_skin_count')).toBe('2')
    expect(params.get('max_skin_count')).toBe('30')
    expect(query).not.toContain('Gold /+&')
    expect(query).not.toContain('Genshin /+&')
  })

  it('does not silently choose a currency and formats prices using each ISO currency exponent', () => {
    const filters = {
      query: '', currency: '', page: 1, pageSize: 24,
      gameId: '', minPrice: '12.34', maxPrice: '', rank: '',
      minLevel: '', maxLevel: '', minSkinCount: '', maxSkinCount: '',
    }
    const noCurrency = new URLSearchParams(buildGameAccountListingsQuery(filters))
    expect(noCurrency.has('currency')).toBe(false)
    expect(noCurrency.has('min_price_minor')).toBe(false)
    expect(formatGameAccountPrice(1234, 'USD', 'en-US')).toBe('$12.34')
    expect(formatGameAccountPrice(1234, 'JPY', 'en-US')).toBe('¥1,234')
    expect(formatGameAccountPrice(1234, 'KWD', 'en-US')).toContain('1.234')
  })

  it('paginates with the last submitted filter snapshot, not unsent form edits', () => {
    const applied = snapshotGameAccountFilters({
      query: 'published search', currency: 'USD', page: 1, pageSize: 24,
      gameId: '73', minPrice: '10', maxPrice: '', rank: 'Gold',
      minLevel: '10', maxLevel: '', minSkinCount: '', maxSkinCount: '',
    })
    const editedForm = { ...applied, query: 'unfinished text', rank: 'Platinum', page: 1 }
    const nextPageQuery = new URLSearchParams(buildGameAccountListingsQuery({ ...applied, page: 2 }))
    expect(nextPageQuery.get('q')).toBe('published search')
    expect(nextPageQuery.get('rank')).toBe('Gold')
    expect(nextPageQuery.get('page')).toBe('2')
    expect(nextPageQuery.get('q')).not.toBe(editedForm.query)
    expect(nextPageQuery.get('rank')).not.toBe(editedForm.rank)
  })

  it('prevents stale overlapping responses from changing latest-request state', async () => {
    const gate = new LatestRequestGate()
    const state = { items: ['before'], total: 2, currencies: ['THB'], loading: true, error: '', page: 1 }
    let resolveOld!: (value: typeof state) => void
    let resolveLatest!: (value: typeof state) => void
    const oldPromise = new Promise<typeof state>(resolve => { resolveOld = resolve })
    const latestPromise = new Promise<typeof state>(resolve => { resolveLatest = resolve })

    const apply = async (requestId: number, result: Promise<typeof state>) => {
      const response = await result
      if (!gate.isLatest(requestId)) return
      Object.assign(state, response)
    }
    const oldId = gate.begin()
    const oldRequest = apply(oldId, oldPromise)
    const latestId = gate.begin()
    const latestRequest = apply(latestId, latestPromise)
    resolveLatest({ items: ['latest'], total: 28, currencies: ['JPY', 'USD'], loading: false, error: '', page: 2 })
    await latestRequest
    resolveOld({ items: ['stale'], total: 99, currencies: ['EUR'], loading: true, error: 'stale error', page: 4 })
    await oldRequest

    expect(state).toEqual({ items: ['latest'], total: 28, currencies: ['JPY', 'USD'], loading: false, error: '', page: 2 })
  })

  it('uses all-page currency metadata even if a currency is absent from the current page', () => {
    const availableCurrenciesFromApi = normalizeAvailableCurrencies(['THB', 'USD', 'JPY', 'not-iso', 'THB'])
    const currentPageItems = [{ currency: 'THB' }]
    expect(currentPageItems.map(item => item.currency)).toEqual(['THB'])
    expect(availableCurrenciesFromApi).toEqual(['JPY', 'THB', 'USD'])
  })

  it('retries a failed page 2 request with the exact same query, page, and filters', async () => {
    const appliedPageTwo = snapshotGameAccountFilters({
      query: 'ranked listing', currency: 'USD', page: 2, pageSize: 24,
      gameId: '73', minPrice: '12.34', maxPrice: '99.99', rank: 'Gold',
      minLevel: '10', maxLevel: '80', minSkinCount: '2', maxSkinCount: '30',
    })
    let retrySnapshot = snapshotGameAccountFilters(appliedPageTwo)
    const sentQueries: string[] = []
    let attempts = 0
    const request = async (filters: typeof appliedPageTwo) => {
      retrySnapshot = snapshotGameAccountFilters(filters)
      const query = buildGameAccountListingsQuery(retrySnapshot)
      sentQueries.push(query)
      attempts += 1
      if (attempts === 1) throw new Error('simulated request failure')
      return query
    }

    await request(appliedPageTwo).catch(() => undefined)
    await request(snapshotGameAccountFilters(retrySnapshot))

    expect(sentQueries[1]).toBe(sentQueries[0])
    const retried = new URLSearchParams(sentQueries[1])
    expect(retried.get('page')).toBe('2')
    expect(retried.get('q')).toBe('ranked listing')
    expect(retried.get('currency')).toBe('USD')
    expect(retried.get('min_price_minor')).toBe('1234')
    expect(retried.get('rank')).toBe('Gold')
    const page = source()
    expect(page).toContain('@click="retryLastRequest"')
    expect(page).toContain('loadListings(snapshotGameAccountFilters(retryFilters.value))')
  })
})
