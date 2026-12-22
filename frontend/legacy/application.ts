import PublishedPages from '../app/components/PublishedPages.vue'
import { createPinia } from 'pinia'
import { createApp, createSSRApp, defineComponent, h, shallowRef, type Component } from 'vue'
import { createRouter, createWebHistory, createMemoryHistory, RouterView, type RouteLocation, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { locales, localeCode, localizedPath, makeI18n, storedLocale, stripLocale } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'
import { useSession } from '../app/stores/session'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import businessPages from '../app/business-pages.json'
import { api, type Identity } from '../app/adapters/http/api'
import { loadWebsiteSettings } from '../app/services/website'
import { installApplicationGuards } from '../app/routing/guards'

const storefrontBase = '/v4'
const thaiPrefix = '/th'
const rootLocation = /^\/(?=[?#]|$)/

export function storefrontLocation(url: string) {
 const path = url.replace(/^\/v4(?=\/|[?#]|$)/i, '')
 if (!path || path.startsWith('?') || path.startsWith('#')) return '/' + path
 return path.startsWith('/') ? path : '/' + path
}

function createStorefrontHistory(): RouterHistory {
 // Use an origin-wide history so the Thai home can keep its root URL.
 const history = createWebHistory('/')
 const createHref = (to: string) => storefrontBase + to
 return {
  ...history,
  base: storefrontBase,
  get location() { return storefrontLocation(history.location) },
  get state() { return history.state },
  createHref,
  push(to, data) { history.push(createHref(to), data) },
  replace(to, data) {
   const alias = to.slice(thaiPrefix.length)
   const rootAlias = rootLocation.test(storefrontLocation(history.location)) && to.startsWith(thaiPrefix) && rootLocation.test(alias)
   history.replace(rootAlias ? alias : createHref(to), data)
  },
  listen(callback) {
   return history.listen((to, from, info) => callback(storefrontLocation(to), storefrontLocation(from), info))
  },
 }
}

export async function createApplication(url: string, snapshot?: PublicData, server = false, browserLocation = url) {
 const code = localeCode(url.split(/[/?#]/)[1])
 const urlPath = (url.split(/[?#]/)[0] || '/').replace(/^\/v4(?=\/|$)/i, '')
 const initialLocale = locales.find(item => item.code === urlPath.split('/')[1]?.toLowerCase())?.code
 const explicitLocale = !!initialLocale
 const rootHome = stripLocale(urlPath) === '/'
  const previewEntry = /^\/preview(?:\/|$)/.test(stripLocale(urlPath)) || (import.meta.env.MODE === 'v49' && rootHome)
 const browserPath = browserLocation.split(/[?#]/)[0] || '/'
 const actualRoot = rootLocation.test(browserPath)
 const savedLocale = !server ? storedLocale() : undefined
 const preserveThaiRoot = !server && !explicitLocale && rootHome && actualRoot && snapshot?.locale === 'th'
 // Keep the Thai SSR tree intact through hydration, then let App apply a saved
 // guest locale after mount. The root alias must not suppress that preference.
 const initialLocaleImplicit = !server && !explicitLocale && (!preserveThaiRoot || !!savedLocale)
 let websiteLocale = 'th'
 if (initialLocaleImplicit && !savedLocale && !previewEntry) {
  try { websiteLocale = (await loadWebsiteSettings(true)).appearance.default_locale }
  catch { websiteLocale = 'th' }
 }
 const preferredLocale = savedLocale || websiteLocale
 // Fetch the game selector in parallel with its public catalog on a direct visit.
 const gamePage = () => import('../app/features/game-topup/pages/Games.vue')
 if (!server && /^\/games\/?(?:[?#]|$)/.test(stripLocale(url))) {
  void gamePage().catch(() => undefined)
  // The guest view has a separate async entry. Resolve it while the session is checked.
  void import('../app/features/catalog/pages/PublicCatalog.vue').catch(() => undefined)
 }
 // Only the client-rendered app needs an identity check before its first view.
 // Keep it local to this app and let App handle errors and explicit retries after mount.
 const initialIdentity = !server && !snapshot && !previewEntry ? api<Identity>('me') : undefined
 void initialIdentity?.catch(() => undefined)
 const i18n = await makeI18n(code)
 const pinia = createPinia()
 const publicData = shallowRef(snapshot)
 const appProps = { initialIdentity, initialLocale: preferredLocale, initialLocaleImplicit }
 const app = snapshot || server ? createSSRApp(App, appProps) : createApp(App, appProps)
 const router = createRouter({ history: server ? createMemoryHistory(storefrontBase) : createStorefrontHistory(), routes: createApplicationRoutes(snapshot, savedLocale, websiteLocale) })
 installApplicationGuards(router, {
  hasLocale: code => i18n.global.availableLocales.includes(localeCode(code)),
  setMessages: (code, messages) => i18n.global.setLocaleMessage(localeCode(code), messages as never),
  setLocale: code => { i18n.global.locale.value = localeCode(code) },
 }, publicData, snapshot, server, savedLocale, websiteLocale)
 app.use(pinia).use(router).use(i18n)
 app.component('LocaleLink', LocaleLink)
 app.provide(PublicKey, publicData)
 if (snapshot || server) useSession(pinia).checked = true
 await router.push(url)
 await router.isReady()
 return { app, router, i18n, pinia }
}

export function createApplicationRoutes(snapshot?: PublicData, savedLocale?: string, websiteLocale = 'th', rootComponent?: Component): RouteRecordRaw[] {
 const gamePage = () => import('../app/features/game-topup/pages/Games.vue')
 const shell = defineComponent({ setup: () => () => h(RouterView) })
 const account = { account: true }
 const customer = { account: true, customer: true }
 const accountPage = () => import('../app/features/customer/pages/CustomerAccount.vue')
 const myAccountPage = () => import('../app/features/customer/MyAccount.vue')
 const historyPage = () => import('../app/features/orders/pages/CustomerHistory.vue')
 return [
  { path: '/:locale(' + locales.map(x => x.code).join('|') + ')?', component: rootComponent ?? shell, children: [
    { path: '', ...(import.meta.env.MODE === 'v49'
      ? { redirect: '/preview/v49/1' }
      : { component: Storefront }) },
   { path: 'preview/v49', component: () => import('../app/features/reference-review/v49/V49Review.vue'), meta: { preview: true } },
   { path: 'preview/v49/:screenId(\\d+)', component: () => import('../app/features/reference-review/v49/V49CanonicalScreen.vue'), meta: { preview: true } },
   { path: 'preview/:section?/:page?', component: () => import('../app/features/reference-review/preview/PreviewExperience.vue'), meta: { preview: true } },
   { path: 'shop/:sku', component: () => import('../app/features/activities/pages/DocumentDetail.vue'), props: { domain: 'shop' } },
   { path: 'offers/gear', component: () => import('../app/features/gaming-gear/pages/AffiliateMarketplace.vue'), props: { market: 'gear' } },
   { path: 'offers/membership', component: () => import('../app/features/gaming-gear/pages/AffiliateMarketplace.vue'), props: { market: 'membership' } },
   { path: 'game-accounts', component: () => import('../app/features/game-accounts/pages/GameAccounts.vue') },
   { path: 'news/:slug', component: () => import('../app/features/activities/pages/DocumentDetail.vue'), props: { domain: 'news' } },
   { path: 'pages', component: PublishedPages, props: { mode: 'listing' } },
   { path: 'pages/:slug', component: PublishedPages },
   { path: 'games/:id', component: () => import('../app/features/game-topup/pages/GameDetail.vue') },
   { path: 'events', component: () => import('../app/features/activities/pages/EventCalendar.vue') },
   { path: 'account', component: myAccountPage, meta: { ...customer, unifiedAccount: true } },
   { path: 'login', component: Storefront },
   { path: 'register', component: Storefront },
   { path: 'recovery', component: () => import('../app/features/auth/pages/CustomerRecovery.vue') },
   ...[
    ['dashboard', ''], ['profile', '#personal'], ['settings', '#settings'],
    ['security', '#security'], ['sessions', '#devices'], ['change-password', '#password'],
   ].map(([path, section]) => ({
    path: path!,
    meta: customer,
    redirect: (to: RouteLocation) => ({
     path: localizedPath('/account', String(to.params.locale || snapshot?.locale || savedLocale || websiteLocale || 'th')),
     query: to.query,
     hash: to.hash || section || '',
    }),
   })),
   { path: 'membership', component: accountPage, props: { page: 'membership' }, meta: customer },
   { path: 'deposit', component: () => import('../app/features/wallet/pages/CustomerDeposit.vue'), meta: customer },
   { path: 'cart', component: () => import('../app/features/cart/components/ShopCart.vue'), props: { standalone: true }, meta: customer },
   { path: 'wishlist', component: () => import('../app/features/favorites/pages/CustomerSaved.vue'), props: { page: 'wishlist' }, meta: customer },
   { path: 'followed-games', component: () => import('../app/features/favorites/pages/CustomerSaved.vue'), props: { page: 'followedGames' }, meta: customer },
   { path: 'shop', component: () => import('../app/features/catalog/pages/Shop.vue') },
   { path: 'news', component: () => import('../app/features/activities/pages/Content.vue'), props: { section: 'news' } },
   { path: 'skins', component: () => import('../app/features/activities/pages/Content.vue'), props: { section: 'skins' } },
   { path: 'promotions', component: () => import('../app/features/activities/pages/Content.vue'), props: { section: 'promotions' } },
   { path: 'help', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'support', component: () => import('../app/features/support/components/SupportDesk.vue'), props: { standalone: true }, meta: customer },
   ...['policies', ...Object.keys(businessPages)].map(path => ({ path, component: () => import('../app/features/support/pages/BusinessPages.vue') })),
   { path: 'faq', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'knowledge', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'guides', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'guides/:slug', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'game-guides', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'payment-guides', component: () => import('../app/features/support/pages/Help.vue') },
   { path: 'purchases', component: () => import('../app/features/notifications/pages/MyMarket.vue'), props: { page: 'purchases' }, meta: customer },
   { path: 'notifications', component: () => import('../app/features/notifications/pages/MyMarket.vue'), props: { page: 'notifications' }, meta: account },
   { path: 'history', component: historyPage, props: { category: 'orders' }, meta: customer },
   { path: 'history/:kind(social|game|shop)/:id(\\d+)', component: () => import('../app/features/orders/pages/CustomerOrder.vue'), meta: customer },
   { path: 'payments', component: historyPage, props: { category: 'payments' }, meta: customer },
   { path: 'refunds', component: historyPage, props: { category: 'refunds' }, meta: customer },
   { path: 'admin-market', component: () => import('../app/features/admin/pages/AdminMarket.vue'), meta: account },
   { path: 'admin/affiliate', component: () => import('../app/features/admin/pages/AffiliateAdmin.vue'), meta: account },
   { path: 'services', component: () => import('../app/features/social-services/pages/SocialCatalog.vue') },
   { path: 'mobile-topup', component: () => import('../app/features/utilities/UtilityMarket.vue'), props: { market: 'mobile', page: 'catalog' } },
   { path: 'prepaid-cards', component: () => import('../app/features/utilities/UtilityMarket.vue'), props: { market: 'prepaid', page: 'catalog' } },
   { path: 'utilities/cart', component: () => import('../app/features/utilities/UtilityCart.vue') },
   { path: 'admin/mobile-topup', component: () => import('../app/features/utilities/UtilityCatalogAdmin.vue'), props: { market: 'mobile' }, meta: account },
   { path: 'admin/prepaid-cards', component: () => import('../app/features/utilities/UtilityCatalogAdmin.vue'), props: { market: 'prepaid' }, meta: account },
   { path: 'service-simulation', component: () => import('../app/features/admin-operations/pages/Portal.vue'), props: { page: 'services' }, meta: account },
   { path: 'orders', component: historyPage, props: { category: 'orders', only: 'social' }, meta: customer },
   { path: 'admin', component: () => import('../app/features/admin/pages/AdminCenter.vue'), meta: account },
   { path: 'wallet', component: historyPage, props: { category: 'wallet' }, meta: customer },
   { path: 'games', component: gamePage },
   { path: 'game-history', component: historyPage, props: { category: 'orders', only: 'game' }, meta: customer },
   { path: ':pathMatch(.*)*', component: () => import('../app/features/catalog-other/pages/NotFound.vue') },
  ] },
 ]
}
