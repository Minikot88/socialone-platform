<script setup lang="ts">
import { Bell, ChevronDown, LogIn, Moon, Search, ShoppingCart, Sun, UserRound, Wallet, X } from 'lucide-vue-next'
import socialOneLogo from '../../assets/v49/socialone-logo-dark.png'
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { localizedPath, stripLocale } from '../../i18n'
import { api, money } from '../../adapters/http/api'
import { changeDisplayTheme, readDisplayTheme, type DisplayTheme } from '../../services/browser-preferences'
import { myAccountCopy } from '../../features/customer/my-account-copy'
import { sampleLabel } from '../../services/sample-label'
import { gameSearchCoverName, storefrontSearchQueryLimit, type StorefrontSearchKind, type StorefrontSearchPage } from '../../features/catalog/services/storefront-search'
import { usePublicData } from '../../public-data'
import { useSession } from '../../stores/session'
import CompactMarketNavigation from '../navigation/CompactMarketNavigation.vue'
import LanguageSwitcher from '../LanguageSwitcher.vue'
import GameTypographyCover from '../../features/game-topup/components/GameTypographyCover.vue'
import { isMarketPathActive } from '../navigation/market-navigation'
import { loadWebsiteSettings, websiteSettings } from '../../services/website'

const serviceLinks = [
  { href: '/', label: 'common.home' },
  { href: '/games', label: 'common.games', market: 'games' },
  { href: '/services', label: 'common.services', market: 'social' },
  { href: '/game-accounts', label: 'common.marketGameAccounts', market: 'accounts' },
  { href: '/offers/gear', label: 'common.marketGear', market: 'gear' },
  { href: '/offers/membership', label: 'common.marketMembership', market: 'membership' },
  { href: '/promotions', label: 'common.promotions' },
  { href: '/news', label: 'common.news' },
] as const

const emit = defineEmits<{ logout: [] }>()
const session = useSession()
const publicData = usePublicData()
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const currentPath = computed(() => stripLocale(route.path).replace(/\/$/, '') || '/')
const gamesHeader = computed(() => currentPath.value === '/games' || currentPath.value.startsWith('/games/'))
const compactMarketHeader = computed(() => currentPath.value === '/' || gamesHeader.value || currentPath.value.startsWith('/game-accounts'))
const authSurface = computed(() => ['/login', '/register', '/recovery'].includes(currentPath.value))
const showStorefrontNavigation = computed(() => !currentPath.value.startsWith('/admin'))
const visibleServiceLinks = computed(() => serviceLinks.filter(link => {
  if (!('market' in link)) return true
  return websiteSettings.value.header[link.market] && websiteSettings.value.markets[link.market]
}))
const dark = ref(false)
const themeReady = ref(false)
let displayMode: DisplayTheme | undefined
let systemTheme: MediaQueryList | undefined
const searchQuery = ref('')
const searchSuggestions = ref<StorefrontSearchPage['items']>([])
const suggestionsOpen = ref(false)
const suggestionIndex = ref(-1)
const suggestionsLoading = ref(false)
const suggestionsId = `header-search-suggestions-${useId()}`
let suggestionRequest = 0
const mobileMenu = ref(false)
const menuButton = ref<HTMLButtonElement>()
const accountMenu = ref<HTMLDetailsElement>()
const accountTrigger = ref<HTMLElement>()
const searchInput = ref<HTMLInputElement>()
const navigationPanel = ref<HTMLElement>()
const suggestionKindLabel: Record<StorefrontSearchKind, string> = {
  affiliate_gear: 'common.marketGear', affiliate_membership: 'common.marketMembership',
  game: 'common.games', social: 'common.services', product: 'common.shop',
  news: 'common.news', skin: 'common.skins', event: 'common.events',
  promotion: 'common.promotions', help: 'common.help', faq: 'common.faq', package: 'ui.package',
}
const activeSuggestionId = computed(() => suggestionIndex.value >= 0
  ? `${suggestionsId}-option-${suggestionIndex.value}` : undefined)

function closeSuggestions(invalidatePending = false) {
  if (invalidatePending) {
    suggestionRequest += 1
    suggestionsLoading.value = false
  }
  suggestionsOpen.value = false
  suggestionIndex.value = -1
}

watch([searchQuery, locale], ([value, language], _previous, onCleanup) => {
  const query = value.trim()
  const requestId = ++suggestionRequest
  searchSuggestions.value = []
  closeSuggestions()
  suggestionsLoading.value = false
  if ([...query].length < 2) return

  const timer = setTimeout(async () => {
    if (requestId !== suggestionRequest) return
    suggestionsLoading.value = true
    try {
      const params = new URLSearchParams({ q: query, locale: language, page: '1', size: '5' })
      const page = await api<StorefrontSearchPage>(`market/search?${params}`)
      if (requestId !== suggestionRequest) return
      searchSuggestions.value = page.items.slice(0, 5)
      suggestionsOpen.value = searchSuggestions.value.length > 0
    } catch {
      if (requestId === suggestionRequest) closeSuggestions()
    } finally {
      if (requestId === suggestionRequest) suggestionsLoading.value = false
    }
  }, 180)
  onCleanup(() => {
    clearTimeout(timer)
    if (suggestionRequest === requestId) suggestionRequest += 1
  })
}, { flush: 'post' })

function currentServiceLocation(href: string) {
  const path = currentPath.value
  if (path === href) return 'page'
  if (href !== '/' && isMarketPathActive(path, href)) return 'location'
}

async function toggleMenu() {
  if (mobileMenu.value) return closeMenu()
  mobileMenu.value = true
  await nextTick()
  searchInput.value?.focus()
}
function dismissHeaderMenus(event: Event) {
  const target = event.target
  if (!(target instanceof Node)) return
  if (!navigationPanel.value?.contains(target) && !menuButton.value?.contains(target)) {
    mobileMenu.value = false
    closeSuggestions(true)
  }
  if (!accountMenu.value?.contains(target)) closeAccountMenu()
}
watch(() => route.path, () => {
  mobileMenu.value = false
  closeSuggestions(true)
  closeAccountMenu()
})
function closeMenu(restoreFocus = true) {
  closeSuggestions(true)
  if (!mobileMenu.value) return
  mobileMenu.value = false
  if (restoreFocus) menuButton.value?.focus()
  else void nextTick(() => document.querySelector<HTMLElement>('#main-content')?.focus())
}
function closeAccountMenu(restoreFocus = false) {
  if (!accountMenu.value?.open) return
  accountMenu.value.open = false
  if (restoreFocus) accountTrigger.value?.focus()
}
function applyTheme() {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  document.documentElement.classList.toggle('dark', dark.value)
}
function syncTheme() {
  dark.value = displayMode === 'system' ? !!systemTheme?.matches
    : (displayMode ?? websiteSettings.value.appearance.theme) === 'dark'
  applyTheme()
}
function onDisplayTheme(event: Event) {
  const { mode, preview } = (event as CustomEvent<{ mode: DisplayTheme; preview: boolean }>).detail
  if (preview) return
  displayMode = mode
  syncTheme()
}
function toggleTheme() { changeDisplayTheme(dark.value ? 'light' : 'dark', false) }
function submitSearch() {
  if (suggestionsOpen.value && suggestionIndex.value >= 0) {
    selectSearchSuggestion(suggestionIndex.value)
    return
  }
  const query = searchQuery.value.trim()
  if (!query) return
  closeSuggestions(true)
  closeMenu()
  router.push({ path: localizedPath('/', locale.value), query: { q: query } })
}
function selectSearchSuggestion(index: number) {
  const item = searchSuggestions.value[index]
  if (!item) return
  closeSuggestions(true)
  closeMenu()
  void router.push({ path: localizedPath(item.route.path, locale.value), query: item.route.query })
}
function moveSuggestion(direction: -1 | 1) {
  if (!searchSuggestions.value.length) return
  suggestionsOpen.value = true
  const count = searchSuggestions.value.length
  suggestionIndex.value = suggestionIndex.value < 0
    ? (direction > 0 ? 0 : count - 1)
    : (suggestionIndex.value + direction + count) % count
}
function onSearchKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    moveSuggestion(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    moveSuggestion(-1)
  } else if (event.key === 'Escape') {
    if (suggestionsOpen.value || suggestionsLoading.value) {
      event.preventDefault()
      event.stopPropagation()
      closeSuggestions(true)
    }
  }
}
onMounted(() => {
  systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)')
  displayMode = readDisplayTheme(false)
  syncTheme()
  systemTheme?.addEventListener?.('change', syncTheme)
  window.addEventListener('socialone:display-theme', onDisplayTheme)
  themeReady.value = true
  void loadWebsiteSettings().then(syncTheme).catch(() => undefined)
  document.addEventListener('pointerdown', dismissHeaderMenus)
  document.addEventListener('focusin', dismissHeaderMenus)
})
onUnmounted(() => {
  systemTheme?.removeEventListener?.('change', syncTheme)
  window.removeEventListener('socialone:display-theme', onDisplayTheme)
  document.removeEventListener('pointerdown', dismissHeaderMenus)
  document.removeEventListener('focusin', dismissHeaderMenus)
})
</script>

<template>
  <aside class="fixture-banner">{{ $t('app.001') }}</aside>
  <header class="store-header" :class="{ 'store-sticky': !currentPath.startsWith('/admin'), 'store-header--home': currentPath === '/', 'store-header--class-market': currentPath === '/game-accounts' || gamesHeader, 'store-header--compact-market': compactMarketHeader, 'store-header--auth': authSurface }" @keydown.esc="closeMenu()">
    <div class="store-heading">
      <LocaleLink class="wordmark" to="/" :aria-label="websiteSettings.brand.name"><img v-if="websiteSettings.brand.logo_url" :src="websiteSettings.brand.logo_url" :alt="websiteSettings.brand.name" width="140" height="40"><template v-else-if="websiteSettings.brand.name === 'SocialOne'">
        <img class="socialone-wordmark" :src="socialOneLogo" alt="" width="125" height="26">
        <span class="socialone-mark" aria-hidden="true" :style="{ backgroundImage: 'url(' + socialOneLogo + ')' }" />
      </template><span v-else>{{ websiteSettings.brand.name }}</span></LocaleLink>
      <div class="account-links"><LanguageSwitcher />
        <LocaleLink v-if="!session.account || session.account.role === 'customer'" class="header-icon-link" to="/cart" :aria-label="$t('customer.cart')"><ShoppingCart :size="20" aria-hidden="true" /></LocaleLink>
        <LocaleLink v-if="session.account?.role === 'customer'" class="header-wallet" to="/wallet" :aria-label="$t('common.testWallet') + ' · ' + money(session.account.balance)"><Wallet :size="20" aria-hidden="true" /><span>{{ money(session.account.balance) }}</span></LocaleLink>
        <LocaleLink class="header-icon-link" to="/notifications" :aria-label="$t('notifications.bell', { count: session.unreadNotifications })">
          <Bell :size="20" aria-hidden="true" />
          <span v-if="session.unreadNotifications" class="notification-count" aria-hidden="true">{{ session.unreadNotifications > 99 ? '99+' : session.unreadNotifications }}</span>
        </LocaleLink>
        <button class="icon-button" type="button" :disabled="!themeReady" :aria-label="dark ? $t('ui.lightMode') : $t('ui.darkMode')" @click="toggleTheme">
          <Sun v-if="dark" :size="20" aria-hidden="true" /><Moon v-else :size="20" aria-hidden="true" />
        </button>
        <LocaleLink v-if="!session.account" class="header-login" to="/login" :aria-label="t('common.login')"><LogIn :size="20" aria-hidden="true" /><span>{{ t('common.login') }}</span></LocaleLink>
        <details v-else ref="accountMenu" class="header-account" @keydown.esc.stop="closeAccountMenu(true)">
          <summary ref="accountTrigger"><UserRound :size="20" aria-hidden="true" /><ChevronDown :size="13" aria-hidden="true" /><span class="sr-only">{{ $t('ui.accountNavigation') }}</span></summary>
          <nav class="account-nav" :aria-label="$t('ui.accountNavigation')">
            <span>{{ session.account.name }}</span>
            <template v-if="session.account.role === 'customer'">
              <LocaleLink class="compact-wallet" to="/wallet">{{ $t('common.testWallet') }} · {{ money(session.account.balance) }}</LocaleLink>
              <LocaleLink to="/account">{{ myAccountCopy(locale).title }}</LocaleLink>
              <LocaleLink to="/history">{{ $t('ui.orderHistory') }}</LocaleLink>
              <LocaleLink to="/purchases">{{ $t('ui.myPurchases') }}</LocaleLink>
              <LocaleLink to="/orders">{{ $t('ui.socialHistory') }}</LocaleLink>
              <LocaleLink to="/game-history">{{ $t('ui.topupHistory') }}</LocaleLink>
              <LocaleLink to="/support">{{ $t('app.004') }}</LocaleLink>
            </template>
            <template v-else>
              <LocaleLink to="/admin">{{ $t('ui.admin') }}</LocaleLink>
              <LocaleLink to="/admin-market">{{ $t('ui.manageStore') }}</LocaleLink>
              <LocaleLink v-if="session.account.permissions.includes('catalog') || session.account.permissions.includes('publish')"
                to="/admin/affiliate">{{ $t('affiliateAdmin.title') }}</LocaleLink>
            </template>
            <LocaleLink to="/events">{{ $t('common.events') }}</LocaleLink>
            <button type="button" @click="emit('logout')">{{ $t('common.logout') }}</button>
          </nav>
        </details>
        <button ref="menuButton" class="mobile-menu-toggle" type="button" :aria-expanded="mobileMenu"
          :aria-label="t('common.search') + ' · ' + t('common.menu')" aria-controls="site-navigation" @click="toggleMenu">
          <X v-if="mobileMenu" :size="20" aria-hidden="true" />
          <Search v-else :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>
    <div id="site-navigation" ref="navigationPanel" :class="{ 'mobile-open': mobileMenu, 'internal-navigation': currentPath !== '/' }">
      <form class="header-search" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="header-search-input">{{ $t('app.002') }}</label>
        <input id="header-search-input" ref="searchInput" v-model="searchQuery" type="search"
          :maxlength="storefrontSearchQueryLimit" :placeholder="$t('app.003')" role="combobox"
          aria-autocomplete="list" :aria-expanded="suggestionsOpen" :aria-controls="suggestionsId"
          :aria-activedescendant="activeSuggestionId" :aria-busy="suggestionsLoading"
          @keydown="onSearchKeydown" @keydown.enter.prevent="submitSearch"
          @focus="suggestionsOpen = searchSuggestions.length > 0">
        <button type="submit" :aria-label="$t('common.search')"><Search :size="20" aria-hidden="true" /></button>
        <ul :id="suggestionsId" class="header-search-suggestions" role="listbox" :aria-label="$t('ui.searchResults')"
          :hidden="!suggestionsOpen || !searchSuggestions.length">
          <li v-for="(item, index) in searchSuggestions" :id="`${suggestionsId}-option-${index}`" :key="`${item.kind}:${item.ref}`"
            role="option" :aria-selected="index === suggestionIndex" @mousedown.prevent @click="selectSearchSuggestion(index)">
            <div class="header-suggestion-name">
              <GameTypographyCover v-if="item.kind === 'game' || item.kind === 'package'" class="header-suggestion-cover"
                :name="gameSearchCoverName(item, publicData?.catalog.games) ?? item.name" compact />
              <span>{{ item.name }} <small>{{ t(suggestionKindLabel[item.kind]) }}</small></span>
            </div>
            <small v-if="item.is_sample">{{ sampleLabel(locale) }}</small>
          </li>
        </ul>
      </form>
      <CompactMarketNavigation v-if="currentPath !== '/'" @navigate="closeMenu(false)" />
      <div class="utility-navigation" aria-label="บริการดิจิทัล">
        <LocaleLink to="/mobile-topup" @click="closeMenu(false)">เติมเงินมือถือ</LocaleLink>
        <LocaleLink to="/prepaid-cards" @click="closeMenu(false)">บัตรเติมเงิน</LocaleLink>
      </div>
    </div>
    <nav v-if="showStorefrontNavigation" class="header-service-nav" :aria-label="t('common.menu')">
      <LocaleLink v-for="link in visibleServiceLinks" :key="link.href" :to="link.href" :aria-current="currentServiceLocation(link.href)" :class="{ 'market-service-link': 'market' in link }" :data-market="'market' in link ? link.market : undefined">
        {{ t(link.label) }}
      </LocaleLink>
    </nav>
  </header>
  <CompactMarketNavigation v-if="showStorefrontNavigation && !authSurface"
    class="mobile-market-dock" :aria-label="$t('ui.mainNavigation')" />
</template>

<style scoped>
.socialone-wordmark { display:block; inline-size:8rem; block-size:auto; }
.wordmark .socialone-mark { display:none; }
@container store-header (max-width: 22em) {
  .wordmark .socialone-wordmark { display:none; }
  .wordmark .socialone-mark { display:block; inline-size:1.8rem; block-size:1.8rem; background-size:auto 100%; background-position:left center; background-repeat:no-repeat; }
}
.utility-navigation { display:none; }
@media (width > 50rem) {
  .store-header--home .header-search { display:none; }
  .store-header--home .header-service-nav { background: var(--surface-raised); border-block-end-color: var(--border); }
  .store-header--home .header-service-nav a { color: var(--ink); }
  .store-header--home .header-service-nav a:is(:hover, [aria-current]) { color: var(--link); }
  .store-header--home .header-service-nav a:hover { background: var(--soft); }
  .store-header--home .header-service-nav a[data-market="gear"],
  .store-header--home .header-service-nav a[data-market="membership"] { display:none; }
}
@media (max-width: 50rem) {
  .utility-navigation { display:flex; flex-wrap:wrap; gap:1rem; padding:.75rem; }
}
@media (width > 50rem) {
  .store-header.store-header--auth {
    --header-height: 3.6rem;
    --header-gutter: clamp(1rem, 3.3vw, 3.75rem);
    border-block-end: 1px solid #3069a9;
    background: #0d2347;
  }
  .store-header--auth #site-navigation.internal-navigation { display: contents; }
  .store-header--auth :deep(.internal-navigation .store-nav) { display: none; }
  .store-header--auth .header-search { width: min(24rem, calc(100% - 1.5rem)); border-radius: .95rem; }
  .store-header--auth .header-search button { border-radius: .95rem; }
  .store-header--auth .header-service-nav { background: #112b54; border-color: #234772; }
  .store-header--auth .header-service-nav a { min-block-size: 2.1rem; color: #f2f6fc; }
  .store-header--auth .header-service-nav a:hover { background: #244676; }
}
@media (min-width: 90rem) {
  .store-header.store-header--auth:lang(th) {
    grid-template-columns: var(--header-gutter) auto minmax(9rem, clamp(11rem, calc(50vw - 32rem), 16rem)) minmax(0, 1fr) auto var(--header-gutter);
    column-gap: .65rem;
    --header-height: 3.85rem;
  }
  .store-header--auth:lang(th) .header-search { inline-size: 100%; }
  .store-header--auth:lang(th) .account-links { grid-area: 1 / 5; }
  .store-header--auth:lang(th) .header-service-nav {
    grid-area: 1 / 4;
    flex-wrap: wrap;
    justify-content: safe center;
    gap: .1rem;
    min-inline-size: 0;
    padding-inline: 0;
    border: 0;
    background: transparent;
  }
  .store-header--auth:lang(th) .header-service-nav a { padding-inline: clamp(.25rem, .38vw, .62rem); white-space: nowrap; }
  :global(html:has(.store-header--auth:lang(th))) { scroll-padding-block-start: 4rem; }
}

@media (min-width: 73.75rem) {
  .store-header--class-market #site-navigation.internal-navigation { display: contents; }
  .store-header--class-market :deep(.internal-navigation .store-nav) { display: none; }
  .store-header--class-market .header-search { justify-self: start; margin-inline-start: clamp(.75rem, 3vw, 2.6rem); border-radius: 2rem; }
  .store-header--class-market .header-search button { border-radius: 2rem; }
  .store-header--class-market .header-service-nav { border-color: #3c648f; background: #112c52; }
  .store-header--class-market .header-service-nav a { min-block-size: 2.2rem; color: #f2f6fc; }
  .store-header--class-market .header-service-nav a:hover { background: #1d4574; }
  .store-header--class-market .header-service-nav a[aria-current] { color: #65e5ff; text-decoration-thickness: 2px; }
  :global(html:has(.store-header--class-market.store-sticky)) { scroll-padding-block-start: 6.2rem; }
}

.header-search { position: relative; }
.header-suggestion-name { display: flex; align-items: center; gap: .42rem; min-inline-size: 0; }
.header-suggestion-cover { inline-size: 4rem; flex: 0 0 4rem; }
@media (max-width: 29rem) {
  .store-header--compact-market :deep(.language-control > button :is(.language-name, .lucide-chevron-down)) { display: none; }
}
.header-search-suggestions {
  position: absolute;
  z-index: 100;
  inset-inline: 0;
  inset-block-start: calc(100% + .3rem);
  max-block-size: min(50dvh, 22rem);
  overflow-y: auto;
  margin: 0;
  padding: .3rem;
  border: 1px solid var(--line);
  border-radius: .65rem;
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-float);
  list-style: none;
}
.header-search-suggestions[hidden] { display: none; }
.header-search-suggestions li {
  display: flex;
  min-block-size: var(--touch-control, 2.75rem);
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  padding: .45rem .65rem;
  border-radius: .45rem;
  cursor: pointer;
}
.header-search-suggestions li[aria-selected="true"],
.header-search-suggestions li:hover { background: color-mix(in srgb, var(--primary) 12%, var(--surface)); }
.header-search-suggestions small { color: var(--secondary); }
.header-service-nav { background: #122947; border-block-end: 1px solid #6fa4e333; }
.header-service-nav a { color: #eef6ff; }
.header-service-nav a:is(:hover, [aria-current]) { color: #67dcff; }
.header-service-nav a:hover { background: #ffffff14; }
.header-service-nav a:focus-visible { outline: 2px solid #67dcff; outline-offset: -2px; }
/* Desktop already has the complete market and secondary destination row. Keep
   the compact market links for the mobile menu, where that row is hidden. */
@media (width > 50rem) {
  #site-navigation.internal-navigation :deep(.store-nav) { display: none; }
}
</style>
