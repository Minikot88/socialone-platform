<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'

const { t, locale } = useI18n()

interface Posting {
  book: string
  source_table: string
  source_id: string
  kind: string
  reference: string
  currency: string
  amount: string
  debit_account: string
  credit_account: string
  occurred_at: string
}

interface FinancialReport {
  first_day: string
  next_day: string
  currency: string
  test_sales: string
  test_refunds: string
  test_revenue: string
  inventory_cost: string
  estimated_test_cost: string
  test_gross_profit: string
  actuals_included: boolean
  actual_payments: string
  actual_refunds: string
  actual_provider_cost: string
  reserved_test_wallet: string
  ledger_differences: number
  review_count: number
  journal_count: number
  journal: Posting[]
  provider_balances: Record<string, { currency: string; amount: string; checked: string }>
  stock_reservations: Record<string, number>
  anomalies: { severity: string; issue: string; reference: string; user_id: number | null }[]
}

const period = ref<'day' | 'week' | 'month' | 'year' | 'custom'>('day')
const date = ref('')
const startDate = ref('')
const endDate = ref('')
const report = ref<FinancialReport>()
const error = ref('')
const busy = ref(false)
const offset = ref(0)
type ReportFilters = { period: typeof period.value; date: string; startDate: string; endDate: string }
const appliedFilters = ref<ReportFilters>()
const filtersChanged = computed(() => !appliedFilters.value ||
  period.value !== appliedFilters.value.period || date.value !== appliedFilters.value.date ||
  startDate.value !== appliedFilters.value.startDate || endDate.value !== appliedFilters.value.endDate)
const totals = computed(() => {
  const summary = report.value
  if (!summary) return []

  const metrics: [string, string][] = [
    [t('financeReport.metrics.testSales'), summary.test_sales],
    [t('financeReport.metrics.testRefunds'), summary.test_refunds],
    [t('financeReport.metrics.testRevenue'), summary.test_revenue],
    [t('financeReport.metrics.inventoryCost'), summary.inventory_cost],
    [t('financeReport.metrics.estimatedTestCost'), summary.estimated_test_cost],
    [t('financeReport.metrics.estimatedTestGrossProfit'), summary.test_gross_profit],
    [t('financeReport.metrics.reservedWallet'), summary.reserved_test_wallet],
  ]
  if (summary.actuals_included === true) {
    metrics.push(
      [t('financeReport.metrics.actualPayments'), summary.actual_payments],
      [t('financeReport.metrics.actualRefunds'), summary.actual_refunds],
      [t('financeReport.metrics.actualProviderCost'), summary.actual_provider_cost],
    )
  }
  return metrics
})
const localTime = computed(() => new Intl.DateTimeFormat(locale.value, {
  timeZone: 'Asia/Bangkok', dateStyle: 'short', timeStyle: 'short',
}))
const reportDate = computed(() => new Intl.DateTimeFormat(locale.value, {
  timeZone: 'Asia/Bangkok', dateStyle: 'medium',
}))
function formatReportDate(value: string) {
  // Report bounds are date-only Bangkok business dates, so avoid parsing them as UTC.
  return reportDate.value.format(new Date(`${value}T12:00:00+07:00`))
}

async function load(pageOffset?: number) {
  if (busy.value) return
  const isNewReport = pageOffset === undefined
  const filters = isNewReport ? {
    period: period.value, date: date.value, startDate: startDate.value, endDate: endDate.value,
  } : appliedFilters.value
  if (!filters || (!isNewReport && filtersChanged.value)) return
  if (filters.period === 'custom') {
    if (!filters.startDate || !filters.endDate || filters.startDate > filters.endDate) {
      error.value = t('financeReport.range.invalid')
      return
    }
    const days = (Date.parse(`${filters.endDate}T00:00:00Z`) - Date.parse(`${filters.startDate}T00:00:00Z`)) / 86_400_000
    if (days > 365) {
      error.value = t('financeReport.range.tooLong')
      return
    }
  }
  busy.value = true
  error.value = ''
  const from = pageOffset ?? 0
  const params = new URLSearchParams({ period: filters.period, offset: String(from) })
  if (filters.period === 'custom') {
    params.set('start_date', filters.startDate)
    params.set('end_date', filters.endDate)
  } else {
    // An undated request uses the current Bangkok date. Keep paging within the returned period.
    const asOf = filters.date || (isNewReport ? undefined : report.value?.first_day)
    if (asOf) params.set('as_of', asOf)
  }
  try {
    report.value = await api<FinancialReport>('finance/report?' + params.toString())
    if (isNewReport) appliedFilters.value = filters
    offset.value = from
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    busy.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <section class="surface financial-report" :aria-busy="busy">
    <h2 class="report-heading">{{ t('financeReport.title') }}</h2>
    <form class="report-filters" @submit.prevent="load()">
      <label>{{ t('financeReport.period.label') }}<select v-model="period"><option value="day">{{ t('financeReport.period.day') }}</option><option value="week">{{ t('financeReport.period.week') }}</option><option value="month">{{ t('financeReport.period.month') }}</option><option value="year">{{ t('financeReport.period.year') }}</option><option value="custom">{{ t('financeReport.period.custom') }}</option></select></label>
      <template v-if="period === 'custom'"><label>{{ t('financeReport.range.start') }}<input v-model="startDate" type="date" required></label><label>{{ t('financeReport.range.end') }}<input v-model="endDate" type="date" required></label></template>
      <label v-else>{{ t('financeReport.date.label') }}<input v-model="date" type="date"></label>
      <button :disabled="busy">{{ t('financeReport.submit') }}</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="report">
      <p>{{ t('financeReport.bounds', { first: formatReportDate(report.first_day), next: formatReportDate(report.next_day) }) }}</p>
      <dl class="report-metrics">
        <div v-for="[label, amount] of totals" :key="label" class="report-metric"><dt>{{ label }}</dt><dd dir="ltr">{{ amount }} {{ report.currency }}</dd></div>
      </dl>
      <div class="report-providers">
        <div v-for="provider in ['24term', '24social']" :key="provider" class="report-provider">
          <h3>{{ t('financeReport.provider.balance', { provider }) }}</h3>
          <p v-if="report.provider_balances[provider]">
            {{ report.provider_balances[provider].amount }} {{ report.provider_balances[provider].currency }}
            · {{ localTime.format(new Date(report.provider_balances[provider].checked)) }}
          </p>
          <p v-else>{{ t('financeReport.provider.empty') }}</p>
        </div>
      </div>
      <p class="report-summary">{{ t('financeReport.stock.reserve') }} {{ report.stock_reservations.reserve ?? 0 }} ·
        {{ t('financeReport.stock.capture') }} {{ report.stock_reservations.capture ?? 0 }} ·
        {{ t('financeReport.stock.release') }} {{ report.stock_reservations.release ?? 0 }} ·
        {{ t('financeReport.stock.expire') }} {{ report.stock_reservations.expire ?? 0 }}</p>
      <h3>{{ t('financeReport.anomalies.title') }}</h3>
      <p class="report-summary">{{ t('financeReport.anomalies.differences') }} {{ report.ledger_differences }} ·
        {{ t('financeReport.anomalies.review') }} {{ report.review_count }}</p>
      <ul v-if="report.anomalies.length" class="report-anomalies">
        <li v-for="(item, index) in report.anomalies" :key="index">
          {{ item.issue }} · {{ item.reference }}<span v-if="item.user_id"> · {{ t('financeReport.anomalies.account', { id: item.user_id }) }}</span>
        </li>
      </ul>
      <h3>{{ t('financeReport.journal.title', { count: report.journal_count }) }}</h3>
      <div v-if="report.journal.length" class="report-table-scroll" tabindex="0" :aria-label="t('financeReport.journal.title', { count: report.journal_count })">
        <table class="report-table">
          <thead><tr><th scope="col">{{ t('financeReport.journal.time') }}</th><th scope="col">{{ t('financeReport.journal.accountReference') }}</th><th scope="col">{{ t('financeReport.journal.debit') }}</th><th scope="col">{{ t('financeReport.journal.credit') }}</th><th scope="col">{{ t('financeReport.journal.amount') }}</th></tr></thead>
          <tbody>
            <tr v-for="entry in report.journal" :key="entry.source_table + '/' + entry.source_id">
              <td>{{ localTime.format(new Date(entry.occurred_at)) }}</td>
              <td class="report-reference">{{ entry.book }} · {{ entry.kind }} · {{ entry.reference }}</td>
              <td class="report-reference">{{ entry.debit_account }}</td><td class="report-reference">{{ entry.credit_account }}</td>
              <td dir="ltr" class="report-amount">{{ entry.amount }} {{ entry.currency }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="report.journal_count > 100" class="report-pagination">
        <button :disabled="busy || filtersChanged || offset === 0" @click="load(offset - 100)">{{ t('financeReport.pagination.previous') }}</button>
        <button :disabled="busy || filtersChanged || offset + 100 >= report.journal_count" @click="load(offset + 100)">{{ t('financeReport.pagination.next') }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.financial-report { display: grid; gap: var(--space-grid); min-inline-size: 0; }
.report-heading, .financial-report h3, .financial-report p, .report-anomalies { min-inline-size: 0; overflow-wrap: anywhere; }
.report-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); align-items: end; gap: var(--space-grid); }
.report-filters label { min-inline-size: 0; }
.report-filters :is(input, select), .report-filters button,
.report-pagination button { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.report-metrics, .report-providers { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: var(--space-grid); margin: 0; }
.report-metric, .report-provider { min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); }
.report-metric dt { overflow-wrap: anywhere; }
.report-metric dd { margin: .3rem 0 0; font-variant-numeric: tabular-nums; font-weight: 650; overflow-wrap: anywhere; }
.report-provider h3 { margin-block: 0 .35rem; overflow-wrap: anywhere; }
.report-summary { margin: 0; }
.report-anomalies { margin-block: 0; padding-inline-start: 1.25rem; }
.report-anomalies li { overflow-wrap: anywhere; }
.report-table-scroll { max-inline-size: 100%; overflow: auto; overscroll-behavior-inline: contain; border: 1px solid var(--border); border-radius: var(--radius-control); }
.report-table { inline-size: 100%; min-inline-size: 42rem; border-collapse: collapse; }
.report-table th, .report-table td { padding: .55rem .65rem; text-align: start; vertical-align: top; }
.report-table th { white-space: normal; }
.report-table td { overflow-wrap: anywhere; }
.report-table .report-reference { min-inline-size: 8rem; }
.report-table .report-amount { white-space: nowrap; text-align: end; font-variant-numeric: tabular-nums; }
.report-pagination { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: var(--space-grid); }
@media (min-width: 48rem) {
  .report-filters { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .report-pagination { display: flex; flex-wrap: wrap; }
  .report-pagination button { inline-size: auto; min-inline-size: var(--touch-control); }
}
</style>
