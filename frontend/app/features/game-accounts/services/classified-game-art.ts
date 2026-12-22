import type { Game } from '../../../adapters/http/api'
import { catalogGameIdForSample, resolveGameArt, resolveSampleGameArt } from '../../game-topup/services/game-art'
import type { ClassifiedGameId } from './game-account-classifieds'

const identities = {
  'free-fire': { code: 'FREEFIRE', catalogName: 'Garena Free Fire' },
  'genshin-impact': { code: 'GENSHIN', catalogName: 'Genshin Impact' },
  'mobile-legends': { code: 'MLBB', catalogName: 'Mobile Legends: Bang Bang' },
  'pubg-mobile': { code: 'PUBGM', catalogName: 'PUBG Mobile (Global)' },
  rov: { code: 'ROV', catalogName: 'Garena RoV' },
  valorant: { code: 'VALORANT', catalogName: 'Valorant' },
} satisfies Record<ClassifiedGameId, { code: string; catalogName: string }>

export const classifiedGameIdByCode = new Map<string, ClassifiedGameId>(
  Object.entries(identities).map(([id, { code }]) => [code, id as ClassifiedGameId]),
)

export function classifiedCatalogLogo(game: Game) {
  if (game.source === 'live') return resolveGameArt(game).logo
}

export function classifiedSampleLogo(games: readonly Game[], id: ClassifiedGameId) {
  // A sample category binds to one catalog product, even when titles have the
  // same display name across editions and regions.
  const catalogId = catalogGameIdForSample(id)
  const offer = games.find(game => game.id === catalogId && game.source === 'live' && game.name === identities[id].catalogName)
  return (offer && classifiedCatalogLogo(offer)) ?? resolveSampleGameArt(id).logo
}
