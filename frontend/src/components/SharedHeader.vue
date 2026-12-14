<script setup lang="ts">
import { Bell, ChevronDown, Gamepad2, LogIn, Moon, Search, ShoppingCart, Sun, UserRound, Wallet, X } from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { localizedPath, stripLocale } from '../i18n'
import { api, money } from '../services/api'
import { remembersDisplay } from '../services/browser-preferences'
import { sampleLabel } from '../services/sample-label'
import { storefrontSearchQueryLimit, type StorefrontSearchKind, type StorefrontSearchPage } from '../services/storefront-search'
import { useSession } from '../stores/session'
import CompactMarketNavigation from './CompactMarketNavigation.vue'
import LanguageSwitcher from './LanguageSwitcher.vue'
import { isMarketPathActive } from './market-navigation'
import { loadWebsiteSettings, websiteSettings } from '../services/website'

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
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const currentPath = computed(() => stripLocale(route.path).replace(/\/$/, '') || '/')
const showStorefrontNavigation = computed(() => !currentPath.value.startsWith('/admin') && !['/login', '/register'].includes(currentPath.value))
const visibleServiceLinks = computed(() => serviceLinks.filter(link => {
  if (!('market' in link)) return true
  return websiteSettings.value.header[link.market] && websiteSettings.value.markets[link.market]
}))
const dark = ref(false)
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
function closeMenu() {
  closeSuggestions(true)
  if (!mobileMenu.value) return
  mobileMenu.value = false
  menuButton.value?.focus()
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
function toggleTheme() {
  dark.value = !dark.value
  if (remembersDisplay()) {
    try { localStorage.setItem('socialone-theme', dark.value ? 'dark' : 'light') }
    catch { /* The active page still uses the selected theme. */ }
  }
  applyTheme()
}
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
  const saved = remembersDisplay() ? localStorage.getItem('socialone-theme') : null
  dark.value = saved ? saved === 'dark' : websiteSettings.value.appearance.theme === 'dark'
  applyTheme()
  void loadWebsiteSettings().then(settings => {
    if (!remembersDisplay() || !localStorage.getItem('socialone-theme')) {
      dark.value = settings.appearance.theme === 'dark'
      applyTheme()
    }
  }).catch(() => undefined)
  document.addEventListener('pointerdown', dismissHeaderMenus)
  document.addEventListener('focusin', dismissHeaderMenus)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', dismissHeaderMenus)
  document.removeEventListener('focusin', dismissHeaderMenus)
})
</script>

<template>
  <aside class="fixture-banner">{{ $t('app.001') }}</aside>
  <header class="store-header" :class="{ 'store-sticky': !currentPath.startsWith('/admin') }" @keydown.esc="closeMenu">
    <div class="store-heading">
      <LocaleLink class="wordmark" to="/" :aria-label="websiteSettings.brand.name"><img v-if="websiteSettings.brand.logo_url" :src="websiteSettings.brand.logo_url" :alt="websiteSettings.brand.name" width="140" height="40"><template v-else><Gamepad2 :size="22" aria-hidden="true" /><span>{{ websiteSettings.brand.name }}</span></template></LocaleLink>
      <div class="account-links"><LanguageSwitcher />
        <LocaleLink v-if="!session.account || session.account.role === 'customer'" class="header-icon-link" to="/cart" :aria-label="$t('customer.cart')"><ShoppingCart :size="20" aria-hidden="true" /></LocaleLink>
        <LocaleLink v-if="session.account?.role === 'customer'" class="header-wallet" to="/wallet" :aria-label="$t('common.testWallet') + ' · ' + money(session.account.balance)"><Wallet :size="20" aria-hidden="true" /><span>{{ money(session.account.balance) }}</span></LocaleLink>
        <LocaleLink class="header-icon-link" to="/notifications" :aria-label="$t('notifications.bell', { count: session.unreadNotifications })">
          <Bell :size="20" aria-hidden="true" />
          <span v-if="session.unreadNotifications" class="notification-count" aria-hidden="true">{{ session.unreadNotifications > 99 ? '99+' : session.unreadNotifications }}</span>
        </LocaleLink>
        <button class="icon-button" type="button" :aria-label="dark ? $t('ui.lightMode') : $t('ui.darkMode')" @click="toggleTheme">
          <Sun v-if="dark" :size="20" aria-hidden="true" /><Moon v-else :size="20" aria-hidden="true" />
        </button>
        <LocaleLink v-if="!session.account" class="header-login" to="/login" :aria-label="t('common.login')"><LogIn :size="20" aria-hidden="true" /><span>{{ t('common.login') }}</span></LocaleLink>
        <details v-else ref="accountMenu" class="header-account" @keydown.esc.stop="closeAccountMenu(true)">
          <summary ref="accountTrigger"><UserRound :size="20" aria-hidden="true" /><ChevronDown :size="13" aria-hidden="true" /><span class="sr-only">{{ $t('ui.accountNavigation') }}</span></summary>
          <nav class="account-nav" :aria-label="$t('ui.accountNavigation')">
            <span>{{ session.account.name }}</span>
            <template v-if="session.account.role === 'customer'">
              <LocaleLink class="compact-wallet" to="/wallet">{{ $t('common.testWallet') }} · {{ money(session.account.balance) }}</LocaleLink>
              <LocaleLink to="/dashboard">{{ $t('customer.dashboard') }}</LocaleLink>
              <LocaleLink to="/history">{{ $t('ui.orderHistory') }}</LocaleLink>
              <LocaleLink to="/purchases">{{ $t('ui.myPurchases') }}</LocaleLink>
              <LocaleLink to="/orders">{{ $t('ui.socialHistory') }}</LocaleLink>
              <LocaleLink to="/game-history">{{ $t('ui.topupHistory') }}</LocaleLink>
              <LocaleLink to="/account">{{ $t('ui.accountBenefits') }}</LocaleLink>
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
            <span>{{ item.name }} <small>{{ t(suggestionKindLabel[item.kind]) }}</small></span>
            <small v-if="item.is_sample">{{ sampleLabel(locale) }}</small>
          </li>
        </ul>
      </form>
      <CompactMarketNavigation v-if="currentPath !== '/'" @navigate="closeMenu" />
    </div>
    <nav v-if="showStorefrontNavigation" class="header-service-nav" :aria-label="t('common.menu')">
      <LocaleLink v-for="link in visibleServiceLinks" :key="link.href" :to="link.href" :aria-current="currentServiceLocation(link.href)">
        {{ t(link.label) }}
      </LocaleLink>
    </nav>
  </header>
  <CompactMarketNavigation v-if="showStorefrontNavigation"
    class="mobile-market-dock" :aria-label="$t('ui.mainNavigation')" />
</template>

<style scoped>
.header-search { position: relative; }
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
