<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, money } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import FinancialReport from './FinancialReport.vue'
const session = useSession()
interface Sale { id: number; user_id: number; product_name: string; total: number; cost: number; state: string; refund_reason: string | null }
const report = ref<{ orders: Sale[]; totals: { orders: number; test_sales: number; test_refunds: number; estimated_test_margin: number; delivered_code_cost: number; net_test_sales: number } }>()
const selected = ref<number>()
const reason = ref('')
const coupon = ref('')
const discount = ref(5)
const active = ref(true)
const busy = ref(false)
const error = ref('')
const status = ref(false)
async function load() { report.value = await api('shop/staff/sales') }

async function refresh() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try { await load() }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}

onMounted(refresh)
async function submit(path: string, body: object) {
  if (busy.value) return
  busy.value = true; error.value = ''; status.value = false
  try {
    await api(path, { body, csrf: session.account?.csrf })
    selected.value = undefined
    status.value = true
    report.value = undefined
    await load()
  }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
</script>
<template>
  <FinancialReport />
  <section class="surface finance-panel" :aria-busy="busy">
    <h2>{{ $t('shopFinance.001') }}</h2>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ $t('shopFinance.016') }}</p>
    <button v-if="error && !report" type="button" :disabled="busy" @click="refresh">{{ $t('ui.retry') }}</button>
    <p v-if="report" class="finance-summary">{{ report.totals.orders }} {{ $t('shopFinance.002') }} {{ money(report.totals.test_sales) }} · {{ $t('shopFinance.003') }} {{ money(report.totals.test_refunds) }} · {{ $t('shopFinance.004') }} {{ money(report.totals.estimated_test_margin) }}</p>
    <p>{{ $t('shopFinance.005') }}</p>
    <form class="finance-form grid sm:grid-cols-2" @submit.prevent="submit('admin/coupon', { code: coupon.toUpperCase(), discount, active: active ? 1 : 0 })">
      <label>{{ $t('shopFinance.006') }}<input v-model="coupon" pattern="[A-Za-z0-9_-]{2,30}" required></label><label>{{ $t('shopFinance.007') }}<input v-model.number="discount" type="number" min="1" max="50" required></label>
      <label class="inline-choice"><input v-model="active" type="checkbox">{{ $t('shopFinance.008') }}</label><button :disabled="busy">{{ $t('shopFinance.009') }}</button>
    </form>
    <article v-for="sale in report?.orders" :key="sale.id" class="surface finance-sale">
      <h3>#{{ sale.id }} · {{ sale.product_name }}</h3><p>{{ $t('shopFinance.010') }} #{{ sale.user_id }} · {{ money(sale.total) }} · {{ sale.state }}</p><p v-if="sale.refund_reason">{{ $t('shopFinance.011') }}: {{ sale.refund_reason }}</p>
      <button v-if="sale.state === 'delivered' && selected !== sale.id" :disabled="busy" @click="selected = sale.id; reason = ''">{{ $t('shopFinance.012') }}</button>
      <form v-if="selected === sale.id" @submit.prevent="submit('shop/staff/orders/' + sale.id + '/refund', { reason })"><label>{{ $t('shopFinance.013') }}<textarea v-model="reason" minlength="10" maxlength="1000" required></textarea></label><p>{{ $t('shopFinance.014') }}</p><button :disabled="busy">{{ $t('shopFinance.015') }}</button><button type="button" :disabled="busy" @click="selected = undefined">{{ $t('ui.cancel') }}</button></form>
    </article>
  </section>
</template>

<style scoped>
.finance-panel,
.finance-sale {
  min-inline-size: 0;
  padding: var(--space-panel);
  overflow-wrap: anywhere;
}

.finance-panel {
  display: grid;
  gap: var(--space-grid);
}

.finance-summary {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem .65rem;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.finance-form,
.finance-sale form {
  min-inline-size: 0;
  gap: var(--space-grid);
}

.finance-panel label {
  display: grid;
  align-content: start;
  gap: .3rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.finance-panel :is(input:not([type="checkbox"]), textarea) {
  box-sizing: border-box;
  inline-size: 100%;
  max-inline-size: 100%;
  min-block-size: var(--touch-control);
}

.finance-panel textarea {
  min-block-size: 6rem;
  resize: vertical;
}

.finance-panel :is(button, .inline-choice) {
  min-block-size: var(--touch-control);
}

.finance-panel .inline-choice {
  display: flex;
  align-items: center;
  gap: .5rem;
}

.finance-panel :is(button, input, textarea) {
  max-inline-size: 100%;
}

.finance-sale {
  display: grid;
  gap: var(--space-grid);
}

.finance-sale > :is(h3, p) {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.finance-sale form {
  display: grid;
}

@media (min-width: 40rem) {
  .finance-form > button {
    justify-self: start;
  }
}
</style>
