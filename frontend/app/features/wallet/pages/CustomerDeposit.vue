<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { api, money } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import WalletDeposits from '../../admin/components/WalletDeposits.vue'

const session = useSession()
const { t } = useI18n()
const route = useRoute()
const testEnvironment = ref(false)
const amount = ref<number | ''>(100)
const requestId = ref('')
const attemptedAmount = ref<number>()
const paymentConfirmed = ref(false)
const busy = ref(false)
const status = ref('')
const error = ref('')
const submitLabel = computed(() => {
  if (busy.value) return t('customer.processing')
  if (paymentConfirmed.value) return t('customer.refresh')
  return t(requestId.value ? 'customer.retry' : 'customer.confirmDeposit')
})
onMounted(() => {
  const host = globalThis.location?.hostname
  const port = globalThis.location?.port
  testEnvironment.value = port === '18015'
    && host === '127.0.0.1'
    && document.documentElement.dataset.fixtures === 'true'
})
async function deposit() {
  const account = session.account
  if (!testEnvironment.value || busy.value || !account) return
  const retrying = Boolean(requestId.value)
  if (!paymentConfirmed.value) status.value = ''
  const satang = Math.round(Number(amount.value) * 100)
  if (!requestId.value && (satang < 100 || satang > 1_000_000 || satang / 100 !== amount.value)) {
    error.value = t('validation.invalid')
    return
  }
  busy.value = true
  error.value = ''
  try {
    if (!paymentConfirmed.value) {
      requestId.value ||= crypto.randomUUID()
      attemptedAmount.value ??= satang
      await api('payment', { body: { amount: attemptedAmount.value, channel: 'demo-wallet', request_id: requestId.value }, csrf: account.csrf })
      paymentConfirmed.value = true
      status.value = t('customer.saved')
    }
    await session.refresh()
    requestId.value = ''
    attemptedAmount.value = undefined
    paymentConfirmed.value = false
    status.value = t('customer.saved')
  } catch (failure) {
    if (!paymentConfirmed.value && !retrying && [400, 422].includes((failure as { status: number }).status)) {
      requestId.value = ''
      attemptedAmount.value = undefined
    }
    error.value = (failure as Error).message
  }
  finally { busy.value = false }
}
</script>

<template>
  <div class="page-heading"><h1>{{ t('customer.deposit') }}</h1><p v-if="testEnvironment">{{ t('customer.testOnly') }}</p></div>
  <section v-if="!testEnvironment" class="surface customer-form customer-deposit-form" role="status">
    <p>{{ t('customer.depositUnavailable') }}</p>
  </section>
  <template v-else>
  <form class="surface customer-form customer-deposit-form" @submit.prevent="deposit">
    <div class="customer-deposit-balance"><span>TEST WALLET</span><strong>{{ money(session.account?.balance ?? 0) }}</strong></div>
    <label>{{ t('customer.amount') }}<input v-model.number="amount" required type="number" min="1" max="10000" step="0.01" :disabled="busy || Boolean(requestId)"></label>
    <p role="status" :class="{ 'sr-only': !busy && !status }">{{ busy ? t('customer.processing') : status }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <button type="submit" :disabled="busy" class="primary">{{ submitLabel }}</button>
    <LocaleLink to="/payments">{{ t('customer.payments') }}</LocaleLink>
  </form>
  <WalletDeposits :key="String(route.query.reference ?? '')"
    :reference="typeof route.query.reference === 'string' ? route.query.reference : undefined" />
  </template>
</template>

<style scoped>
.customer-deposit-form { inline-size: 100%; max-inline-size: 48rem; min-inline-size: 0; padding: var(--space-panel); gap: var(--space-grid); border-top: 3px solid var(--electric); background: radial-gradient(ellipse at 100% 0, var(--electric-glow), transparent 55%), var(--surface-raised); }
.customer-deposit-balance { display: grid; gap: .25rem; inline-size: 100%; min-inline-size: 0; padding: var(--space-panel); border: 1px solid color-mix(in srgb, var(--electric), var(--border) 60%); border-radius: var(--radius-card); background: linear-gradient(120deg, var(--surface-sunken), var(--surface-raised)); }
.customer-deposit-balance span { color: var(--secondary); font-size: .82rem; font-weight: 800; letter-spacing: .08em; }
.customer-deposit-balance strong { min-inline-size: 0; color: var(--electric-strong); font-size: clamp(1.5rem, 7vw, 2.35rem); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.customer-deposit-form label { inline-size: 100%; max-inline-size: 30rem; font-weight: 700; }
.customer-deposit-form input { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.customer-deposit-form .primary { min-inline-size: min(100%, 12rem); min-block-size: var(--touch-control); white-space: normal; box-shadow: 0 8px 22px color-mix(in srgb, var(--electric), transparent 80%); }
.customer-deposit-form :deep(a) { display: inline-flex; align-items: center; min-block-size: var(--touch-control); }
.customer-deposit-form :deep(:focus-visible) { outline: 3px solid var(--electric); outline-offset: 2px; }
@media (max-width: 22rem) {
  .customer-deposit-form { padding: var(--space-grid); }
  .customer-deposit-balance { padding: var(--space-grid); }
}
</style>
