<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api, requestError } from '../../../adapters/http/api'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { useSession } from '../../../stores/session'

type Market = 'all' | 'game' | 'social' | 'shop'
type MarketSummary = {
  market: Exclude<Market, 'all'>
  orders: number
  completed_orders: number
  cancelled_orders: number
  popular_items: { name: string; completed_orders: number }[]
}
type OperationsReport = {
  start_date: string
  end_date: string
  timezone: string
  market_filter: Market
  source_class: string
  metrics_scope: string
  total_orders: number
  markets: MarketSummary[]
  comparison: { start_date: string; end_date: string; total_orders: number; markets: MarketSummary[] } | null
  status_semantics: string
  unavailable_metrics: string[]
  excluded_sources: string[]
  financial_source: string
  affiliate_conversions: string
}
type Range = { start_date: string; end_date: string }

function dateAtBangkok() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const part = Object.fromEntries(parts.map(item => [item.type, item.value]))
  return `${part.year}-${part.month}-${part.day}`
}
function shiftDate(value: string, amount: number) {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}
const today = dateAtBangkok()
const periodStart = shiftDate(today, -29)
const comparisonEnd = shiftDate(periodStart, -1)
const state = reactive({
  start_date: periodStart,
  end_date: today,
  market: 'all' as Market,
  compare: false,
  compare_start_date: shiftDate(comparisonEnd, -29),
  compare_end_date: comparisonEnd,
})
const applied = ref<{ current: Range; market: Market; comparison?: Range }>()
const report = ref<OperationsReport>()
const loading = ref(false)
const exporting = ref(false)
const error = ref('')
const status = ref('')
const expanded = ref<string[]>([])
const { t } = useI18n({ useScope: 'global' })
const session = useSession()
const label = (key: string) => t('adminCenter.analytics.' + key)
const comparisonByMarket = computed(() => new Map((report.value?.comparison?.markets ?? []).map(item => [item.market, item])))
const unavailableLabels: Record<string, string> = {
  customer_growth: 'customerGrowth', active_customers: 'activeCustomers', search_keywords: 'searchKeywords',
  conversion_funnel: 'conversionFunnel', failed_checkout_events: 'failedCheckoutEvents',
  content_views_or_conversion: 'contentPerformance', affiliate_clicks: 'affiliateClicks',
  confirmed_affiliate_conversions: 'confirmedAffiliateConversions', affiliate_commission: 'affiliateCommission',
  shop_order_metrics: 'shopOrderMetrics',
}
function metricLabel(metric: string) {
  const key = unavailableLabels[metric]
  return key ? label('metrics.' + key) : metric.replaceAll('_', ' ')
}
function marketLabel(market: string) { return label('markets.' + market) }
function inclusiveDays(range: Range) {
  if (!range.start_date || !range.end_date) return Infinity
  return Math.round((Date.parse(`${range.end_date}T00:00:00Z`) - Date.parse(`${range.start_date}T00:00:00Z`)) / 86_400_000) + 1
}
const rangeError = computed(() => {
  const current = { start_date: state.start_date, end_date: state.end_date }
  if (inclusiveDays(current) < 1) return label('invalidRange')
  if (inclusiveDays(current) > 366) return label('rangeLimit')
  if (state.compare) {
    const comparison = { start_date: state.compare_start_date, end_date: state.compare_end_date }
    if (inclusiveDays(comparison) < 1) return label('invalidComparisonRange')
    if (inclusiveDays(comparison) > 366) return label('rangeLimit')
  }
  return ''
})
function queryString(query: NonNullable<typeof applied.value>, format?: 'csv') {
  const params = new URLSearchParams({
    start_date: query.current.start_date,
    end_date: query.current.end_date,
    market: query.market,
  })
  if (query.comparison) {
    params.set('compare_start_date', query.comparison.start_date)
    params.set('compare_end_date', query.comparison.end_date)
  }
  if (format) params.set('format', format)
  return params.toString()
}
async function load() {
  if (rangeError.value) { error.value = rangeError.value; return }
  const query = {
    current: { start_date: state.start_date, end_date: state.end_date },
    market: state.market,
    ...(state.compare ? { comparison: { start_date: state.compare_start_date, end_date: state.compare_end_date } } : {}),
  }
  applied.value = query
  loading.value = true; error.value = ''; status.value = ''; report.value = undefined; expanded.value = []
  try {
    report.value = await api<OperationsReport>('analytics/operations?' + queryString(query))
  } catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}
async function exportCsv() {
  if (!applied.value || !report.value || exporting.value) return
  exporting.value = true; error.value = ''; status.value = ''
  try {
    const response = await fetch('/api/v1/analytics/operations?' + queryString(applied.value, 'csv'), {
      credentials: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(15_000),
    }).catch(async failure => { throw new Error(await requestError(), { cause: failure }) })
    if (!response.ok) {
      const body: { error?: unknown } = await response.json().catch(() => ({}))
      const detail = typeof body.error === 'string' ? body.error : undefined
      throw new Error(await requestError(response.status, detail))
    }
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = 'socialone-operations-analytics.csv'
    anchor.hidden = true
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
    status.value = label('exported')
  } catch (failure) { error.value = (failure as Error).message }
  finally { exporting.value = false }
}
function toggleDetails(market: string) {
  expanded.value = expanded.value.includes(market)
    ? expanded.value.filter(item => item !== market)
    : [...expanded.value, market]
}
function comparisonValue(market: string, key: 'orders' | 'completed_orders' | 'cancelled_orders') {
  return comparisonByMarket.value.get(market as MarketSummary['market'])?.[key] ?? 0
}
onMounted(() => { void load() })
</script>

<template>
  <section class="analytics-center" :aria-busy="loading || exporting">
    <p class="analytics-intro">{{ label('intro') }}</p>
    <form class="analytics-filters" data-testid="date-range-form" @submit.prevent="load">
      <label>{{ label('startDate') }}<input v-model="state.start_date" type="date" required></label>
      <label>{{ label('endDate') }}<input v-model="state.end_date" type="date" required></label>
      <label>{{ label('market') }}
        <select v-model="state.market" data-testid="market-filter">
          <option value="all">{{ marketLabel('all') }}</option>
          <option value="game">{{ marketLabel('game') }}</option>
          <option value="social">{{ marketLabel('social') }}</option>
          <option value="shop">{{ marketLabel('shop') }}</option>
        </select>
      </label>
      <label class="analytics-compare-toggle"><input v-model="state.compare" data-testid="compare-enabled" type="checkbox">{{ label('compare') }}</label>
      <template v-if="state.compare">
        <label>{{ label('comparisonStart') }}<input v-model="state.compare_start_date" type="date" required></label>
        <label>{{ label('comparisonEnd') }}<input v-model="state.compare_end_date" type="date" required></label>
      </template>
      <p v-if="rangeError" class="analytics-validation" role="alert">{{ rangeError }}</p>
      <button class="primary" type="submit" :disabled="loading || !!rangeError">{{ label('apply') }}</button>
    </form>
    <p v-if="loading" role="status">{{ label('loading') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="status" role="status">{{ status }}</p>
    <template v-if="report && !loading">
      <div class="analytics-source" data-testid="source-class">
        <strong>{{ label('sourceClass') }}: {{ report.source_class }}</strong>
        <span>{{ report.source_class === 'SIMULATED' ? label('simulatedNotice') : label('fixtureNotice') }}</span>
      </div>
      <p class="analytics-scope">{{ label('scopeNotice') }}</p>
    <LocaleLink v-if="session.account?.permissions.includes('finance')" class="analytics-finance-link" to="/admin-market?tab=finance">{{ label('financialReportLink') }}</LocaleLink>
      <p class="analytics-semantics">{{ label('statusSemantics') }}</p>
      <p class="analytics-total">{{ label('totalOrders') }}: <strong>{{ report.total_orders }}</strong>
        <span v-if="report.comparison" data-testid="comparison-total"> · {{ label('comparisonTotal') }}: {{ report.comparison.total_orders }}</span>
      </p>
      <div v-if="!report.markets.length" role="status">{{ label('empty') }}</div>
      <div v-else class="analytics-table-wrap" tabindex="0" role="region" :aria-label="label('tableLabel')">
        <table>
          <thead><tr>
            <th scope="col">{{ label('market') }}</th>
            <th scope="col">{{ label('orders') }}</th>
            <th scope="col">{{ label('completedOrders') }}</th>
            <th scope="col">{{ label('cancelledOrders') }}</th>
            <template v-if="report.comparison">
              <th scope="col">{{ label('comparisonOrders') }}</th>
              <th scope="col">{{ label('comparisonCompleted') }}</th>
              <th scope="col">{{ label('comparisonCancelled') }}</th>
            </template>
            <th scope="col">{{ label('details') }}</th>
          </tr></thead>
          <tbody>
            <template v-for="row in report.markets" :key="row.market">
              <tr>
                <th scope="row">{{ marketLabel(row.market) }}</th>
                <td>{{ row.orders }}</td><td>{{ row.completed_orders }}</td><td>{{ row.cancelled_orders }}</td>
                <template v-if="report.comparison">
                  <td>{{ comparisonValue(row.market, 'orders') }}</td>
                  <td>{{ comparisonValue(row.market, 'completed_orders') }}</td>
                  <td>{{ comparisonValue(row.market, 'cancelled_orders') }}</td>
                </template>
                <td><button type="button" :data-testid="`market-${row.market}-details`" :aria-expanded="expanded.includes(row.market)" @click="toggleDetails(row.market)">
                  {{ expanded.includes(row.market) ? label('hideDetails') : label('showDetails') }}
                </button></td>
              </tr>
              <tr v-if="expanded.includes(row.market)" class="analytics-detail-row">
                <td :colspan="report.comparison ? 8 : 5">
                  <strong>{{ label('popularItems') }}</strong>
                  <ul v-if="row.popular_items.length">
                    <li v-for="item in row.popular_items" :key="item.name">{{ item.name }} · {{ item.completed_orders }}</li>
                  </ul>
                  <p v-else>{{ label('noItems') }}</p>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <section class="analytics-unavailable" aria-labelledby="analytics-unavailable-heading">
        <h3 id="analytics-unavailable-heading">{{ label('unavailable') }}</h3>
        <p>{{ label('unavailableReason') }}</p>
        <ul><li v-for="metric in report.unavailable_metrics" :key="metric">{{ metricLabel(metric) }}</li></ul>
        <p v-if="report.excluded_sources.length">{{ label('excludedSources') }} {{ report.excluded_sources.join(' · ') }}</p>
      </section>
      <button data-testid="export-csv" type="button" :disabled="exporting || !applied" @click="exportCsv">
        {{ exporting ? label('exporting') : label('exportCsv') }}
      </button>
    </template>
  </section>
</template>

<style scoped>
.analytics-center { display: grid; gap: var(--space-grid); min-inline-size: 0; }
.analytics-intro, .analytics-scope, .analytics-semantics, .analytics-unavailable p { color: var(--secondary); }
.analytics-filters { display: flex; flex-wrap: wrap; align-items: end; gap: var(--space-grid); padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface-sunken); }
.analytics-filters label { flex: 1 1 9rem; display: grid; gap: .25rem; color: var(--secondary); font-size: .83rem; font-weight: 700; }
.analytics-filters input:not([type="checkbox"], [type="date"]), .analytics-filters input[type="date"], .analytics-filters select { min-block-size: var(--control-min-size); max-inline-size: 100%; }
.analytics-compare-toggle { display: flex !important; align-items: center; gap: .5rem !important; }
.analytics-compare-toggle input { min-inline-size: 1.2rem; min-block-size: 1.2rem; }
.analytics-validation { flex-basis: 100%; color: var(--alert); }
.analytics-source { display: grid; gap: .3rem; padding: var(--space-panel); border-inline-start: .25rem solid var(--electric); background: var(--electric-glow); }
.analytics-table-wrap { max-inline-size: 100%; overflow: auto; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); }
.analytics-table-wrap table { inline-size: 100%; border-collapse: collapse; }
.analytics-table-wrap th, .analytics-table-wrap td { padding: .5rem .65rem; border-block-end: 1px solid var(--border); text-align: start; }
.analytics-table-wrap thead { background: var(--surface-sunken); }
.analytics-detail-row td { background: var(--surface-sunken); }
.analytics-detail-row ul { margin-block: .5rem 0; padding-inline-start: 1.5rem; }
.analytics-unavailable { padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); }
.analytics-unavailable h3 { margin-block-start: 0; }
.analytics-total { font-size: 1.1rem; }
@media (max-width: 880px), (any-pointer: coarse) {
  .analytics-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); }
  .analytics-filters :is(button, input, select) { min-block-size: max(44px, var(--control-min-size)); }
}
</style>
