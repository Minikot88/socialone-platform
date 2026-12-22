<script setup lang="ts">
import { Bell, Camera, ChevronRight, CircleHelp, CreditCard, Gift, Heart, KeyRound, Link2, LogOut, ReceiptText, Save, Settings, Shield, ShieldCheck, ShoppingBag, Smartphone, UserRound, Wallet } from 'lucide-vue-next'
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import LocaleLink from '../../components/navigation/LocaleLink.vue'
import { localeCode, locales, localizedPath, rememberLocale, supportedLocale } from '../../i18n'
import { api } from '../../adapters/http/api'
import { changeDisplayTheme, readDisplayTheme, type DisplayTheme } from '../../services/browser-preferences'
import { useSession } from '../../stores/session'
import MyAccountDialog from './MyAccountDialog.vue'
import { myAccountCopy } from './my-account-copy'
import './my-account.css'

type DialogKind = 'password' | 'twoFactor' | 'connections' | 'devices' | 'signOutEverywhere' | 'privacySettings' | 'copyData' | 'closeAccount' | 'logout'
const dialogAnchors: Partial<Record<string, DialogKind>> = { '#password': 'password', '#devices': 'devices', '#two-factor': 'twoFactor', '#connections': 'connections' }
type PreferenceKey = 'game_updates' | 'restock' | 'new_products' | 'price_changes' | 'promotions' | 'game_reminders' | 'support'
type Preferences = Record<PreferenceKey, boolean>
interface Metrics { balance: number; orders: number; spent: number }
interface Benefits { activity_points: number }

const props = withDefaults(defineProps<{ preview?: boolean }>(), { preview: false })
const session = useSession()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const code = computed(() => localeCode(route.params.locale))
const copy = computed(() => myAccountCopy(code.value))
const sample = { name: 'SocialOne Member', email: 'member@example.test', username: 'socialone-member' }
const name = ref(props.preview ? sample.name : session.account?.name ?? '')
const username = ref(sample.username)
const email = ref(sample.email)
const phone = ref('')
const savedName = ref(name.value)
const savedEmail = ref(email.value)
const language = ref(code.value)
const savedLanguage = ref<string>()
const theme = ref<DisplayTheme>('light')
const photo = ref('')
const imageInput = ref<HTMLInputElement>()
const heading = ref<HTMLElement>()
const imageError = ref(false)
const nameError = ref(false)
const emailError = ref(false)
const phoneError = ref(false)
const busy = ref(false)
const loadBusy = ref(false)
const loadIssues = ref<string[]>([])
const feedback = ref<'saved' | 'error' | 'savePartial' | 'sampleLogout'>()
const metrics = ref<Metrics>()
const benefits = ref<Benefits>()
const preferences = ref<Preferences>()
let savedPreferences: Preferences | undefined
const previewAlerts = ref({ orderAlerts: true, walletAlerts: true, newsAlerts: false, promotionAlerts: false, emailAlerts: false, pushAlerts: false })
const previewVisit = ref(0)
const dialog = ref<DialogKind | null>(null)
let trigger: HTMLElement | undefined
let sectionAnchor = ''
const displayName = computed(() => savedName.value || '—')
const displayEmail = computed(() => props.preview ? savedEmail.value : session.account?.email ?? '')
const accountVerification = computed(() => props.preview ? (savedEmail.value === sample.email ? copy.value.verified : copy.value.unverified) : copy.value.verificationUnknown)
const number = computed(() => new Intl.NumberFormat(code.value))
const currency = computed(() => new Intl.NumberFormat(code.value, { style: 'currency', currency: 'THB' }))
const joined = computed(() => props.preview ? new Intl.DateTimeFormat(code.value, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }).format(new Date('2026-04-12T05:00:00Z')) : '')
const isolatedWallet = ref(false)
const quick = [
  { icon: Wallet, key: 'deposit', live: '/deposit', sample: '/deposit' },
  { icon: ShoppingBag, key: 'orderHistory', live: '/history', sample: '/orders' },
  { icon: ReceiptText, key: 'transactions', live: '/payments', sample: '/history' },
  { icon: Heart, key: 'favorites', live: '/wishlist', sample: '/favorites' },
  { icon: Gift, key: 'rewards', live: '/membership', sample: '/coupons' },
  { icon: CircleHelp, key: 'support', live: '/support', sample: '/support' },
] as const
const security = [
  { icon: KeyRound, key: 'password', hint: 'passwordHint' },
  { icon: ShieldCheck, key: 'twoFactor', hint: 'twoFactorHint' },
  { icon: Link2, key: 'connections', hint: 'connectionsHint' },
  { icon: Smartphone, key: 'devices', hint: 'devicesHint' },
  { icon: LogOut, key: 'signOutEverywhere' },
] as const
const displayModes = ['light', 'dark', 'system'] as const
const previewOptions = ['orderAlerts', 'walletAlerts', 'newsAlerts', 'promotionAlerts', 'emailAlerts', 'pushAlerts'] as const
const optionalPreferences = ['restock', 'new_products', 'price_changes', 'game_reminders', 'support'] as const
const stats = computed(() => [
  { icon: Wallet, label: copy.value.testCredit, value: props.preview ? currency.value.format(500) : isolatedWallet.value && metrics.value ? currency.value.format(metrics.value.balance) : '—' },
  { icon: ShoppingBag, label: copy.value.orders, value: props.preview ? number.value.format(24) : metrics.value ? number.value.format(metrics.value.orders) : '—' },
  { icon: Gift, label: copy.value.points, value: props.preview ? number.value.format(150) : benefits.value ? number.value.format(benefits.value.activity_points) : '—' },
  { icon: CreditCard, label: copy.value.spent, value: props.preview ? currency.value.format(1840) : isolatedWallet.value && metrics.value ? currency.value.format(metrics.value.spent) : '—' },
])

async function load() {
  if (props.preview || loadBusy.value || !session.account) return
  const owner = session.account.id
  loadBusy.value = true
  const responses = await Promise.allSettled([
    metrics.value ? Promise.resolve({ metrics: metrics.value }) : api<{ metrics: Metrics }>('customer/dashboard'),
    benefits.value ? Promise.resolve(benefits.value) : api<Benefits>('market/account/benefits'),
    preferences.value ? Promise.resolve(undefined) : api<Preferences>('market/preferences'),
    savedLanguage.value ? Promise.resolve(undefined) : api<{ locale: string; configured: boolean }>('market/account/locale'),
  ])
  loadBusy.value = false
  if (session.account?.id !== owner) return
  const [summary, membership, notices, accountLocale] = responses
  if (summary.status === 'fulfilled') metrics.value = summary.value.metrics
  if (membership.status === 'fulfilled') benefits.value = membership.value
  if (notices.status === 'fulfilled' && notices.value) {
    savedPreferences = notices.value
    preferences.value = { ...notices.value }
  }
  if (accountLocale.status === 'fulfilled' && accountLocale.value) {
    const loadedLocale = accountLocale.value.configured ? supportedLocale(accountLocale.value.locale) : undefined
    savedLanguage.value = loadedLocale ?? code.value
    language.value = loadedLocale ?? code.value
  }
  loadIssues.value = responses.map(item => item.status).filter(status => status === 'rejected')
}

function updateTheme(mode: DisplayTheme) {
  theme.value = mode
  changeDisplayTheme(mode, props.preview)
}

function syncTheme(event: Event) {
  const { mode, preview } = (event as CustomEvent<{ mode: DisplayTheme; preview: boolean }>).detail
  if (preview === props.preview) theme.value = mode
}

async function selectLanguage(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  language.value = localeCode(value)
  if (props.preview) await router.replace({ path: localizedPath(route.path, value), query: route.query, hash: route.hash })
}

let pendingImage: FileReader | undefined
function clearPhoto() {
  pendingImage?.abort()
  pendingImage = undefined
  photo.value = ''
}

function setPhoto(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  imageError.value = !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024
  if (imageError.value) return
  pendingImage?.abort()
  const reader = new FileReader()
  pendingImage = reader
  reader.onload = () => {
    if (pendingImage === reader && typeof reader.result === 'string') photo.value = reader.result
  }
  reader.onerror = () => { if (pendingImage === reader) imageError.value = true }
  reader.onloadend = () => { if (pendingImage === reader) pendingImage = undefined }
  reader.readAsDataURL(file)
}

async function save() {
  if (busy.value) return
  const trimmedName = name.value.trim()
  const trimmedEmail = email.value.trim()
  nameError.value = trimmedName.length < 2 || trimmedName.length > 80
  emailError.value = props.preview && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  phoneError.value = props.preview && !!phone.value.trim() && !/^\+?[0-9 ()-]{7,22}$/.test(phone.value.trim())
  feedback.value = undefined
  if (nameError.value || emailError.value || phoneError.value) {
    await nextTick()
    document.querySelector<HTMLElement>('.my-account [aria-invalid="true"]')?.focus()
    return
  }
  busy.value = true
  try {
    if (props.preview) {
      await new Promise(resolve => window.setTimeout(resolve, 180))
      savedName.value = trimmedName
      savedEmail.value = trimmedEmail
      feedback.value = 'saved'
      return
    }
    const account = session.account
    if (!account) return
    const changedLocale = !!savedLanguage.value && savedLanguage.value !== language.value
    const changes: Partial<Preferences> = {}
    const draft = preferences.value
    if (draft && savedPreferences) {
      for (const key of ['game_updates', 'promotions', ...optionalPreferences] as const) {
        if (draft[key] !== savedPreferences[key]) changes[key] = draft[key]
      }
    }
    const csrf = account.csrf
    const jobs: Promise<unknown>[] = []
    if (savedName.value !== trimmedName) jobs.push(api('profile', { body: { name: trimmedName }, csrf }).then(() => {
      savedName.value = trimmedName
      return session.refresh()
    }))
    if (Object.keys(changes).length) jobs.push(api<Preferences>('market/preferences', { body: changes, csrf }).then(result => {
      savedPreferences = result
      preferences.value = { ...result }
    }))
    if (changedLocale) jobs.push(api('market/account/locale', { body: { locale: language.value }, csrf }).then(async () => {
      savedLanguage.value = language.value
      rememberLocale(language.value)
      await router.replace({ path: localizedPath('/account', language.value), query: route.query, hash: route.hash })
    }))
    const results = await Promise.allSettled(jobs)
    const failures = results.filter(item => item.status === 'rejected').length
    feedback.value = !failures ? 'saved' : failures < results.length ? 'savePartial' : 'error'
  } finally {
    busy.value = false
  }
}

function openDialog(kind: DialogKind, event: MouseEvent) {
  trigger = event.currentTarget as HTMLElement
  sectionAnchor = ''
  dialog.value = kind
}

function focusManagementSection() {
  if (typeof document === 'undefined') return
  if (props.preview ? route.params.section !== 'customer' : route.meta.unifiedAccount !== true) return
  const previewSection = { security: '#security', preferences: '#settings', privacy: '#privacy' }
  const legacyPage = String(route.params.page) as keyof typeof previewSection
  const hash = route.hash || (props.preview ? previewSection[legacyPage] : '') || ''
  dialog.value = dialogAnchors[hash] ?? null
  sectionAnchor = hash
  if (!hash || dialog.value) return
  void nextTick(() => {
    if (['#personal', '#security', '#settings', '#privacy', '#notifications', '#photo'].includes(hash)) {
      const section = document.getElementById(hash.slice(1))
      section?.focus({ preventScroll: true })
      section?.scrollIntoView?.({ block: 'start' })
    }
  })
}

function closeDialog() {
  dialog.value = null
  const anchor = sectionAnchor
  sectionAnchor = ''
  if (dialogAnchors[anchor]) {
    void router.replace({ path: route.path, query: route.query, hash: '#security' })
  }
  void nextTick(() => {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    else if (!anchor) heading.value?.focus({ preventScroll: true })
    trigger = undefined
  })
}

function completePreviewLogout() {
  if (!props.preview) return
  clearPhoto()
  name.value = savedName.value = sample.name
  email.value = savedEmail.value = sample.email
  username.value = sample.username
  phone.value = ''
  previewAlerts.value = { orderAlerts: true, walletAlerts: true, newsAlerts: false, promotionAlerts: false, emailAlerts: false, pushAlerts: false }
  feedback.value = undefined
  imageError.value = nameError.value = emailError.value = phoneError.value = false
  previewVisit.value += 1
  void router.push({ path: localizedPath('/preview/customer/entry', code.value), query: { signedOut: '1' } })
}

watch([() => route.hash, () => route.params.page], focusManagementSection)
watch(code, value => { if (props.preview) language.value = value })
onMounted(() => {
  isolatedWallet.value = location.hostname === '127.0.0.1' &&
    (location.port === '18015' || import.meta.env.VITE_LOCAL_FRONTEND === '1') &&
    document.documentElement.dataset.fixtures === 'true'
  theme.value = readDisplayTheme(props.preview) ?? (document.documentElement.dataset.theme === 'dark' && !props.preview ? 'dark' : 'light')
  window.addEventListener('socialone:display-theme', syncTheme)
  void load()
})
onActivated(focusManagementSection)
onDeactivated(() => { dialog.value = null })
onMounted(focusManagementSection)
onBeforeUnmount(() => {
  window.removeEventListener('socialone:display-theme', syncTheme)
  clearPhoto()
})
</script>

<template>
  <div class="my-account" :class="{ 'my-account--preview': preview }">
    <div class="my-account__heading">
      <h1 ref="heading" tabindex="-1">{{ copy.title }}</h1>
      <span v-if="preview">{{ copy.preview }}</span>
    </div>
    <section class="my-account__hero" :aria-label="copy.personal">
      <div class="my-account__profile">
        <div class="my-account__avatar">
          <img v-if="photo" :src="photo" :alt="copy.avatar" @error="clearPhoto(); imageError = true">
          <UserRound v-else aria-hidden="true" />
        </div>
        <div class="my-account__identity">
          <strong>{{ displayName }}</strong>
          <p><bdi dir="ltr">{{ displayEmail }}</bdi></p>
          <div class="my-account__meta">
            <span>{{ preview ? copy.sampleMember : session.account?.membership }}</span>
            <span><ShieldCheck aria-hidden="true" />{{ accountVerification }}</span>
            <span>{{ copy.memberSince }} {{ joined || '—' }}</span>
          </div>
        </div>
        <button v-if="preview" id="photo" type="button" class="my-account__avatar-action" :aria-label="copy.changeAvatar" :title="copy.changeAvatar" @click="imageInput?.click()"><Camera aria-hidden="true" /></button>
        <LocaleLink v-else class="my-account__avatar-action" to="/preview/customer/profile#photo" :aria-label="copy.changeAvatar + ' · ' + copy.preview" :title="copy.changeAvatar + ' · ' + copy.preview"><Camera aria-hidden="true" /></LocaleLink>
      </div>
      <input v-if="preview" ref="imageInput" type="file" accept="image/png,image/jpeg,image/webp" hidden @change="setPhoto">
      <div class="my-account__stats">
        <div v-for="stat in stats" :key="stat.label" class="my-account__stat">
          <component :is="stat.icon" aria-hidden="true" />
          <strong>{{ stat.value }}</strong><span>{{ stat.label }}</span>
        </div>
      </div>
    </section>
    <p v-if="imageError" class="my-account__error" role="alert">{{ copy.invalidImage }}</p>

    <nav class="my-account__quick" :aria-label="copy.title">
      <LocaleLink v-for="item in quick" :key="item.key" :to="preview ? '/preview/customer' + item.sample : item.live" class="my-account__quick-link">
        <component :is="item.icon" aria-hidden="true" /><span>{{ copy[item.key] }}</span>
      </LocaleLink>
    </nav>

    <p v-if="loadBusy" class="my-account__status" role="status">{{ t('customer.loading') }}</p>
    <div v-else-if="loadIssues.length" class="my-account__error" role="alert">
      {{ copy.error }} <button type="button" class="my-account__button" @click="load">{{ copy.retry }}</button>
    </div>

    <form novalidate @submit.prevent="save">
      <div class="my-account__columns">
        <div class="my-account__column">
          <section id="personal" class="my-account__card" aria-labelledby="account-personal-title" tabindex="-1">
            <h2 id="account-personal-title" class="my-account__card-heading"><UserRound aria-hidden="true" />{{ copy.personal }}</h2>
            <div class="my-account__fields">
              <div class="my-account__field">
                <label for="account-name">{{ copy.displayName }}</label>
                <input id="account-name" v-model="name" maxlength="80" minlength="2" autocomplete="name" required :disabled="busy" :aria-invalid="nameError || undefined" :aria-describedby="nameError ? 'account-name-error' : undefined" @input="nameError = false">
                <small v-if="nameError" id="account-name-error" class="my-account__error">{{ copy.nameInvalid }}</small>
              </div>
              <div v-if="preview" class="my-account__field">
                <label for="account-username">{{ copy.username }}</label>
                <input id="account-username" v-model="username" maxlength="32" autocomplete="off" :disabled="busy">
              </div>
              <div class="my-account__field">
                <label for="account-email">{{ copy.email }} <small class="my-account__hint">{{ accountVerification }}</small></label>
                <input v-if="preview" id="account-email" v-model="email" type="email" dir="ltr" autocomplete="off" required maxlength="254" :disabled="busy" :aria-invalid="emailError || undefined" :aria-describedby="emailError ? 'account-email-error' : undefined" @input="emailError = false">
                <input v-else id="account-email" :value="displayEmail" type="email" dir="ltr" readonly>
                <small v-if="emailError" id="account-email-error" class="my-account__error">{{ t('validation.email') }}</small>
              </div>
              <div v-if="preview" class="my-account__field">
                <label for="account-phone">{{ copy.phone }} <small class="my-account__hint">{{ copy.unverified }}</small></label>
                <input id="account-phone" v-model="phone" type="tel" dir="ltr" autocomplete="off" maxlength="22" :disabled="busy" :aria-invalid="phoneError || undefined" :aria-describedby="phoneError ? 'account-phone-error' : undefined" @input="phoneError = false">
                <small v-if="phoneError" id="account-phone-error" class="my-account__error">{{ copy.phoneInvalid }}</small>
              </div>
              <div v-if="preview && photo" class="my-account__field">
                <div class="my-account__action-bar"><button type="button" class="my-account__button" @click="clearPhoto">{{ copy.removeImage }}</button></div>
                <small class="my-account__hint">{{ copy.avatarHint }}</small>
              </div>
            </div>
          </section>
        </div>

        <div class="my-account__column">
          <section id="security" class="my-account__card" aria-labelledby="account-security-title" tabindex="-1">
            <h2 id="account-security-title" class="my-account__card-heading"><ShieldCheck aria-hidden="true" />{{ copy.security }}</h2>
            <div class="my-account__rows">
              <button v-for="item in security" :key="item.key" type="button" class="my-account__row" aria-haspopup="dialog" @click="openDialog(item.key, $event)">
                <component :is="item.icon" class="my-account__row-icon" aria-hidden="true" />
                <span class="my-account__row-copy"><strong>{{ copy[item.key] }}</strong><small v-if="'hint' in item">{{ copy[item.hint] }}</small></span>
                <ChevronRight class="my-account__row-chevron" aria-hidden="true" />
              </button>
            </div>
          </section>

          <section id="settings" class="my-account__card" aria-labelledby="account-settings-title" tabindex="-1">
            <h2 id="account-settings-title" class="my-account__card-heading"><Settings aria-hidden="true" />{{ copy.general }}</h2>
            <div class="my-account__fields">
              <div class="my-account__field">
                <label for="account-language">{{ copy.language }}</label>
                <select id="account-language" :value="language" :disabled="busy || (!preview && !savedLanguage)" @change="selectLanguage">
                  <option v-for="item in locales" :key="item.code" :value="item.code" :lang="item.htmlLang" :dir="item.dir">{{ item.nativeName }}</option>
                </select>
              </div>
              <div class="my-account__field">
                <span id="account-display-title">{{ copy.appearance }}</span>
                <div class="my-account__choices" role="group" aria-labelledby="account-display-title">
                  <button v-for="mode in displayModes" :key="mode" class="my-account__choice" type="button" :aria-pressed="theme === mode" @click="updateTheme(mode)">{{ copy[mode] }}</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section id="notifications" class="my-account__card" aria-labelledby="account-alerts-title" tabindex="-1">
        <h2 id="account-alerts-title" class="my-account__card-heading"><Bell aria-hidden="true" />{{ copy.notifications }}</h2>
        <div class="my-account__switches">
          <template v-if="preview">
            <label v-for="key in previewOptions" :key="key" class="my-account__switch">
              <span>{{ copy[key] }}</span><input v-model="previewAlerts[key]" type="checkbox" role="switch" :disabled="busy">
            </label>
          </template>
          <template v-else>
            <div v-for="key in ['orderAlerts', 'walletAlerts'] as const" :key="key" class="my-account__switch"><span>{{ copy[key] }}</span><small>{{ copy.requiredAlerts }}</small></div>
            <template v-if="preferences">
              <label class="my-account__switch"><span>{{ t('notifications.preferences.game_updates') }}</span><input v-model="preferences.game_updates" type="checkbox" role="switch" :disabled="busy"></label>
              <label class="my-account__switch"><span>{{ copy.promotionAlerts }}</span><input v-model="preferences.promotions" type="checkbox" role="switch" :disabled="busy"></label>
            </template>
            <div v-for="key in ['emailAlerts', 'pushAlerts'] as const" :key="key" class="my-account__switch"><span>{{ copy[key] }}</span><LocaleLink to="/preview/customer/profile#notifications">{{ copy.preview }}</LocaleLink></div>
          </template>
          <div class="my-account__switch"><span>{{ copy.securityAlerts }}</span><small>{{ copy.requiredAlerts }}</small></div>
        </div>
        <details v-if="!preview && preferences" class="my-account__more">
          <summary>{{ copy.additionalNotifications }}</summary>
          <div class="my-account__switches">
            <label v-for="key in optionalPreferences" :key="key" class="my-account__switch"><span>{{ t('notifications.preferences.' + key) }}</span><input v-model="preferences[key]" type="checkbox" role="switch" :disabled="busy"></label>
          </div>
        </details>
      </section>

      <div class="my-account__save">
        <button type="submit" class="my-account__button my-account__button--primary" :disabled="busy"><Save aria-hidden="true" />{{ busy ? copy.saving : copy.save }}</button>
        <p v-if="feedback === 'error' || feedback === 'savePartial'" class="my-account__error" role="alert">{{ copy[feedback] }}</p>
        <p v-else-if="feedback" class="my-account__status" role="status">{{ copy[feedback] }}</p>
      </div>
    </form>

    <section id="privacy" class="my-account__card my-account__privacy" aria-labelledby="account-privacy-title" tabindex="-1">
      <h2 id="account-privacy-title" class="my-account__card-heading"><Shield aria-hidden="true" />{{ copy.privacy }}</h2>
      <div class="my-account__rows">
        <button v-for="key in ['privacySettings', 'copyData', 'closeAccount'] as const" :key="key" type="button" class="my-account__row" aria-haspopup="dialog" @click="openDialog(key, $event)"><span class="my-account__row-copy">{{ copy[key] }}</span><ChevronRight class="my-account__row-chevron" aria-hidden="true" /></button>
        <LocaleLink class="my-account__row" :to="preview ? '/preview/help/terms' : '/policies/terms'"><span class="my-account__row-copy">{{ copy.terms }}</span><ChevronRight class="my-account__row-chevron" aria-hidden="true" /></LocaleLink>
        <LocaleLink class="my-account__row" :to="preview ? '/preview/help/privacy' : '/policies/privacy'"><span class="my-account__row-copy">{{ copy.privacyPolicy }}</span><ChevronRight class="my-account__row-chevron" aria-hidden="true" /></LocaleLink>
        <button type="button" class="my-account__row my-account__row--danger" aria-haspopup="dialog" @click="openDialog('logout', $event)"><LogOut class="my-account__row-icon" aria-hidden="true" /><span class="my-account__row-copy">{{ copy.logout }}</span></button>
      </div>
    </section>
    <MyAccountDialog :key="previewVisit" :kind="dialog" :preview="preview" @close="closeDialog" @logout="completePreviewLogout" />
  </div>
</template>
