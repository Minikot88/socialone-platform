<script setup lang="ts">
import { Bell, ChevronDown, Gamepad2, LogIn, Moon, Search, ShoppingCart, Sun, UserRound, Wallet, X } from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { localizedPath, stripLocale } from '../i18n'
import { money } from '../services/api'
import { remembersDisplay } from '../services/browser-preferences'
import { storefrontSearchQueryLimit } from '../services/storefront-search'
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
  { href: '/shop', label: 'common.shop' },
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
const mobileMenu = ref(false)
const menuButton = ref<HTMLButtonElement>()
const accountMenu = ref<HTMLDetailsElement>()
const accountTrigger = ref<HTMLElement>()
const searchInput = ref<HTMLInputElement>()
const navigationPanel = ref<HTMLElement>()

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
  if (!navigationPanel.value?.contains(target) && !menuButton.value?.contains(target)) mobileMenu.value = false
  if (!accountMenu.value?.contains(target)) closeAccountMenu()
}
watch(() => route.path, () => {
  mobileMenu.value = false
  closeAccountMenu()
})
function closeMenu() {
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
  const query = searchQuery.value.trim()
  if (!query) return
  closeMenu()
  router.push({ path: localizedPath('/', locale.value), query: { q: query } })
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
        <input id="header-search-input" ref="searchInput" v-model="searchQuery" type="search" :maxlength="storefrontSearchQueryLimit" :placeholder="$t('app.003')">
        <button type="submit" :aria-label="$t('common.search')"><Search :size="20" aria-hidden="true" /></button>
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
