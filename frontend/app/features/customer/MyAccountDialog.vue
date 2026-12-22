<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { localizedPath } from '../../i18n'
import { getPreviewAuthSecurityCopy } from '../reference-review/preview/preview-auth-security-copy'
import { api } from '../../adapters/http/api'
import { thaiDate } from '../../services/market'
import { useSession } from '../../stores/session'
import { myAccountCopy } from './my-account-copy'

type Kind = 'password' | 'twoFactor' | 'connections' | 'devices' | 'signOutEverywhere' | 'privacySettings' | 'copyData' | 'closeAccount' | 'logout'
type SessionRow = { public_id: string; current: boolean; expires_at: string }
type LoginEvent = { outcome: 'success' | 'failure'; created_at: string }
const providers = ['Google', 'Discord', 'Apple'] as const
type Provider = typeof providers[number]
type Confirmation = { session: string } | { provider: Provider }

const props = defineProps<{ kind: Kind | null; preview: boolean }>()
const emit = defineEmits<{ close: []; logout: [] }>()
const router = useRouter()
const session = useSession()
const { t, locale } = useI18n()
const labels = computed(() => myAccountCopy(locale.value))
const example = computed(() => getPreviewAuthSecurityCopy(locale.value))
const id = useId()
const dialog = ref<HTMLDialogElement>()
const heading = ref<HTMLHeadingElement>()
const trigger = ref<HTMLElement>()
const busy = ref(false)
const loading = ref(false)
const loadFailed = ref(false)
const historyFailed = ref(false)
const ready = ref(false)
const status = ref('')
const error = ref('')
const confirmation = ref<Confirmation>()
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const otp = ref('')
const editingTwoFactor = ref(false)
const twoFactorActive = ref(false)
const linked = ref<Provider[]>([])
const sessions = ref<SessionRow[]>([])
const history = ref<LoginEvent[]>([])
const exampleCode = '482731'
const exampleSessionDate = '2026-12-30T03:00:00Z'
const exampleSessions = [
  { public_id: 'sample-current', current: true, expires_at: exampleSessionDate },
  { public_id: 'sample-other', current: false, expires_at: exampleSessionDate },
] satisfies SessionRow[]
const sampleSessions = ref<SessionRow[]>([...exampleSessions])
const privacyCompleted = ref(false)
const keepPreviewChoices = ref(true)
let revision = 0
let mounted = false
const rows = computed(() => props.preview ? sampleSessions.value : sessions.value)
const otherSessions = computed(() => rows.value.some(row => !row.current))
const interactivePreview = computed(() => props.kind === 'twoFactor' || props.kind === 'connections')
const detailDescription = computed(() => {
  switch (props.kind) {
    case 'signOutEverywhere': return labels.value.signOutEverywhereConfirm
    case 'copyData': return labels.value.requestCopyConfirm
    case 'closeAccount': return labels.value.requestCloseConfirm
    case 'password': return t('account.005')
    default: return ''
  }
})
const confirmDescription = computed(() => {
  const entry = confirmation.value
  if (!entry) return ''
  if ('provider' in entry) return labels.value.confirmDisconnect
  return entry.session === 'others' ? labels.value.revokeOthersConfirm : labels.value.revokeSessionConfirm
})

function clearPassword() {
  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
}

function reset() {
  clearPassword()
  otp.value = ''
  editingTwoFactor.value = false
  confirmation.value = undefined
  error.value = ''
  status.value = ''
  privacyCompleted.value = false
  ready.value = false
  loadFailed.value = false
  historyFailed.value = false
  loading.value = false
}

async function loadSessions() {
  const request = ++revision
  if (props.preview) {
    ready.value = true
    return
  }
  loadFailed.value = false
  historyFailed.value = false
  loading.value = true
  const [active, events] = await Promise.allSettled([
    api<{ sessions: SessionRow[] }>('customer/sessions'),
    api<{ events: LoginEvent[] }>('customer/security/login-history'),
  ])
  if (request !== revision) return
  loadFailed.value = active.status === 'rejected'
  historyFailed.value = events.status === 'rejected'
  sessions.value = active.status === 'fulfilled' ? active.value.sessions : []
  history.value = events.status === 'fulfilled' ? events.value.events : []
  ready.value = !loadFailed.value
  loading.value = false
}

async function synchronize() {
  if (!mounted) return
  const request = ++revision
  reset()
  if (!props.kind) {
    if (dialog.value?.open) dialog.value.close()
    return
  }
  await nextTick()
  if (request !== revision || !dialog.value) return
  if (!dialog.value.open) {
    trigger.value = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    dialog.value.showModal()
  }
  heading.value?.focus()
  if (props.kind === 'devices') void loadSessions()
}

function dismiss() {
  if (!busy.value) emit('close')
}

function containTab(event: KeyboardEvent) {
  const target = event.currentTarget as HTMLDialogElement
  const items = Array.from(target.querySelectorAll<HTMLElement>(
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary',
  )).filter(item => item.tabIndex >= 0 && item.getClientRects().length && !item.closest('[inert]'))
  const first = items[0]
  const last = items.at(-1)
  const current = document.activeElement
  if (!first || !last) {
    event.preventDefault()
    heading.value?.focus()
  } else if (event.shiftKey && (current === first || !items.includes(current as HTMLElement))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && current === last) {
    event.preventDefault()
    first.focus()
  }
}

function restoreFocus() {
  if (trigger.value?.isConnected) trigger.value.focus()
  trigger.value = undefined
}

function openConfirmation(value: Confirmation) {
  error.value = ''
  status.value = ''
  confirmation.value = value
  void nextTick(() => dialog.value?.querySelector<HTMLElement>('[data-account-confirm-cancel]')?.focus())
}

function cancelConfirmation() {
  confirmation.value = undefined
  heading.value?.focus()
}

async function perform(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  status.value = ''
  try { await action() }
  catch { error.value = t('customer.requestFailed') }
  finally { busy.value = false }
}

function savePassword() {
  error.value = ''
  if ([...newPassword.value.trim()].length < 10) {
    error.value = labels.value.confirmPasswordLength
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    error.value = t('customer.mismatch')
    return
  }
  return perform(async () => {
    try {
      if (props.preview) {
        status.value = example.value.resetSucceeded
        return
      }
      await api('password', {
        body: { current: currentPassword.value, password: newPassword.value },
        csrf: session.account?.csrf,
      })
      status.value = t('customer.passwordChanged')
      await session.refresh().catch(() => undefined)
      emit('close')
      await router.replace({ path: localizedPath('/login', locale.value), query: { updated: '1' } })
    } finally { clearPassword() }
  })
}

function saveTwoFactor() {
  if (!props.preview) return
  error.value = ''
  const digits = otp.value.normalize('NFKC').replace(/[٠-٩۰-۹]/gu, value => String(value.charCodeAt(0) & 15))
  if (digits !== exampleCode) {
    error.value = example.value.invalid
    return
  }
  twoFactorActive.value = true
  editingTwoFactor.value = false
  otp.value = ''
  status.value = labels.value.twoFactorEnabled
  heading.value?.focus()
}

function toggleTwoFactor() {
  if (!props.preview) return
  status.value = ''
  error.value = ''
  if (twoFactorActive.value) {
    twoFactorActive.value = false
    status.value = labels.value.twoFactorDisabled
  } else {
    editingTwoFactor.value = !editingTwoFactor.value
    otp.value = ''
    if (editingTwoFactor.value) void nextTick(() => dialog.value?.querySelector<HTMLInputElement>('[name=example-otp]')?.focus())
  }
}

function connect(provider: Provider) {
  if (!props.preview) return
  if (linked.value.includes(provider)) {
    openConfirmation({ provider })
    return
  }
  linked.value = [...linked.value, provider]
  status.value = labels.value.connectedProvider
}

function applyConfirmation() {
  const entry = confirmation.value
  if (!entry) return
  return perform(async () => {
    if ('provider' in entry) {
      if (!props.preview) return
      linked.value = linked.value.filter(provider => provider !== entry.provider)
      status.value = labels.value.disconnectedProvider
    } else {
      if (props.preview) {
        sampleSessions.value = sampleSessions.value.filter(row => row.current
          || (entry.session !== 'others' && row.public_id !== entry.session))
      } else {
        await api('customer/sessions/revoke', { body: { session_id: entry.session }, csrf: session.account?.csrf })
        await loadSessions()
      }
      status.value = labels.value.saved
    }
    cancelConfirmation()
  })
}

function signOut() {
  return perform(async () => {
    if (props.preview) {
      if (props.kind === 'signOutEverywhere') sampleSessions.value = []
      emit('logout')
      emit('close')
      return
    }
    if (props.kind === 'signOutEverywhere') {
      await api('customer/sessions/revoke', { body: { session_id: 'others' }, csrf: session.account?.csrf })
    }
    await session.logout()
    emit('close')
    await router.replace(localizedPath('/', locale.value))
  })
}

function completePrivacyPreview() {
  if (!props.preview) return
  privacyCompleted.value = true
  status.value = labels.value.saved
  heading.value?.focus()
}

onMounted(() => { mounted = true; void synchronize() })
onBeforeUnmount(() => {
  mounted = false
  revision++
  clearPassword()
  if (dialog.value?.open) dialog.value.close()
})
watch(() => props.kind, () => void synchronize())
watch(() => props.preview, () => {
  sampleSessions.value = [...exampleSessions]
  linked.value = []
  twoFactorActive.value = false
  keepPreviewChoices.value = true
  void synchronize()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="my-account-dialog"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="detailDescription ? `${id}-description` : undefined"
    @cancel.prevent="dismiss"
    @close="restoreFocus"
    @keydown.tab="containTab"
  >
    <div v-if="kind" class="account-dialog-body">
      <header class="account-dialog-header">
        <h2 :id="`${id}-title`" ref="heading" tabindex="-1">{{ labels[kind] }}</h2>
        <button type="button" class="account-dialog-icon-button" :aria-label="t('common.close')" :disabled="busy" @click="dismiss">
          <X :size="20" aria-hidden="true" />
        </button>
      </header>
      <p v-if="preview" class="account-dialog-note">{{ labels.previewNoWrites }}</p>
      <p v-if="detailDescription" :id="`${id}-description`">{{ detailDescription }}</p>
      <p v-if="error" :id="`${id}-error`" class="account-dialog-error" role="alert">{{ error }}</p>
      <p v-if="status" class="account-dialog-note" role="status">{{ status }}</p>

      <form v-if="kind === 'password'" class="account-dialog-form" :autocomplete="preview ? 'off' : undefined" @submit.prevent="savePassword">
        <label>
          {{ t('customer.currentPassword') }}
          <input
            v-model="currentPassword" type="password" :autocomplete="preview ? 'off' : 'current-password'"
            minlength="8" maxlength="128" required :disabled="busy" dir="auto"
          >
        </label>
        <label>
          {{ t('customer.newPassword') }}
          <input
            v-model="newPassword" type="password" :autocomplete="preview ? 'off' : 'new-password'"
            maxlength="128" required :disabled="busy" :aria-describedby="error ? `${id}-error` : undefined" dir="auto"
          >
        </label>
        <label>
          {{ t('customer.confirmPassword') }}
          <input
            v-model="confirmPassword" type="password" :autocomplete="preview ? 'off' : 'new-password'"
            maxlength="128" required :disabled="busy" :aria-describedby="error ? `${id}-error` : undefined" dir="auto"
          >
        </label>
        <button type="submit" class="primary" :disabled="busy">{{ busy ? labels.saving : labels.password }}</button>
      </form>
      <div v-else-if="interactivePreview && !preview" class="account-dialog-form">
        <p>{{ labels.liveUnavailable }}</p>
        <RouterLink :to="{ path: localizedPath('/preview/customer/profile', locale), hash: kind === 'twoFactor' ? '#two-factor' : '#connections' }">
          {{ labels.preview }}
        </RouterLink>
      </div>
      <template v-else-if="kind === 'twoFactor'">
        <div class="account-dialog-row">
          <span>{{ twoFactorActive ? labels.twoFactorEnabled : labels.twoFactorDisabled }}</span>
          <button type="button" :aria-expanded="editingTwoFactor" @click="toggleTwoFactor">
            {{ twoFactorActive ? labels.disableTwoFactor : labels.enableTwoFactor }}
          </button>
        </div>
        <form v-if="editingTwoFactor" class="account-dialog-form" autocomplete="off" @submit.prevent="saveTwoFactor">
          <p>{{ example.exampleCode }} <code dir="ltr">{{ exampleCode }}</code></p>
          <label>
            {{ example.codeLabel }}
            <input
              v-model="otp" name="example-otp" type="text" inputmode="numeric" dir="ltr"
              maxlength="6" required :aria-invalid="!!error" :aria-describedby="error ? `${id}-error` : undefined"
            >
          </label>
          <button type="submit" class="primary">{{ example.verify }}</button>
        </form>
      </template>
      <ul v-else-if="kind === 'connections'" class="account-dialog-list">
        <li v-for="provider in providers" :key="provider" class="account-dialog-row">
          <div>
            <strong>{{ provider }}</strong>
            <p>{{ linked.includes(provider) ? labels.connectedProvider : labels.disconnectedProvider }}</p>
          </div>
          <button type="button" :disabled="!!confirmation" @click="connect(provider)">
            {{ linked.includes(provider) ? labels.disconnectProvider : labels.connectProvider }}
            <bdi>{{ provider }}</bdi>
          </button>
        </li>
      </ul>
      <template v-else-if="kind === 'devices'">
        <p v-if="loading" role="status">{{ t('customer.loading') }}</p>
        <div v-if="loadFailed || historyFailed" class="account-dialog-row">
          <p role="alert">{{ labels.securityLoadFailed }}</p>
          <button type="button" :disabled="busy || loading" @click="loadSessions">{{ t('customer.retry') }}</button>
        </div>
        <template v-if="ready">
          <p v-if="!rows.length">{{ t('customer.empty') }}</p>
          <ul v-else class="account-dialog-list">
            <li v-for="row in rows" :key="row.public_id" class="account-dialog-row">
              <div>
                <strong>{{ t(row.current ? 'customer.sessionCurrent' : 'customer.sessionOther') }}</strong>
                <p>{{ t('customer.expires', { date: thaiDate(row.expires_at) }) }}</p>
              </div>
              <button v-if="!row.current" type="button" :disabled="busy || !!confirmation" @click="openConfirmation({ session: row.public_id })">
                {{ t('customer.revoke') }}
              </button>
            </li>
          </ul>
          <button v-if="otherSessions" type="button" :disabled="busy || !!confirmation" @click="openConfirmation({ session: 'others' })">
            {{ t('customer.revokeOthers') }}
          </button>
        </template>
        <details v-if="!loading && !historyFailed && !preview">
          <summary>{{ t('customer.loginHistory') }}</summary>
          <p v-if="!history.length">{{ t('customer.loginHistoryEmpty') }}</p>
          <ul v-else class="account-dialog-list">
            <li v-for="(event, index) in history" :key="`${event.created_at}:${index}`" class="account-dialog-row">
              <span>{{ t(event.outcome === 'success' ? 'customer.loginSuccess' : 'customer.loginFailed') }}</span>
              <time :datetime="event.created_at">{{ thaiDate(event.created_at) }}</time>
            </li>
          </ul>
        </details>
      </template>
      <div v-else-if="kind === 'logout' || kind === 'signOutEverywhere'" class="account-dialog-actions">
        <button type="button" :disabled="busy" @click="dismiss">{{ t('ui.cancel') }}</button>
        <button type="button" class="primary" :disabled="busy" @click="signOut">
          {{ busy ? labels.saving : labels[kind] }}
        </button>
      </div>
      <div v-else-if="kind === 'privacySettings'" class="account-dialog-form">
        <RouterLink v-if="!preview" :to="localizedPath('/policies/cookies', locale)">{{ t('businessPages.page.cookies.title') }}</RouterLink>
        <RouterLink v-if="!preview" :to="localizedPath('/policies/privacy', locale)">{{ t('businessPages.page.privacy.title') }}</RouterLink>
        <template v-if="preview">
          <label class="account-dialog-checkbox">
            <input v-model="keepPreviewChoices" type="checkbox" @change="privacyCompleted = false">
            {{ t('businessPages.010') }}
          </label>
          <button type="button" class="primary" :disabled="privacyCompleted" @click="completePrivacyPreview">{{ labels.save }}</button>
        </template>
      </div>
      <div v-else-if="kind === 'copyData' || kind === 'closeAccount'" class="account-dialog-actions">
        <button type="button" @click="dismiss">{{ t('ui.cancel') }}</button>
        <button v-if="preview" type="button" class="primary" :disabled="privacyCompleted" @click="completePrivacyPreview">{{ labels.confirmAction }}</button>
        <RouterLink v-else :to="localizedPath('/support', locale)">{{ labels.requestSupport }}</RouterLink>
      </div>

      <section v-if="confirmation" class="account-dialog-confirm" :aria-label="confirmDescription">
        <p>{{ confirmDescription }}</p>
        <div class="account-dialog-actions">
          <button type="button" data-account-confirm-cancel :disabled="busy" @click="cancelConfirmation">{{ t('ui.cancel') }}</button>
          <button type="button" class="primary" :disabled="busy" @click="applyConfirmation">
            {{ busy ? labels.saving : labels.confirmAction }}
          </button>
        </div>
      </section>
    </div>
  </dialog>
</template>

<style scoped>
.my-account-dialog {
  background: var(--surface-raised, var(--surface, #fff));
  color: var(--ink, #12294c);
  border: 1px solid var(--border, #cedaeb);
  border-radius: 1rem;
  max-inline-size: min(32rem, calc(100% - 1.25rem));
  inline-size: 100%;
  max-block-size: min(42rem, calc(100% - 1.25rem));
  margin: auto;
  padding: 0;
  box-shadow: 0 18px 64px rgb(3 16 42 / 28%);
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
.my-account-dialog::backdrop { background: rgb(4 15 38 / 60%); }
.account-dialog-body { padding: clamp(1rem, 4vw, 1.5rem); display: grid; gap: .8rem; }
.account-dialog-header, .account-dialog-row, .account-dialog-actions { display: flex; align-items: center; justify-content: space-between; gap: .6rem 1rem; flex-wrap: wrap; }
.account-dialog-header { flex-wrap: nowrap; }
.account-dialog-header h2 { font-size: 1.2rem; line-height: 1.35; }
.account-dialog-body :is(h2, p) { margin: 0; }
.account-dialog-body p, .account-dialog-body time { color: var(--secondary, #435674); font-size: .9rem; }
.account-dialog-form { display: grid; gap: .7rem; }
.account-dialog-form label { display: grid; gap: .3rem; font-weight: 650; }
.account-dialog-form input { inline-size: 100%; }
.account-dialog-form .account-dialog-checkbox { display: flex; gap: .6rem; align-items: center; min-block-size: 44px; }
.account-dialog-form .account-dialog-checkbox input { inline-size: 1.1rem; min-block-size: 1.1rem; flex: 0 0 auto; }
.account-dialog-form [type="submit"] { justify-self: start; }
.account-dialog-icon-button { flex: 0 0 auto; display: grid; place-items: center; min-inline-size: 44px; padding: .35rem; }
.account-dialog-body :is(button, input) { min-block-size: 44px; }
.account-dialog-body :is(button, a, input, summary):focus-visible { outline: 2px solid var(--account-focus, #075eda); outline-offset: 3px; }
.account-dialog-body a { color: var(--account-accent, #075eda); text-underline-offset: .2em; }
.account-dialog-body summary { cursor: pointer; margin-block: .3rem; }
.account-dialog-list { list-style: none; padding: 0; margin: 0; }
.account-dialog-list li { border-block-end: 1px solid var(--border, #cedaeb); padding-block: .45rem; }
.account-dialog-note, .account-dialog-error, .account-dialog-confirm {
  display: grid; gap: .6rem; padding: .7rem .85rem; border-radius: .65rem;
  background: color-mix(in srgb, var(--account-accent, #075eda) 8%, transparent);
}
.account-dialog-body .account-dialog-error { border-inline-start: 3px solid var(--account-danger, #b42318); color: inherit; }
.account-dialog-actions { justify-content: flex-end; }
@media (max-width: 350px) {
  .account-dialog-actions > * { flex-basis: 100%; }
}
</style>
