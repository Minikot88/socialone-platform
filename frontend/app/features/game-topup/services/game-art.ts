import { shallowRef } from 'vue'
import type { PublicAsset } from '../../../services/market'

const mediaRoot = '/v4/assets/game-media-local/'
const artworkRoles = ['cover', 'logo', 'banner', 'currency'] as const
export type GameArtRole = typeof artworkRoles[number]
export interface GameArtAsset extends PublicAsset {
  role: GameArtRole
  scope: 'public' | 'localReview'
  gameId: number
  background?: 'dark' | 'light'
}
export type GameArt = Partial<Record<GameArtRole, GameArtAsset>>
export interface GameArtSource {
  id: number
  name?: string | null
  source?: string | null
  image?: string | null
  image_alt?: string | null
  image_credit?: string | null
  image_preview?: boolean
  assets?: readonly PublicAsset[]
}
interface LocalAsset {
  file: string
  credit: string
  sourceUrl: string
  permissionUrl: string
  permission: string
  localReview: true
  production: false
  sha256: string
  background?: 'dark' | 'light'
}
interface LocalGame {
  id: number
  name: string
  productCode: string
  region: string
  assets: Partial<Record<GameArtRole, LocalAsset>>
}

const sampleGameIds: Readonly<Record<string, number>> = Object.freeze({
  'free-fire': 29,
  'genshin-impact': 51,
  'mobile-legends': 31,
  'pubg-mobile': 22,
  rov: 28,
  valorant: 30,
})
const localGames = shallowRef<ReadonlyMap<number, LocalGame>>(new Map())
let requested = false

export const localGameArtCredits = mediaRoot + 'credits.html'
export function hasLocalGameArt() { return localGames.value.size > 0 }

function canLoadLocalMedia() {
  return import.meta.env.VITE_SOCIALONE_LOCAL_GAME_ART === '1' &&
    typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
}

function isHttps(value: unknown): value is string {
  return typeof value === 'string' && /^https:\/\/[^\s]+$/.test(value)
}

function parseLocalGames(value: unknown) {
  const entries = (value as { games?: unknown } | null)?.games
  const games = new Map<number, LocalGame>()
  if (!Array.isArray(entries)) return games
  for (const game of entries as LocalGame[]) {
    if (!game || !Number.isSafeInteger(game.id) || game.id <= 0 || typeof game.name !== 'string' ||
        !game.name || typeof game.productCode !== 'string' || !game.productCode || !game.assets) continue
    games.set(game.id, game)
  }
  return games
}

export function loadLocalGameArt() {
  if (requested || !canLoadLocalMedia()) return
  requested = true
  void fetch(mediaRoot + 'manifest.json', { cache: 'no-store', credentials: 'omit' })
    .then(response => response.ok && response.headers.get('content-type')?.includes('application/json') ? response.json() : null)
    .then(value => { localGames.value = parseLocalGames(value) })
    .catch(() => { requested = false })
}

function localArt(game: LocalGame | undefined): GameArt {
  if (!game) return {}
  const result: GameArt = {}
  for (const role of artworkRoles) {
    const asset = game.assets[role]
    if (!asset || asset.localReview !== true || asset.production !== false ||
        !/^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g|avif)$/.test(asset.file) ||
        !/^[a-f0-9]{64}$/.test(asset.sha256) || !isHttps(asset.sourceUrl) || !isHttps(asset.permissionUrl) ||
        !asset.credit?.trim() || !asset.permission?.trim()) continue
    result[role] = {
      role, scope: 'localReview', gameId: game.id, url: mediaRoot + asset.file + '?v=' + asset.sha256.slice(0, 16),
      alt: game.name, owner_name: asset.credit,
      background: asset.background === 'dark' || asset.background === 'light' ? asset.background : undefined,
    }
  }
  return result
}

const titleKey = (value: string | null | undefined) => value?.normalize('NFKC').trim().toLowerCase()

export function resolveGameArt(game: GameArtSource): GameArt {
  loadLocalGameArt()
  const local = localGames.value.get(game.id)
  const result = local && game.source !== 'mock' && titleKey(local.name) === titleKey(game.name) ? localArt(local) : {}
  for (const role of artworkRoles) {
    const approved = game.assets?.filter(item => item.role === role && item.url)
    const asset = (role === 'cover' ? approved?.find(item => item.url === game.image) : undefined) ?? approved?.at(-1)
    if (asset) result[role] = { ...asset, role, scope: 'public', gameId: game.id }
  }
  // The public API also supplies an approved cover to older clients without the assets array.
  const isolatedQa = typeof window !== 'undefined' && window.location.hostname === '127.0.0.1' &&
    window.location.port === '18015' && document.documentElement.dataset.fixtures === 'true'
  if (game.image && (!game.image_preview || isolatedQa) && result.cover?.scope !== 'public') {
    result.cover = {
      role: 'cover', scope: game.image_preview ? 'localReview' : 'public', gameId: game.id,
      url: game.image, alt: game.image_alt || game.name || '', owner_name: game.image_credit || undefined,
    }
  }
  return result
}

export function catalogGameIdForSample(key: string): number | undefined {
  return Object.hasOwn(sampleGameIds, key) ? sampleGameIds[key] : undefined
}

export function resolveSampleGameArt(key: string): GameArt {
  loadLocalGameArt()
  const id = catalogGameIdForSample(key)
  return id === undefined ? {} : localArt(localGames.value.get(id))
}

export function featuredGamesWithArt<T extends GameArtSource>(preferred: readonly T[], catalog: readonly T[], limit = 4, role?: 'logo') {
  const result: T[] = []
  const seen = new Set<string | number>()
  const offers = [...preferred, ...catalog].map(game => ({ game, art: resolveGameArt(game) }))
  const ordered = role === 'logo'
    ? [...offers.filter(({ art }) => art.logo), ...offers]
    : [...offers.filter(({ art }) => art.cover), ...offers.filter(({ art }) => !art.cover && art.logo), ...offers]
  for (const { game } of ordered) {
    const identity = titleKey(game.name) || game.id
    if (seen.has(identity)) continue
    result.push(game)
    seen.add(identity)
    if (result.length === limit) break
  }
  return result
}
