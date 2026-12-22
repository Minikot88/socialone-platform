<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { History, Landmark, ScanLine, ShieldCheck, Wallet } from 'lucide-vue-next'
import { getPreviewDepositCopy } from './preview-deposit-copy'
import { usePreviewCopy } from './preview-i18n'
import { usePreviewPortalCopy } from './preview-portal-copy'

defineProps<{ balance: number; spent?: number }>()
const emit = defineEmits<{ credit: [amount: number] }>()

type DepositMethod = 'promptpay' | 'bank'
type DepositOutcome = 'success' | 'failed' | 'expired'
type DepositAttempt = {
  id: string
  amount: number
  method: DepositMethod
  status: 'pending' | DepositOutcome
}

const quickAmounts = [50, 100, 300, 500, 1000]
const minimum = 1
const maximum = 100000
const outcomes: DepositOutcome[] = ['success', 'failed', 'expired']
const id = useId()
const { copy } = usePreviewCopy()
const { locale, t } = usePreviewPortalCopy()
const labels = computed(() => getPreviewDepositCopy(locale.value))
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'THB' }))
const wholeCurrency = computed(() => new Intl.NumberFormat(locale.value, {
  style: 'currency', currency: 'THB', maximumFractionDigits: 0, minimumFractionDigits: 0,
}))

const amount = ref<number | string>(50)
const method = ref<DepositMethod>('promptpay')
const attempts = ref<DepositAttempt[]>([])
const amountError = ref(false)
const current = computed(() => attempts.value[0])
const pending = computed(() => current.value?.status === 'pending')
const totalDeposits = computed(() => attempts.value.reduce(
  (total, attempt) => total + (attempt.status === 'success' ? attempt.amount : 0), 0,
))
const methods = computed(() => [
  { id: 'promptpay' as const, label: copy('qrPreview'), icon: ScanLine },
  { id: 'bank' as const, label: labels.value.bankTransfer, icon: Landmark },
])

function methodLabel(value: DepositMethod) {
  return value === 'promptpay' ? copy('qrPreview') : labels.value.bankTransfer
}

function chooseAmount(value: number) {
  amount.value = value
  amountError.value = false
}

function createAttempt() {
  if (pending.value) return
  const value = Number(amount.value)
  amountError.value = !Number.isInteger(value) || value < minimum || value > maximum
  if (amountError.value) return
  attempts.value.unshift({
    id: `TEST-${String(attempts.value.length + 1).padStart(3, '0')}`,
    amount: value,
    method: method.value,
    status: 'pending',
  })
}

function simulate(outcome: DepositOutcome) {
  const attempt = current.value
  if (!attempt || attempt.status !== 'pending') return
  attempt.status = outcome
  if (outcome === 'success') emit('credit', attempt.amount)
}
</script>

<template>
  <section class="deposit-preview" :aria-labelledby="`${id}-title`">
    <header class="deposit-overview">
      <div class="deposit-heading">
        <Wallet :size="22" aria-hidden="true" />
        <div>
          <h2 :id="`${id}-title`">{{ copy('testWallet') }}</h2>
          <p>{{ t('customer.testOnly') }}</p>
        </div>
      </div>
      <dl class="deposit-totals">
        <div>
          <dt>{{ t('adminCenter.field.balance') }}</dt>
          <dd>{{ currency.format(balance) }}</dd>
        </div>
        <div>
          <dt>{{ labels.totalDeposits }}</dt>
          <dd>{{ currency.format(totalDeposits) }}</dd>
        </div>
        <div v-if="spent !== undefined">
          <dt>{{ t('customer.spent') }}</dt>
          <dd>{{ currency.format(spent) }}</dd>
        </div>
      </dl>
    </header>

    <div class="deposit-layout">
      <form class="preview-card deposit-form" novalidate @submit.prevent="createAttempt">
        <h3>{{ t('customer.deposit') }}</h3>
        <fieldset :disabled="pending">
          <label :for="`${id}-amount`">{{ t('customer.amount') }}</label>
          <div class="deposit-quick">
            <button
              v-for="value in quickAmounts" :key="value" type="button"
              :aria-pressed="Number(amount) === value" @click="chooseAmount(value)"
            >{{ wholeCurrency.format(value) }}</button>
          </div>
          <input
            :id="`${id}-amount`" v-model.number="amount" type="number" inputmode="numeric"
            :min="minimum" :max="maximum" step="1" required :aria-invalid="amountError"
            :aria-describedby="amountError ? `${id}-amount-limit ${id}-amount-error` : `${id}-amount-limit`"
            @input="amountError = false"
          >
          <small :id="`${id}-amount-limit`">{{ wholeCurrency.format(minimum) }} – {{ wholeCurrency.format(maximum) }}</small>
          <p v-if="amountError" :id="`${id}-amount-error`" class="deposit-error" role="alert">{{ t('validation.invalid') }}</p>
        </fieldset>

        <fieldset :disabled="pending">
          <legend>{{ t('walletDeposits.004') }}</legend>
          <div class="deposit-methods">
            <label v-for="item in methods" :key="item.id" class="deposit-method">
              <input v-model="method" type="radio" :name="`${id}-method`" :value="item.id">
              <component :is="item.icon" :size="18" aria-hidden="true" />
              {{ item.label }}
            </label>
          </div>
        </fieldset>
        <button class="deposit-primary" type="submit" :disabled="pending">{{ labels.createAttempt }}</button>
      </form>

      <section class="preview-card deposit-result" :aria-labelledby="`${id}-status`">
        <h3 :id="`${id}-status`">{{ t('customer.status') }}</h3>
        <figure v-if="(current?.method ?? method) === 'promptpay'" class="deposit-figure">
          <div class="deposit-graphic" aria-hidden="true"><ScanLine :size="42" /><strong>TEST</strong></div>
          <figcaption>{{ labels.nonpayable }}</figcaption>
        </figure>
        <template v-if="current">
          <div class="deposit-status" role="status" aria-live="polite">
            <span class="deposit-state" :data-state="current.status">{{ t(`customer.${current.status}`) }}</span>
            <strong>{{ currency.format(current.amount) }}</strong>
          </div>
          <p class="deposit-reference"><bdi>{{ current.id }}</bdi> · {{ methodLabel(current.method) }}</p>
          <fieldset v-if="pending">
            <legend>{{ labels.chooseResult }}</legend>
            <div class="deposit-quick">
              <button v-for="outcome in outcomes" :key="outcome" type="button" @click="simulate(outcome)">
                {{ t(`customer.${outcome}`) }}
              </button>
            </div>
          </fieldset>
        </template>
        <p v-else class="deposit-empty">{{ t('customer.empty') }}</p>
      </section>
    </div>

    <section class="preview-card deposit-history" :aria-labelledby="`${id}-history`">
      <h3 :id="`${id}-history`"><History :size="18" aria-hidden="true" /> {{ t('customer.activity') }}</h3>
      <ul v-if="attempts.length">
        <li v-for="attempt in attempts" :key="attempt.id">
          <div><strong dir="ltr">{{ attempt.id }}</strong><small>{{ methodLabel(attempt.method) }}</small></div>
          <span>{{ currency.format(attempt.amount) }}</span>
          <span class="deposit-state" :data-state="attempt.status">{{ t(`customer.${attempt.status}`) }}</span>
        </li>
      </ul>
      <p v-else class="deposit-empty">{{ t('customer.empty') }}</p>
      <details>
        <summary><ShieldCheck :size="16" aria-hidden="true" /> {{ t('customer.refunds') }}</summary>
        <p>{{ labels.refundInfo }}</p>
      </details>
    </section>
  </section>
</template>

<style scoped>
.deposit-preview, .deposit-preview fieldset, .deposit-form, .deposit-result {
  display: grid;
  align-content: start;
  gap: .8rem;
  min-inline-size: 0;
}
.deposit-overview {
  display: grid;
  gap: 1rem;
  padding: clamp(1rem, 3vw, 1.5rem);
  border-radius: var(--pv-radius, 12px);
  color: #fff;
  background: linear-gradient(120deg, #10264b 10%, #194e9d);
}
.deposit-heading, .deposit-history h3, .deposit-status, .deposit-method {
  display: flex;
  align-items: center;
  gap: .55rem;
}
.deposit-heading svg { color: #9bdeff; }
.deposit-preview :is(h2, h3, p, figure, dl, dd, ul) { margin: 0; }
.deposit-heading p { color: #d3e4ff; font-size: .86rem; }
.deposit-totals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  gap: .85rem;
}
.deposit-totals :is(dt, dd) { overflow-wrap: anywhere; }
.deposit-totals dt { color: #d3e4ff; font-size: .82rem; }
.deposit-totals dd { font-size: 1.2rem; font-weight: 750; font-variant-numeric: tabular-nums; }
.deposit-layout { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: .85rem; }
.deposit-preview .preview-card { padding: clamp(.85rem, 2vw, 1.2rem); }
.deposit-preview fieldset { padding: 0; margin: 0; border: 0; }
.deposit-preview :is(label, legend) { font-weight: 650; }
.deposit-preview legend { padding: 0; margin-block-end: .55rem; }
.deposit-quick { display: flex; flex-wrap: wrap; gap: .4rem; }
.deposit-preview button, .deposit-preview input[type="number"], .deposit-method {
  min-block-size: 2.65rem;
  border: 1px solid var(--pv-line);
  border-radius: 8px;
  background: var(--pv-paper);
  color: var(--pv-ink);
}
.deposit-preview button {
  padding: .35rem .65rem;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}
.deposit-preview button:disabled { opacity: .6; cursor: default; }
.deposit-quick button[aria-pressed="true"], .deposit-method:has(input:checked) {
  color: var(--pv-link);
  border-color: var(--pv-link);
  background: var(--pv-soft);
}
.deposit-preview input[type="number"] { inline-size: 100%; padding: .4rem .65rem; font: inherit; }
.deposit-quick + input { margin-block-start: .1rem; }
.deposit-preview small, .deposit-empty, .deposit-reference, .deposit-figure figcaption {
  color: var(--pv-muted);
  font-size: .82rem;
}
.deposit-error { color: var(--pv-warning); }
.deposit-methods { display: grid; gap: .4rem; }
.deposit-method {
  padding: .35rem .6rem;
  overflow-wrap: anywhere;
  font-size: .88rem;
}
.deposit-method :is(input, svg) { flex: none; }
.deposit-method input { margin: 0; accent-color: var(--pv-link); }
.deposit-preview .deposit-primary {
  justify-self: start;
  border-color: transparent;
  background: #1452bd;
  color: white;
  padding-inline: .95rem;
}
.deposit-figure {
  display: grid;
  justify-items: center;
  gap: .5rem;
  text-align: center;
  padding: .75rem;
  background: var(--pv-soft);
  border: 1px dashed var(--pv-line);
  border-radius: 10px;
}
.deposit-graphic {
  display: grid;
  place-items: center;
  color: var(--pv-link);
  gap: .15rem;
}
.deposit-graphic strong { font-size: .7rem; letter-spacing: .13em; }
.deposit-status { justify-content: space-between; flex-wrap: wrap; }
.deposit-state {
  display: inline-block;
  padding: .15rem .55rem;
  border-radius: 999px;
  color: var(--pv-link);
  background: var(--pv-soft);
  font-size: .8rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}
.deposit-state[data-state='success'] { color: var(--pv-success); background: var(--pv-success-bg); }
.deposit-state:is([data-state='failed'], [data-state='expired']) { color: var(--pv-warning); background: var(--pv-warning-bg); }
.deposit-history { display: grid; gap: .7rem; }
.deposit-history ul { display: grid; padding: 0; list-style: none; }
.deposit-history li { display: grid; align-items: center; grid-template-columns: minmax(0, 1fr) auto auto; gap: .5rem; padding-block: .5rem; }
.deposit-history li + li, .deposit-history details { border-block-start: 1px solid var(--pv-line); }
.deposit-history li small { display: block; overflow-wrap: anywhere; }
.deposit-history details { padding-block-start: .6rem; }
.deposit-history summary { cursor: pointer; color: var(--pv-link); font-weight: 650; }
.deposit-history summary svg { display: inline-block; vertical-align: middle; }
.deposit-history details p { margin-block-start: .4rem; color: var(--pv-muted); }
@media (max-width: 760px) {
  .deposit-layout { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 380px) {
  .deposit-history li { grid-template-columns: minmax(0, 1fr) auto; }
  .deposit-history li .deposit-state { grid-column: 1 / -1; justify-self: start; }
}
</style>
