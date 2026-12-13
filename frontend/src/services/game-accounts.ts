export type SellerContactKind = 'line' | 'facebook'

export interface GameAccountFilters {
  query: string
  currency: string
  page: number
  pageSize: number
  gameId: string
  minPrice: string
  maxPrice: string
  rank: string
  minLevel: string
  maxLevel: string
  minSkinCount: string
  maxSkinCount: string
}

export function snapshotGameAccountFilters(filters: GameAccountFilters): GameAccountFilters {
  return { ...filters }
}

export function normalizeAvailableCurrencies(currencies: readonly string[]): string[] {
  return [...new Set(currencies.filter(code => /^[A-Z]{3}$/.test(code)))].sort()
}

export class LatestRequestGate {
  private latest = 0

  begin(): number {
    this.latest += 1
    return this.latest
  }

  isLatest(requestId: number): boolean {
    return requestId === this.latest
  }
}

const CONTACT_HOSTS: Record<SellerContactKind, readonly string[]> = {
  line: ['line.me', 'lin.ee'],
  facebook: ['facebook.com', 'www.facebook.com'],
}

const IMAGE_HOSTS = new Set([
  '24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io',
  'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net',
])

function parseHttpsUrl(value: string): URL | undefined {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || (url.port && url.port !== '443') || url.username || url.password) return
    return url
  } catch {
    return
  }
}

export function validateSellerContactUrl(value: string, kind: SellerContactKind): string | undefined {
  const url = parseHttpsUrl(value)
  if (!url || !CONTACT_HOSTS[kind].includes(url.hostname) || !url.pathname || url.pathname === '/') return
  return url.href
}

export function validateGameAccountImageUrl(value: string | null, alt: string | null): string | undefined {
  if (!value || !alt?.trim()) return
  const url = parseHttpsUrl(value)
  if (!url || !IMAGE_HOSTS.has(url.hostname)) return
  return url.href
}

function numberParam(params: URLSearchParams, key: string, raw: string, factor = 1): void {
  if (raw.trim() === '') return
  const value = Number(raw)
  if (Number.isFinite(value) && value >= 0) params.set(key, String(Math.round(value * factor)))
}

export function buildGameAccountListingsQuery(filters: GameAccountFilters): string {
  const params = new URLSearchParams()
  const query = filters.query.trim()
  if (query) params.set('q', query)
  if (/^[A-Z]{3}$/.test(filters.currency)) params.set('currency', filters.currency)
  if (Number.isSafeInteger(filters.page) && filters.page > 0) params.set('page', String(filters.page))
  if (Number.isSafeInteger(filters.pageSize) && filters.pageSize > 0 && filters.pageSize <= 100) {
    params.set('page_size', String(filters.pageSize))
  }
  const gameId = Number(filters.gameId)
  if (filters.gameId && Number.isSafeInteger(gameId) && gameId > 0) params.set('game_id', String(gameId))
  const rank = filters.rank.trim()
  if (rank) params.set('rank', rank)
  numberParam(params, 'min_level', filters.minLevel)
  numberParam(params, 'max_level', filters.maxLevel)
  numberParam(params, 'min_skin_count', filters.minSkinCount)
  numberParam(params, 'max_skin_count', filters.maxSkinCount)
  if (params.has('currency')) {
    const fractionDigits = new Intl.NumberFormat('en', {
      style: 'currency', currency: filters.currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
    const factor = 10 ** fractionDigits
    numberParam(params, 'min_price_minor', filters.minPrice, factor)
    numberParam(params, 'max_price_minor', filters.maxPrice, factor)
  }
  const encoded = params.toString()
  return encoded ? `?${encoded}` : ''
}

export function formatGameAccountPrice(priceMinor: number, currency: string, locale: string): string {
  if (!Number.isSafeInteger(priceMinor) || !/^[A-Z]{3}$/.test(currency)) return `${priceMinor} ${currency}`
  try {
    const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2
    return formatter.format(priceMinor / (10 ** fractionDigits))
  } catch {
    return `${currency} ${priceMinor}`
  }
}
