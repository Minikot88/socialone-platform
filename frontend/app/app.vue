<script setup lang="ts">
import { provideCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
import StoreIcon from "./components/StoreIcon.vue"
import StoreFooter from "./components/StoreFooter.vue"
import { isPrivateStorefrontPath } from '@socialone/contracts'
const formatMinorUnits = provideCurrencyPrecision()

const colorMode = useColorMode()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const { locale, t } = useI18n()
const route = useRoute()
const routePath = computed(() => route.path.replace(/^\/en(?:\/|$)/u, '/'))
const isAdmin = computed(() => /^\/(?:en\/)?admin(?:\/|$)/u.test(route.path))
const isHome = computed(() => routePath.value === '/')
const mobileStoreNav = ref<HTMLElement | null>(null)
function isCategoryCurrent(href: string) {
  const prefixes: Record<string, string> = { '/catalog/game-topup': '/catalog/game-topup', '/social': '/social', '/marketplace/accounts': '/marketplace/accounts', '/marketplace/gear': '/marketplace/gear', '/digital/memberships': '/digital/memberships', '/utility/mobile': '/utility/mobile', '/utility/prepaid': '/utility/prepaid', '/activities': '/activities' }
  const prefix = prefixes[href]
  return !!prefix && (routePath.value === prefix || routePath.value.startsWith(prefix + '/'))
}
async function revealCurrentCategory() {
  await nextTick()
  const nav = mobileStoreNav.value
  const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!nav || !active || !nav.clientWidth) return
  const left = active.offsetLeft - nav.offsetLeft
  if (left < nav.scrollLeft) nav.scrollLeft = left
  else if (left + active.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = left + active.offsetWidth - nav.clientWidth
}
onMounted(revealCurrentCategory)
const targetLocale = computed(() => locale.value === 'th' ? 'en' : 'th')
const languageName = computed(() => targetLocale.value === 'en' ? 'English' : 'ภาษาไทย')
const languageSwitchLabel = computed(() => targetLocale.value === 'en' ? 'Switch language to English' : 'เปลี่ยนภาษาเป็นไทย')
useHead({ htmlAttrs: { lang: locale } })
useSeoMeta({ robots: () => isPrivateStorefrontPath(route.path) ? 'noindex,nofollow' : undefined })
const search = ref('')
const searchOpen = ref(false)
const menuOpen = ref(false)
watch([routePath, menuOpen], revealCurrentCategory, { flush: 'post' })
const ready = ref(false)
const searchButton = ref<HTMLButtonElement | null>(null)
const searchField = ref<HTMLInputElement | null>(null)
const accountMenu = ref<HTMLDetailsElement | null>(null)
const { $api } = useNuxtApp()
type MenuUser = { username_normalized: string; fromIdentityUserProfilesUserId?: { display_name?: string | null } | null }
type MenuWallet = { currency_code: string; available_minor: string; ledger_scope?: string }
const accountUser = ref<MenuUser | null>(null)
const accountWallet = ref<MenuWallet | null>(null)
const accountState = ref<'idle' | 'loading' | 'guest' | 'signed-in' | 'error'>('idle')
let accountRequest = 0
async function loadAccountMenu() {
  const request = ++accountRequest
  accountState.value = 'loading'
  accountUser.value = null
  accountWallet.value = null
  try {
    const user = await $api.getJson<MenuUser>('v1/users/me')
    if (request !== accountRequest) return
    accountUser.value = user
    accountState.value = 'signed-in'
    try {
      const wallets = await $api.listMyFinanceWallets<MenuWallet[]>()
      if (request === accountRequest) accountWallet.value = wallets.find(item => item.ledger_scope === 'test') ?? wallets[0] ?? null
    } catch { /* The wallet link remains available when its balance cannot be loaded. */ }
  } catch (cause) {
    if (request !== accountRequest) return
    accountState.value = cause instanceof ApiRequestError && cause.status === 401 ? 'guest' : 'error'
  }
}
function onAccountToggle(event: Event) {
  if (event.target instanceof HTMLDetailsElement && event.target.open) void loadAccountMenu()
}
const accountDisplayName = computed(() => accountUser.value?.fromIdentityUserProfilesUserId?.display_name || accountUser.value?.username_normalized)
const accountMenuLinks = [
  { to: '/account', label: 'shell.myAccount', icon: 'user' },
  { to: '/orders', label: 'shell.orders', icon: 'orders' },
  { to: '/wallet', label: '', icon: 'card' },
  { to: '/favorites', label: 'shell.favorites', icon: 'heart' },
  { to: '/notifications', label: 'shell.notifications', icon: 'calendar' },
] as const
function closeAccountMenu() {
  if (!accountMenu.value) return
  accountMenu.value.open = false
  accountMenu.value.querySelector('summary')?.focus()
}
function dismissAccountMenu(event: MouseEvent) {
  if (!(event.target instanceof Node)) return
  if (accountMenu.value && !accountMenu.value.contains(event.target)) accountMenu.value.open = false
  if (menuOpen.value && event.target instanceof Element && !event.target.closest('.desktop-menu-panel, .mobile-menu')) menuOpen.value = false
}
onMounted(() => document.addEventListener('click', dismissAccountMenu))
onBeforeUnmount(() => document.removeEventListener('click', dismissAccountMenu))
const menuButton = ref<HTMLButtonElement | null>(null)
const mainContent = ref<HTMLElement | null>(null)
watch(() => route.fullPath, () => {
  searchOpen.value = false
  menuOpen.value = false
  if (accountMenu.value) accountMenu.value.open = false
})
onMounted(() => { ready.value = true })
const utilityNavItems = [
  { label: 'mobileTopUp', href: '/utility/mobile' },
  { label: 'prepaidCards', href: '/utility/prepaid' },
]
const navItems = [
  { label: 'home', href: '/' },
  { label: 'gameTopUp', href: '/catalog/game-topup' },
  { label: 'socialMedia', href: '/social' },
  { label: 'gameAccounts', href: '/marketplace/accounts' },
  { label: 'gamingGear', href: '/marketplace/gear' },
  { label: 'memberships', href: '/digital/memberships' },
  ...utilityNavItems,
  { label: 'promotions', href: '/activities' },
]
async function submitSearch() {
  const q = search.value.trim()
  if (!q) return
  const mobile = searchOpen.value && !!searchButton.value?.getClientRects().length
  await navigateTo(localePath({ path: '/search', query: { q } }))
  if (mobile) {
    searchOpen.value = false
    mainContent.value?.focus({ preventScroll: true })
  }
}

function closeMobileSearch() {
  searchOpen.value = false
  searchButton.value?.focus()
}

async function toggleMobileSearch() {
  if (searchOpen.value) {
    closeMobileSearch()
    return
  }
  menuOpen.value = false
  searchOpen.value = true
  await nextTick()
  searchField.value?.focus()
}

function toggleMobileMenu() {
  searchOpen.value = false
  menuOpen.value = !menuOpen.value
}

function closeMobileDisclosure(event: KeyboardEvent) {
  if (searchOpen.value && searchButton.value?.getClientRects().length) {
    event.preventDefault()
    closeMobileSearch()
    return
  }
  if (!menuOpen.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}

function revealPrimaryLink(event: FocusEvent) {
  const { target, currentTarget } = event
  if (!(target instanceof HTMLAnchorElement) || !(currentTarget instanceof HTMLElement) ||
    currentTarget.scrollWidth <= currentTarget.clientWidth) return
  target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
}

async function activateMobileNavigation(event: MouseEvent) {
  if (!menuButton.value?.getClientRects().length || event.button !== 0 ||
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  menuOpen.value = false
  if (accountMenu.value) accountMenu.value.open = false
  await nextTick()
  mainContent.value?.focus({ preventScroll: true })
}

function activateMoreNavigation(event: MouseEvent) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  menuOpen.value = false
  void activateMobileNavigation(event)
}

function toggleTheme() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div class="site-frame">
    <a class="skip-navigation" href="#main-content" tabindex="0" @click="searchOpen = false; menuOpen = false">{{ t('shell.skipNavigation') }}</a>
    <header v-if="!isAdmin" class="site-header" @keydown.esc="closeMobileDisclosure">
      <div class="topbar" :class="{ 'mobile-search-open': searchOpen }">
        <NuxtLink class="brand" :to="localePath('/')" :aria-label="t('shell.homeBrand')">
          <img src="/v49/socialone-logo-dark.png" alt="SocialOne" >
        </NuxtLink>
        <button ref="searchButton" class="mobile-search-toggle" type="button" :aria-label="t(searchOpen ? 'shell.closeSearch' : 'shell.openSearch')" aria-controls="site-global-search" :aria-expanded="searchOpen" :disabled="!ready" @click="toggleMobileSearch"><span class="search-icon" aria-hidden="true" /></button>
        <form id="site-global-search" class="global-search" role="search" @submit.prevent="submitSearch">
          <input ref="searchField" v-model="search" type="search" :aria-label="t('shell.searchProducts')" :placeholder="locale === 'en' ? 'Search games, services and products' : 'ค้นหาเกม บริการ และสินค้า'" :disabled="!ready" >
          <button :aria-label="t('shell.search')" type="submit" :disabled="!ready">{{ t('shell.search') }}</button>
        </form>
        <div class="header-actions">
          <NuxtLink class="language-switch" :to="switchLocalePath(targetLocale)" :hreflang="targetLocale" :lang="targetLocale" :aria-label="languageSwitchLabel">◎ <span :lang="locale">{{ t('shell.currentLanguage') }}</span>⌄</NuxtLink>
          <NuxtLink class="icon-action mobile-header-shortcut" :to="localePath('/cart')" :aria-label="t('shell.shoppingCart')" :aria-current="routePath === '/cart' ? 'page' : undefined"><StoreIcon name="cart" /></NuxtLink>
          <NuxtLink class="icon-action" :to="localePath('/notifications')" :aria-label="t('shell.alerts')">♧</NuxtLink>
          <details ref="accountMenu" class="account-menu mobile-header-shortcut" @toggle="onAccountToggle" @keydown.esc="closeAccountMenu">
            <summary class="icon-action" :aria-label="t('shell.myAccount')"><StoreIcon name="user" /><span class="account-label">{{ t('shell.account') }}</span><svg class="account-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></summary>
            <div class="account-menu-panel">
              <div class="account-menu-heading"><span><StoreIcon name="user" /></span><div><strong>{{ accountDisplayName || t('shell.myAccount') }}</strong><small>{{ accountState === 'signed-in' ? (locale === 'en' ? 'Your account' : 'บัญชีของคุณ') : (locale === 'en' ? 'Account workspace' : 'พื้นที่ทดลองใช้งาน') }}</small></div></div>
              <NuxtLink v-if="accountState === 'guest'" class="account-signin" :to="localePath('/auth/login')" @click="activateMobileNavigation">{{ t('shell.signIn') }}</NuxtLink>
              <div v-if="accountState === 'loading'" class="account-menu-message" role="status">{{ locale === 'en' ? 'Loading account…' : 'กำลังโหลดบัญชี…' }}</div>
              <button v-if="accountState === 'error'" class="account-menu-message" type="button" @click="loadAccountMenu">{{ locale === 'en' ? 'Retry account loading' : 'โหลดบัญชีอีกครั้ง' }}</button>
              <div class="account-menu-links">
                <NuxtLink v-for="item in accountMenuLinks" :key="item.to" :to="localePath(item.to)" @click="activateMobileNavigation">
                  <StoreIcon :name="item.icon" /><span>{{ item.to === '/account' ? (locale === 'en' ? 'Account overview' : 'ภาพรวมบัญชี') : item.to === '/wallet' ? (locale === 'en' ? 'Wallet' : 'กระเป๋าเงิน') : item.to === '/notifications' ? t('shell.alerts') : t(item.label) }}</span>
                  <small v-if="item.to === '/wallet' && accountWallet">{{ formatMinorUnits(accountWallet.available_minor, accountWallet.currency_code, locale === 'en' ? 'en-GB' : 'th-TH') }}</small>
                </NuxtLink>
              </div>
            </div>
          </details>
          <button class="icon-action theme-toggle" type="button" :aria-label="t('shell.toggleTheme')" :aria-pressed="colorMode.value === 'dark'" :disabled="!ready" @click="toggleTheme">◐</button>
          <NuxtLink class="login-button" :to="localePath('/auth/login')">{{ t('shell.signIn') }}</NuxtLink>
        </div>
        <button ref="menuButton" class="mobile-menu" type="button" :aria-label="t(menuOpen ? 'shell.closeMenu' : 'shell.openMenu')" aria-controls="storefront-more-menu" :aria-expanded="menuOpen" :disabled="!ready" @click="toggleMobileMenu"><StoreIcon name="menu" /><span class="menu-label">{{ locale === 'en' ? 'Menu' : 'เมนู' }}</span></button>
      </div>
      <nav id="primary-navigation" class="main-nav"  :aria-label="t('shell.mainNavigation')" @focusin="revealPrimaryLink">
        <NuxtLink v-for="item in navItems" :key="item.href" :to="localePath(item.href)" :aria-current="routePath === item.href || isCategoryCurrent(item.href) ? 'page' : undefined" @click="activateMobileNavigation"><StoreIcon v-if="item.href === '/'" name="home" /><StoreIcon v-else-if="item.href === '/activities'" name="calendar" />{{ item.href === '/activities' ? (locale === 'en' ? 'Activities' : 'กิจกรรม') : t(`shell.${item.label}`) }}</NuxtLink>
        <div class="mobile-preferences">
          <NuxtLink :to="switchLocalePath(targetLocale)" :hreflang="targetLocale" :lang="targetLocale" :aria-label="languageSwitchLabel" @click="activateMobileNavigation">{{ languageName }}</NuxtLink>
          <button type="button" :aria-pressed="colorMode.value === 'dark'" :disabled="!ready" @click="toggleTheme">{{ t('shell.darkTheme') }}</button>
        </div>
        <NuxtLink class="mobile-login" :to="localePath('/notifications')" @click="activateMobileNavigation">{{ t('shell.notifications') }}</NuxtLink>
        <NuxtLink class="mobile-login" :to="localePath('/auth/login')" @click="activateMobileNavigation">{{ t('shell.signIn') }}</NuxtLink>
      </nav>
      <nav ref="mobileStoreNav" class="mobile-store-nav" :aria-label="t('shell.storeCategories')" @focusin="revealPrimaryLink">
        <NuxtLink v-for="item in navItems.slice(1)" :key="item.href" :to="localePath(item.href)" :aria-current="isCategoryCurrent(item.href) ? 'page' : undefined" @click="activateMobileNavigation">{{ t(`shell.${item.label}`) }}</NuxtLink>
      </nav>
      <nav v-if="menuOpen" id="storefront-more-menu" class="desktop-menu-panel" :aria-label="t('shell.openMenu')">
        <div class="more-menu-group">
          <strong>{{ locale === 'en' ? 'Information and help' : 'ข้อมูลและช่วยเหลือ' }}</strong>
          <NuxtLink :to="localePath('/news')" @click="activateMoreNavigation"><StoreIcon name="orders" />{{ locale === 'en' ? 'News and activities' : 'ข่าวสารและกิจกรรม' }}</NuxtLink>
          <NuxtLink :to="localePath('/help')" @click="activateMoreNavigation"><StoreIcon name="help" />{{ t('shell.help') }}</NuxtLink>
          <NuxtLink :to="localePath('/contact')" @click="activateMoreNavigation"><StoreIcon name="layers" />{{ locale === 'en' ? 'Contact us' : 'ติดต่อเรา' }}</NuxtLink>
        </div>
        <div class="more-menu-group">
          <strong>{{ locale === 'en' ? 'Settings' : 'การตั้งค่า' }}</strong>
          <NuxtLink :to="switchLocalePath(targetLocale)" :hreflang="targetLocale" :lang="targetLocale" :aria-label="languageSwitchLabel" @click="activateMoreNavigation"><span aria-hidden="true">◎</span>{{ languageName }}</NuxtLink>
          <button type="button" :aria-pressed="colorMode.value === 'dark'" :disabled="!ready" @click="toggleTheme"><span aria-hidden="true">◐</span>{{ locale === 'en' ? 'Dark mode' : 'โหมดมืด' }}</button>
        </div>
        <div class="more-menu-group">
          <strong>{{ locale === 'en' ? 'Workspace' : 'พื้นที่ทดลอง' }}</strong>
          <NuxtLink :to="localePath('/admin/dashboard')" @click="activateMoreNavigation"><StoreIcon name="shield" />{{ locale === 'en' ? 'Admin center' : 'ศูนย์จัดการระบบ' }}</NuxtLink>
        </div>
      </nav>
    </header>
    <!-- Most route content is currently authored in Thai, including on English shell routes. -->
    <main id="main-content" ref="mainContent" class="main-content" :class="{ 'admin-main': isAdmin }" lang="th" tabindex="-1">
      <div v-if="isHome" class="home-breadcrumb" aria-label="Breadcrumb">
        <NuxtLink :to="localePath('/')">SocialOne</NuxtLink><span aria-hidden="true"> / </span>
        <span>{{ locale === 'en' ? 'Marketplace / Home' : 'หน้าร้านหลัก / หน้าแรก' }}</span>
      </div>
      <NuxtPage />
    </main>
    <nav v-if="!isAdmin" class="mobile-bottom-nav" :aria-label="t('shell.bottomNavigation')">
      <NuxtLink :to="localePath('/')" :aria-current="isHome ? 'page' : undefined"><span aria-hidden="true"><StoreIcon name="home" /></span>{{ t('shell.home') }}</NuxtLink>
      <NuxtLink :to="localePath('/catalog/game-topup')" :aria-current="routePath.startsWith('/catalog') ? 'page' : undefined"><span aria-hidden="true"><StoreIcon name="game" /></span>{{ t('shell.gameTopUp') }}</NuxtLink>
      <NuxtLink :to="localePath('/orders')" :aria-current="routePath === '/orders' || routePath.startsWith('/orders/') ? 'page' : undefined"><span aria-hidden="true"><StoreIcon name="orders" /></span>{{ t('shell.orders') }}</NuxtLink>
      <NuxtLink :to="localePath('/favorites')" :aria-current="routePath === '/favorites' ? 'page' : undefined"><span aria-hidden="true"><StoreIcon name="heart" /></span>{{ t('shell.favorites') }}</NuxtLink>
      <NuxtLink :to="localePath('/account')" :aria-current="routePath.startsWith('/account') ? 'page' : undefined"><span aria-hidden="true"><StoreIcon name="user" /></span>{{ t('shell.account') }}</NuxtLink>
    </nav>
    <StoreFooter v-if="!isAdmin" />
  </div>
</template>

<style scoped>
.desktop-menu-panel { width: 300px; padding: 10px; gap: 6px; border-radius: 14px; }
.more-menu-group { display: grid; gap: 2px; }
.more-menu-group + .more-menu-group { border-top: 1px solid var(--border); padding-top: 8px; }
.more-menu-group strong { color: var(--muted); font-size: 12px; padding: 8px 10px 4px; }
.more-menu-group a, .more-menu-group button { min-height: 43px; display: flex; align-items: center; gap: 10px; font-size: 14px; }
.more-menu-group .store-icon, .more-menu-group button span, .more-menu-group a span { color: var(--primary-text); }
@media (max-width: 700px) {
  .desktop-menu-panel { display: grid; position: fixed; inset-inline: 12px; top: 64px; width: auto; max-height: calc(100vh - 135px); overflow: auto; }
}
.account-chevron { width: 13px; height: 13px; }
.account-menu[open] .account-chevron { transform: rotate(180deg); }
.account-menu-panel { width: 300px; padding: 16px; gap: 10px; border-radius: 14px; }
.account-menu-heading { display: flex; align-items: center; gap: 10px; }
.account-menu-heading > span { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-soft); color: var(--primary-text); }
.account-menu-heading strong, .account-menu-heading small { display: block; }
.account-menu-heading strong { font-size: 15px; }
.account-menu-heading small, .account-menu-message { color: var(--muted); font-size: 12px; }
.account-menu-panel .account-signin { text-align: center; background: #205b9c; color: white; font-weight: 700; border-radius: 7px; }
.account-menu-links { display: grid; border-top: 1px solid var(--border); padding-top: 6px; }
.account-menu-links a { display: flex; align-items: center; gap: 10px; min-height: 43px; font-size: 14px; }
.account-menu-links .store-icon { color: var(--primary-text); }
.account-menu-links small { margin-inline-start: auto; font-weight: 700; color: var(--primary-text); }
@media (max-width: 700px) {
  .account-chevron { display: none; }
  .account-menu-panel { position: fixed; inset-inline: 12px; top: 64px; width: auto; }
}
.mobile-preferences { display: none; }
.mobile-store-nav { display: none; }
.mobile-search-toggle { display: none; }
.footer-links { flex-wrap: wrap; gap: 8px 16px; }
.global-search input:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; border-radius: 20px 6px 6px 20px; }
.global-search button:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; border-radius: 6px 20px 20px 6px; }
:global(.dark .main-nav) { background: var(--surface); border-color: var(--border); }
:global(.dark .main-nav a) { color: var(--text); }
:global(.dark .main-nav a[aria-current="page"]),
:global(.dark .mobile-bottom-nav a[aria-current="page"]) { color: var(--dark-link); }
@media (max-width: 700px) {
  .topbar { position: relative; padding-inline: 12px; gap: 4px; }
  .topbar .header-actions { display: flex; gap: 4px; }
  .header-actions > :not(.mobile-header-shortcut) { display: none; }
  .mobile-header-shortcut { min-width: 40px; width: 40px; height: 44px; }
  .mobile-header-shortcut[aria-current="page"] { background: rgb(255 255 255 / 20%); }
  .mobile-menu { flex: 0 0 44px; min-height: 44px; }
  .topbar.mobile-search-open { height: 104px; padding-bottom: 46px; }
  .mobile-search-toggle {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: 0 0 44px;
    margin-inline-start: auto;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  .mobile-search-toggle[aria-expanded="true"] { background: rgb(255 255 255 / 12%); }
  .global-search { display: none; }
  .mobile-search-open .global-search {
    display: flex;
    position: absolute;
    inset-inline: 18px;
    top: 57px;
    height: 40px;
  }
  .mobile-search-open .global-search button { height: 100%; flex: 0 0 44px; }
  .mobile-preferences { display: flex; gap: 8px; align-items: center; }
  .mobile-preferences a, .mobile-preferences button { padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; }
  .mobile-store-nav {
    display: flex;
    overflow-x: auto;
    margin: 2px 12px 6px;
    overscroll-behavior-inline: contain;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    color: var(--text);
    scrollbar-width: none;
  }
  .mobile-store-nav a { flex: none; padding: 12px; font-size: 12px; font-weight: 700; white-space: nowrap; }
  .mobile-store-nav a:focus-visible { outline-offset: -3px; }
}

.skip-navigation {
  position: fixed;
  inset-block-start: 0.75rem;
  inset-inline-start: 0.75rem;
  z-index: 1000;
  padding: 0.65rem 1rem;
  color: var(--text);
  background: var(--surface);
  border: 2px solid currentColor;
  border-radius: 0.5rem;
}

.skip-navigation:not(:focus) {
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  clip-path: inset(50%);
  white-space: nowrap;
  overflow: hidden;
}
</style>
