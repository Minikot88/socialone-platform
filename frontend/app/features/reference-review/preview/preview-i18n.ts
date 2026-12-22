import { useI18n } from 'vue-i18n'
import { authExtraCopy } from '../../../components/auth/auth-extra-copy'
import { localeCode } from '../../../i18n'
import { previewMessages, type PreviewMessage } from './preview-messages'

const copyKeys = {
  skipContent: 'ui.skipContent', chooseLanguage: 'common.chooseLanguage', openMenu: 'common.menu', closeMenu: 'common.close',
  lightMode: 'ui.lightMode', darkMode: 'ui.darkMode', switchToLight: 'ui.lightMode', switchToDark: 'ui.darkMode',
  mainNavigation: 'ui.mainNavigation', sectionNavigation: 'ui.mainNavigation', pageNavigation: 'admin.selectPage',
  previewDisclaimer: 'app.008', home: 'common.home', overview: 'customer.dashboard', previous: 'adminCenter.previous',
  next: 'adminCenter.next', backHome: 'common.backHome', quickNavigation: 'ui.mainNavigation', games: 'common.games',
  account: 'common.account', admin: 'ui.admin', menu: 'common.menu', breadcrumbs: 'ui.breadcrumb',
  select: 'games.006', details: 'common.details', chooseGame: 'customer.chooseGame', playerUid: 'ui.playerUid',
  region: 'ui.region', category: 'ui.category', package: 'ui.package', choosePackage: 'storefront.014',
  payment: 'adminCenter.menu.payments', testWallet: 'common.testWallet', total: 'shopCart.011',
  orderSummary: 'games.007', continue: 'adminCenter.next', faq: 'common.faq', retry: 'ui.retry',
  loadingGames: 'ui.loadingGames', noPackages: 'gameDetail.001', outOfStock: 'ui.outOfStock', price: 'publicCatalog.007',
  promotions: 'common.promotions', testMode: 'games.002', quantity: 'ui.quantity', status: 'ui.status',
  cancel: 'ui.cancel', close: 'common.close', loadingPackages: 'publicCatalog.016', noResults: 'ui.noResults',
  proceedCheckout: 'games.007', search: 'common.search', searchGames: 'ui.searchGames',
  all: 'common.all', save: 'ui.save', send: 'ui.send', viewAll: 'ui.viewAll', about: 'businessPages.page.about.title',
  terms: 'businessPages.page.terms.title', privacy: 'businessPages.page.privacy.title', help: 'common.help',
  refundPolicy: 'businessPages.page.refunds.title', contact: 'businessPages.page.contact.title',
  support: 'help.002', notices: 'ui.notifications', filters: 'socialCatalog.003', resetFilters: 'socialCatalog.015',
  filter: 'customer.filter', clear: 'customer.clear', amount: 'adminCenter.field.amount', order: 'adminCenter.order', orders: 'customer.orders',
  fromPrice: 'common.fromPrice', edit: 'affiliateAdmin.edit', export: 'adminCenter.exportCsv', actions: 'adminCenter.actions',
  create: 'adminCenter.create', settings: 'customer.settings', confirm: 'games.008', loading: 'customer.loading',
  empty: 'customer.empty', applyFilters: 'customer.filter', pending: 'customer.pending', completed: 'customer.completed',
  failed: 'customer.failed', unavailable: 'customer.unavailable', backToLogin: 'customer.backToLogin',
  readDetails: 'content.014', start: 'content.012', end: 'content.013', email: 'ui.email', label: 'adminCenter.field.label',
  name: 'ui.name', password: 'ui.password', register: 'ui.register', login: 'common.login', noGames: 'ui.noGames',
  packageLoadError: 'common.loadError', catalogPrice: 'publicCatalog.014', sampleSuccess: 'customer.success',
  samplePending: 'customer.pending', sampleFailed: 'customer.failed', runPreviewOrder: 'games.008',
} as const

type ExistingCopyKey = keyof typeof copyKeys
export type PreviewCopyKey = ExistingCopyKey | PreviewMessage

// Navigation labels match route IDs. The Thai label supplied by each module is its source copy.
const sectionKeys: Record<string, string> = {
  home: 'common.home', games: 'common.marketTopup', social: 'common.marketSocial', accounts: 'common.marketGameAccounts',
  gear: 'common.marketGear', memberships: 'common.marketMembership', customer: 'common.account', admin: 'ui.admin',
  stories: '@stories', help: 'common.help',
}

const pageKeys: Record<string, Record<string, string>> = {
  home: { overview: 'customer.dashboard' },
  games: { catalog: 'customer.chooseGame', details: 'common.details', checkout: 'games.007', status: 'ui.status' },
  social: { catalog: 'adminCenter.menu.services', details: 'publicCatalog.010', order: 'portal.018', history: 'ui.socialHistory' },
  accounts: { listings: '@listings', details: 'common.details', favorites: '@favorites', contact: 'common.gameAccountContactSeller' },
  gear: { catalog: 'adminCenter.menu.products', details: 'affiliateMarketplace.details', compare: '@compare', wishlist: 'customer.wishlist' },
  memberships: { catalog: 'adminCenter.menu.packages', details: 'affiliateMarketplace.details', compare: '@compare' },
  customer: {
    entry: 'common.login', register: 'ui.register', recovery: 'customer.recovery', dashboard: 'customer.dashboard',
    profile: 'customer.profile', security: 'customer.security', preferences: 'customer.settings', wallet: 'common.testWallet', deposit: 'customer.deposit', cart: 'ui.cart',
    checkout: '@checkout', orders: 'customer.orders', tracking: 'customer.timeline', history: '@refundHistory',
    favorites: '@favorites', recent: 'shop.recentlyViewed', membership: '@vip', loyalty: '@loyalty',
    coupons: 'customer.coupon', referral: '@referrals', notifications: 'ui.notifications', support: 'help.002',
    privacy: 'businessPages.page.privacy.title',
  },
  admin: {
    overview: 'adminCenter.menu.dashboard', orders: 'adminCenter.menu.orders', refunds: 'adminCenter.menu.refunds',
    customers: 'adminCenter.menu.customers', roles: 'adminCenter.menu.roles', providers: 'adminCenter.menu.providers',
    'sync-pricing': 'providerCatalog.001', catalog: 'adminCenter.group.catalog', affiliate: 'affiliateAdmin.title',
    wallet: 'adminCenter.menu.wallets', payments: 'adminCenter.menu.payments', ledger: '@ledger',
    promotions: 'adminCenter.menu.promotions', vip: '@vip', cms: 'adminCenter.controls.studio', media: 'adminCenter.menu.images',
    'translation-seo': 'admin.seoCenter', support: 'adminCenter.menu.support', notifications: 'adminCenter.menu.notifications',
    analytics: 'adminCenter.menu.reports', audit: '@audit', system: 'adminCenter.menu.system',
  },
  stories: {
    promotions: 'common.promotions', news: 'common.news', skins: 'eventCalendar.005', events: 'eventCalendar.006',
    calendar: 'common.events', articles: '@articles',
  },
  help: {
    faq: 'common.faq', contact: 'businessPages.page.contact.title', support: 'help.002', terms: 'businessPages.page.terms.title',
    privacy: 'businessPages.page.privacy.title', refunds: 'businessPages.page.refunds.title', affiliate: 'affiliateMarketplace.disclosureTitle',
  },
}

export function usePreviewCopy() {
  const { locale, t } = useI18n({ useScope: 'global' })

  function copy(key: PreviewCopyKey): string {
    const messages = previewMessages[localeCode(locale.value)] ?? previewMessages.th
    if (Object.hasOwn(copyKeys, key)) return t(copyKeys[key as ExistingCopyKey])
    return messages[key as PreviewMessage]
  }

  function navigationLabel(key: string | undefined, source: string): string {
    if (!key || localeCode(locale.value) === 'th') return source
    return key.startsWith('@') ? copy(key.slice(1) as PreviewMessage) : t(key)
  }

  return {
    copy,
    sectionLabel: (section: string, source: string) => navigationLabel(sectionKeys[section], source),
    pageLabel: (section: string, page: string, source: string) => section === 'customer' && page === 'verification'
      ? authExtraCopy(locale.value).previewSecurity
      : navigationLabel(pageKeys[section]?.[page], source),
  }
}
