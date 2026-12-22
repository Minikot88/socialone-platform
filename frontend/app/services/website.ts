import { ref } from 'vue'
import { api } from '../adapters/http/api'

export type WebsiteLocale = 'th' | 'en' | 'ar' | 'de' | 'es' | 'fr' | 'id' | 'ja' | 'ko' | 'ms' | 'pt' | 'vi' | 'zh-hans' | 'zh-hant'
export type WebsiteSectionId = 'hero' | 'featured_games' | 'featured_products' | 'promotions' | 'skins' | 'events' | 'news' | 'markets' | 'contact'
export interface WebsiteSettings {
  brand: { name: string; logo_url: string; favicon_url: string }
  header: { games: boolean; social: boolean; accounts: boolean; gear: boolean; membership: boolean }
  markets: { games: boolean; social: boolean; accounts: boolean; gear: boolean; membership: boolean }
  home: {
    sections: Array<{ id: WebsiteSectionId; enabled: boolean; order: number; title: string; subtitle: string }>
    featured_game_ids: string[]
    featured_product_ids: string[]
  }
  hero: { title: string; subtitle: string; image_url: string; link: string }
  footer: { text: string }
  contact: { email: string; phone: string; whatsapp_url: string; line_url: string; facebook_url: string; instagram_url: string; youtube_url: string }
  announcement: { enabled: boolean; text: string; starts_at: string | null; ends_at: string | null }
  maintenance: { enabled: boolean; message: string }
  appearance: { theme: 'dark' | 'light'; default_locale: WebsiteLocale }
  seo: { title: string; description: string; canonical_url: string; robots: 'noindex' | 'index' }
}

const sectionIds: WebsiteSectionId[] = ['hero', 'markets', 'featured_games', 'featured_products', 'promotions', 'skins', 'events', 'news', 'contact']
const locales: WebsiteLocale[] = ['th', 'en', 'ar', 'de', 'es', 'fr', 'id', 'ja', 'ko', 'ms', 'pt', 'vi', 'zh-hans', 'zh-hant']
const defaultSections: WebsiteSettings['home']['sections'] = sectionIds.map((id, order) => ({ id, enabled: true, order, title: '', subtitle: '' }))
export const defaultWebsiteSettings: WebsiteSettings = {
  brand: { name: 'SocialOne', logo_url: '', favicon_url: '' },
  header: { games: true, social: true, accounts: true, gear: true, membership: true },
  markets: { games: true, social: true, accounts: true, gear: true, membership: true },
  home: { sections: defaultSections, featured_game_ids: [], featured_product_ids: [] },
  hero: { title: '', subtitle: '', image_url: '', link: '/games' },
  footer: { text: '' },
  contact: { email: '', phone: '', whatsapp_url: '', line_url: '', facebook_url: '', instagram_url: '', youtube_url: '' },
  announcement: { enabled: false, text: '', starts_at: null, ends_at: null },
  maintenance: { enabled: false, message: '' },
  appearance: { theme: 'light', default_locale: 'th' },
  seo: { title: '', description: '', canonical_url: '', robots: 'noindex' },
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
function text(value: unknown, fallback: string, maxLength = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback
}
function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}
function safeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && /^\d{1,16}$/.test(item)))].slice(0, 50)
}
function safeLink(value: unknown, fallback = ''): string {
  const candidate = text(value, fallback, 2048)
  if (!candidate) return ''
  if (candidate.startsWith('/') && !candidate.startsWith('//') && !candidate.includes('\\')) return candidate
  try {
    const url = new URL(candidate)
    return url.protocol === 'https:' ? url.toString() : fallback
  } catch { return fallback }
}
const imageHosts = new Set(['24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io', 'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net'])
function safeImage(value: unknown): string {
  const candidate = text(value, '', 1000)
  if (!candidate) return ''
  if (/^\/(?:v4|assets|images|api\/v1\/media)\/(?!\.\.)(?!.*%)[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(candidate)) return candidate
  try {
    const url = new URL(candidate)
    return url.protocol === 'https:' && imageHosts.has(url.hostname) && /\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(url.pathname) ? url.toString() : ''
  } catch { return '' }
}

export function normalizeWebsiteSettings(value: unknown): WebsiteSettings {
  const raw = object(value)
  const brand = object(raw.brand), header = object(raw.header), markets = object(raw.markets), home = object(raw.home)
  const hero = object(raw.hero), footer = object(raw.footer), contact = object(raw.contact)
  const announcement = object(raw.announcement), maintenance = object(raw.maintenance)
  const appearance = object(raw.appearance), seo = object(raw.seo)
  const defaultSectionsById = new Map(defaultSections.map(section => [section.id, section]))
  const inputSections = Array.isArray(home.sections) ? home.sections : []
  const sections = inputSections.flatMap((entry, index) => {
    const item = object(entry)
    if (typeof item.id !== 'string' || !sectionIds.includes(item.id as WebsiteSectionId)) return []
    const base = defaultSectionsById.get(item.id as WebsiteSectionId)!
    return [{ ...base, enabled: flag(item.enabled, base.enabled), order: Number.isSafeInteger(item.order) ? Math.max(0, Math.min(1000, Number(item.order))) : index,
      title: text(item.title, '', 160), subtitle: text(item.subtitle, '', 500) }]
  })
  for (const base of defaultSections) if (!sections.some(section => section.id === base.id)) sections.push({ ...base })
  sections.sort((left, right) => left.order - right.order)
  const theme = appearance.theme === 'dark' ? 'dark' : 'light'
  const defaultLocale = locales.includes(appearance.default_locale as WebsiteLocale) ? appearance.default_locale as WebsiteLocale : 'th'
  return {
    brand: { name: text(brand.name, 'SocialOne', 80) || 'SocialOne', logo_url: safeImage(brand.logo_url), favicon_url: safeImage(brand.favicon_url) },
    header: { games: flag(header.games, true), social: flag(header.social, true), accounts: flag(header.accounts, true), gear: flag(header.gear, true), membership: flag(header.membership, true) },
    markets: { games: flag(markets.games, true), social: flag(markets.social, true), accounts: flag(markets.accounts, true), gear: flag(markets.gear, true), membership: flag(markets.membership, true) },
    home: { sections, featured_game_ids: safeIdList(home.featured_game_ids), featured_product_ids: safeIdList(home.featured_product_ids) },
    hero: { title: text(hero.title, '', 160), subtitle: text(hero.subtitle, '', 500), image_url: safeImage(hero.image_url), link: safeLink(hero.link, '/games') || '/games' },
    footer: { text: text(footer.text, '', 500) },
    contact: { email: text(contact.email, '', 254), phone: text(contact.phone, '', 40), whatsapp_url: safeLink(contact.whatsapp_url), line_url: safeLink(contact.line_url), facebook_url: safeLink(contact.facebook_url), instagram_url: safeLink(contact.instagram_url), youtube_url: safeLink(contact.youtube_url) },
    announcement: { enabled: flag(announcement.enabled, false), text: text(announcement.text, '', 500), starts_at: typeof announcement.starts_at === 'string' ? announcement.starts_at : null, ends_at: typeof announcement.ends_at === 'string' ? announcement.ends_at : null },
    maintenance: { enabled: flag(maintenance.enabled, false), message: text(maintenance.message, '', 500) },
    appearance: { theme, default_locale: defaultLocale },
    seo: { title: text(seo.title, '', 160), description: text(seo.description, '', 500), canonical_url: safeLink(seo.canonical_url), robots: seo.robots === 'index' ? 'index' : 'noindex' },
  }
}

export const websiteSettings = ref<WebsiteSettings>(normalizeWebsiteSettings(defaultWebsiteSettings))
let publicLoad: Promise<WebsiteSettings> | undefined
export function loadWebsiteSettings(force = false): Promise<WebsiteSettings> {
  if (!force && publicLoad) return publicLoad
  publicLoad = api<{ value: unknown }>('website').then(response => {
    websiteSettings.value = normalizeWebsiteSettings(response.value)
    return websiteSettings.value
  }).catch(error => {
    publicLoad = undefined
    throw error
  })
  return publicLoad
}
