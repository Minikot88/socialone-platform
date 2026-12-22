import type { PreviewLiveGame } from './market-data'

export type PreviewGameAsset = {
  role: string
  url: string
  alt?: string | null
  owner_name?: string | null
}

export type PreviewGamePackage = {
  id: number
  name: string
  retail: number
  category?: string | null
  image?: string | null
  image_alt?: string | null
  image_credit?: string | null
}

export type PreviewGamePublicDetail = {
  id: number | string
  name?: string
  description?: string | null
  category?: string | null
  image?: string | null
  image_alt?: string | null
  image_credit?: string | null
  image_preview?: boolean
  assets?: readonly PreviewGameAsset[] | null
  packages?: readonly PreviewGamePackage[]
}

export type PreviewGameOutcome = 'success' | 'pending' | 'failed'

const thaiGameActions = { showFewer: 'ย่อรายการ', reviews: 'รีวิวลูกค้า', available: 'มีแพ็กเกจ' }
const gameActions: Record<string, typeof thaiGameActions> = {
  th: thaiGameActions,
  en: { showFewer: 'Show fewer', reviews: 'Customer reviews', available: 'Packages available' },
  'zh-hans': { showFewer: '收起列表', reviews: '客户评价', available: '有可选套餐' },
  'zh-hant': { showFewer: '收合清單', reviews: '顧客評論', available: '有可選套裝' },
  ja: { showFewer: '表示を減らす', reviews: 'カスタマーレビュー', available: 'パックあり' },
  ko: { showFewer: '간략히 보기', reviews: '고객 리뷰', available: '패키지 이용 가능' },
  id: { showFewer: 'Tampilkan lebih sedikit', reviews: 'Ulasan pelanggan', available: 'Paket tersedia' },
  ms: { showFewer: 'Paparkan kurang', reviews: 'Ulasan pelanggan', available: 'Pakej tersedia' },
  vi: { showFewer: 'Thu gọn', reviews: 'Đánh giá của khách hàng', available: 'Có gói khả dụng' },
  es: { showFewer: 'Mostrar menos', reviews: 'Opiniones de clientes', available: 'Paquetes disponibles' },
  pt: { showFewer: 'Mostrar menos', reviews: 'Avaliações de clientes', available: 'Pacotes disponíveis' },
  fr: { showFewer: 'Afficher moins', reviews: 'Avis clients', available: 'Packs disponibles' },
  de: { showFewer: 'Weniger anzeigen', reviews: 'Kundenbewertungen', available: 'Pakete verfügbar' },
  ar: { showFewer: 'عرض أقل', reviews: 'تقييمات العملاء', available: 'الباقات متاحة' },
}

export function previewGameActions(locale: string) {
  return gameActions[locale] ?? thaiGameActions
}

type GameStyle = {
  currency: 'gem' | 'coin' | 'points' | 'package'
  uid: string
  example: string
  description: {th: string; en: string}
  guide: {th: string; en: string}
  localizedGuide?: false
  source?: string
  related?: readonly string[]
}

const general: GameStyle = {
  currency: 'package',
  uid: 'UID',
  example: '00123456789',
  description: {
    th: 'เลือกแพ็กเกจสำหรับบัญชีผู้เล่นของคุณตามรายการที่เผยแพร่',
    en: 'Find the available packages for your player account.',
  },
  guide: {
    th: 'ค้นหารหัสผู้เล่นในหน้าโปรไฟล์หรือเมนูบัญชีในเกม จากนั้นเปรียบเทียบกับรหัสที่ต้องการใช้ หากตำแหน่งต่างกันให้ตรวจคู่มือของผู้เผยแพร่เกม',
    en: 'Look for the player ID under Profile or Account in the game. Consult the publisher’s instructions if the menu has changed.',
  },
}

const titleStyles: Record<string, GameStyle> = {
  'magic chess: go go': {
    currency: 'gem',
    uid: 'User ID',
    example: '00123456789',
    description: {
      th: 'วางแผนจัดทีมและสู้บนกระดานกลยุทธ์ เลือกแพ็กเกจ Diamonds สำหรับ Magic Chess: Go Go',
      en: 'Build a team and battle on a tactical board. Find Diamonds packages for Magic Chess: Go Go.',
    },
    guide: {
      th: 'ในแอป Magic Chess: Go Go แตะรูปโปรไฟล์ที่มุมซ้ายบน แล้วดูบรรทัด ID ใต้ชื่อผู้เล่น เมื่อต้องใช้ Zone ID ให้ตรวจคู่มือของช่องทางเติมเกมนั้น',
      en: 'In the Magic Chess: Go Go app, tap your profile picture in the top left and find the ID below your player name. Check the top-up channel’s instructions for any Zone ID requirement.',
    },
    source: 'https://help.codashop.com/th-th/magic-chess-go-go',
    related: ['blood strike', 'garena free fire', 'valorant'],
  },
  'blood strike': {
    currency: 'coin',
    uid: 'User ID',
    example: '00123456789',
    description: {
      th: 'รวมทีมและลงสนาม Battle Royale สำรวจแพ็กเกจ Gold และตัวเลือกที่มีในแค็ตตาล็อก Blood Strike',
      en: 'Squad up in Battle Royale and explore the Gold packages available for Blood Strike.',
    },
    guide: {
      th: 'เปิดเมนูบัญชีในเกมเพื่อค้นหา User ID หากต้องตรวจเซิร์ฟเวอร์ให้ใช้เมนูช่วยเหลือ “How to find your User ID?” ใน GamesClub ของ NetEase',
      en: 'Look for User ID in the game’s account menu. For server information, use the “How to find your User ID?” guide in NetEase GamesClub.',
    },
    source: 'https://pay.neteasegames.com/BloodStrike/topup?c=hwyy_1.1.hpen&from=home',
    related: ['garena free fire', 'valorant', 'magic chess: go go'],
  },
  valorant: {
    currency: 'points',
    uid: 'Riot ID',
    example: 'ExamplePlayer#TST',
    description: {
      th: 'วางแผนกับทีมและเล่นแบบ Tactical Shooter สำรวจแพ็กเกจ VALORANT Points ที่มีให้เลือก',
      en: 'Plan with your team in this tactical shooter and explore the available VALORANT Points packages.',
    },
    guide: {
      th: 'เปิดหน้าจัดการบัญชี Riot แล้วดู Riot ID ซึ่งประกอบด้วยชื่อในเกมและแท็กหลัง #',
      en: 'Open Riot Account Management to find your Riot ID, which combines your game name and the tagline after #.',
    },
    source: 'https://support.riotgames.com/en-us/riot/account/riot-id-faq',
    related: ['blood strike', 'garena free fire', 'magic chess: go go'],
  },
  'garena free fire': {
    currency: 'gem',
    uid: 'Player ID',
    example: '00123456789',
    description: {
      th: 'เลือกแพ็กเกจ Diamonds สำหรับบัญชี Free Fire และเตรียมทีมสำหรับรอบถัดไป',
      en: 'Find Diamonds packages for your Free Fire account and get ready for the next round.',
    },
    guide: {
      th: 'แตะชื่อผู้เล่นบนหน้าหลักของ Free Fire แล้วเปิดแท็บแกลเลอรีเพื่อดู Player ID ใต้ชื่อผู้เล่น',
      en: 'Select your nickname from the Free Fire home screen. The Gallery tab shows the player ID beneath the name.',
    },
    source: 'https://ffsuporte.garena.com/support/solutions/articles/154000130475-como-acho-o-id-da-conta-',
    related: ['blood strike', 'valorant', 'magic chess: go go'],
  },
  'garena rov': {
    ...general,
    localizedGuide: false,
    currency: 'points',
    description: {
      th: 'รวมทีมลงสนาม 5 ต่อ 5 และเลือกแพ็กเกจคูปองจากแค็ตตาล็อก RoV',
      en: 'Team up for 5v5 battles and browse RoV coupon packages in the catalog.',
    },
    guide: {
      th: 'แตะรูปเฟืองบนหน้าหลักของ RoV เพื่อเปิดการตั้งค่า จากนั้นแตะ Player ID ข้างชื่อผู้เล่นเพื่อดูและคัดลอกรหัส',
      en: 'Open the gear menu on the RoV home screen, then select Player ID beside your player name to view and copy it.',
    },
    source: 'https://th.support.codashop.com/hc/th/articles/18401958059023',
    related: ['magic chess: go go', 'garena free fire', 'mobile legends: bang bang'],
  },
  'mobile legends: bang bang': {
    ...general,
    localizedGuide: false,
    currency: 'gem',
    description: {
      th: 'สำรวจแพ็กเกจ Diamonds สำหรับบัญชี Mobile Legends: Bang Bang ของคุณ',
      en: 'Explore Diamonds packages for your Mobile Legends: Bang Bang account.',
    },
    guide: {
      th: 'แตะรูปโปรไฟล์ที่มุมซ้ายบนในเกม แล้วดู User ID ใต้ชื่อบัญชี ตัวเลขในวงเล็บข้างรหัสคือ Zone ID',
      en: 'Open your profile from the top-left corner in the game. Your User ID is below the account name, followed by the Zone ID in brackets.',
    },
    source: 'https://kw.support.codashop.com/hc/en-us/articles/360004075415-Where-Can-I-Find-My-Mobile-Legends-User-ID',
    related: ['magic chess: go go', 'garena rov', 'garena free fire'],
  },
  'pubg mobile (global)': {
    ...general,
    localizedGuide: false,
    currency: 'coin',
    description: {
      th: 'เลือกแพ็กเกจ UC สำหรับบัญชี PUBG Mobile (Global) ของคุณ',
      en: 'Browse UC packages for your PUBG Mobile (Global) account.',
    },
    guide: {
      th: 'แตะโปรไฟล์ในหน้าล็อบบี้ PUBG Mobile เพื่อเปิดหน้าข้อมูลผู้เล่น แล้วดู Character ID ของบัญชี',
      en: 'Open your player profile from the PUBG Mobile lobby and look for your account’s Character ID.',
    },
    source: 'https://pubgmobile.helpshift.com/hc/en/3-pubg-mobile/faq/614-where-can-i-find-my-character-id-uid/',
    related: ['garena free fire', 'blood strike', 'valorant'],
  },
  'bigo live': {
    ...general,
    localizedGuide: false,
    currency: 'gem',
    uid: 'BIGO ID',
    example: 'SampleBIGO001',
    description: {
      th: 'สำรวจแพ็กเกจ Diamonds สำหรับบัญชี BIGO LIVE',
      en: 'Browse Diamonds packages for your BIGO LIVE account.',
    },
    guide: {
      th: 'ในแอป BIGO LIVE เปิดเมนูฉันที่มุมขวาล่าง แตะไอคอนแก้ไขโปรไฟล์ แล้วดูรหัสในช่อง BIGO ID',
      en: 'In BIGO LIVE, open Me in the bottom-right corner, then edit your profile to find the BIGO ID field.',
    },
    source: 'https://www.bigo.tv/blog/change-bigo-id',
  },
  'genshin impact': {
    ...general,
    localizedGuide: false,
    currency: 'gem',
    description: {
      th: 'สำรวจแพ็กเกจ Genesis Crystals และตัวเลือกอื่นที่มีในแค็ตตาล็อก Genshin Impact',
      en: 'Browse Genesis Crystals and other available Genshin Impact packages.',
    },
    guide: {
      th: 'ดู UID ที่มุมขวาล่างของหน้าจอเกม หรือเปิดเมนู Paimon ที่มุมซ้ายบนเพื่อคัดลอกรหัส',
      en: 'Find your UID in the bottom-right corner while playing, or copy it from the Paimon menu in the top-left corner.',
    },
    source: 'https://webstatic.hoyoverse.com/upload/static-resource/2022/10/26/632e2a9e72c1b88a3d591a522a3ce6f8_2161892176476230990.pdf#page=2',
    related: ['honkai: star rail', 'zenless zone zero', 'wuthering waves'],
  },
}

function gameName(name: string) {
  const key = name.trim().toLowerCase()
  return key === 'free fire' ? 'garena free fire' : key
}

export function previewGameStyle(name: string): GameStyle {
  const key = gameName(name)
  return titleStyles[key === 'mobile legends (ไทย)' ? 'mobile legends: bang bang' : key] ?? general
}

export function previewRelatedGames(current: PreviewLiveGame, games: readonly PreviewLiveGame[]) {
  const related = previewGameStyle(current.name).related ?? []
  const ordered = [...related.flatMap(name => games.find(game => gameName(game.name) === name) ?? []), ...games]
  const seen = new Set([gameName(current.name)])
  return ordered.filter(game => {
    const key = gameName(game.name)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 3)
}
