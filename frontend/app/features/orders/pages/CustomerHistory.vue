<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ResponsiveFilters from '../../../components/ResponsiveFilters.vue'
import { Download } from 'lucide-vue-next'
import { api, money, requestError } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

type Category = 'orders' | 'payments' | 'refunds' | 'wallet'
interface Entry { reference: string; kind: string; name: string; status: string; amount: number; created: string }
interface Filters { q: string; kind: string; status: string; start: string; end: string }
const props = defineProps<{ category: Category; only?: 'game' | 'social' }>()
const title = computed(() => props.only === 'game' ? 'ui.topupHistory' : props.only === 'social'
  ? 'ui.socialHistory' : 'customer.' + (props.category === 'orders' ? 'history' : props.category))
const { t, te, locale } = useI18n()
const session = useSession()
const testEnvironment = ref(false)
const defaults = (): Filters => ({ q: '', kind: props.only ?? '', status: '', start: '', end: '' })
const fields = ref(defaults())
const applied = ref(defaults())
const page = ref(1)
const rows = ref<Entry[]>([])
const more = ref(false)
const loaded = ref(false)
const loading = ref(false)
const exporting = ref(false)
const busy = computed(() => loading.value || exporting.value)
const error = ref('')
const exportError = ref('')
const failedRead = ref<{ filters: Filters; page: number }>()
const orderStatuses: Record<string, string[]> = {
  game: ['pending', 'success', 'canceled'],
  social: ['pending', 'processing', 'completed', 'cancelled', 'refunded'],
  shop: ['delivered', 'refunded'],
}
const statuses: Record<Category, string[]> = {
  orders: ['pending', 'processing', 'completed,success', 'cancelled,canceled', 'delivered', 'refunded'],
  payments: ['creating', 'pending', 'paid', 'failed', 'expired', 'review', 'refunded'],
  refunds: ['pending', 'refunded'],
  wallet: [],
}
const kinds = {
  orders: ['game','social','shop'],
  payments: ['demo-wallet','demo-transfer','demo_topup','test_deposit','order','game_order','shop_order'],
  refunds: ['refund','game_refund','shop_refund','test_deposit_refund'],
  wallet: [],
}
const isTestKind = (kind: string) => /^(?:demo|test)(?:[-_]|$)/i.test(kind)
const visibleKinds = computed(() => testEnvironment.value ? kinds[props.category] : kinds[props.category].filter(kind => !isTestKind(kind)))
const visibleRows = computed(() => testEnvironment.value ? rows.value : rows.value.filter(item => !isTestKind(item.kind)))
function inIsolatedFixtureEnvironment() {
  return globalThis.location?.hostname === '127.0.0.1'
    && globalThis.location?.port === '18015'
    && document.documentElement.dataset.fixtures === 'true'
}
const label = (value: string) => {
  const key = 'customer.' + value.replaceAll('-', '_')
  return te(key) || te(key, 'th') ? t(key) : value
}
const statusLabel = (value: string) => label(value.split(',')[0] ?? value)
const visibleStatuses = computed(() => props.category === 'orders'
  ? orderStatuses[fields.value.kind] ?? statuses.orders
  : statuses[props.category])

function changeKind() {
  const current = fields.value.status
  if (!current || visibleStatuses.value.includes(current)) return
  const selected = current.split(',')
  fields.value.status = visibleStatuses.value.find(status =>
    status.split(',').some(value => selected.includes(value)),
  ) ?? ''
}

function filterDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(locale.value, { dateStyle: 'medium', timeZone: 'UTC' })
}

function historyDate(value: string) {
  return new Date(value).toLocaleString(locale.value, {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok',
  })
}

const summary = computed(() => {
  const { q, kind, status, start, end } = applied.value
  return [
    { key: 'search', value: q },
    { key: 'type', value: kind && !props.only ? label(kind) : '' },
    { key: 'status', value: status ? statusLabel(status) : '' },
    { key: 'start', value: start ? filterDate(start) : '' },
    { key: 'end', value: end ? filterDate(end) : '' },
  ].filter(item => item.value)
})
const endpoint = 'customer/history/' + props.category
function query(filters: Filters, number?: number) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  if (number !== undefined) params.set('page', String(number))
  return params.toString()
}
async function load(filters = applied.value, number = page.value) {
  if (props.category === 'wallet' && !inIsolatedFixtureEnvironment()) return
  if (busy.value) return
  const requested = { ...filters, q: filters.q.trim() }
  loading.value = true
  error.value = ''
  exportError.value = ''
  failedRead.value = undefined
  try {
    const result = await api<{ items: Entry[]; more: boolean }>(endpoint + '?' + query(requested, number))
    testEnvironment.value = inIsolatedFixtureEnvironment()
    rows.value = props.category === 'wallet' && !testEnvironment.value ? [] : result.items
    more.value = result.more
    page.value = number
    applied.value = requested
    loaded.value = true
  } catch (failure) {
    error.value = (failure as Error).message
    failedRead.value = { filters: requested, page: number }
  } finally { loading.value = false }
}

function clearFilters() {
  fields.value = defaults()
  void load(fields.value, 1)
}

async function download() {
  if (['payments', 'refunds'].includes(props.category) && !testEnvironment.value) return
  if (busy.value || !loaded.value) return
  exporting.value = true
  exportError.value = ''
  try {
    const response = await fetch('/api/v1/' + endpoint + '/statement?' + query(applied.value), {
      credentials: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) {
      const data: { error?: unknown } = await response.json().catch(() => ({}))
      exportError.value = (await requestError(response.status, typeof data.error === 'string' ? data.error : undefined)) || t('common.loadError')
      return
    }
    const address = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = address; link.download = 'socialone-' + props.category + '.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(address), 1000)
  } catch { exportError.value = (await requestError()) || t('common.loadError') }
  finally { exporting.value = false }
}
onMounted(() => {
  testEnvironment.value = inIsolatedFixtureEnvironment()
  if (props.category !== 'wallet' || testEnvironment.value) void load()
})
</script>

<template>
  <div class="page-heading customer-history-heading"><h1>{{ t(title) }}</h1><p v-if="category === 'wallet' && testEnvironment">{{ t('customer.testOnly') }}</p></div>
  <section v-if="category === 'wallet' && !testEnvironment" class="surface" role="status">{{ t('customer.depositUnavailable') }}</section>
  <section v-if="category === 'wallet' && testEnvironment" class="surface section-heading customer-wallet-summary">
    <div><h2>TEST WALLET</h2><strong class="customer-balance">{{ money(session.account?.balance ?? 0) }}</strong></div>
    <LocaleLink class="primary" to="/deposit">{{ t('customer.deposit') }}</LocaleLink>
  </section>
  <ResponsiveFilters v-if="category !== 'wallet' || testEnvironment" v-slot="{ close }" :title="t('customer.filter')">
    <form class="surface customer-filters customer-history-filters" @submit.prevent="load(fields, 1); close()">
      <label>{{ t('customer.search') }}<input v-model="fields.q" type="search" maxlength="120" :disabled="busy"></label>
      <label v-if="!only && visibleKinds.length">{{ t('customer.type') }}<select v-model="fields.kind" :disabled="busy" @change="changeKind"><option value="">{{ t('customer.all') }}</option><option v-for="kind in visibleKinds" :key="kind" :value="kind">{{ label(kind) }}</option></select></label>
      <label v-if="visibleStatuses.length">{{ t('customer.status') }}<select v-model="fields.status" :disabled="busy"><option value="">{{ t('customer.all') }}</option><option v-for="status in visibleStatuses" :key="status" :value="status">{{ statusLabel(status) }}</option></select></label>
      <label>{{ t('customer.start') }}<input v-model="fields.start" type="date" :max="fields.end || undefined" :disabled="busy"></label>
      <label>{{ t('customer.end') }}<input v-model="fields.end" type="date" :min="fields.start || undefined" :disabled="busy"></label>
      <div class="button-row customer-filter-actions">
        <button class="primary" :disabled="busy">{{ t('customer.filter') }}</button>
        <button type="button" :disabled="busy" @click="clearFilters(); close()">{{ t('customer.clear') }}</button>
        <button v-if="testEnvironment || !['payments', 'refunds'].includes(category)" type="button" :disabled="busy || !loaded" @click="download"><Download :size="16" aria-hidden="true" /> {{ t('customer.csv') }}</button>
      </div>
    </form>
  </ResponsiveFilters>
  <p v-if="error" role="alert">{{ error }}</p>
  <p v-if="exportError" role="alert">{{ exportError }}</p>
  <div v-if="failedRead" class="button-row">
    <button type="button" :disabled="busy" @click="load(failedRead.filters, failedRead.page)">{{ t('customer.retry') }}</button>
  </div>
  <ul v-if="summary.length" class="customer-filter-summary" :aria-label="t('customer.filter')">
    <li v-for="item in summary" :key="item.key">{{ t('customer.' + item.key) }} · {{ item.value }}</li>
  </ul>
  <p v-if="busy && (category !== 'wallet' || testEnvironment)" role="status">{{ t('customer.loading') }}</p>
  <div v-else-if="loaded && !visibleRows.length && !failedRead && (category !== 'wallet' || testEnvironment)" class="surface customer-history-empty">
    <p role="status">{{ t(summary.length ? 'ui.noResults' : 'customer.empty') }}</p>
    <button v-if="summary.length" type="button" @click="clearFilters">{{ t('customer.clear') }}</button>
  </div>
  <article v-for="item in visibleRows" :key="item.kind + ':' + item.reference" class="surface customer-transaction customer-history-row">
    <div><h2>{{ item.name || label(item.kind) }}</h2><p class="customer-reference">#{{ item.reference }} · {{ historyDate(item.created) }}</p></div>
    <div><strong>{{ money(item.amount) }}</strong><p class="customer-status">{{ label(item.status) }}</p></div>
    <LocaleLink v-if="category === 'orders'" :to="'/history/' + item.kind + '/' + item.reference">{{ t('customer.details') }}</LocaleLink>
    <LocaleLink v-if="testEnvironment && item.kind.startsWith('test_deposit')" :to="{ path: '/deposit', query: { reference: item.reference } }">{{ t('customer.details') }}</LocaleLink>
  </article>
  <nav v-if="(category !== 'wallet' || testEnvironment) && (page > 1 || more)" class="button-row" :aria-label="t(title)">
    <button :disabled="busy || page === 1" @click="load(applied, page - 1)">{{ t('customer.previous') }}</button>
    <span>{{ t('customer.resultsPage', { number: page }) }}</span>
    <button :disabled="busy || !more" @click="load(applied, page + 1)">{{ t('customer.next') }}</button>
  </nav>
</template>

<style scoped>
.customer-history-heading { max-width: none; padding: .25rem 0; }
.customer-history-heading h1 { letter-spacing: -.025em; }
.customer-history-heading p { margin: .2rem 0 0; color: var(--secondary); }
.customer-wallet-summary { min-height: 7rem; border-inline-start: 4px solid var(--electric); background: radial-gradient(ellipse at 100% 0, var(--electric-glow), transparent 55%), var(--surface-raised); }
.customer-wallet-summary h2 { margin: 0; color: var(--secondary); font-size: .85rem; letter-spacing: .08em; }
.customer-wallet-summary .primary { min-height: 2.8rem; display: inline-flex; align-items: center; justify-content: center; padding-inline: 1rem; border-radius: var(--radius-control); text-decoration: none; font-weight: 750; }
.customer-history-filters { border-top: 2px solid color-mix(in srgb, var(--electric), var(--border) 55%); }
.customer-history-filters label { color: var(--ink); font-size: .88rem; font-weight: 650; }
.customer-filter-actions button { min-height: 2.8rem; }
.customer-filter-summary { display: flex; flex-wrap: wrap; gap: .5rem; margin: 0; padding: 0; list-style: none; }
.customer-filter-summary li { padding: .25rem .6rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--secondary); overflow-wrap: anywhere; }
.customer-history-empty p { margin-block: 0 .5rem; }
.customer-history-row { border-inline-start: 2px solid transparent; transition: border-color var(--motion-fast), transform var(--motion-fast); }
.customer-history-row:hover { border-inline-start-color: var(--electric); transform: translateY(-1px); }
.customer-history-row a:focus-visible, .customer-filter-actions button:focus-visible, .customer-history-filters input:focus-visible, .customer-history-filters select:focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
@media (max-width: 640px) {
  .customer-wallet-summary { align-items: flex-start; flex-direction: column; }
  .customer-wallet-summary > div { width: 100%; }
  .customer-filter-actions { display: grid; grid-template-columns: 1fr 1fr; }
  .customer-filter-actions .primary { grid-column: 1 / -1; }
}
</style>
