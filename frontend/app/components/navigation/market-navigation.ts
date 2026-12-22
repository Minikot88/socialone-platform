import { Gamepad2, Headset, Radio, Sparkles, UsersRound } from 'lucide-vue-next'
import type { WebsiteSettings } from '../../services/website'
import './market-navigation.css'

export const marketNavigation = [
  { href: '/games', label: 'marketTopup', group: 'common', icon: Gamepad2 },
  { href: '/services', label: 'marketSocial', group: 'common', icon: Radio },
  { href: '/game-accounts', label: 'marketGameAccounts', group: 'common', icon: UsersRound },
  { href: '/offers/gear', label: 'marketGear', group: 'common', icon: Headset },
  { href: '/offers/membership', label: 'marketMembership', group: 'common', icon: Sparkles },
] as const

type MarketHref = (typeof marketNavigation)[number]['href']
type MarketSetting = keyof WebsiteSettings['header'] & keyof WebsiteSettings['markets']

export const marketSettingByHref = {
  '/games': 'games',
  '/services': 'social',
  '/game-accounts': 'accounts',
  '/offers/gear': 'gear',
  '/offers/membership': 'membership',
} as const satisfies Record<MarketHref, MarketSetting>

export function isMarketPathActive(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`)
}
