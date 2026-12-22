<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { locales, localizedPath, rememberLocale, localeCode } from '../../../i18n'
import { api } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import { useSession } from '../../../stores/session'

type Page = 'profile' | 'settings' | 'security' | 'sessions' | 'changePassword' | 'membership' | 'referral' | 'checkin'
interface Benefits {
  membership: { label: string; discount: number }; checkin_days: number; checked_in_today: boolean
  referrals: number; referral_code: string; activity_points: number; points_policy: string
  coupons: { code: string; discount: number }[]
}
interface AccountSession { public_id: string; current: boolean; expires_at: string }
interface LoginEvent { outcome: 'success' | 'failure'; created_at: string }

const props = defineProps<{ page: Page }>()
const session = useSession()
const router = useRouter()
const { t, locale } = useI18n()
const name = ref(session.account?.name ?? '')
const language = ref(locale.value)
const current = ref('')
const password = ref('')
const confirmation = ref('')
const sessions = ref<AccountSession[]>([])
const loginEvents = ref<LoginEvent[]>([])
const benefits = ref<Benefits>()
const busy = ref(false)
const ready = ref(false)
const status = ref('')
const error = ref('')
const copyStatus = ref('')
let loadRevision = 0

async function copyReferral() {
  if (!benefits.value?.referral_code) return
  try {
    await navigator.clipboard.writeText(benefits.value.referral_code)
    copyStatus.value = locale.value === 'th' ? 'คัดลอกรหัสแล้ว' : 'Code copied'
  } catch {
    copyStatus.value = locale.value === 'th' ? 'กรุณาเลือกรหัสเพื่อคัดลอก' : 'Select the code to copy it'
  }
}

async function load(request = loadRevision) {
  if (props.page === 'settings') {
    ready.value = false
    const result = await api<{ locale: string }>('market/account/locale')
    if (request !== loadRevision) return
    language.value = localeCode(result.locale)
  }
  if (props.page === 'security') {
    ready.value = false
    const result = await api<{ events: LoginEvent[] }>('customer/security/login-history')
    if (request !== loadRevision) return
    loginEvents.value = result.events
  }
  if (props.page === 'sessions') {
    ready.value = false
    const result = await api<{ sessions: AccountSession[] }>('customer/sessions')
    if (request !== loadRevision) return
    sessions.value = result.sessions
  }
  if (['membership', 'referral', 'checkin'].includes(props.page)) {
    ready.value = false
    const result = await api<Benefits>('market/account/benefits')
    if (request !== loadRevision) return
    if (!result.membership || !Array.isArray(result.coupons)) throw new Error('Invalid benefits response')
    benefits.value = result
  }
}
function loadError() {
  if (props.page === 'security') return t('customer.loginHistoryFailed')
  return t(props.page === 'sessions' && status.value ? 'customer.sessionsRefreshFailed' : 'customer.requestFailed')
}
async function loadPage(clearStatus = false) {
  const request = ++loadRevision
  busy.value = true; error.value = ''
  ready.value = false
  if (clearStatus) status.value = ''
  try {
    await load(request)
    if (request === loadRevision) ready.value = true
  } catch {
    if (request === loadRevision) error.value = loadError()
  } finally {
    if (request === loadRevision) busy.value = false
  }
}
function retryLoad() { void loadPage() }
async function save(endpoint: string, body: object, after: () => Promise<unknown> = load) {
  if (busy.value) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api(endpoint, { body, csrf: session.account?.csrf })
    status.value = t('customer.saved')
    try { await after() }
    catch { error.value = loadError() }
  } catch { error.value = t('customer.requestFailed') }
  finally { busy.value = false }
}
function saveLanguage() {
  void save('market/account/locale', { locale: language.value }, async () => {
    rememberLocale(language.value)
    await router.replace(localizedPath('/settings', language.value))
  })
}
function changePassword() {
  if (password.value !== confirmation.value) { error.value = t('customer.mismatch'); return }
  void save('password', { current: current.value, password: password.value }, async () => {
    current.value = ''; password.value = ''; confirmation.value = ''
    await session.refresh()
    await router.replace({ path: localizedPath('/login', locale.value), query: { updated: '1' } })
  })
}
watch(() => props.page, () => void loadPage(true))
onMounted(() => void loadPage())
</script>

<template>
  <div class="page-heading"><h1>{{ t('customer.' + page) }}</h1></div>
  <p v-if="status" role="status">{{ status }}</p>
  <p v-if="error" role="alert">{{ error }}</p>
  <p v-if="!ready && !error" role="status">{{ t('customer.loading') }}</p>
  <button v-if="!ready && error" :disabled="busy" @click="retryLoad">{{ t('customer.retry') }}</button>
  <form v-if="page === 'profile'" class="surface customer-form customer-account-panel" @submit.prevent="save('profile', { name }, () => session.refresh())">
    <p>{{ t('customer.email') }} · {{ session.account?.email }}</p>
    <label>{{ t('customer.name') }}<input v-model="name" minlength="2" maxlength="80" autocomplete="name" required></label>
    <button class="primary" :disabled="busy">{{ t('customer.save') }}</button>
  </form>
  <form v-if="page === 'settings' && ready" class="surface customer-form customer-account-panel" @submit.prevent="saveLanguage">
    <label>{{ t('customer.language') }}<select v-model="language"><option v-for="item in locales" :key="item.code" :value="item.code">{{ item.nativeName }}</option></select></label>
    <button class="primary" :disabled="busy">{{ t('customer.save') }}</button>
    <LocaleLink to="/notifications">{{ t('customer.preferences') }}</LocaleLink>
  </form>
  <section v-if="page === 'security' && ready" class="surface space-y-4 customer-account-panel">
    <p>{{ t('customer.securityInfo') }}</p><div class="button-row"><LocaleLink to="/change-password">{{ t('customer.changePassword') }}</LocaleLink><LocaleLink to="/sessions">{{ t('customer.sessions') }}</LocaleLink></div>
    <section class="login-history space-y-3" aria-labelledby="login-history-title">
      <div class="button-row"><h2 id="login-history-title">{{ t('customer.loginHistory') }}</h2><button :disabled="busy" @click="retryLoad">{{ t('customer.refresh') }}</button></div>
      <p v-if="!loginEvents.length && ready">{{ t('customer.loginHistoryEmpty') }}</p>
      <ul v-else class="customer-list">
        <li v-for="(item, index) in loginEvents" :key="`${item.created_at}:${index}`">
          <div><strong>{{ t(item.outcome === 'success' ? 'customer.loginSuccess' : 'customer.loginFailed') }}</strong><p>{{ thaiDate(item.created_at) }}</p></div>
        </li>
      </ul>
    </section>
  </section>
  <form v-if="page === 'changePassword'" class="surface customer-form customer-account-panel" @submit.prevent="changePassword">
    <label>{{ t('customer.currentPassword') }}<input v-model="current" type="password" minlength="8" maxlength="128" autocomplete="current-password" required></label>
    <label>{{ t('customer.newPassword') }}<input v-model="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label>
    <label>{{ t('customer.confirmPassword') }}<input v-model="confirmation" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label>
    <button class="primary" :disabled="busy">{{ t('customer.changePassword') }}</button>
  </form>
  <section v-if="page === 'sessions' && ready" class="surface space-y-4 customer-account-panel">
    <button :disabled="busy || sessions.every(item => item.current)" @click="save('customer/sessions/revoke', { session_id: 'others' })">{{ t('customer.revokeOthers') }}</button>
    <ul class="customer-list"><li v-for="item in sessions" :key="item.public_id">
      <div><strong>{{ t(item.current ? 'customer.sessionCurrent' : 'customer.sessionOther') }}</strong><p>{{ t('customer.expires', { date: thaiDate(item.expires_at) }) }}</p></div>
      <button v-if="!item.current" :disabled="busy" @click="save('customer/sessions/revoke', { session_id: item.public_id })">{{ t('customer.revoke') }}</button>
    </li></ul>
  </section>
  <section v-if="page === 'referral' && benefits" class="surface space-y-3 customer-account-panel">
    <h2>{{ t('customer.referral') }}</h2>
    <label>{{ t('ui.referral') }}<input :value="benefits.referral_code" readonly @focus="($event.target as HTMLInputElement).select()"></label>
    <p>{{ t('customer.referred', { count: benefits.referrals }) }}</p>
    <button type="button" @click="copyReferral">{{ locale === 'th' ? 'คัดลอกรหัส' : 'Copy code' }}</button>
    <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
  </section>
  <section v-if="page === 'checkin' && benefits" class="surface space-y-3 customer-account-panel">
    <h2>{{ t('customer.checkin') }}</h2>
    <p>{{ t('customer.activityPoints', { points: benefits.activity_points, days: benefits.checkin_days }) }}</p>
    <p>{{ benefits.points_policy }}</p>
    <button class="primary" :disabled="busy || benefits.checked_in_today" @click="save('checkin', {})">{{ t(benefits.checked_in_today ? 'customer.checkedIn' : 'customer.checkin') }}</button>
  </section>
  <template v-if="page === 'membership' && benefits">
    <section class="surface space-y-3 customer-account-panel">
      <div class="button-row"><LocaleLink to="/referral">{{ t('customer.referral') }}</LocaleLink><LocaleLink to="/checkin">{{ t('customer.checkin') }}</LocaleLink></div>
      <h2>{{ benefits.membership.label }} · {{ t('customer.memberDiscount', { discount: benefits.membership.discount }) }}</h2>
      <p>{{ t('customer.activityPoints', { points: benefits.activity_points, days: benefits.checkin_days }) }}</p>
      <p>{{ t('customer.pointsPolicy') }}</p>
      <button :disabled="busy || benefits.checked_in_today" @click="save('checkin', {})">{{ t(benefits.checked_in_today ? 'customer.checkedIn' : 'customer.checkin') }}</button>
    </section>
    <section class="surface space-y-3 customer-account-panel">
      <p>{{ t('customer.referral') }} · <strong>{{ benefits.referral_code }}</strong></p><p>{{ t('customer.referred', { count: benefits.referrals }) }}</p>
      <h2>{{ t('customer.coupon') }}</h2><p v-if="!benefits.coupons.length">{{ t('customer.empty') }}</p>
      <p v-for="coupon in benefits.coupons" :key="coupon.code">{{ coupon.code }} · {{ coupon.discount }}%</p>
      <LocaleLink to="/cart">{{ t('customer.cart') }}</LocaleLink>
    </section>
  </template>
</template>

<style scoped>
.customer-account-panel { min-inline-size: 0; overflow-wrap: anywhere; border-block-start: 3px solid var(--electric); background: radial-gradient(ellipse at 100% 0, var(--electric-glow), transparent 56%), var(--surface-raised); }
.customer-account-panel > h2 { margin-block-start: 0; }
.customer-account-panel > p { color: var(--secondary); }
.customer-account-panel button.primary { box-shadow: 0 6px 18px color-mix(in srgb, var(--electric), transparent 82%); }
.customer-account-panel a { display: inline-flex; align-items: center; min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); max-inline-size: 100%; text-underline-offset: .22em; }
.customer-account-panel :is(input, select) { inline-size: 100%; }
.customer-account-panel :is(button, input, select, a):focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
.customer-account-panel .customer-list li { gap: .45rem var(--space-grid); padding-block: .5rem; }
.customer-account-panel .customer-list li p { margin: .15rem 0 0; }
.login-history h2 { margin: 0; }
</style>
