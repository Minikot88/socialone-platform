import type { NavigationGuard, Router } from 'vue-router'
import { localeCode, localizedPath, locales, messagesFor, stripLocale } from '../i18n'
import type { PublicData } from '../public-data'
import { api } from '../adapters/http/api'
import { isValidShopSku } from '../services/market'
import businessPages from '../business-pages.json'
import { isEditorialCollectionDetail, publicSnapshotPath } from '../services/public-snapshot-path'

export interface ApplicationTranslations {
 hasLocale: (code: string) => boolean
 setMessages: (code: string, messages: Awaited<ReturnType<typeof messagesFor>>) => void
 setLocale: (code: string) => void
}
export function installApplicationGuards(router: Router, i18n: ApplicationTranslations, publicData: { value: PublicData | undefined }, snapshot?: PublicData, server = false, savedLocale?: string, websiteLocale = 'th', loadSnapshot = (query: URLSearchParams) => api<PublicData>('market/render-snapshot?' + query)) {
 let initialNavigation = true
 const before: NavigationGuard = async (to, from) => {
  if (!to.params.locale && to.matched.length > 0) {
   const preferred = from.params.locale || (initialNavigation && snapshot?.locale) || savedLocale || websiteLocale || 'th'
   return { path: localizedPath(to.path, String(preferred)), query: to.query, hash: to.hash, replace: true }
  }
  const code = localeCode(to.params.locale)
  if (to.params.locale && to.params.locale !== code) {
   return { path: localizedPath(to.path, code), query: to.query, hash: to.hash, replace: true }
  }
  if (!i18n.hasLocale(code)) i18n.setMessages(code, await messagesFor(code))
  if (!server && !(initialNavigation && snapshot)) {
   const path = stripLocale(to.path).replace(/^\//, '').split('/').map(segment => {
    try { return decodeURIComponent(segment) } catch { return segment }
   }).join('/').replace(/\/$/, '')
   const kind = path.split('/')[0] || ''
   if (Object.hasOwn(businessPages, path) || ['','games','services','shop','offers','game-accounts','promotions','news','skins','events','help','faq','knowledge','guides','game-guides','payment-guides'].includes(kind)) {
    try {
     const snapshotQuery = new URLSearchParams({ locale: code, path: publicSnapshotPath(path) })
     if (to.query.source_ref === '1' && /^(games|news|shop)\/[^/]+$/.test(path)) snapshotQuery.set('source_ref', '1')
     if (path === 'shop' && to.query.exact_sku === '1' && isValidShopSku(to.query.q)) snapshotQuery.set('shop_sku', to.query.q)
     const data = await loadSnapshot(snapshotQuery)
     if (data.redirect && data.redirect.target_path !== '/v4' + to.path) {
      initialNavigation = false
      return { path: data.redirect.target_path.slice(3), replace: true }
     }
     if (!isEditorialCollectionDetail(path) && data.canonical_path !== undefined && data.canonical_path !== path) {
      initialNavigation = false
      const query = snapshotQuery.has('source_ref') ? { ...to.query, source_ref: undefined } : to.query
      return { path: '/' + code + '/' + data.canonical_path.split('/').map(encodeURIComponent).join('/'), query, hash: to.hash, replace: true }
     }
     pendingSnapshots.set(to, data)
    }
    catch { pendingSnapshots.set(to, undefined) }
   } else pendingSnapshots.set(to, undefined)
  }
 }
 router.beforeEach(before)
 const pendingSnapshots = new WeakMap<object, PublicData | undefined>()
 router.afterEach((to, _from, failure) => {
  if (failure) return
  const code = localeCode(to.params.locale)
  i18n.setLocale(code)
  if (pendingSnapshots.has(to)) publicData.value = pendingSnapshots.get(to)
  initialNavigation = false
  if (!server) {
   const selected = locales.find(x => x.code === code)!
   document.documentElement.lang = selected.htmlLang
   document.documentElement.dir = selected.dir
  }
 })
}
