<script setup lang="ts">
import { Headset, House, Tag, UserRound } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import SharedHeader from './SharedHeader.vue'
import PwaInstallPrompt from '../PwaInstallPrompt.vue'
import PwaNetworkStatus from '../PwaNetworkStatus.vue'
import PwaUpdateNotice from '../PwaUpdateNotice.vue'
import AuthCredentialsForm from '../auth/AuthCredentialsForm.vue'
import AuthLayout from '../auth/AuthLayout.vue'
import { authCredentialsCopy } from '../auth/auth-credentials-copy'
import { marketNavigation as navigation, isMarketPathActive, marketSettingByHref } from '../navigation/market-navigation'
import CustomerNavigation from '../../features/customer/components/CustomerNavigation.vue'
import { localizedPath, storedLocale, stripLocale, supportedLocale } from '../../i18n'
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApplicationOutlet } from '../../services/application-outlet'

import { Toaster } from '../ui/sonner/index'
const PublicCatalog = defineAsyncComponent(() => import('../../features/catalog/pages/PublicCatalog.vue'))
const LocalFrontendNotice = defineAsyncComponent(() => import('../LocalFrontendNotice.vue'))
const localFrontend = import.meta.env.VITE_LOCAL_FRONTEND === '1'
import { api, observeUnauthorized, type Identity, type User } from '../../adapters/http/api'
import { useSession } from '../../stores/session'
import SearchBreadcrumbs from '../SearchBreadcrumbs.vue'
import { loadWebsiteSettings, websiteSettings } from '../../services/website'

const ApplicationOutlet = useApplicationOutlet()
const props = defineProps<{ initialIdentity?: Promise<Identity>; initialLocale?: string; initialLocaleImplicit?: boolean }>()
const session = useSession()
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const visibleNavigation = computed(() => navigation.filter(({ href }) => websiteSettings.value.markets[marketSettingByHref[href]]))
const contactLinks = computed(() => [
  ['WhatsApp', websiteSettings.value.contact.whatsapp_url], ['LINE', websiteSettings.value.contact.line_url],
  ['Facebook', websiteSettings.value.contact.facebook_url], ['Instagram', websiteSettings.value.contact.instagram_url],
  ['YouTube', websiteSettings.value.contact.youtube_url],
].filter((item): item is [string, string] => !!item[1]))
const publicNotice = computed(() => {
  const setting = websiteSettings.value.maintenance.enabled ? websiteSettings.value.maintenance : websiteSettings.value.announcement
  const message = 'message' in setting ? setting.message : setting.text
  if (!setting.enabled || !message) return ''
  const now = Date.now()
  if ('starts_at' in setting && setting.starts_at && Date.parse(setting.starts_at) > now) return ''
  if ('ends_at' in setting && setting.ends_at && Date.parse(setting.ends_at) < now) return ''
  return message
})
const localizedControls = new WeakSet<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>()
function validationControl(event: Event) {
  const input = event.target
  if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement) return input
}
function translateValidation(event: Event) {
  const input = validationControl(event)
  if (!input || (input.validity.customError && !localizedControls.has(input))) return
  const validity = input.validity
  const message = validity.valueMissing ? t('validation.required')
    : validity.typeMismatch && input instanceof HTMLInputElement && input.type === 'email' ? t('validation.email')
    : validity.tooShort && 'minLength' in input ? t('validation.minimumLength', { count: input.minLength })
    : t('validation.invalid')
  localizedControls.add(input)
  input.setCustomValidity(message)
}
function clearValidation(event: Event) {
  const input = validationControl(event)
  if (input && localizedControls.delete(input)) input.setCustomValidity('')
}
const currentPath = computed(() => stripLocale(route.path))
const previewMode = computed(() => route.meta.preview === true)
// Reserve the final market spacing before the session and the lazy route resolve.
const marketClosed = computed(() => navigation.some(({ href }) =>
  isMarketPathActive(currentPath.value, href) && !websiteSettings.value.markets[marketSettingByHref[href]]))
const maintenancePage = computed(() => websiteSettings.value.maintenance.enabled &&
  (currentPath.value === '/' || /^\/(games|shop|services|offers|game-accounts|cart|checkout)(?:\/|$)/.test(currentPath.value)))
const marketPage = computed(() => ['/games', '/services', '/game-accounts', '/offers/gear', '/offers/membership'].includes(currentPath.value))
const authPage = computed(() => ['/login', '/register'].includes(currentPath.value))
const customerPage = computed(() => (route.meta.customer === true || currentPath.value === '/notifications') &&
  session.account?.role === 'customer')
const unifiedAccount = computed(() => route.meta.unifiedAccount === true && customerPage.value)
const quickLinksVisible = ref(currentPath.value !== '/')
function syncQuickLinksVisibility() {
  quickLinksVisible.value = currentPath.value !== '/' || window.scrollY > Math.max(120, window.innerHeight * .55)
}
function updateSeoMetadata() {
  if (typeof document === 'undefined') return
  const settings = websiteSettings.value
  if (settings.seo.title) document.title = settings.seo.title
  if (settings.seo.description) {
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!description) { description = document.createElement('meta'); description.name = 'description'; document.head.append(description) }
    description.content = settings.seo.description
  }
  const hostname = window.location.hostname.toLowerCase()
  const localHost = hostname === 'localhost' || hostname.endsWith('.localhost') || /^127\./.test(hostname) || hostname === '::1' || hostname === '[::1]'
  const notFoundRoute = route.matched.at(-1)?.path.includes(':pathMatch') ?? false
  const privateRoute = previewMode.value || route.meta.account === true || authPage.value ||
    currentPath.value === '/recovery' || notFoundRoute || Object.keys(route.query).length > 0
  const indexable = settings.seo.robots === 'index' && !localHost && !privateRoute
  let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.append(robots) }
  robots.content = indexable ? 'index,follow' : 'noindex,nofollow,noarchive'

  // canonical_url is the configured public origin; route-specific paths are
  // appended only for indexable public pages. Never emit a local canonical.
  let canonicalUrl: string | undefined
  if (indexable && settings.seo.canonical_url) {
    try {
      const configured = new URL(settings.seo.canonical_url)
      const canonicalHost = configured.hostname.toLowerCase()
      if (configured.protocol === 'https:' && canonicalHost !== 'localhost' && !canonicalHost.endsWith('.localhost') &&
          !/^127\./.test(canonicalHost) && canonicalHost !== '::1' && canonicalHost !== '[::1]') {
        canonicalUrl = new URL('/v4' + route.path, configured.origin).toString()
      }
    } catch { /* Invalid or relative values do not become canonical URLs. */ }
  }
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  let openGraphUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]')
  if (canonicalUrl) {
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
    canonical.href = canonicalUrl
    if (!openGraphUrl) { openGraphUrl = document.createElement('meta'); openGraphUrl.setAttribute('property', 'og:url'); document.head.append(openGraphUrl) }
    openGraphUrl.content = canonicalUrl
  } else {
    canonical?.remove()
    openGraphUrl?.remove()
  }
}
watch(() => [route.fullPath, websiteSettings.value], updateSeoMetadata, { immediate: true })
const email = ref('')
const password = ref('')
const name = ref('')
const referral = ref('')
const confirmation = ref('')
const termsAccepted = ref(false)
const registering = ref(currentPath.value === '/register')
const credentialsLabels = computed(() => authCredentialsCopy(locale.value))
const error = ref('')
const busy = ref(false)
watch(() => route.path, async (_path, previousPath) => {
  registering.value = currentPath.value === '/register'
  if (session.checked && (authPage.value || ['/login', '/register'].includes(stripLocale(previousPath)))) error.value = ''
  password.value = ''
  confirmation.value = ''
  termsAccepted.value = false
  await nextTick()
  syncQuickLinksVisibility()
  document.querySelector<HTMLElement>('#main-content')?.focus()
})
const privatePage = computed(() => route.meta.account === true && !session.account)
const credentialsPanel = computed(() => (authPage.value || privatePage.value) && !session.account)
const authSurface = computed(() => credentialsPanel.value || currentPath.value === '/recovery')
const credentialsSwitch = computed(() => authPage.value
  ? { path: registering.value ? '/login' : '/register', query: route.query, hash: route.hash }
  : undefined)
const quickLinks = computed(() => {
  const markets = visibleNavigation.value
  const market = markets.find(item => isMarketPathActive(currentPath.value, item.href))
  const games = markets.find(item => item.href === '/games')
  const accounts = markets.find(item => item.href === '/game-accounts')
  if (currentPath.value.startsWith('/admin') || authPage.value || authSurface.value) return []
  return [
    { href: '/', label: 'home', icon: House },
    games,
    market && market.href !== '/games' ? market : accounts,
    customerPage.value
      ? { href: '/account', label: 'account', icon: UserRound }
      : { href: '/promotions', label: 'promotions', icon: Tag },
    { href: '/help', label: 'help', icon: Headset },
  ].filter((item): item is NonNullable<typeof item> => !!item)
})

async function initialize(identity?: Promise<Identity>) {
  error.value = ''
  try {
    await session.refresh(identity)
  } catch (failure) {
    error.value = authSurface.value ? t('common.loadError') : (failure as Error).message
  }
}
let unreadTimer: number | undefined
let stopSessionRecovery: (() => void) | undefined
const sessionChecks = new WeakMap<User, Promise<void>>()
function updateUnread() {
  if (!previewMode.value && !document.hidden) void session.refreshUnreadNotifications().catch(() => undefined)
}
watch(() => session.account?.id, () => {
  session.unreadNotifications = 0
  updateUnread()
})
onMounted(() => {
  if ('standalone' in navigator && (navigator as Navigator & { standalone?: boolean }).standalone) {
    document.documentElement.classList.add('pwa-standalone')
  }
  syncQuickLinksVisibility()
  window.addEventListener('scroll', syncQuickLinksVisibility, { passive: true })
  window.addEventListener('resize', syncQuickLinksVisibility, { passive: true })
  stopSessionRecovery = observeUnauthorized(() => {
    const account = session.account
    if (!account) return
    return () => {
      const pending = sessionChecks.get(account)
      if (pending) return pending
      const check = session.confirmExpiry(account).finally(() => sessionChecks.delete(account))
      sessionChecks.set(account, check)
      return check
    }
  })
  // Only Chromium exposes the virtual keyboard resize policy. WebKit rejects that viewport token.
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (viewport && 'virtualKeyboard' in navigator && !viewport.content.includes('interactive-widget')) {
    viewport.content += ', interactive-widget=resizes-content'
  }
  if (!previewMode.value) void initialize(props.initialIdentity)
  const pathLocale = route.path.split('/')[1]
  // Restore an explicitly selected guest locale immediately after hydration.
  // This must not depend on the optional website-settings request succeeding.
  // app-factory has already resolved the saved/configured locale for this mount.
  if (props.initialLocaleImplicit || !supportedLocale(pathLocale)) {
    const path = localizedPath(route.path, storedLocale() || props.initialLocale || 'th')
    if (path !== route.path) void router.replace({ path, query: route.query, hash: route.hash })
  }
  if (!previewMode.value) updateLiveWebsite()
  unreadTimer = window.setInterval(updateUnread, 30_000)
  document.addEventListener('visibilitychange', updateUnread)
})
function updateLiveWebsite() {
  void loadWebsiteSettings().then(settings => {
    if (settings.brand.favicon_url) {
      let icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
      if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.append(icon) }
      icon.href = settings.brand.favicon_url
    }
  }).catch(() => undefined)
}
watch(previewMode, preview => {
  if (preview) return
  void initialize()
  updateLiveWebsite()
})
onUnmounted(() => {
  stopSessionRecovery?.()
  window.removeEventListener('scroll', syncQuickLinksVisibility)
  window.removeEventListener('resize', syncQuickLinksVisibility)
  window.clearInterval(unreadTimer)
  document.removeEventListener('visibilitychange', updateUnread)
})

async function authenticate() {
  if (busy.value || !session.checked) return
  busy.value = true
  error.value = ''
  const isRegistration = registering.value
  try {
    if (isRegistration) {
      if (password.value !== confirmation.value) {
        error.value = t('validation.passwordMismatch')
        return
      }
      if (!termsAccepted.value) {
        error.value = credentialsLabels.value.needAck
        return
      }
      await session.register(name.value, email.value, password.value, referral.value)
    } else {
      await session.login(email.value, password.value)
    }
    password.value = ''
    confirmation.value = ''
    termsAccepted.value = false
    registering.value = false
    if (authPage.value) {
      const game = route.query.game
      const packageHash = route.hash
      let language = locale.value
      if (!storedLocale()) {
        try {
          const preference = await api<{ locale: string; configured: boolean }>('market/account/locale')
          if (preference.configured) language = supportedLocale(preference.locale) ?? language
        } catch { /* Authentication succeeded and the current language remains usable. */ }
      }
      const returnTarget = safeAccountReturnTarget(route.query.next, session.account?.role, language)
      if (returnTarget) {
        await router.replace(returnTarget)
      } else if (session.account?.role === 'customer' && typeof game === 'string' && /^[1-9]\d{0,14}$/.test(game)) {
        let hash = ''
        if (packageHash.startsWith('#package-')) {
          const id = /^#package-([1-9]\d{0,9})$/.exec(packageHash)?.[1]
          // Zero is not a package ID. It keeps the form unselected for an invalid link.
          hash = id && Number(id) <= 2 ** 31 - 1 ? packageHash : '#package-0'
        }
        await router.replace({ path: localizedPath('/games', language), query: { game }, hash })
      } else {
        await router.replace(localizedPath(session.account?.role === 'admin' ? '/admin' : '/account', language))
      }
    }
  } catch (failure) {
    const status = (failure as { status?: number } | undefined)?.status
    if (status === 429) error.value = t('errors.rateLimited')
    else if (status && status >= 400 && status < 500) {
      error.value = isRegistration ? credentialsLabels.value.registerError : credentialsLabels.value.credentialError
    } else error.value = t('common.loadError')
  } finally {
    busy.value = false
  }
}

function safeAccountReturnTarget(candidate: unknown, role: string | undefined, fallbackLocale: string): string | undefined {
  if (candidate === 'support') candidate = localizedPath('/support', fallbackLocale)
  if (typeof candidate !== 'string' || candidate.length > 2048 || !candidate.startsWith('/') ||
      candidate.startsWith('//') || candidate.includes('\\') ||
      /[\u0000-\u001f\u007f]/.test(candidate) || /%(?:2f|5c)/i.test(candidate)) return

  let targetUrl: URL
  try { targetUrl = new URL(candidate, window.location.origin) } catch { return }
  if (targetUrl.origin !== window.location.origin) return

  let targetPath = targetUrl.pathname
  if (targetPath.startsWith('/v4/')) targetPath = targetPath.slice(3)
  if (targetPath === '/v4' || targetPath === '/v4/') return
  const targetLocale = supportedLocale(targetPath.split('/')[1])
  if (!targetLocale) targetPath = localizedPath(targetPath, fallbackLocale)

  let resolved: ReturnType<typeof router.resolve>
  try { resolved = router.resolve(targetPath + targetUrl.search) } catch { return }
  if (!resolved.meta.account) return

  const customerOnly = resolved.meta.customer === true || stripLocale(resolved.path) === '/notifications'
  if (role === 'customer' && !customerOnly) return
  if (role === 'admin' && customerOnly) return
  if (role !== 'customer' && role !== 'admin') return
  if (candidate.includes('#')) {
    if (resolved.meta.unifiedAccount === true &&
        ['#personal', '#security', '#settings', '#password', '#devices', '#notifications', '#privacy'].includes(targetUrl.hash)) {
      return resolved.fullPath + targetUrl.hash
    }
    return
  }
  return resolved.fullPath
}

async function logout() {
  error.value = ''
  try {
    await session.logout()
    await router.replace(localizedPath('/', locale.value))
  } catch (failure) {
    error.value = (failure as Error).message
  }
}

function revealFocusedCard(event: FocusEvent) {
  const card = event.target
  if (!(card instanceof HTMLElement) || !card.matches('.visual-card:focus-visible')) return
  // Some browsers leave the focused card below the fixed navigation after Tab.
  const rect = card.getBoundingClientRect()
  const bar = document.querySelector('.market-quick-links')
  const bottom = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : window.innerHeight
  if (rect.bottom > bottom || rect.top < 0) card.scrollIntoView({ block: 'center', behavior: 'instant' })
}

function switchAuth() {
  registering.value = !registering.value
  error.value = ''
  password.value = ''
  confirmation.value = ''
  termsAccepted.value = false
}
</script>

<template>
  <a class="skip-link" href="#main-content" tabindex="0">{{ $t('ui.skipContent') }}</a>
  <div v-if="previewMode" id="main-content" tabindex="-1"><slot><component :is="ApplicationOutlet" /></slot></div>
  <template v-else>
  <SharedHeader @logout="logout" />
  <PwaNetworkStatus />
  <PwaInstallPrompt v-show="!authSurface" />
  <PwaUpdateNotice />
  <p v-if="publicNotice && !authSurface" class="site-announcement" role="status">{{ publicNotice }}</p>
  <main id="main-content" tabindex="-1" :data-local-session-ready="localFrontend ? (session.checked ? 'true' : 'false') : undefined" :data-local-session-role="localFrontend ? (session.account?.role ?? 'guest') : undefined" @focusin="revealFocusedCard" @invalid.capture="translateValidation" @input.capture="clearValidation" @change.capture="clearValidation" class="workspace" :class="{ 'storefront-workspace': currentPath === '/', 'market-workspace': marketPage, 'admin-workspace': currentPath.startsWith('/admin'), 'commerce-workspace': ['/shop','/games','/wallet'].includes(currentPath), 'customer-workspace': customerPage, 'auth-workspace': authSurface }"><p v-if="locale !== 'th' && !authSurface && !unifiedAccount" class="translation-notice">{{ t('common.preview') }} · {{ t('common.translationPending') }}</p>
    <SearchBreadcrumbs v-if="!customerPage && !authSurface" />
    <p v-if="error && session.account" role="alert">{{ error }}</p>
    <AuthLayout
      v-if="credentialsPanel"
      :title="registering ? t('ui.register') : t('common.login')"
      :subtitle="registering ? credentialsLabels.registerIntro : credentialsLabels.loginIntro"
    >
      <AuthCredentialsForm
        v-model:email="email"
        v-model:password="password"
        v-model:confirmation="confirmation"
        v-model:name="name"
        v-model:referral="referral"
        v-model:terms="termsAccepted"
        :registering="registering"
        :busy="busy"
        :checked="session.checked"
        :expired="session.expired || route.query.expired === '1'"
        :password-updated="route.query.updated === '1'"
        :error="error"
        :switch-to="credentialsSwitch"
        @submit="authenticate"
        @switch-auth="switchAuth"
        @retry="initialize()"
      />
    </AuthLayout>
    <section v-else-if="maintenancePage || marketClosed" class="surface" role="status">
      <h1>{{ websiteSettings.brand.name }}</h1>
      <p>{{ maintenancePage ? websiteSettings.maintenance.message || $t('storefront.catalogUnavailable') : $t('storefront.catalogUnavailable') }}</p>
      <LocaleLink to="/help">{{ $t('common.help') }}</LocaleLink>
    </section>
    <PublicCatalog v-else-if="session.checked && !session.account && currentPath === '/games'" domain="games" />
    <slot v-else-if="!session.checked && !error && currentPath === '/'"><component :is="ApplicationOutlet" key="public-home" /></slot>
    <p v-else-if="!session.checked && !error" role="status">{{ $t('ui.checkingSession') }}</p>
    <slot v-else-if="unifiedAccount"><component :is="ApplicationOutlet" key="my-account" /></slot>
    <div v-else-if="customerPage" class="customer-layout">
      <CustomerNavigation />
      <div class="customer-main"><slot><component :is="ApplicationOutlet" :key="stripLocale($route.path)" /></slot></div>
    </div>
    <p v-else-if="route.meta.customer === true" class="surface" role="alert">{{ $t('customer.accountOnly') }}</p>
    <slot v-else><component :is="ApplicationOutlet" :key="stripLocale($route.path)" /></slot>
  </main>
  <footer class="brand-footer"><div class="footer-brand"><strong>{{ websiteSettings.brand.name }}</strong><p>{{ websiteSettings.footer.text || $t('app.006') }}</p><small>{{ $t('app.paymentUnavailable') }}</small><span v-if="websiteSettings.contact.email">{{ websiteSettings.contact.email }}</span><span v-if="websiteSettings.contact.phone">{{ websiteSettings.contact.phone }}</span><a v-for="[name, href] in contactLinks" :key="name" :href="href" target="_blank" rel="noopener noreferrer">{{ name }}</a></div><div class="footer-markets"><h2>{{ $t('app.009') }}</h2><LocaleLink v-for="item in visibleNavigation" :key="item.href" :to="item.href">{{ t('common.' + item.label) }}</LocaleLink></div><div><h2>{{ $t('app.010') }}</h2><LocaleLink to="/news">{{ $t('common.news') }}</LocaleLink><LocaleLink to="/skins">{{ $t('common.skins') }}</LocaleLink><LocaleLink to="/events">{{ $t('common.events') }}</LocaleLink></div><div><h2>{{ $t('app.011') }}</h2><LocaleLink to="/help">{{ $t('common.help') }}</LocaleLink><LocaleLink to="/account">{{ $t('common.account') }}</LocaleLink><LocaleLink to="/contact">{{ $t('app.012') }}</LocaleLink><LocaleLink to="/about">{{ $t('app.014') }}</LocaleLink><LocaleLink to="/pages">{{ locale === 'th' ? 'ข้อมูลเว็บไซต์' : 'Site pages' }}</LocaleLink><LocaleLink to="/faq">{{ $t('app.015') }}</LocaleLink><LocaleLink to="/knowledge">{{ $t('app.016') }}</LocaleLink></div><div class="footer-meta"><span>© {{ websiteSettings.brand.name }}</span><LocaleLink to="/policies">{{ $t('app.013') }}</LocaleLink><LocaleLink to="/policies/cookies">{{ $t('app.017') }}</LocaleLink></div></footer>
  <LocalFrontendNotice v-if="localFrontend" />
  <nav v-if="quickLinks.length" class="market-quick-links" :aria-label="t('common.menu')"
    :aria-hidden="!quickLinksVisible" :inert="quickLinksVisible ? undefined : true">
    <LocaleLink v-for="item in quickLinks" :key="item.href" :to="item.href">
      <component :is="item.icon" :size="22" aria-hidden="true" />
      <span>{{ t('common.' + item.label) }}</span>
    </LocaleLink>
  </nav>
  <Toaster rich-colors />
  </template>
</template>
