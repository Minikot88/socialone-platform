import type { RouteLocationRaw } from 'vue-router'

export interface GameCatalogCard {
  id: string | number
  name: string
  note?: string
  availability: string
  price: number | null
  popular?: boolean | number
  metadata?: string | null
  to?: RouteLocationRaw
}

const featuredOrder = [45, 43, 30, 29, 28, 51, 22, 31, 73, 74]

export function featuredPosition(game: GameCatalogCard) {
  const index = featuredOrder.indexOf(Number(game.id))
  return index === -1 ? featuredOrder.length : index
}

export const gamePlatforms = ['mobile', 'pc', 'console'] as const
export type GamePlatform = (typeof gamePlatforms)[number]

const mobileTitles = new Set([
  'eos red', 'dragon raja', 'legends of runeterra', 'onmyoji arena', 'mu archangel',
  'goddess of victory: nikke', 'x-hero', 'marvel snap', 'super sus', 'sausage man',
  'diablo: immortal', 'mu origin 3', 'seal m', 'zepeto', 'garena undawn',
  'maplestory r: evolution', 'dragon nest m: classic', 'honkai: star rail', 'zenless zone zero',
  'genshin impact', 'arena breakout', 'metal slug: awakening', 'afk journey',
  'love and deepspace', 'garena haikyu!! fly high', 'magic chess: go go', 'identity v',
  'blood strike', 'honor of kings', 'racing master', 'seven knights re:birth',
  'wuthering waves', 'where winds meet', 'sword of justice', 'mobile legends: bang bang',
  'mobile legends (ไทย)', 'garena free fire', 'garena rov', 'garena call of duty', 'heartopia',
])
const pcTitles = new Set([
  'legends of runeterra', 'dragon raja', 'overwatch 2', 'goddess of victory: nikke',
  'marvel snap', 'diablo: immortal', 'diablo iv', 'honkai: star rail', 'zenless zone zero',
  'genshin impact', 'afk journey', 'identity v', 'blood strike', 'marvel rivals',
  'wuthering waves', 'where winds meet', 'valorant',
])
const consoleTitles = new Set([
  'overwatch 2', 'diablo iv', 'honkai: star rail', 'zenless zone zero', 'genshin impact',
  'marvel rivals', 'wuthering waves', 'where winds meet', 'valorant',
])

export function hasGamePlatform(game: GameCatalogCard, platform: GamePlatform) {
  if (game.metadata?.trim().toLowerCase() === platform) return true
  const title = game.name.trim().toLowerCase()
  switch (platform) {
    case 'mobile': return /\bmobile\b/i.test(title) || mobileTitles.has(title)
    case 'pc': return /\b(?:pc|steam)\b/i.test(title) || pcTitles.has(title)
    case 'console': return consoleTitles.has(title)
  }
}

export const gamePublishers = ['Garena', 'Riot Games', 'HoYoverse'] as const
const riotTitles = new Set([
  'valorant', 'legends of runeterra', 'lol pc : league of legends',
  'lol: wild rift (mobile)', 'tft: teamfight tactics mobile',
])
const hoyoverseTitles = new Set(['genshin impact', 'honkai: star rail', 'zenless zone zero'])

export function gamePublisher(game: GameCatalogCard) {
  const title = game.name.trim().toLowerCase()
  if (title.startsWith('garena ')) return 'Garena'
  if (riotTitles.has(title)) return 'Riot Games'
  if (hoyoverseTitles.has(title)) return 'HoYoverse'
}
