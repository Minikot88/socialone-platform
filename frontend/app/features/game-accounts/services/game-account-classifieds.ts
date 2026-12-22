import type { GameAccountFilters } from './game-accounts'

export const classifiedGames = [
  {
    id: 'free-fire', name: 'Garena Free Fire', catalogName: 'Garena Free Fire', abbreviation: 'Free Fire',
    ranks: ['Gold', 'Platinum', 'Diamond', 'Heroic', 'Master', 'Grandmaster'],
    regions: ['Thailand', 'Indonesia', 'Brazil'],
  },
  { id: 'genshin-impact', name: 'Genshin Impact', catalogName: 'Genshin Impact', abbreviation: 'Genshin', ranks: [], regions: ['Asia', 'America', 'Europe', 'TW/HK/MO'] },
  {
    id: 'mobile-legends', name: 'Mobile Legends: Bang Bang', catalogName: 'Mobile Legends: Bang Bang', abbreviation: 'MLBB',
    ranks: ['Grandmaster', 'Epic', 'Legend', 'Mythic', 'Mythical Honor', 'Mythical Glory'],
    regions: ['Thailand', 'Indonesia', 'Philippines'],
  },
  {
    id: 'pubg-mobile', name: 'PUBG MOBILE', catalogName: 'PUBG Mobile (Global)', abbreviation: 'PUBG MOBILE',
    ranks: ['Platinum', 'Diamond', 'Crown', 'Ace', 'Ace Master', 'Ace Dominator'],
    regions: ['Asia', 'Europe', 'Middle East', 'North America'],
  },
  {
    id: 'rov', name: 'Garena RoV', catalogName: 'Garena RoV', abbreviation: 'RoV',
    ranks: ['Gold', 'Platinum', 'Diamond', 'Veteran', 'Master', 'Conqueror'],
    regions: ['Thailand'],
  },
  {
    id: 'valorant', name: 'VALORANT', catalogName: 'Valorant', abbreviation: 'VALORANT',
    ranks: ['Silver 3', 'Gold 2', 'Platinum 3', 'Diamond 1', 'Diamond 3', 'Ascendant 2', 'Immortal 1'],
    regions: ['Asia Pacific', 'Europe', 'North America', 'Korea', 'Brazil'],
  },
] as const

export const classifiedCurrencies = ['THB', 'USD', 'EUR'] as const
export type ClassifiedGameId = typeof classifiedGames[number]['id']
export type ClassifiedCurrency = typeof classifiedCurrencies[number]
export type ClassifiedSort = 'latest' | 'price-asc' | 'price-desc' | 'skins'

export interface ClassifiedFilters extends GameAccountFilters {
  region: string
  sort: ClassifiedSort
}

export interface ClassifiedListing {
  readonly id: string
  readonly gameId: ClassifiedGameId
  readonly title: string
  readonly rank: string | null
  readonly level: number
  readonly skinCount: number
  readonly characterCount: number | null
  readonly region: string
  readonly items: readonly string[]
  readonly description: string
  readonly seller: string
  readonly priceMinor: number
  readonly currency: ClassifiedCurrency
  readonly listedAt: string
  readonly status: 'available' | 'reserved'
}

export const defaultClassifiedFilters: Readonly<ClassifiedFilters> = {
  query: '', gameId: '', region: '', rank: '', currency: '',
  minPrice: '', maxPrice: '', minLevel: '', maxLevel: '', minSkinCount: '', maxSkinCount: '',
  sort: 'latest', page: 1, pageSize: 9,
}

type ListingSeed = readonly [
  title: string, rank: string | null, level: number, skinCount: number, characterCount: number | null,
  region: string, price: number, currency: ClassifiedCurrency, highlight: string,
]

const listingSeeds: Record<ClassifiedGameId, readonly ListingSeed[]> = {
  'free-fire': [
    ['Heroic สายบุก พร้อมชุดนักแข่ง', 'Heroic', 68, 48, 22, 'Thailand', 1250, 'THB', 'MP40, M1887 และชุดแฟชั่น'],
    ['Diamond คอลเลกชันชุดสตรีท', 'Diamond', 51, 26, 16, 'Thailand', 650, 'THB', 'ชุดสตรีทและสกิน Gloo Wall'],
    ['Master สาย Squad พร้อมชุด Evo', 'Master', 78, 70, 32, 'Thailand', 2450, 'THB', 'Evo Gun และชุดแฟชั่น'],
    ['Platinum ชุดลุย Clash Squad', 'Platinum', 43, 17, 12, 'Indonesia', 390, 'THB', 'สกิน SCAR และ UMP'],
    ['Grandmaster คอลเลกชันอาวุธ', 'Grandmaster', 86, 95, 39, 'Brazil', 83, 'USD', 'สกินปืนและชุดแฟชั่น'],
    ['Heroic ตัวหลักสายซัพพอร์ต', 'Heroic', 62, 39, 25, 'Thailand', 980, 'THB', 'ตัวละคร Dimitri และสกิน Gloo Wall'],
    ['Gold ชุดเริ่มต้นสายชิล', 'Gold', 34, 8, 9, 'Indonesia', 280, 'THB', 'ชุดแฟชั่นและสกินอาวุธเริ่มต้น'],
    ['Diamond สายเก็บชุดเทศกาล', 'Diamond', 55, 33, 20, 'Brazil', 23, 'USD', 'ชุดเทศกาลและสกินรถ'],
    ['Master สายสไนเปอร์', 'Master', 75, 65, 29, 'Thailand', 2090, 'THB', 'สกิน AWM, M82B และชุดลายพราง'],
    ['Platinum พร้อมทีมตัวละคร Clash Squad', 'Platinum', 45, 21, 18, 'Thailand', 550, 'THB', 'ตัวละคร Kelly และ Hayato'],
  ],
  'genshin-impact': [
    ['AR 58 ทีมสำรวจ Fontaine พร้อม Furina', null, 58, 3, 42, 'Asia', 1900, 'THB', 'Furina, Neuvillette และชุดตัวละคร 3 ชุด'],
    ['AR 55 คอลเลกชัน Mondstadt', null, 55, 4, 33, 'Europe', 39, 'EUR', 'Jean, Diluc และชุดตัวละคร Mondstadt'],
    ['AR 60 ทีมธาตุไฟฟ้าและอาวุธห้าดาว', null, 60, 5, 51, 'Asia', 3600, 'THB', 'Raiden Shogun และ Engulfing Lightning'],
    ['AR 49 ทีมสำรวจ Liyue พร้อม Zhongli', null, 49, 1, 25, 'Asia', 790, 'THB', 'Zhongli และเควสต์สำรวจ Liyue'],
    ['AR 57 ทีมสวนดอกไม้ Sumeru', null, 57, 2, 39, 'America', 54, 'USD', 'Nahida และทีมปฏิกิริยา Bloom'],
    ['AR 54 ทีม Ayaka พร้อมชุดเดินเล่น', null, 54, 1, 32, 'TW/HK/MO', 1290, 'THB', 'Ayaka และชุด Springbloom Missive'],
    ['AR 60 สะสมตัวละครสายสำรวจ', null, 60, 6, 60, 'Europe', 105, 'EUR', 'ชุดตัวละครและทีมสำรวจหลายธาตุ'],
    ['AR 45 ชุดเริ่มต้นสำหรับทีม Anemo', null, 45, 0, 21, 'Asia', 590, 'THB', 'Kazuha และอาวุธธาตุลม'],
    ['AR 56 คอลเลกชันตัวละคร Inazuma', null, 56, 2, 37, 'America', 37, 'USD', 'Yae Miko, Yoimiya และทีม Inazuma'],
    ['AR 59 ทีม Hydro พร้อมชุดริมทะเล', null, 59, 4, 48, 'Asia', 2490, 'THB', 'Kokomi, Yelan และชุดตัวละคร 4 ชุด'],
  ],
  'mobile-legends': [
    ['Mythical Honor โรมและซัพพอร์ต', 'Mythical Honor', 60, 48, 73, 'Thailand', 1690, 'THB', 'Angela, Estes และ Floryn'],
    ['Epic คอลเลกชันสายไฟต์เตอร์', 'Epic', 39, 18, 31, 'Philippines', 21, 'USD', 'Chou, Ruby และ Terizla'],
    ['Mythical Glory เมจครบหลายทางเลือก', 'Mythical Glory', 72, 83, 91, 'Indonesia', 2890, 'THB', 'Kagura, Lunox และ Valentina'],
    ['Legend ตำแหน่ง Gold Lane', 'Legend', 48, 32, 52, 'Thailand', 990, 'THB', 'Beatrix, Claude และ Brody'],
    ['Mythic แอสซาซินและสกินพิเศษ', 'Mythic', 57, 56, 67, 'Indonesia', 58, 'USD', 'Fanny, Hayabusa และ Gusion'],
    ['Grandmaster เริ่มเล่นทีมเพื่อน', 'Grandmaster', 30, 12, 24, 'Thailand', 450, 'THB', 'Layla, Tigreal และ Nana'],
    ['Mythical Honor สาย Roam จังหวะเปิด', 'Mythical Honor', 63, 59, 79, 'Philippines', 65, 'USD', 'Khufra, Tigreal และ Atlas'],
    ['Legend ป่าและไฟต์เตอร์', 'Legend', 46, 29, 45, 'Indonesia', 850, 'THB', 'Fredrinn, Balmond และ Alpha'],
    ['Mythic สกินเมจพร้อมคอลเลกชันฮีโร่', 'Mythic', 55, 52, 71, 'Thailand', 1750, 'THB', 'Eudora, Aurora และ Luo Yi'],
    ['Epic โรมกึ่งแทงก์', 'Epic', 41, 25, 40, 'Thailand', 720, 'THB', 'Minotaur, Belerick และ Hylos'],
  ],
  'pubg-mobile': [
    ['Ace Master สายสควอดพร้อม M416', 'Ace Master', 72, 67, null, 'Asia', 3200, 'THB', 'สกิน M416 และชุดลายพราง'],
    ['Diamond ชุดแรงก์ประจำฤดูกาล', 'Diamond', 45, 19, null, 'Europe', 32, 'EUR', 'ชุดฤดูกาลและสกินปืนกล'],
    ['Ace Dominator คอลเลกชันอาวุธ', 'Ace Dominator', 82, 92, null, 'Middle East', 99, 'USD', 'M416, AKM และร่มกระโดด'],
    ['Crown สไตล์ลุยแผนที่ Erangel', 'Crown', 57, 29, null, 'Asia', 1190, 'THB', 'สกิน AKM และชุดสนาม'],
    ['Ace ชุดฤดูกาลและสกินปืน', 'Ace', 60, 45, null, 'North America', 52, 'USD', 'สกิน SCAR-L และชุดลุยหิมะ'],
    ['Diamond สาย Duo โหมดคลาสสิก', 'Diamond', 51, 23, null, 'Asia', 890, 'THB', 'กระเป๋าและชุดแฟชั่น'],
    ['Ace Master คอลเลกชันสายสไนเปอร์', 'Ace Master', 70, 55, null, 'Europe', 72, 'EUR', 'Kar98k และ AWM'],
    ['Platinum ชุดสบาย ๆ กับทีมเพื่อน', 'Platinum', 39, 15, null, 'Asia', 510, 'THB', 'ชุดสตรีทและสกิน UMP45'],
    ['Crown สะสมร่มและชุดลายพราง', 'Crown', 58, 35, null, 'Middle East', 40, 'USD', 'ร่มกระโดด กระเป๋า และหมวก'],
    ['Ace สายโจมตีระยะกลาง', 'Ace', 64, 51, null, 'Asia', 1890, 'THB', 'M416 และ Mini14'],
  ],
  'rov': [
    ['Conqueror โรมและซัพพอร์ตพร้อม Alice', 'Conqueror', 30, 48, 73, 'Thailand', 1450, 'THB', 'Alice, Annette และ Aya'],
    ['Diamond คอลเลกชันแครี่', 'Diamond', 28, 21, 42, 'Thailand', 680, 'THB', 'Violet, Tel’Annas และ Capheny'],
    ['Master สกินเมจหลายตัวหลัก', 'Master', 30, 55, 79, 'Thailand', 1890, 'THB', 'Liliana, Tulen และ Krixi'],
    ['Veteran ทีมป่าและไฟต์เตอร์', 'Veteran', 30, 38, 64, 'Thailand', 950, 'THB', 'Nakroth, Zanis และ Airi'],
    ['Gold ไอดีตัวอย่างเริ่มลงแรงก์', 'Gold', 23, 11, 23, 'Thailand', 320, 'THB', 'Valhein, Thane และ Krixi'],
    ['Platinum สายออฟเลน', 'Platinum', 26, 17, 36, 'Thailand', 470, 'THB', 'Omen, Maloch และ Florentino'],
    ['Master สายโรมเปิดไฟต์', 'Master', 30, 46, 68, 'Thailand', 1290, 'THB', 'Baldum, Mina และ Lumburr'],
    ['Conqueror คอลเลกชันสกินฮีโร่', 'Conqueror', 30, 76, 98, 'Thailand', 2750, 'THB', 'สกินแครี่ เมจ และแอสซาซิน'],
    ['Veteran สายเมจเดินเกม', 'Veteran', 29, 31, 51, 'Thailand', 890, 'THB', 'Raz, Lauriel และ Ignis'],
    ['Diamond พร้อมทีมซัพพอร์ต', 'Diamond', 29, 25, 45, 'Thailand', 750, 'THB', 'Payna, Alice และ Sephera'],
  ],
  'valorant': [
    ['Diamond 1 สาย Sentinel กับสกิน Vandal', 'Diamond 1', 86, 14, 19, 'Asia Pacific', 1450, 'THB', 'Prime Vandal และ Reaver Sheriff'],
    ['Gold 2 ชุด Controller สายซุ่ม', 'Gold 2', 58, 8, 14, 'Asia Pacific', 690, 'THB', 'Omen, Viper และ Phantom'],
    ['Ascendant 2 นักสะสม Vandal', 'Ascendant 2', 132, 29, 22, 'Europe', 79, 'EUR', 'Reaver Vandal และ Oni Phantom'],
    ['Silver 3 เริ่มเล่นสาย Duelist', 'Silver 3', 32, 4, 10, 'Asia Pacific', 420, 'THB', 'Jett, Phoenix และ Ghost'],
    ['Diamond 3 พร้อมเอเจนต์ Initiator', 'Diamond 3', 91, 16, 20, 'Korea', 54, 'USD', 'Sova, Fade และ Recon Phantom'],
    ['Platinum 3 คอลเลกชัน Phantom', 'Platinum 3', 73, 12, 17, 'North America', 39, 'USD', 'Oni Phantom และ Classic'],
    ['Immortal 1 สกินอาวุธหลายชุด', 'Immortal 1', 151, 41, 23, 'Asia Pacific', 3900, 'THB', 'Vandal, Operator และสกินมีด'],
    ['Gold 2 สะสมสกินปืนพก', 'Gold 2', 54, 9, 15, 'Brazil', 27, 'USD', 'Ghost, Frenzy และ Sheriff'],
    ['Platinum 3 ทีมเล่นสาย Sentinel', 'Platinum 3', 69, 11, 18, 'Asia Pacific', 1150, 'THB', 'Killjoy, Cypher และ Guardian'],
    ['Diamond 1 คู่ Vandal และ Operator', 'Diamond 1', 90, 15, 19, 'Europe', 49, 'EUR', 'Vandal และ Operator สองสไตล์'],
  ],
}

export const classifiedListings: readonly ClassifiedListing[] = classifiedGames.flatMap((game, gameIndex) =>
  listingSeeds[game.id].map(([title, rank, level, skinCount, characterCount, region, price, currency, highlight], index) => {
    const sequence = index * classifiedGames.length + gameIndex
    const listingNumber = String(index + 1).padStart(2, '0')
    return {
      id: `sample-${game.id}-${listingNumber}`, gameId: game.id, title, rank, level, skinCount, characterCount,
      region, items: [highlight], description: `ตัวอย่างบัญชี ${game.abbreviation} · ${highlight}`,
      seller: `Demo ${game.abbreviation} #${listingNumber}`,
      priceMinor: price * 100, currency,
      listedAt: new Date(Date.UTC(2026, 11, 15, 2) - sequence * 3_600_000).toISOString(),
      status: index === 8 ? 'reserved' : 'available',
    }
  }),
)

function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase().trim()
}

function bound(raw: string): number | undefined {
  const parsed = Number(raw)
  if (raw.trim() && Number.isFinite(parsed) && parsed >= 0) return parsed
}

// Price ordering across currencies uses currency groups and compares only within each group.
// Price bounds use only the selected currency. With no currency selected they apply to THB.
const currencyOrder = new Map<string, number>(classifiedCurrencies.map((currency, index) => [currency, index]))
const gameById = new Map(classifiedGames.map(game => [game.id, game]))

export function queryClassifiedListings(
  filters: ClassifiedFilters,
  source: readonly ClassifiedListing[] = classifiedListings,
) {
  const query = normalize(filters.query).split(/\s+/u).filter(Boolean)
  const rank = normalize(filters.rank)
  const lowerPrice = bound(filters.minPrice)
  const upperPrice = bound(filters.maxPrice)
  const minPrice = Math.round((lowerPrice ?? 0) * 100)
  const maxPrice = Math.round((upperPrice ?? Infinity) * 100)
  const [minLevel, maxLevel] = [bound(filters.minLevel) ?? 0, bound(filters.maxLevel) ?? Infinity]
  const [minSkins, maxSkins] = [bound(filters.minSkinCount) ?? 0, bound(filters.maxSkinCount) ?? Infinity]
  const currency = filters.currency || (lowerPrice !== undefined || upperPrice !== undefined ? 'THB' : '')

  const matching = source.filter(listing => {
    if (filters.gameId && listing.gameId !== filters.gameId) return false
    if (filters.region && listing.region !== filters.region) return false
    if (rank && normalize(listing.rank ?? '') !== rank) return false
    if (currency && listing.currency !== currency) return false
    if (listing.priceMinor < minPrice || listing.priceMinor > maxPrice) return false
    if (listing.level < minLevel || listing.level > maxLevel) return false
    if (listing.skinCount < minSkins || listing.skinCount > maxSkins) return false
    const game = gameById.get(listing.gameId)
    const text = normalize([listing.id, listing.title, game?.name, game?.abbreviation, listing.seller, listing.rank, listing.region, ...listing.items].join(' '))
    return query.every(term => text.includes(term))
  })

  matching.sort((a, b) => {
    if (filters.sort === 'price-asc' || filters.sort === 'price-desc') {
      const groupOrder = (currencyOrder.get(a.currency) ?? 0) - (currencyOrder.get(b.currency) ?? 0)
      const priceOrder = filters.sort === 'price-asc' ? a.priceMinor - b.priceMinor : b.priceMinor - a.priceMinor
      if (groupOrder || priceOrder) return groupOrder || priceOrder
    }
    if (filters.sort === 'skins' && a.skinCount !== b.skinCount) return b.skinCount - a.skinCount
    return b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id)
  })

  const total = matching.length
  const pageSize = Number.isInteger(filters.pageSize) && filters.pageSize > 0 && filters.pageSize <= 100
    ? filters.pageSize : defaultClassifiedFilters.pageSize
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = Number.isInteger(filters.page) ? Math.max(1, Math.min(totalPages, filters.page)) : 1
  return { items: matching.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages }
}

export function relatedClassifiedListings(listing: ClassifiedListing, limit = 3): readonly ClassifiedListing[] {
  return classifiedListings.filter(candidate => candidate.gameId === listing.gameId && candidate.id !== listing.id).slice(0, limit)
}
