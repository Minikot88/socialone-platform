<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { BellRing, KeyRound, LockKeyhole, LogOut, Mail, ShieldCheck, Smartphone } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { getPreviewAuthSecurityCopy } from './preview-auth-security-copy'

const verificationMethods = [
  { id: 'email', icon: Mail, example: 'demo@example.invalid' },
  { id: 'phone', icon: Smartphone, example: '+0 (000) 000-0000' },
  { id: 'twoFactor', icon: KeyRound, example: undefined },
] as const
const accountScenarios = [
  'locked', 'sessionExpired', 'signInFailed', 'signInSucceeded',
  'verificationRequired', 'notification', 'resetExpired', 'resetSucceeded',
] as const
type Method = typeof verificationMethods[number]['id']
type Scenario = typeof accountScenarios[number]
type VerificationResult = 'invalid' | 'expired' | 'verified' | 'resent'

const id = useId()
const { t, locale } = useI18n({ useScope: 'global' })
const copy = computed(() => getPreviewAuthSecurityCopy(locale.value))
const method = ref<Method>('email')
const scenario = ref<Scenario | 'signedOut'>('verificationRequired')
const verification = ref<VerificationResult>()
const attempt = ref('')
const codeNumber = ref(482731)
const exampleCode = computed(() => String(codeNumber.value))
const expiresAt = ref(Date.now() + 120_000)
const otp = ref<HTMLInputElement>()
const confirmation = ref<HTMLDialogElement>()
const logoutButton = ref<HTMLButtonElement>()

const exampleContact = computed(() => verificationMethods.find(option => option.id === method.value)?.example)
const error = computed(() => verification.value === 'invalid' || verification.value === 'expired')
const codeDisabled = computed(() => verification.value === 'expired' || verification.value === 'verified')

function newCode() {
  codeNumber.value = codeNumber.value === 999999 ? 100000 : codeNumber.value + 1
  expiresAt.value = Date.now() + 120_000
  attempt.value = ''
  verification.value = undefined
}

function selectMethod(selected: Method) {
  if (selected === method.value) return
  method.value = selected
  newCode()
}

function enterDigits(value: string) {
  return value.normalize('NFKC').replace(/[٠-٩۰-۹]/gu, digit => String(digit.charCodeAt(0) & 15))
}

function checkCode() {
  if (codeDisabled.value) return
  if (Date.now() >= expiresAt.value) {
    simulateExpiry()
    return
  }
  if (enterDigits(attempt.value) !== exampleCode.value) {
    verification.value = 'invalid'
    otp.value?.focus()
    return
  }
  attempt.value = ''
  verification.value = 'verified'
}

async function resend() {
  newCode()
  verification.value = 'resent'
  await nextTick()
  otp.value?.focus()
}

function simulateExpiry() {
  expiresAt.value = 0
  attempt.value = ''
  verification.value = 'expired'
}

function signOutExample() {
  scenario.value = 'signedOut'
  attempt.value = ''
  confirmation.value?.close()
  logoutButton.value?.focus()
}
</script>

<template>
  <section class="auth-security-preview" :aria-labelledby="`${id}-title`">
    <header class="auth-security-intro">
      <ShieldCheck :size="29" aria-hidden="true" />
      <div>
        <h2 :id="`${id}-title`">{{ copy.title }}</h2>
        <p>{{ copy.scope }}</p>
      </div>
    </header>

    <div class="auth-security-grid">
      <section class="preview-card auth-security-card" :aria-labelledby="`${id}-verification`">
        <h3 :id="`${id}-verification`">{{ copy.verification }}</h3>
        <div class="auth-security-options" role="group" :aria-labelledby="`${id}-verification`">
          <button
            v-for="option in verificationMethods"
            :key="option.id" type="button" :data-method="option.id"
            :aria-pressed="method === option.id" @click="selectMethod(option.id)"
          >
            <component :is="option.icon" :size="17" aria-hidden="true" />
            <span>{{ copy[option.id] }}</span>
          </button>
        </div>

        <div class="auth-security-code">
          <p v-if="exampleContact" class="auth-security-contact"><bdi>{{ exampleContact }}</bdi></p>
          <p :id="`${id}-example`"><span>{{ copy.exampleCode }}</span> <code dir="ltr">{{ exampleCode }}</code></p>
        </div>

        <form class="auth-security-form" autocomplete="off" novalidate @submit.prevent="checkCode">
          <label :for="`${id}-code`">{{ copy.codeLabel }}</label>
          <input
            :id="`${id}-code`" ref="otp" v-model="attempt"
            type="text" inputmode="numeric" autocomplete="off" maxlength="6" required dir="ltr"
            :disabled="codeDisabled" :aria-invalid="error"
            :aria-describedby="error ? `${id}-example ${id}-verification-result` : `${id}-example`"
            @input="verification = undefined"
          >
          <button type="submit" :disabled="codeDisabled">{{ copy.verify }}</button>
        </form>

        <div class="auth-security-actions">
          <button type="button" class="secondary" data-action="resend" @click="resend">{{ copy.resend }}</button>
          <button type="button" class="secondary" data-action="expire" :disabled="codeDisabled" @click="simulateExpiry">{{ copy.expire }}</button>
        </div>
        <p
          v-if="verification" :id="`${id}-verification-result`" :key="verification"
          class="auth-security-result" :data-state="verification" :role="error ? 'alert' : 'status'"
        >{{ copy[verification] }}</p>
      </section>

      <section class="preview-card auth-security-card" :aria-labelledby="`${id}-scenarios`">
        <h3 :id="`${id}-scenarios`">{{ copy.scenarios }}</h3>
        <div class="auth-security-options auth-security-scenarios" role="group" :aria-labelledby="`${id}-scenarios`">
          <button
            v-for="item in accountScenarios"
            :key="item" type="button" :data-scenario="item"
            :aria-pressed="scenario === item" @click="scenario = item"
          >{{ copy[item] }}</button>
        </div>
        <div class="auth-security-result" :data-scenario-result="scenario" role="status" aria-atomic="true">
          <BellRing v-if="scenario === 'notification'" :size="18" aria-hidden="true" />
          <LockKeyhole v-else :size="18" aria-hidden="true" />
          <div>
            <strong>{{ copy[scenario] }}</strong>
            <p v-if="scenario === 'notification'">{{ copy.notificationBody }}</p>
          </div>
        </div>
        <button ref="logoutButton" type="button" class="secondary auth-security-logout" @click="confirmation?.showModal()">
          <LogOut :size="16" aria-hidden="true" />{{ t('common.logout') }}
        </button>
      </section>
    </div>

    <dialog ref="confirmation" class="auth-security-dialog" :aria-labelledby="`${id}-confirm-title`">
      <h3 :id="`${id}-confirm-title`">{{ copy.confirmSignOut }}</h3>
      <p>{{ copy.scope }}</p>
      <div class="auth-security-actions">
        <button type="button" class="secondary" autofocus @click="confirmation?.close()">{{ t('ui.cancel') }}</button>
        <button type="button" data-action="confirm-logout" @click="signOutExample">{{ t('common.logout') }}</button>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
.auth-security-preview,.auth-security-card,.auth-security-form,.auth-security-code {
  display: grid;
  min-inline-size: 0;
  gap: .8rem;
}
.auth-security-intro,.auth-security-result,.auth-security-actions {
  display: flex;
  align-items: start;
  gap: .75rem;
}
.auth-security-intro,.auth-security-result {
  border-radius: var(--pv-radius-card, .8rem);
  background: var(--pv-subtle, #edf5ff);
  color: var(--pv-ink);
  padding: .9rem;
}
.auth-security-intro svg,.auth-security-result svg { flex: none; color: var(--pv-link); }
.auth-security-preview :is(h2,h3,p) { margin: 0; overflow-wrap: anywhere; }
.auth-security-intro p,.auth-security-contact { color: var(--pv-muted); }
.auth-security-card { align-content: start; }
.auth-security-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 1rem;
}
.auth-security-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .55rem;
}
.auth-security-scenarios { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.auth-security-options button {
  background: var(--pv-paper);
  border: 1px solid var(--pv-line);
  border-radius: .65rem;
  color: var(--pv-ink);
  padding: .55rem;
  overflow-wrap: anywhere;
}
.auth-security-options button svg { margin-inline-end: .3rem; vertical-align: middle; }
.auth-security-preview .auth-security-options button[aria-pressed='true'] {
  background: var(--pv-press);
  border-color: var(--pv-press);
  color: #fff;
}
.auth-security-preview button { min-block-size: 2.75rem; }
.auth-security-preview button:disabled { opacity: .68; cursor: not-allowed; }
.auth-security-code {
  background: var(--pv-soft);
  border: 1px solid var(--pv-line);
  border-radius: .65rem;
  padding: .75rem;
  gap: .3rem;
}
.auth-security-code span { margin-inline-end: .45rem; color: var(--pv-muted); }
.auth-security-code code {
  display: inline-block;
  letter-spacing: .16em;
  padding: .18rem .5rem;
  border-radius: .3rem;
  background: var(--pv-paper);
  color: var(--pv-link);
  font-weight: 700;
}
.auth-security-form { background: none; gap: .45rem; }
.auth-security-form input { min-block-size: 2.75rem; inline-size: 100%; letter-spacing: .18em; }
.auth-security-form input[aria-invalid='true'] { border-color: var(--pv-warning); }
.auth-security-actions { flex-wrap: wrap; gap: .5rem; }
.auth-security-result[data-state='invalid'],.auth-security-result[data-state='expired'] {
  color: var(--pv-warning);
  background: var(--pv-warning-bg);
}
.auth-security-result[data-state='verified'] { color: var(--pv-success); background: var(--pv-success-bg); }
.auth-security-logout { justify-self: start; }
.auth-security-logout svg { vertical-align: middle; margin-inline-end: .25rem; }
.auth-security-dialog {
  max-inline-size: min(29rem, calc(100vw - 2rem));
  padding: 1rem;
  border: 1px solid var(--pv-line);
  border-radius: .9rem;
  background: var(--pv-paper);
  color: var(--pv-ink);
}
.auth-security-dialog[open] { display: grid; gap: .8rem; margin: auto; }
.auth-security-dialog::backdrop { background: #050e20b0; }
@media (max-width: 58rem) { .auth-security-grid { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 24rem) { .auth-security-options:not(.auth-security-scenarios) { grid-template-columns: minmax(0, 1fr); } }
</style>
