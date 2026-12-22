import { createI18n } from 'vue-i18n'
import registry from '../i18n/locales/manifest.json'
import { rememberLocaleCookie } from './services/browser-preferences'

export type LocaleCode = 'th' | 'en' | 'zh-hans' | 'zh-hant' | 'ja' | 'ko' | 'id' | 'ms' | 'vi' | 'es' | 'pt' | 'fr' | 'de' | 'ar'
export const locales = registry
// Thai is always loaded as the fallback. Avoid a separate async request per namespace.
const thai = import.meta.glob('../i18n/locales/th/*.json', { eager: true, import: 'default' })
export const thaiMessages = Object.fromEntries(Object.entries(thai).map(([path, value]) => [path.split('/').at(-1)!.slice(0, -5), value as object]))
export const packs = import.meta.glob(['../i18n/locales/*/*.json', '!../i18n/locales/th/*.json'])
export function supportedLocale(value: unknown): LocaleCode | undefined {
  return typeof value === 'string' ? locales.find(item => item.code === value.toLowerCase())?.code as LocaleCode | undefined : undefined
}
export const localeCode = (value: unknown) => supportedLocale(value) ?? 'th'
const localePrefix = new RegExp('^/(' + locales.map(x => x.code).join('|') + ')(?=/|[?#]|$)', 'i')
export const stripLocale = (path: string) => path.replace(localePrefix, '') || '/'
export function localizedPath(path: string, locale: string) { return '/' + localeCode(locale) + (path === '/' ? '/' : stripLocale(path)) }

export function storedLocale() {
  try { return supportedLocale(localStorage.getItem('socialone-locale')) }
  catch { return undefined }
}

export function rememberLocale(code: string) {
  try { localStorage.setItem('socialone-locale', localeCode(code)) }
  catch { /* The current route still carries the selected locale. */ }
  rememberLocaleCookie(localeCode(code))
}

export async function messagesFor(code: string) {
  if (localeCode(code) === 'th') return Object.fromEntries(Object.entries(thai).map(([path, value]) => [path.split('/').at(-1)!.slice(0, -5), value as object]))
  const folder = `../i18n/locales/${localeCode(code)}/`
  const files = Object.entries(packs).filter(([path]) => path.startsWith(folder))
  const modules = await Promise.all(files.map(async ([path, load]) => {
    const module = await load() as { default: object }
    return [path.split('/').at(-1)!.slice(0, -5), module.default] as const
  }))
  return Object.fromEntries(modules)
}

export async function makeI18n(code: string) {
  const selected = localeCode(code)
  const required = selected === 'th' ? ['th'] : ['th', selected]
  const messages = Object.fromEntries(await Promise.all(required.map(async language => [language, await messagesFor(language)])))
  return createI18n<false>({ legacy: false, locale: selected, fallbackLocale: 'th', missingWarn: false, fallbackWarn: false,
    messages })
}
