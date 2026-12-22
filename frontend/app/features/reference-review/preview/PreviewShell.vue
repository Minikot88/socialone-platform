<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  Bell, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Gamepad2, Globe2, Headphones, Heart, Home,
  Layers, LayoutDashboard, Menu, Moon, Search, ShoppingBag, ShoppingCart, Sun, Tag, UserRound, Wallet, X,
} from 'lucide-vue-next'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { locales, localizedPath } from '../../../i18n'
import { changeDisplayTheme, readDisplayTheme, type DisplayTheme } from '../../../services/browser-preferences'
import { myAccountCopy } from '../../customer/my-account-copy'
import socialOneLogoDark from '../../../assets/v49/socialone-logo-dark.png'
import { usePreviewCopy } from './preview-i18n'
import './preview.css'
import { canonicalDestination } from '../v49/navigation'

type PreviewPage = { id: string; label: string }
type PreviewSection = { id: string; label: string; pages: readonly PreviewPage[] }

const props = defineProps<{
  section: string
  page: string
  sections: readonly PreviewSection[]
  unifiedAccount?: boolean
}>()

const mobileQuery = '(max-width: 680px)'
const storefrontSections = new Set(['home', 'games', 'social', 'accounts', 'gear', 'memberships', 'mobile', 'prepaid', 'stories', 'help', 'customer', 'system'])
const marketDockIcons = { accounts: ShoppingBag, social: Layers, gear: Headphones, memberships: Tag }
const drawerOpen = ref(false)
const drawer = ref<HTMLElement>()
const content = ref<HTMLElement>()
const searchDialog = ref<HTMLDialogElement>()
const searchInput = ref<HTMLInputElement>()
const searchTerm = ref('')
const dark = ref(false)
let displayMode: DisplayTheme = 'light'
let systemTheme: MediaQueryList | undefined
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const canonicalMode = computed(() => /\/preview\/v49\/\d+/.test(route.path))
function shellUrl(path: string) { return canonicalMode.value ? canonicalDestination(path) : path }
const { copy, sectionLabel, pageLabel } = usePreviewCopy()

const activeLocale = computed(() => locales.find(item => item.code === route.params.locale) || locales[0])
const shortLocale = computed(() => {
  const code = activeLocale.value?.code ?? 'th'
  return code === 'zh-hans' ? '简' : code === 'zh-hant' ? '繁' : code.toUpperCase()
})
const currentSection = computed(() => props.sections.find(item => item.id === props.section))
const currentPage = computed(() => currentSection.value?.pages.find(item => item.id === props.page))
const pageIndex = computed(() => currentSection.value?.pages.findIndex(item => item.id === props.page) ?? -1)
const prevPage = computed(() => currentSection.value?.pages[pageIndex.value - 1])
const nextPage = computed(() => pageIndex.value >= 0 ? currentSection.value?.pages[pageIndex.value + 1] : undefined)
const storefrontLayout = computed(() => storefrontSections.has(props.section))
const adminLayout = computed(() => props.section === 'admin')
const portalDock = computed(() => props.section === 'customer' || props.section === 'admin')
const footerSections = computed(() => props.sections.filter(item => storefrontSections.has(item.id) && item.id !== 'home'))
const mobileMarket = computed(() => {
  const id = Object.hasOwn(marketDockIcons, props.section) ? props.section as keyof typeof marketDockIcons : 'accounts'
  const item = props.sections.find(section => section.id === id)
  return item ? { item, icon: marketDockIcons[id] } : undefined
})
const footerHelp = [
  { to: '/preview/help/faq', label: 'faq' },
  { to: '/preview/help/support', label: 'support' },
  { to: '/preview/help/terms', label: 'terms' },
  { to: '/preview/help/privacy', label: 'privacy' },
] as const
const quickLinks = [
  { to: '/preview/customer/favorites', icon: Heart, name: 'favorites' },
  { to: '/preview/customer/cart', icon: ShoppingCart, name: 'cart' },
  { to: '/preview/customer/wallet', icon: Wallet, name: 'testWallet' },
  { to: '/preview/customer/profile', icon: UserRound, name: 'account' },
] as const
const marketNavigation = [
  { id: 'home', page: 'overview', label: 'หน้าแรก', icon: Home },
  { id: 'games', page: 'catalog', label: 'เติมเกม', icon: Gamepad2 },
  { id: 'social', page: 'catalog', label: 'โซเชียลมีเดีย', icon: Layers },
  { id: 'accounts', page: 'listings', label: 'ตลาดไอดีเกม', icon: UserRound },
  { id: 'gear', page: 'catalog', label: 'อุปกรณ์เกมมิ่ง', icon: Headphones },
  { id: 'memberships', page: 'catalog', label: 'สมาชิกดิจิทัล', icon: Tag },
  { id: 'mobile', page: 'catalog', label: 'เติมเงินมือถือ', icon: ShoppingBag },
  { id: 'prepaid', page: 'catalog', label: 'บัตรเติมเงิน', icon: Wallet },
  { id: 'stories', page: 'events', label: 'กิจกรรม', icon: Bell },
] as const
function quickLabel(name: (typeof quickLinks)[number]['name']) {
  return name === 'cart' ? t('ui.cart') : copy(name)
}
let drawerTrigger: HTMLElement | undefined

function sectionUrl(item: PreviewSection) {
  return shellUrl(item.id === 'home' ? '/preview' : `/preview/${item.id}/${item.pages[0]?.id || 'overview'}`)
}

function marketUrl(item: (typeof marketNavigation)[number]) {
  return shellUrl(item.id === 'home' ? '/preview' : `/preview/${item.id}/${item.page}`)
}

function pageUrl(page: PreviewPage) {
  const path = `/preview/${props.section}/${page.id}`
  if (canonicalMode.value) return shellUrl(path)
  const game = route.query.game
  if (props.section === 'games' && ['details', 'checkout'].includes(page.id) && typeof game === 'string' && /^\d+$/.test(game)) {
    return { path, query: { game } }
  }
  const item = route.query.item
  if (['accounts', 'social', 'gear', 'memberships'].includes(props.section) && ['details', 'order', 'contact', 'compare'].includes(page.id) && typeof item === 'string') {
    return { path, query: { item } }
  }
  return path
}

function labelFor(page: PreviewPage) {
  if (props.section === 'customer' && page.id === 'profile') return myAccountCopy(String(route.params.locale)).title
  return pageLabel(props.section, page.id, page.label)
}

async function openDrawer(event: MouseEvent) {
  if (drawerOpen.value) {
    closeDrawer()
    return
  }
  drawerTrigger = event.currentTarget as HTMLElement
  drawerOpen.value = true
  await nextTick()
  drawer.value?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
}

function closeDrawer(restoreFocus = true) {
  if (!drawerOpen.value) return
  drawerOpen.value = false
  const trigger = drawerTrigger
  drawerTrigger = undefined
  if (restoreFocus) void nextTick(() => trigger?.focus({ preventScroll: true }))
}

function onDrawerPick() {
  if (!drawerOpen.value) return
  closeDrawer(false)
  void nextTick(() => content.value?.focus({ preventScroll: true }))
}

function onKeydown(event: KeyboardEvent) {
  if (!drawerOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDrawer()
  } else if (event.key === 'Tab') {
    const links = drawer.value?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
    const first = links?.item(0)
    const last = links?.item(links.length - 1)
    if (!first || !last) return
    if (!drawer.value?.contains(document.activeElement)) {
      event.preventDefault()
      const target = event.shiftKey ? last : first
      target.focus()
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}

function onResize() {
  if (drawerOpen.value && !window.matchMedia(mobileQuery).matches) closeDrawer(false)
}

onMounted(() => {
  displayMode = readDisplayTheme(true) ?? 'light'
  systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)')
  syncTheme()
  systemTheme?.addEventListener?.('change', syncTheme)
  window.addEventListener('socialone:display-theme', onDisplayTheme)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})
onUnmounted(() => {
  systemTheme?.removeEventListener?.('change', syncTheme)
  window.removeEventListener('socialone:display-theme', onDisplayTheme)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})
watch(() => route.fullPath, () => closeDrawer(false))

function syncTheme() {
  dark.value = displayMode === 'system' ? !!systemTheme?.matches : displayMode === 'dark'
}
function onDisplayTheme(event: Event) {
  const { mode, preview } = (event as CustomEvent<{ mode: DisplayTheme; preview: boolean }>).detail
  if (!preview) return
  displayMode = mode
  syncTheme()
}
function toggleDark() { changeDisplayTheme(dark.value ? 'light' : 'dark', true) }

function selectLanguage(event: Event) {
  const code = (event.target as HTMLSelectElement).value
  if (!locales.some(item => item.code === code)) return
  void router.replace({ path: localizedPath(route.path, code), query: route.query, hash: route.hash })
}

function openSearch() {
  searchTerm.value = props.section === 'games' && typeof route.query.q === 'string' ? route.query.q : ''
  searchInput.value?.setCustomValidity('')
  searchDialog.value?.showModal()
}

function searchGames() {
  const query = searchTerm.value.trim()
  searchDialog.value?.close()
  if (!query) return
  if (canonicalMode.value) {
    void router.push({ path: localizedPath('/preview/v49/2', String(activeLocale.value?.code ?? 'th')), query: { q: query } })
    return
  }
  void router.push({ path: localizedPath('/preview/games/catalog', String(activeLocale.value?.code ?? 'th')), query: { q: query } })
}
</script>

<template>
  <div class="preview-shell" :class="{ 'preview-shell--dark': dark, 'preview-shell--storefront': storefrontLayout, 'preview-shell--admin': adminLayout, 'preview-shell--game': section === 'games' }" :data-v49-theme="canonicalMode ? (dark ? 'dark' : 'light') : undefined" :dir="activeLocale?.dir || 'ltr'">
    <a class="preview-skip" href="#preview-content" :inert="drawerOpen">{{ copy('skipContent') }}</a>

    <header class="preview-topbar" :inert="drawerOpen">
      <div class="preview-topbar-inner">
        <div class="preview-brandline">
          <button
            class="preview-icon-button preview-menu-button"
            type="button"
            :aria-expanded="drawerOpen"
            aria-controls="preview-route-drawer"
            :aria-label="copy('openMenu')"
            @click="openDrawer"
          >
            <Menu aria-hidden="true" />
          </button>
          <LocaleLink class="preview-brand" :to="shellUrl('/preview')">
            <img class="preview-brand-logo" :src="socialOneLogoDark" width="750" height="157" alt="SocialOne">
          </LocaleLink>
          <span v-if="adminLayout" class="preview-admin-name">ศูนย์จัดการ</span>
        </div>

        <form class="preview-global-search" role="search" @submit.prevent="searchGames">
          <Search aria-hidden="true" />
          <input v-model="searchTerm" type="search" aria-label="ค้นหาทั่วทั้งเว็บไซต์" placeholder="ค้นหาเกม บริการ และสินค้า" maxlength="90">
          <button type="submit">ค้นหา</button>
        </form>

        <div class="preview-top-actions">
          <button
            class="preview-icon-button preview-search-link"
            type="button"
            aria-haspopup="dialog"
            :title="t('ui.searchGames')"
            :aria-label="t('ui.searchGames')"
            @click="openSearch"
          >
            <Search aria-hidden="true" />
          </button>
          <LocaleLink
            class="preview-icon-button preview-notification-link"
            :to="shellUrl('/preview/customer/notifications')"
            :title="t('ui.notifications')"
            :aria-label="t('ui.notifications')"
          >
            <Bell aria-hidden="true" />
          </LocaleLink>
          <label class="preview-language-control">
            <Globe2 aria-hidden="true" />
            <span class="preview-language-short" aria-hidden="true"><b>{{ shortLocale }}</b><ChevronDown /></span>
            <select class="preview-language" :value="activeLocale?.code" :aria-label="copy('chooseLanguage')" @change="selectLanguage">
              <option v-for="item in locales" :key="item.code" :value="item.code" :lang="item.htmlLang" :dir="item.dir">
                {{ item.code === activeLocale?.code ? '✓ ' : '' }}{{ item.nativeName }}
              </option>
            </select>
          </label>
          <button
            class="preview-icon-button preview-theme-button"
            :data-action="canonicalMode ? 'toggle-theme' : undefined"
            type="button"
            :aria-pressed="dark"
            :aria-label="dark ? copy('switchToLight') : copy('switchToDark')"
            :title="dark ? copy('lightMode') : copy('darkMode')"
            @click="toggleDark"
          >
            <Sun v-if="dark" aria-hidden="true" /><Moon v-else aria-hidden="true" />
          </button>
          <LocaleLink v-for="item in quickLinks" :key="item.to" :to="shellUrl(item.to)" class="preview-icon-button preview-utility-link" :class="{ 'preview-cart-link': item.name === 'cart' }" :title="quickLabel(item.name)" :aria-label="quickLabel(item.name)">
            <component :is="item.icon" aria-hidden="true" />
          </LocaleLink>
        </div>
      </div>
    </header>

    <nav v-if="!adminLayout" class="preview-market-navigation" :aria-label="copy('mainNavigation')" :inert="drawerOpen">
      <div class="preview-market-navigation-inner">
        <LocaleLink
          v-for="item in marketNavigation"
          :key="item.id"
          :to="marketUrl(item)"
          :class="{ active: item.id === section || (item.id === 'stories' && section === 'stories') }"
          :aria-current="item.id === section ? 'page' : undefined"
        >
          <component :is="item.icon" v-if="item.id === 'home' || item.id === 'stories'" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </LocaleLink>
      </div>
    </nav>

    <dialog ref="searchDialog" class="preview-search-dialog" aria-labelledby="preview-search-title" @click.self="searchDialog?.close()">
      <form @submit.prevent="searchGames">
        <div class="preview-search-title">
          <h2 id="preview-search-title">{{ t('ui.searchGames') }}</h2>
          <button class="preview-icon-button" type="button" :aria-label="copy('closeMenu')" @click="searchDialog?.close()"><X aria-hidden="true" /></button>
        </div>
        <div class="preview-fields">
          <input ref="searchInput" v-model="searchTerm" type="search" :aria-label="t('ui.searchGames')" maxlength="90" autofocus required @invalid="searchInput?.setCustomValidity(t('validation.required'))" @input="searchInput?.setCustomValidity('')">
        </div>
        <div class="preview-actions"><button type="submit" class="primary"><Search aria-hidden="true" :size="15" />{{ t('common.search') }}</button></div>
      </form>
    </dialog>

    <div class="preview-layout" :class="{ 'preview-layout--storefront': storefrontLayout, 'preview-layout--home': section === 'home', 'preview-layout--account': unifiedAccount, 'preview-layout--membership': section === 'memberships' }">
      <button v-if="drawerOpen" class="preview-scrim" :aria-label="copy('closeMenu')" tabindex="-1" type="button" @click="closeDrawer()"></button>
      <aside
        id="preview-route-drawer"
        ref="drawer"
        class="preview-sidebar"
        :class="{ 'preview-sidebar--open': drawerOpen }"
        :role="drawerOpen ? 'dialog' : undefined"
        :aria-modal="drawerOpen ? true : undefined"
        :aria-label="copy('sectionNavigation')"
      >
        <div class="preview-drawer-heading">
          <span class="preview-brand"><img class="preview-brand-logo" :src="socialOneLogoDark" width="750" height="157" alt="SocialOne"></span>
          <button class="preview-icon-button" type="button" :aria-label="copy('closeMenu')" @click="closeDrawer()"><X aria-hidden="true" /></button>
        </div>
        <nav class="preview-drawer-sections" :aria-label="copy('mainNavigation')">
          <LocaleLink
            v-for="item in sections"
            :key="item.id"
            :to="sectionUrl(item)"
            :aria-current="item.id === section ? 'page' : undefined"
            @click="onDrawerPick"
          >
            {{ sectionLabel(item.id, item.label) }}
          </LocaleLink>
        </nav>
        <LocaleLink class="preview-drawer-notifications" :to="shellUrl('/preview/customer/notifications')" @click="onDrawerPick">
          <Bell aria-hidden="true" /> {{ copy('notices') }}
        </LocaleLink>
        <div class="preview-drawer-utility">
          <LocaleLink v-for="item in quickLinks" :key="item.to" :to="shellUrl(item.to)" @click="onDrawerPick">
            <component :is="item.icon" aria-hidden="true" /> {{ quickLabel(item.name) }}
          </LocaleLink>
        </div>
        <div class="preview-side-heading"><strong>{{ sectionLabel(section, currentSection?.label || copy('preview')) }}</strong></div>
        <nav class="preview-page-list" :aria-label="copy('pageNavigation')">
          <LocaleLink
            v-for="item in currentSection?.pages || []"
            :key="item.id"
            :to="pageUrl(item)"
            :class="{ active: item.id === page }"
            :aria-current="item.id === page ? 'page' : undefined"
            @click="onDrawerPick"
          >
            <span>{{ labelFor(item) }}</span>
            <ChevronRight v-if="item.id === page" class="preview-current-mark" aria-hidden="true" />
          </LocaleLink>
        </nav>
      </aside>

      <main class="preview-main" :inert="drawerOpen">
        <nav v-if="section !== 'home' && !unifiedAccount" class="preview-breadcrumb" :aria-label="copy('breadcrumbs')">
          <LocaleLink :to="shellUrl('/preview')">{{ copy('home') }}</LocaleLink>
          <ChevronRight aria-hidden="true" />
          <span>{{ sectionLabel(section, currentSection?.label || copy('preview')) }}</span>
          <ChevronRight aria-hidden="true" />
          <strong>{{ currentPage ? labelFor(currentPage) : copy('overview') }}</strong>
        </nav>

        <div id="preview-content" ref="content" class="preview-content" tabindex="-1"><slot /></div>

        <nav v-if="!unifiedAccount" class="preview-footer-nav" :aria-label="`${copy('previous')} / ${copy('next')}`">
          <LocaleLink v-if="prevPage" :to="pageUrl(prevPage)" class="preview-footer-link">
            <span class="preview-footer-arrow"><ChevronLeft aria-hidden="true" /></span>
            <span class="preview-footer-label"><small>{{ copy('previous') }}</small><b>{{ labelFor(prevPage) }}</b></span>
          </LocaleLink>
          <span v-else></span>
          <LocaleLink v-if="nextPage" :to="pageUrl(nextPage)" class="preview-footer-link preview-footer-link--next">
            <span class="preview-footer-label"><small>{{ copy('next') }}</small><b>{{ labelFor(nextPage) }}</b></span>
            <span class="preview-footer-arrow"><ChevronRight aria-hidden="true" /></span>
          </LocaleLink>
          <LocaleLink v-else :to="shellUrl('/')" class="preview-footer-link preview-footer-link--next">
            <span class="preview-footer-label"><small>{{ copy('backHome') }}</small><b>{{ copy('store') }}</b></span>
            <span class="preview-footer-arrow"><ExternalLink aria-hidden="true" /></span>
          </LocaleLink>
        </nav>
      </main>
    </div>

    <footer class="preview-bottomline" :inert="drawerOpen">
      <div class="preview-bottomline-inner">
        <div class="preview-footer-brand">
          <LocaleLink class="preview-brand" :to="shellUrl('/preview')">
            <img class="preview-brand-logo" :src="socialOneLogoDark" width="750" height="157" alt="SocialOne">
          </LocaleLink>
          <small>© SocialOne</small>
        </div>
        <nav :aria-label="copy('store')">
          <LocaleLink v-for="item in footerSections" :key="item.id" :to="sectionUrl(item)">{{ sectionLabel(item.id, item.label) }}</LocaleLink>
        </nav>
        <nav :aria-label="copy('help')">
          <LocaleLink v-for="item in footerHelp" :key="item.to" :to="shellUrl(item.to)">{{ copy(item.label) }}</LocaleLink>
          <LocaleLink :to="shellUrl('/preview/stories/promotions')">{{ copy('promotions') }}</LocaleLink>
          <LocaleLink :to="shellUrl('/preview/stories/news')">{{ t('common.news') }}</LocaleLink>
          <LocaleLink :to="shellUrl('/preview/stories/events')">{{ t('common.events') }}</LocaleLink>
        </nav>
      </div>
    </footer>

    <nav class="preview-mobile-nav" :aria-label="copy('quickNavigation')" :inert="drawerOpen">
      <LocaleLink :to="shellUrl('/preview')" :aria-current="section === 'home' ? 'page' : undefined"><Home aria-hidden="true" /><span>{{ copy('home') }}</span></LocaleLink>
      <LocaleLink :to="shellUrl('/preview/games/catalog')" :aria-current="section === 'games' ? 'page' : undefined"><Gamepad2 aria-hidden="true" /><span>{{ copy('games') }}</span></LocaleLink>
      <template v-if="portalDock">
        <LocaleLink :to="shellUrl('/preview/customer/profile')" :aria-current="section === 'customer' ? 'page' : undefined"><UserRound aria-hidden="true" /><span>{{ copy('account') }}</span></LocaleLink>
        <LocaleLink :to="shellUrl('/preview/admin/overview')" :aria-current="section === 'admin' ? 'page' : undefined"><LayoutDashboard aria-hidden="true" /><span>{{ copy('admin') }}</span></LocaleLink>
        <button type="button" :aria-expanded="drawerOpen" aria-controls="preview-route-drawer" @click="openDrawer"><Menu aria-hidden="true" /><span>{{ copy('menu') }}</span></button>
      </template>
      <template v-else>
        <LocaleLink v-if="mobileMarket" :to="sectionUrl(mobileMarket.item)" :aria-current="section === mobileMarket.item.id ? 'page' : undefined">
          <component :is="mobileMarket.icon" aria-hidden="true" /><span>{{ sectionLabel(mobileMarket.item.id, mobileMarket.item.label) }}</span>
        </LocaleLink>
        <LocaleLink :to="shellUrl('/preview/stories/promotions')" :aria-current="section === 'stories' && page === 'promotions' ? 'page' : undefined"><Tag aria-hidden="true" /><span>{{ copy('promotions') }}</span></LocaleLink>
        <LocaleLink :to="shellUrl('/preview/help/support')" :aria-current="section === 'help' ? 'page' : undefined"><Headphones aria-hidden="true" /><span>{{ copy('help') }}</span></LocaleLink>
      </template>
    </nav>
  </div>
</template>
