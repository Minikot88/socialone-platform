<script setup lang="ts">
import { LayoutDashboard } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, money } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import AdminRecordForm from '../components/AdminRecordForm.vue'
import WebsiteManager from '../components/WebsiteManager.vue'
import MarketManager from '../components/MarketManager.vue'
import ContentStudio from '../components/ContentStudio.vue'
import BusinessSettings from '../components/BusinessSettings.vue'
import ProviderOperations from '../components/ProviderOperations.vue'
import DataSources from '../components/DataSources.vue'
import AnalyticsCenter from '../components/AnalyticsCenter.vue'
import { useI18n } from 'vue-i18n'

type Value = string | number | boolean | string[] | null
type Row = Record<string, Value> & { id: string; label: string; status: string }
type Menu = { id: string; bulk: boolean; editor: string | null }
type Control = 'website' | 'merchandising' | 'studio' | 'business' | 'operations' | 'sources'
type Result = { rows: Row[]; total: number; page: number; size: number }
type SecurityEvent = { event_id: string; outcome: 'success' | 'failure'; created_at: string }
type SecurityPage = { events: SecurityEvent[]; total: number; page: number; size: number }
type SystemCheck = {
  component: string
  status: 'OK' | 'DEGRADED' | 'UNAVAILABLE' | 'NOT_CHECKED'
  source: string | null
  checked_at: string | null
  latency_ms: number | null
  reason: string | null
  counts: Record<string, number>
  latest_at: string | null
}
type SystemStatus = { revision: string | null; database: string; mode: string; imported: boolean | null; observed_at: string; checks: SystemCheck[] }
const systemSources: Record<string, string> = {
  redis_ping: 'Redis PING', redis_llen: 'Redis LLEN', market_outbox: 'market_outbox',
  provider_schedule_records: 'admin_provider_schedules',
}
const groups = [
  { label: 'group.business', menus: { dashboard: 'menu.dashboard', reports: 'menu.reports' } },
  { label: 'group.customers', menus: { customers: 'menu.customers', roles: 'menu.roles', membership: 'menu.membership', support: 'menu.support' } },
  { label: 'group.catalog', menus: { providers: 'menu.providers', games: 'menu.games', packages: 'menu.packages', services: 'menu.services', products: 'menu.products', inventory: 'menu.inventory' } },
  { label: 'group.orders', menus: { orders: 'menu.orders', payments: 'menu.payments', wallets: 'menu.wallets', refunds: 'menu.refunds', pricing: 'menu.pricing', promotions: 'menu.promotions' } },
  { label: 'group.content', menus: { content: 'menu.content', seo: 'menu.seo', notifications: 'menu.notifications', system: 'menu.system', security: 'securityCenter.menu' } },
]
const nameKeys = Object.assign({}, ...groups.map(group => group.menus), {
  reviews: 'menu.reviews', images: 'menu.images',
}) as Record<string, string>
const controlComponents = { website: WebsiteManager, merchandising: MarketManager, studio: ContentStudio,
  business: BusinessSettings, operations: ProviderOperations, sources: DataSources }
const metricKeys = new Map([
  ['audit', 'metrics.audit'],
  ['customers', 'metrics.customers'],
  ['catalog', 'metrics.catalog'],
  ['orders', 'menu.orders'],
  ['payments', 'metrics.payments'],
  ['sales', 'metrics.sales'],
  ['support', 'metrics.support'],
])
const fieldKeys: Record<string, string> = {
  id: 'field.id', label: 'field.label', status: 'field.status', price: 'field.price', cost: 'field.cost', previous_price: 'field.previousPrice',
  total: 'field.total', amount: 'field.amount', balance: 'field.balance', stock: 'field.stock', updated: 'field.updated',
  markup_bps: 'field.markup', interval_minutes: 'field.interval', next_run_at: 'field.nextRun',
  last_attempt_at: 'field.lastAttempt', last_outcome: 'field.lastOutcome', product_id: 'field.productId', actor_id: 'field.actorId',
  submitted_at: 'field.submitted', decided_at: 'field.decided', publish_at: 'field.publishAt',
  channel: 'field.channel', recipients: 'field.recipients', attempts: 'field.attempts',
  last_error: 'field.lastError', last_failure_at: 'field.lastFailure',
}
const statusKeys: Record<string, string> = {
  active: 'status.active', suspended: 'status.suspended', published: 'status.published', draft: 'status.draft',
  scheduled: 'status.scheduled', pending: 'status.pending', approved: 'status.approved', rejected: 'status.rejected',
  superseded: 'status.superseded', disabled: 'status.disabled', archived: 'status.archived', ok: 'status.ok',
}
const bulkKeys: Record<string, string> = {
  customers: 'bulk.suspend', packages: 'bulk.unpublish', services: 'bulk.unpublish',
  products: 'bulk.archive', promotions: 'bulk.disablePromotion', content: 'bulk.archive', images: 'bulk.disableImages',
}
const { t, locale } = useI18n()
const label = (key: string) => t('adminCenter.' + key)
const metricLabel = (row: Row) => {
  const key = metricKeys.get(row.id)
  return key ? label(key) : row.label
}
const name = (key: string) => label(nameKeys[key] ?? key)
const field = (key: string) => fieldKeys[key] ? label(fieldKeys[key]) : key
const statusLabel = (key: string) => statusKeys[key] ? label(statusKeys[key]) : key
const bulkLabel = (key: string) => label(bulkKeys[key] ?? key)
const filterOptions: Record<string, string[]> = {
  customers: ['active','suspended'], providers: ['default','scheduled','paused'],
  games: ['available','unavailable'], packages: ['published','draft','unavailable'],
  services: ['published','draft','approved','disabled','restricted','unavailable'], products: ['draft','published','archived'],
  inventory: ['available','reserved','delivered','withdrawn'],
  orders: ['pending','processing','completed','cancelled','success','canceled','delivered','refunded'],
  payments: ['demo','creating','pending','expired','failed','paid','review','refunded'],
  wallets: ['active','suspended'], refunds: ['requested','refunded','review'], pricing: ['current','changed'],
  promotions: ['active','scheduled','expired','disabled'], content: ['draft','scheduled','published','archived'],
  images: ['pending','approved','disabled'], notifications: ['queued','retrying','delivered','skipped','failed'],
  support: ['open','closed','in_progress','waiting_customer'],
  seo: ['DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED','redirect:301','redirect:308','sitemap','excluded'],
  reports: ['orders','delivered','refunded','demo','sandbox_paid','open'],
  reviews: ['pending','approved','rejected','superseded'],
}
const session = useSession()
const route = useRoute()
const router = useRouter()
const available = ref<Menu[]>([])
const controls = ref<Control[]>([])
const info = ref({ review: false, approve: false })
const active = ref('dashboard')
const listing = ref<Result>()
const q = ref('')
const state = ref('')
const sort = ref('id')
const direction = ref('asc')
const page = ref(1)
const size = ref(25)
const selected = ref<string[]>([])
const record = ref<Row>()
const showForm = ref(false)
const publishAt = ref('')
const review = ref<{ draft: Record<string, Value>; can_decide: boolean; changed: boolean }>()
const imagePreview = ref(false)
const system = ref<SystemStatus>()
const systemBusy = ref(false)
const systemError = ref<'denied' | 'error'>()
const systemChecks = computed(() => system.value?.checks ?? [])
const systemDegraded = computed(() => systemChecks.value.some(check => check.status === 'DEGRADED' || check.status === 'UNAVAILABLE'))
let lastSystemRequest = 0
const securityPage = ref<SecurityPage>()
const securityDenied = ref(false)
const busy = ref(false)
const saving = ref(false)
const error = ref('')
const status = ref('')
const refreshFailure = ref(false)
let lastRequest = 0
const rights = computed(() => session.account?.permissions ?? [])
const menu = computed(() => active.value === 'images'
  ? { id: 'images', bulk: true, editor: 'assets' }
  : available.value.find(item => item.id === active.value))
const isControl = computed(() => controls.value.includes(active.value as Control))
const controlName = (key: Control) => label('controls.' + key)
const columns = computed(() => Object.keys(listing.value?.rows[0] ?? {}).filter(key =>
  !['description','external_id','minimum_price','reference'].includes(key) || active.value === 'reviews'))
const canCreate = computed(() => ['roles','services','promotions'].includes(active.value) ||
  (active.value === 'membership' && rights.value.includes('users') && rights.value.includes('finance')))
const canEdit = computed(() => ['customers','roles','providers','games','packages','services','inventory','orders','payments','wallets','refunds','pricing','promotions'].includes(active.value) ||
  (active.value === 'membership' && rights.value.includes('users') && rights.value.includes('finance')))
const hasRowAction = computed(() => canEdit.value || menu.value?.editor ||
  ['reviews', 'services', 'images', 'content', 'products', 'notifications'].includes(active.value))
const canSubmit = computed(() => record.value && ['products','services','content','images'].includes(active.value)
  && (active.value === 'images' ? record.value.status === 'pending' : record.value.status === 'draft')
  && !record.value.id.startsWith('social:'))
function draftFilters() {
  return { q: q.value, status: state.value, sort: sort.value, direction: direction.value }
}
// Pagination, export and post-edit reloads must use the submitted filters.
const applied = ref(draftFilters())
const params = computed(() => new URLSearchParams({
  ...applied.value, page: String(page.value), size: String(size.value),
}).toString())
function applyFilters() {
  applied.value = draftFilters()
  page.value = 1
  return load()
}

function format(key: string, value: Value, row?: Row) {
  if (value === null) return '—'
  if (key === 'status' || key === 'last_outcome') return statusLabel(String(value))
  if (typeof value === 'number' && (['price','previous_price','balance','amount','promotion','minimum_profit'].includes(key) ||
    (key === 'cost' && active.value !== 'packages'))) return money(value)
  if (key === 'cost' && typeof value === 'string' && active.value === 'packages') return value + ' THB'
  if (typeof value === 'string' && (key === 'updated' || key.endsWith('_at'))) {
    return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  }
  if (key === 'label' && active.value === 'reviews') return name(String(value))
  if (key === 'label' && !value) return row?.id ?? '—'
  return Array.isArray(value) ? value.join(', ') : String(value)
}
async function load(isRefreshRetry = false): Promise<boolean> {
  const seq = ++lastRequest
  if (active.value === 'reports') {
    if (!isRefreshRetry) refreshFailure.value = false
    busy.value = false; error.value = ''; listing.value = undefined; selected.value = []; record.value = undefined; showForm.value = false
    return true
  }
  if (controls.value.includes(active.value as Control)) {
    if (!isRefreshRetry) refreshFailure.value = false
    busy.value = false; error.value = ''; listing.value = undefined; selected.value = []; record.value = undefined; showForm.value = false
    return true
  }
  if (!isRefreshRetry) refreshFailure.value = false
  busy.value = true; error.value = ''; selected.value = []; record.value = undefined; showForm.value = false; review.value = undefined
  securityDenied.value = false
  try {
    if (active.value === 'security') {
      const query = new URLSearchParams({ page: String(page.value), size: String(size.value) })
      const result = await api<SecurityPage>('admin-center/security/audit?' + query)
      if (seq === lastRequest) { securityPage.value = result; listing.value = undefined; refreshFailure.value = false }
      return seq === lastRequest
    }
    const target = active.value === 'reviews' ? 'reviews' : 'lists/' + active.value
    const result = await api<Result>('admin-center/' + target + '?' + params.value)
    if (seq === lastRequest) { listing.value = result; securityPage.value = undefined; refreshFailure.value = false }
    return seq === lastRequest
  } catch (failure) {
    if (seq === lastRequest) {
      error.value = (failure as Error).message; listing.value = undefined; securityPage.value = undefined
      securityDenied.value = (failure as { status?: number }).status === 403
    }
    return false
  } finally { if (seq === lastRequest) busy.value = false }
}
async function loadSystem() {
  if (active.value !== 'system' || systemBusy.value || !available.value.some(item => item.id === 'system')) return
  const seq = ++lastSystemRequest
  system.value = undefined
  systemError.value = undefined
  systemBusy.value = true
  try {
    const result = await api<SystemStatus>('admin-center/system/status')
    if (seq === lastSystemRequest) system.value = result
  } catch (failure) {
    if (seq === lastSystemRequest) {
      const code = (failure as { status?: number }).status
      systemError.value = code === 401 || code === 403 ? 'denied' : 'error'
    }
  } finally { if (seq === lastSystemRequest) systemBusy.value = false }
}
const systemLatency = computed(() => new Intl.NumberFormat(locale.value, { style: 'unit', unit: 'millisecond', maximumFractionDigits: 2 }))
const systemCounts = computed(() => new Intl.NumberFormat(locale.value))
async function navigate(key: string) {
  lastSystemRequest++
  system.value = undefined; systemBusy.value = false; systemError.value = undefined
  active.value = key; page.value = 1; q.value = ''; sort.value = 'id'; direction.value = 'asc'; securityPage.value = undefined; securityDenied.value = false
  if (key === 'security' && ![10, 25, 50].includes(size.value)) size.value = 25
  state.value = key === 'reviews' ? 'pending' : ''; status.value = ''; refreshFailure.value = false; listing.value = undefined
  applied.value = draftFilters()
  await router.replace({ query: { ...route.query, section: key } })
  if (key === 'system') void loadSystem()
  await load()
}
async function choose(row: Row) {
  record.value = row; showForm.value = canEdit.value && (active.value !== 'refunds' || (row.id.startsWith('shop:') && row.status === 'requested'))
  publishAt.value = ''; review.value = undefined; imagePreview.value = false
  if (active.value === 'reviews' && info.value.approve) {
    try {
      const result = await api<typeof review.value>('admin-center/reviews/' + row.id)
      if (record.value === row && active.value === 'reviews') review.value = result
    } catch (failure) { error.value = (failure as Error).message }
  }
}
async function mutate(path: string, body: object) {
  const actionMenu = active.value
  const actionRequest = lastRequest
  saving.value = true; error.value = ''; status.value = ''; refreshFailure.value = false
  try {
    await api(path, { body, csrf: session.account?.csrf })
    if (active.value !== actionMenu || lastRequest !== actionRequest) return
    const refreshed = await load()
    // The write succeeded, but a failed refresh must not look like a fully
    // completed workflow or leave the user tempted to repeat the action.
    if (active.value === actionMenu && lastRequest === actionRequest + 1 && refreshed) {
      status.value = actionMenu === 'notifications' ? label('requeued') : label('saved')
    } else if (active.value === actionMenu && lastRequest === actionRequest + 1) {
      refreshFailure.value = true
    }
  } catch (failure) {
    if (active.value === actionMenu && lastRequest === actionRequest) error.value = (failure as Error).message
  }
  finally { saving.value = false }
}
const panelHeading = ref<HTMLElement>()
async function formSaved() {
  const fromEditor = document.activeElement?.closest('.admin-record') != null || document.activeElement === document.body
  const actionMenu = active.value
  const actionRequest = lastRequest
  status.value = ''
  const refreshed = await load()
  if (active.value === actionMenu && lastRequest === actionRequest + 1) {
    if (refreshed) status.value = label('saved')
    else refreshFailure.value = true
    await nextTick()
    if (fromEditor && document.activeElement === document.body) panelHeading.value?.focus()
  }
}
async function retryRefresh() {
  const actionMenu = active.value
  const actionRequest = lastRequest
  status.value = ''
  const refreshed = await load(true)
  if (active.value === actionMenu && lastRequest === actionRequest + 1 && refreshed) {
    refreshFailure.value = false
    status.value = actionMenu === 'notifications' ? label('requeued') : label('saved')
  } else if (active.value === actionMenu && lastRequest === actionRequest + 1) {
    refreshFailure.value = true
  }
}
function submitReview() {
  if (record.value) return mutate('admin-center/reviews', {
    entity: active.value, reference: record.value.id, publish_at: publishAt.value ? new Date(publishAt.value).toISOString() : null,
  })
}
function applyBulk() {
  if (!selected.value.length || !window.confirm(bulkLabel(active.value) + ' ' + selected.value.length + ' ' + label('itemCount') + '?')) return
  return mutate('admin-center/bulk/' + active.value, { ids: selected.value, ...(active.value === 'promotions' ? { confirmed: true } : {}) })
}
onMounted(async () => {
  try {
    const response = await api<{ menus: Menu[]; review: boolean; approve: boolean; controls?: string[] }>('admin-center/menus')
    available.value = response.menus
    controls.value = (response.controls ?? []).filter((item): item is Control => Object.hasOwn(controlComponents, item))
    info.value = response
    const target = String(route.query.section ?? '')
    if (available.value.some(item => item.id === target) || controls.value.includes(target as Control) || (target === 'reviews' && response.review) ||
        (target === 'images' && rights.value.includes('catalog'))) {
      active.value = target
      if (target === 'reviews') state.value = 'pending'
    }
    if (active.value === 'system') void loadSystem()
    await applyFilters()
  } catch (failure) { error.value = (failure as Error).message }
})
</script>

<template>
  <header class="catalog-heading admin-title">
    <span class="admin-eyebrow"><LayoutDashboard :size="16" aria-hidden="true" /> SocialOne Control Center</span>
    <h1>{{ label('title') }}</h1>
    <p>{{ label('subtitle') }}</p>
    <nav v-if="session.account?.role === 'admin' && session.account.permissions.some(p => p === 'catalog' || p === 'publish')" class="utility-admin-links" aria-label="จัดการบริการดิจิทัล">
      <LocaleLink to="/admin/mobile-topup">จัดการเติมเงินมือถือ</LocaleLink>
      <LocaleLink to="/admin/prepaid-cards">จัดการบัตรเติมเงิน</LocaleLink>
    </nav>
  </header>
  <div v-if="error && refreshFailure" class="admin-refresh-alert button-row" role="alert">
    <span>{{ label('refreshPartial') }} {{ error }}</span>
    <button type="button" data-test="retry-refresh" :disabled="busy || saving" @click="retryRefresh">{{ label('retryRefresh') }}</button>
  </div>
  <p v-else-if="error" role="alert">{{ error }}</p>
  <div v-if="available.length || controls.length" class="business-admin">
    <nav class="surface business-admin-picker" :aria-label="label('navigation')">
      <label>
        {{ label('navigation') }}
        <select :value="active" @change="navigate(($event.target as HTMLSelectElement).value)">
          <option v-for="item in available" :key="item.id" :value="item.id">{{ name(item.id) }}</option>
          <option v-if="info.review && !available.some(item => item.id === 'reviews')" value="reviews">{{ name('reviews') }}</option>
          <option v-if="rights.includes('catalog') && !available.some(item => item.id === 'images')" value="images">{{ name('images') }}</option>
          <option v-for="item in controls" :key="item" :value="item">{{ controlName(item) }}</option>
        </select>
      </label>
      <LocaleLink v-if="rights.includes('catalog') || rights.includes('publish')" class="admin-affiliate-link"
        to="/admin/affiliate">{{ $t('affiliateAdmin.title') }}</LocaleLink>
      <LocaleLink v-if="rights.includes('catalog') || rights.includes('publish')" class="admin-affiliate-link"
        to="/admin/game-accounts">{{ locale === 'th' ? 'จัดการประกาศไอดีเกม' : 'Game account listings' }}</LocaleLink>
      <LocaleLink v-if="rights.includes('catalog')" class="admin-affiliate-link" to="/admin/product-feeds">Product feeds</LocaleLink>
      <LocaleLink v-if="rights.includes('provider')" class="admin-affiliate-link" to="/admin/sync-history">{{ locale === 'th' ? 'ประวัติการซิงก์' : 'Sync history' }}</LocaleLink>
    </nav>
    <nav class="surface business-admin-nav" :aria-label="label('navigation')">
      <div v-for="group in groups" :key="group.label">
        <h2 v-if="Object.keys(group.menus).some(key => available.some(item => item.id === key))">{{ label(group.label) }}</h2>
        <template v-for="(label, key) in group.menus" :key="key">
          <button v-if="available.some(item => item.id === key)" type="button"
            :aria-current="active === key ? 'page' : undefined" @click="navigate(key)">{{ name(key) }}</button>
        </template>
      </div>
      <button v-if="info.review" type="button" :aria-current="active === 'reviews' ? 'page' : undefined" @click="navigate('reviews')">{{ name('reviews') }}</button>
      <button v-for="item in controls" :key="item" type="button" :aria-current="active === item ? 'page' : undefined" @click="navigate(item)">{{ controlName(item) }}</button>
      <LocaleLink v-if="rights.includes('catalog') || rights.includes('publish')" class="admin-affiliate-link"
        to="/admin/affiliate">{{ $t('affiliateAdmin.title') }}</LocaleLink>
      <LocaleLink v-if="rights.includes('catalog') || rights.includes('publish')" class="admin-affiliate-link"
        to="/admin/game-accounts">{{ locale === 'th' ? 'จัดการประกาศไอดีเกม' : 'Game account listings' }}</LocaleLink>
      <LocaleLink v-if="rights.includes('catalog')" class="admin-affiliate-link" to="/admin/product-feeds">Product feeds</LocaleLink>
      <LocaleLink v-if="rights.includes('provider')" class="admin-affiliate-link" to="/admin/sync-history">{{ locale === 'th' ? 'ประวัติการซิงก์' : 'Sync history' }}</LocaleLink>
    </nav>
    <component v-if="isControl" :is="controlComponents[active as Control]" />
    <section v-else class="surface business-admin-panel" :aria-busy="active === 'system' ? undefined : busy">
      <div class="section-heading">
        <h2 ref="panelHeading" tabindex="-1">{{ active === 'notifications' ? $t('notifications.admin.title') : name(active) }}</h2>
        <div class="button-row">
          <button v-if="active === 'content' && rights.includes('catalog')" type="button" @click="navigate('images')">{{ name('images') }}</button>
          <button v-if="active === 'products'" type="button" @click="navigate('images')">{{ name('images') }}</button>
          <LocaleLink v-if="menu?.editor" :to="{ path: '/admin-market', query: { tab: menu.editor } }">{{ label('openManager') }}</LocaleLink>
          <LocaleLink v-if="(active === 'services' && rights.includes('catalog')) || (active === 'reviews' && info.approve)"
            :to="{ path: '/admin-market', query: { tab: 'social-review' } }">{{ label('review24Social') }}</LocaleLink>
          <button v-if="canCreate" type="button" @click="record = undefined; showForm = true">{{ label('create') }}</button>
        </div>
      </div>
      <p v-if="status" role="status">{{ status }}</p>
      <template v-if="active === 'system'">
        <section data-test="system-monitor" class="admin-system-monitor" aria-labelledby="system-monitor-heading" :aria-busy="systemBusy">
          <div class="button-row">
            <h3 id="system-monitor-heading">{{ label('monitor.title') }}</h3>
            <button v-if="systemError !== 'denied'" type="button" :disabled="systemBusy" @click="loadSystem">{{ label('monitor.refresh') }}</button>
          </div>
          <p v-if="systemBusy" role="status">{{ label('monitor.loading') }}</p>
          <p v-else-if="systemError" role="alert">{{ label('monitor.' + systemError) }}</p>
          <p v-else-if="system && !systemChecks.length" role="status">{{ label('monitor.empty') }}</p>
          <template v-else-if="system">
            <p role="status">{{ label(systemDegraded ? 'monitor.degraded' : 'monitor.success') }}</p>
            <p v-if="system.observed_at">{{ label('monitor.checkedAt') }} <time :datetime="system.observed_at">{{ format('checked_at', system.observed_at) }}</time></p>
            <p v-if="system.database" class="admin-system-metadata">
              <span>{{ label('monitor.components.postgresql') }}</span>
              <span v-if="system.revision">{{ system.revision }}</span>
              <span v-if="system.mode">{{ system.mode }}</span>
              <span v-if="system.imported != null">{{ system.imported ? label('imported') : label('notImported') }}</span>
            </p>
            <div class="business-admin-table" tabindex="0" role="region" :aria-label="label('monitor.title')">
              <table>
                <thead><tr>
                  <th scope="col">{{ label('monitor.component') }}</th><th scope="col">{{ field('status') }}</th>
                  <th scope="col">{{ label('monitor.source') }}</th><th scope="col">{{ label('monitor.checkedAt') }}</th>
                  <th scope="col">{{ label('monitor.details') }}</th>
                </tr></thead>
                <tbody><tr v-for="check in systemChecks" :key="check.component">
                  <th scope="row">{{ label('monitor.components.' + check.component) }}</th>
                  <td><strong>{{ label('monitor.status.' + check.status) }}</strong>
                    <span v-if="check.reason">{{ label('monitor.reasons.' + check.reason) }}</span>
                  </td>
                  <td>{{ check.source ? systemSources[check.source] ?? label('monitor.sources.' + check.source) : '—' }}</td>
                  <td>
                    <time v-if="check.checked_at" :datetime="check.checked_at">{{ format('checked_at', check.checked_at) }}</time>
                    <span v-else>—</span>
                    <span v-if="check.latency_ms != null">{{ systemLatency.format(check.latency_ms) }}</span>
                  </td>
                  <td>
                    <span v-for="(count, key) in check.counts" :key="key">{{ label('monitor.counts.' + key) }} {{ systemCounts.format(count) }}</span>
                    <span v-if="check.latest_at">{{ field(check.component === 'provider_schedules' ? 'last_attempt_at' : 'last_failure_at') }}
                      <time :datetime="check.latest_at">{{ format('latest_at', check.latest_at) }}</time>
                    </span>
                    <span v-else-if="!Object.keys(check.counts).length">—</span>
                  </td>
                </tr></tbody>
              </table>
            </div>
          </template>
        </section>
        <h3>{{ label('metrics.audit') }}</h3>
      </template>
      <template v-if="active === 'dashboard'">
        <div class="admin-metrics">
          <article v-for="row in listing?.rows" :key="row.id" class="admin-metric">
            <span>{{ metricLabel(row) }}</span><strong>{{ row.unit === 'satang' ? money(Number(row.total)) : row.total }}</strong>
          </article>
        </div>
        <p v-if="!busy && !listing?.rows.length">{{ label('chooseAuthorizedMenu') }}</p>
      </template>
      <section v-else-if="active === 'security'" class="admin-security-audit" :aria-busy="busy">
        <p>{{ label('securityCenter.description') }}</p>
        <p v-if="securityDenied" role="alert">{{ label('securityCenter.denied') }}</p>
        <p v-else-if="busy" role="status">{{ label('securityCenter.loading') }}</p>
        <p v-else-if="securityPage && !securityPage.events.length" role="status">{{ label('securityCenter.empty') }}</p>
        <div v-else-if="securityPage" class="business-admin-table" tabindex="0" role="region" :aria-label="label('securityCenter.title')">
          <table>
            <thead><tr><th scope="col">{{ label('securityCenter.event') }}</th><th scope="col">{{ label('securityCenter.outcome') }}</th><th scope="col">{{ label('securityCenter.time') }}</th></tr></thead>
            <tbody><tr v-for="event in securityPage.events" :key="event.event_id">
              <td>{{ label('securityCenter.login') }}</td>
              <td>{{ label(event.outcome === 'success' ? 'securityCenter.success' : 'securityCenter.failure') }}</td>
              <td>{{ format('created_at', event.created_at) }}</td>
            </tr></tbody>
          </table>
        </div>
        <div v-if="securityPage && securityPage.events.length" class="business-admin-pages">
          <span>{{ securityPage.total }} {{ label('itemCount') }} · {{ label('page') }} {{ securityPage.page }} / {{ Math.max(1, Math.ceil(securityPage.total / securityPage.size)) }}</span>
          <label>{{ label('itemsPerPage') }}<select v-model.number="size" @change="page = 1; load()"><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select></label>
          <button type="button" :disabled="busy || page <= 1" @click="page--; load()">{{ label('previous') }}</button>
          <button type="button" :disabled="busy || page * size >= securityPage.total" @click="page++; load()">{{ label('next') }}</button>
        </div>
      </section>
      <AnalyticsCenter v-else-if="active === 'reports'" />
      <template v-else>
        <form class="business-admin-filters" @submit.prevent="applyFilters">
          <label>{{ label('search') }}<input v-model="q" type="search" maxlength="120"></label>
          <label>{{ field('status') }}<select v-model="state"><option value="">{{ label('all') }}</option><option v-for="option in filterOptions[active] ?? []" :key="option" :value="option">{{ active === 'notifications' ? $t('notifications.admin.' + option) : statusLabel(option) }}</option></select></label>
          <label>{{ label('sortBy') }}<select v-model="sort"><option value="id">{{ field('id') }}</option><option value="label">{{ field('label') }}</option><option value="status">{{ field('status') }}</option></select></label>
          <label>{{ label('order') }}<select v-model="direction"><option value="asc">{{ label('ascending') }}</option><option value="desc">{{ label('descending') }}</option></select></label>
          <button :disabled="busy">{{ label('search') }}</button>
        </form>
        <p v-if="busy" role="status">{{ label('loading') }}</p>
        <p v-else-if="listing && !listing.rows.length" :role="active === 'reports' ? 'status' : undefined">{{ label('empty') }}</p>
        <template v-else-if="listing">
          <button v-if="menu?.bulk && selected.length" :disabled="saving" type="button" @click="applyBulk">{{ bulkLabel(active) }} ({{ selected.length }})</button>
          <div class="business-admin-table" tabindex="0" role="region" :aria-label="name(active)">
            <table>
              <thead><tr><th v-if="menu?.bulk" scope="col">{{ label('select') }}</th><th v-for="column in columns" :key="column" scope="col">{{ field(column) }}</th><th v-if="hasRowAction" scope="col">{{ label('actions') }}</th></tr></thead>
              <tbody>
                <tr v-for="row in listing.rows" :key="row.id">
                  <td v-if="menu?.bulk"><label class="row-selection"><input v-model="selected" type="checkbox" :value="row.id" :aria-label="label('select') + ' ' + row.id" :disabled="row.id.startsWith('social:') && !['approved','published','disabled'].includes(row.status)"></label></td>
                  <td v-for="column in columns" :key="column">
                    <template v-if="active === 'notifications' && column === 'status'">{{ $t('notifications.admin.' + row.status) }}</template>
                    <template v-else-if="active === 'notifications' && column === 'last_error' && row.last_error">{{ $t('notifications.admin.writeError') }}</template>
                    <template v-else>{{ format(column, row[column] ?? null, row) }}</template>
                  </td>
                  <td v-if="hasRowAction">
                    <template v-if="active === 'notifications'">
                      <button v-if="row.status === 'failed'" type="button" :disabled="saving"
                        @click="mutate('market/staff/notifications/' + row.id + '/retry', {})">{{ $t('notifications.admin.retry') }}</button>
                    </template>
                    <button v-else type="button" :aria-pressed="record?.id === row.id" @click="choose(row)">{{ label('open') }} {{ row.id }}</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <div v-if="listing" class="business-admin-pages">
          <span>{{ listing.total }} {{ label('itemCount') }} · {{ label('page') }} {{ page }} / {{ Math.max(1, Math.ceil(listing.total / size)) }}</span>
          <label>{{ label('itemsPerPage') }}<select v-model.number="size" @change="page = 1; load()"><option :value="5">5</option><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select></label>
          <button type="button" :disabled="busy || page <= 1" @click="page--; load()">{{ label('previous') }}</button>
          <button type="button" :disabled="busy || page * size >= listing.total" @click="page++; load()">{{ label('next') }}</button>
        </div>
      </template>
      <AdminRecordForm v-if="showForm" :key="active + (record?.id ?? '')" :menu="active" :row="record" @saved="formSaved" />
      <LocaleLink v-if="active === 'services' && record?.id.startsWith('social:')"
        :to="{ path: '/admin-market', query: { tab: 'social-review', record: record.id.slice(7) } }">{{ label('manage') }} {{ record.label }}</LocaleLink>
      <div v-if="record && menu?.editor && !showForm" class="button-row">
        <LocaleLink :to="{ path: '/admin-market', query: { tab: menu.editor, record: record.id } }">{{ label('manage') }} {{ record.label }}</LocaleLink>
      </div>
      <form v-if="canSubmit" class="business-admin-review" @submit.prevent="submitReview">
        <h3>{{ record?.label }}</h3>
        <label v-if="active === 'content'">{{ label('scheduleLocal') }}<input v-model="publishAt" type="datetime-local"></label>
        <button class="primary" :disabled="saving">{{ label('submitDraft') }}</button>
      </form>
      <section v-if="review && record" class="business-admin-review">
        <h3>{{ name(record.label) }} · {{ record.reference }}</h3>
        <p v-if="review.changed">{{ label('draftChanged') }}</p>
        <div v-if="record.label === 'images' && review.draft.url">
          <button type="button" :aria-pressed="imagePreview" @click="imagePreview = !imagePreview">{{ label('imagePreview') }}</button>
          <img v-if="imagePreview" class="admin-image-review" :src="String(review.draft.url)" :alt="String(review.draft.alt)" referrerpolicy="no-referrer">
        </div>
        <dl><template v-for="(value, key) in review.draft" :key="key"><dt>{{ field(String(key)) }}</dt><dd>{{ format(String(key), value) }}</dd></template></dl>
        <div v-if="review.can_decide" class="button-row">
          <button class="primary" type="button" :disabled="saving" @click="mutate('admin-center/reviews/' + record.id + '/decision', { decision: 'approve' })">{{ label('approvePublish') }}</button>
          <button type="button" :disabled="saving" @click="mutate('admin-center/reviews/' + record.id + '/decision', { decision: 'reject' })">{{ label('returnDraft') }}</button>
        </div>
      </section>
    </section>
  </div>
</template>

<style scoped>
.admin-title {
  position: relative; isolation: isolate; overflow: hidden; min-inline-size: 0; max-inline-size: none;
  margin: 0; padding: clamp(1rem, 2.2vw, 2rem); gap: .4rem;
  border: 1px solid #345b88;
  background: linear-gradient(110deg, #122a48 25%, #1d4678 100%);
}
.admin-title::after {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: url('../../../assets/v49/socialone-signature-background.webp') right center / cover;
  opacity: .16; mask-image: linear-gradient(to right, transparent 25%, #000);
}
.admin-eyebrow { display: inline-flex; align-items: center; gap: .45rem; color: #a9dcff; font-size: .8rem; font-weight: 700; }
.admin-title .utility-admin-links { display: flex; flex-wrap: wrap; gap: .5rem; margin-block-start: .35rem; }
.admin-title .utility-admin-links a {
  display: inline-flex; align-items: center; min-block-size: 2.5rem; padding: .35rem .75rem;
  border: 1px solid #648bb6; border-radius: .5rem; background: #173b63; color: #edf7ff;
  font-size: .85rem; font-weight: 700; text-decoration: none;
}
.admin-title .utility-admin-links a:hover { background: #245786; }

.admin-title h1 { color: #f7fbff; }
.admin-title p { max-width: 60ch; color: #c6dcf5; }
.business-admin { display: grid; grid-template-columns: minmax(12rem, 17%) minmax(0, 1fr); gap: var(--space-grid); align-items: start; }
.business-admin-nav, .business-admin-picker, .business-admin-panel { padding: var(--space-panel); display: grid; gap: var(--space-grid); min-inline-size: 0; }
.business-admin-nav { position: sticky; inset-block-start: 1rem; max-block-size: calc(100dvh - 2rem); overflow: auto; }
.business-admin-picker { display: none; }
.business-admin :is(button, input:not([type="checkbox"]), select, a), .admin-refresh-alert button { min-block-size: var(--control-min-size); min-inline-size: min(var(--control-min-size), 100%); max-inline-size: 100%; overflow-wrap: anywhere; }
.business-admin a { display: inline-flex; align-items: center; }
.business-admin :is(form, .button-row, .section-heading, dd, .admin-metric) { min-inline-size: 0; }
.business-admin-nav h2 { margin: .15rem .55rem .45rem; color: var(--secondary); font-size: .72rem; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; }
.business-admin-nav button { display: block; width: 100%; text-align: start; border-color: transparent; margin-block: .15rem; background: transparent; color: var(--secondary); }
.admin-affiliate-link { display: block; padding: .65rem .75rem; border: 1px solid color-mix(in srgb, var(--electric) 35%, transparent); border-radius: var(--radius-control); color: var(--electric-strong); font-weight: 800; text-decoration: none; }
.admin-affiliate-link:hover { background: var(--electric-glow); }
.admin-affiliate-link:focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
.business-admin-nav button:hover { background: var(--soft); color: var(--ink); filter: none; }
.business-admin-nav button[aria-current] { border-color: color-mix(in srgb, var(--electric) 35%, transparent); border-inline-start: .2rem solid var(--electric); background: var(--electric-glow); color: var(--electric-strong); font-weight: 800; }
.business-admin-panel { align-content: start; }
.business-admin-panel > [role="alert"] { padding: .85rem 1rem; border: 1px solid color-mix(in srgb, var(--danger) 45%, transparent); border-radius: var(--radius-control); background: color-mix(in srgb, var(--danger) 8%, var(--surface)); color: var(--alert); }
.section-heading { align-items: center; gap: .8rem; border-bottom: 1px solid var(--border); padding-bottom: .8rem; }
.section-heading h2 { color: var(--ink); }
.business-admin-filters, .business-admin-pages { display: flex; gap: var(--space-grid); align-items: end; flex-wrap: wrap; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface-sunken); }
.business-admin-filters label { flex: 1 1 9rem; color: var(--secondary); font-size: .83rem; font-weight: 700; }
.business-admin-filters label:first-child { flex: 2 1 13rem; }
.business-admin-filters button { background: var(--electric-strong); border-color: var(--electric-strong); color: #fff; }
.business-admin-table { max-width: 100%; overflow: auto; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); }
.business-admin-table table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .875rem; }
.business-admin-table th, .business-admin-table td { text-align: start; padding: .45rem .6rem; border-block-end: 1px solid var(--border); overflow-wrap: anywhere; }
.business-admin-table td { min-inline-size: 5rem; max-inline-size: 24rem; }
.business-admin-table td:has(.row-selection) { min-inline-size: auto; padding: .15rem; }
.row-selection { display: grid; place-items: center; min-inline-size: var(--control-min-size); min-block-size: var(--control-min-size); }
.business-admin-table th { position: sticky; top: 0; z-index: 1; background: var(--surface-sunken); color: var(--secondary); font-size: .74rem; font-weight: 800; letter-spacing: .035em; }
.business-admin-table tbody tr:nth-child(even) { background: color-mix(in srgb, var(--soft) 42%, var(--surface)); }
.business-admin-table tbody tr:hover { background: var(--electric-glow); }
.business-admin-table tbody tr:last-child td { border-block-end: 0; }
.business-admin-pages { justify-content: space-between; color: var(--secondary); font-size: .85rem; }
.business-admin-pages label { display: flex; align-items: center; gap: .5rem; }
.business-admin-review { padding: var(--space-panel); display: grid; gap: var(--space-grid); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface-sunken); }
.business-admin-review dt { color: var(--secondary); font-size: .8rem; font-weight: 800; }
.business-admin-review dd { margin: .2rem 0 .7rem; overflow-wrap: anywhere; white-space: pre-wrap; }
.admin-image-review { display: block; max-inline-size: 100%; max-block-size: min(20rem, 65dvh); object-fit: contain; margin-block: var(--space-grid); border-radius: var(--radius-control); }
.admin-metrics { display: grid; gap: var(--space-grid); grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); }
.admin-metric { display: grid; gap: .3rem; border: 1px solid var(--border); border-radius: var(--radius-control); padding: var(--space-panel); background: linear-gradient(145deg, var(--surface-raised), var(--surface-sunken)); box-shadow: var(--shadow-card); }
.admin-metric span { color: var(--secondary); font-size: .83rem; font-weight: 700; }
.admin-metric strong { color: var(--electric-strong); font-size: clamp(1.35rem, 2vw, 1.8rem); letter-spacing: -.025em; }
.admin-system-monitor { display: grid; gap: .65rem; }
.admin-system-metadata { display: flex; flex-wrap: wrap; gap: .25rem 1rem; }
.admin-system-monitor tbody th { position: static; }
.admin-system-monitor td > span { display: block; }
@media (max-width: 880px) {
  .business-admin { grid-template-columns: minmax(0, 1fr); }
  .business-admin-nav { display: none; }
  .business-admin-picker { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); align-items: end; }
}
@media (max-width: 560px) {
  .business-admin-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr)); }
  .business-admin-filters label:first-child { grid-column: 1 / -1; }
  .business-admin-filters > button { grid-column: 1 / -1; }
  .business-admin-pages { align-items: stretch; }
  .business-admin-pages label { width: 100%; justify-content: space-between; }
}
@media (max-width: 880px), (any-pointer: coarse) {
  .business-admin :is(button, input:not([type="checkbox"]), select, a, .row-selection), .admin-refresh-alert button {
    min-block-size: max(44px, var(--control-min-size));
    min-inline-size: min(44px, 100%);
  }
}
@media (max-height: 440px) {
  .business-admin-nav { position: static; max-block-size: none; }
}
</style>
