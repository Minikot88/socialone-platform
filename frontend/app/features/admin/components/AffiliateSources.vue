<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { affiliateSourceLocales } from '../../../i18n/affiliate-sources'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

interface NetworkFields { name: string; enabled: boolean }
interface PartnerFields extends NetworkFields { network_id: number; destination_host: string }
interface FeedFields {
  partner_id: number
  type: 'gear' | 'membership'
  source_url: string
  interval_minutes: number
  enabled: boolean
}
interface Saved { id: number; updated_at: string }
type Network = NetworkFields & Saved
type Partner = PartnerFields & Saved
type Feed = FeedFields & Saved
interface CheckResult {
  outcome: 'validated' | 'blocked'
  created_at: string
}
interface PolicyCheck extends CheckResult { id: string }
interface CheckPage { checks: PolicyCheck[]; next_before_id: string | null }
type HistoryCursors = (string | null)[]
interface History {
  page?: CheckPage
  cursors: HistoryCursors
  retry?: HistoryCursors
  loading: boolean
  error?: string
}
interface Sources {
  networks: Network[]
  partners: Partner[]
  feeds: Feed[]
  latest_policy_checks: Partial<Record<number, CheckResult>>
}
interface FieldsByKind { networks: NetworkFields; partners: PartnerFields; feeds: FeedFields }
type Kind = keyof FieldsByKind
const props = defineProps<{ initialKind?: Kind }>()
type Draft = { [K in Kind]: { kind: K; id?: number; fields: FieldsByKind[K] } }[Kind]

const { t: global, locale } = useI18n({ useScope: 'global' })
const { t } = useI18n<Record<string, string>, string>({ useScope: 'local', missingWarn: false, fallbackWarn: false, messages: affiliateSourceLocales })

const session = useSession()
const kinds = ['networks', 'partners', 'feeds'] as const
const kind = ref<Kind>(props.initialKind ?? 'networks')
const sources = ref<Sources>()
const draft = ref<Draft>()
const editor = ref<HTMLFormElement>()
const addButton = ref<HTMLButtonElement>()
const requested = ref(false)
const loading = ref(false)
const saving = ref(false)
const checking = ref<number>()
const busy = computed(() => loading.value || saving.value || checking.value !== undefined)
const error = ref('')
const notice = ref('')
const search = ref('')
const status = ref('all')
const page = ref(1)
const pageSize = 10
const histories = ref<Partial<Record<number, History>>>({})
const historyGeneration = ref(0)

const networks = computed(() => sources.value?.networks ?? [])
const partners = computed(() => sources.value?.partners ?? [])
const networksById = computed(() => new Map(networks.value.map(row => [row.id, row])))
const partnersById = computed(() => new Map(partners.value.map(row => [row.id, row])))

function feedHost(value: string) {
  try { return new URL(value).hostname }
  catch { return '' }
}

const rows = computed(() => {
  if (!sources.value) return []
  switch (kind.value) {
    case 'networks':
      return networks.value.map(row => ({ kind: 'networks' as const, ...row, label: row.name, info: '', parentDisabled: false }))
    case 'partners':
      return partners.value.map(row => {
        const network = networksById.value.get(row.network_id)
        return { kind: 'partners' as const, ...row, label: row.name,
          info: [network?.name, row.destination_host].filter(Boolean).join(' · '), parentDisabled: !network?.enabled }
      })
    default:
      return sources.value.feeds.map(row => {
        const partner = partnersById.value.get(row.partner_id)
        const network = partner ? networksById.value.get(partner.network_id) : undefined
        return { kind: 'feeds' as const, ...row, label: `${global(`affiliateAdmin.${row.type}`)} #${row.id}`,
          info: [partner?.name, feedHost(row.source_url)].filter(Boolean).join(' · '),
          parentDisabled: !partner?.enabled || !network?.enabled,
          lastCheck: sources.value?.latest_policy_checks[row.id], history: histories.value[row.id] }
      })
  }
})
type Row = typeof rows.value[number]
const filteredRows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase()
  return rows.value.filter(row => (status.value === 'all' || row.enabled === (status.value === 'enabled'))
    && `${row.label} ${row.info}`.toLocaleLowerCase().includes(term))
})
const pages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const visibleRows = computed(() => filteredRows.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const prerequisite = computed(() => {
  if (kind.value === 'partners' && !networks.value.length) return t('needsNetwork')
  if (kind.value === 'feeds' && !partners.value.length) return t('needsPartner')
  return ''
})
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }))

watch([kind, search, status], () => { page.value = 1 })
watch(pages, total => { page.value = Math.min(page.value, total) })

function choose(next: Kind) {
  if (kind.value === next || busy.value) return
  kind.value = next
  draft.value = undefined
  search.value = ''
  status.value = 'all'
  notice.value = ''
  error.value = ''
}

let opener: HTMLButtonElement | undefined
async function openEditor(event: Event, row?: Row) {
  if (busy.value || (!row && prerequisite.value)) return
  error.value = ''
  notice.value = ''
  opener = event.currentTarget as HTMLButtonElement
  const firstNetwork = networks.value[0]
  const firstPartner = partners.value[0]
  switch (row?.kind ?? kind.value) {
    case 'networks':
      draft.value = row?.kind === 'networks'
        ? { kind: 'networks', id: row.id, fields: { name: row.name, enabled: row.enabled } }
        : { kind: 'networks', fields: { name: '', enabled: false } }
      break
    case 'partners':
      if (row?.kind === 'partners') {
        draft.value = { kind: 'partners', id: row.id, fields: { name: row.name, network_id: row.network_id, destination_host: row.destination_host, enabled: row.enabled } }
      } else if (firstNetwork) {
        draft.value = { kind: 'partners', fields: { name: '', network_id: firstNetwork.id, destination_host: '', enabled: false } }
      }
      break
    case 'feeds':
      if (row?.kind === 'feeds') {
        draft.value = { kind: 'feeds', id: row.id, fields: { partner_id: row.partner_id, type: row.type, source_url: row.source_url, interval_minutes: row.interval_minutes, enabled: row.enabled } }
      } else if (firstPartner) {
        draft.value = { kind: 'feeds', fields: { partner_id: firstPartner.id, type: 'gear', source_url: '', interval_minutes: 60, enabled: false } }
      }
      break
  }
  await nextTick()
  editor.value?.querySelector<HTMLElement>('input, select')?.focus()
}

async function closeEditor() {
  draft.value = undefined
  await nextTick()
  const target = opener?.isConnected && !opener.disabled ? opener : addButton.value
  opener = undefined
  target?.focus()
}

async function load() {
  if (busy.value) return
  requested.value = true
  loading.value = true
  error.value = ''
  notice.value = ''
  try {
    sources.value = await api<Sources>('affiliate/staff/sources?include_runs=false')
    histories.value = {}
    historyGeneration.value++
  }
  catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}

async function loadHistory(feedId: number, cursors: HistoryCursors = [null]) {
  const prior = histories.value[feedId]
  if (prior?.loading) return
  const beforeId = cursors.at(-1)
  const pending = reactive<History>({ page: prior?.page, cursors: prior?.cursors ?? [null], loading: true })
  histories.value[feedId] = pending
  const route = `affiliate/staff/feeds/${feedId}/policy-checks`
  try {
    const result = await api<CheckPage>(beforeId ? `${route}?before_id=${encodeURIComponent(beforeId)}` : route)
    if (histories.value[feedId] !== pending) return
    pending.page = result
    pending.cursors = cursors
    if (!beforeId && sources.value) sources.value.latest_policy_checks[feedId] = result.checks[0]
  } catch (failure) {
    pending.error = (failure as Error).message
    pending.retry = cursors
  } finally {
    pending.loading = false
  }
}

function openHistory(feedId: number, event: Event) {
  if ((event.currentTarget as HTMLDetailsElement).open && !histories.value[feedId]) void loadHistory(feedId)
}

function nextHistoryPage(feedId: number) {
  const history = histories.value[feedId]
  const next = history?.page?.next_before_id
  if (history && next) void loadHistory(feedId, [...history.cursors, next])
}

function previousHistoryPage(feedId: number) {
  const history = histories.value[feedId]
  if (history && history.cursors.length > 1) void loadHistory(feedId, history.cursors.slice(0, -1))
}

function publicHttps(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !value.includes('?') && !value.includes('#')
  } catch { return false }
}

async function save() {
  const item = draft.value
  const csrf = session.account?.csrf
  const current = sources.value
  if (!item || !current || busy.value || !csrf) return
  error.value = ''
  notice.value = ''
  if (item.kind === 'feeds' && !publicHttps(item.fields.source_url)) {
    error.value = t('urlHint')
    return
  }
  saving.value = true
  const route = `affiliate/staff/${item.kind}`
  const options = { body: { ...item.fields, ...(item.id === undefined ? {} : { id: item.id }) }, csrf }
  try {
    switch (item.kind) {
      case 'networks': current.networks = upsert(current.networks, await api<Network>(route, options)); break
      case 'partners': current.partners = upsert(current.partners, await api<Partner>(route, options)); break
      case 'feeds': current.feeds = upsert(current.feeds, await api<Feed>(route, options)); break
    }
    notice.value = global('adminCenter.saved')
    saving.value = false
    await closeEditor()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}

function upsert<T extends Saved>(rows: T[], row: T) {
  return rows.some(old => old.id === row.id) ? rows.map(old => old.id === row.id ? row : old) : [...rows, row]
}

async function validate(feedId: number) {
  const csrf = session.account?.csrf
  const current = sources.value
  if (!current || busy.value || !csrf) return
  checking.value = feedId
  notice.value = ''
  error.value = ''
  try {
    const run = await api<CheckResult>(`affiliate/staff/feeds/${feedId}/validate`, { body: {}, csrf })
    current.latest_policy_checks[feedId] = run
    if (histories.value[feedId]) {
      delete histories.value[feedId]
      void loadHistory(feedId)
    }
    notice.value = t(run.outcome)
  } catch (failure) { error.value = (failure as Error).message }
  finally { checking.value = undefined }
}

</script>

<template>
  <section id="affiliate-sources" class="source-panel" tabindex="-1" aria-labelledby="affiliate-sources-title">
    <div class="source-controls">
      <h2 id="affiliate-sources-title">{{ t('title') }}</h2>
      <button type="button" class="secondary" :disabled="busy" @click="load">
        {{ global(requested ? 'affiliateAdmin.refresh' : 'adminCenter.openManager') }}
      </button>
    </div>
    <p v-if="loading" role="status">{{ global('adminCenter.loading') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <template v-if="sources">
      <div class="source-controls" role="group" :aria-label="t('title')">
        <button v-for="item in kinds" :key="item" type="button" class="secondary"
          :aria-pressed="kind === item" :disabled="busy || Boolean(draft)" @click="choose(item)">{{ t(item) }}</button>
      </div>

      <p v-if="kind === 'feeds'" class="muted">{{ t('policyHint') }}</p>
      <div class="source-controls">
        <label>{{ global('adminCenter.search') }}<input v-model="search" type="search"></label>
        <label>{{ global('adminCenter.field.status') }}
          <select v-model="status">
            <option value="all">{{ global('adminCenter.all') }}</option>
            <option value="enabled">{{ t('enabled') }}</option>
            <option value="disabled">{{ global('adminCenter.status.disabled') }}</option>
          </select>
        </label>
        <button ref="addButton" type="button" :disabled="busy || Boolean(draft) || Boolean(prerequisite)" @click="openEditor($event)">
          {{ global('adminCenter.create') }}
        </button>
      </div>
      <p v-if="prerequisite" class="muted">{{ prerequisite }}</p>

      <form v-if="draft" ref="editor" :aria-label="draft.id ? global('affiliateAdmin.edit') : global('adminCenter.create')" @submit.prevent="save">
        <fieldset :disabled="busy">
          <legend>{{ draft.id ? global('affiliateAdmin.edit') : global('adminCenter.create') }}</legend>
          <label v-if="draft.kind !== 'feeds'">{{ global('affiliateAdmin.name') }}
            <input v-model.trim="draft.fields.name" name="name" required maxlength="120">
          </label>
          <template v-if="draft.kind === 'partners'">
            <label>{{ t('networks') }}<select v-model="draft.fields.network_id" name="network_id" required>
              <option v-for="network in networks" :key="network.id" :value="network.id">{{ network.name }}</option>
            </select></label>
            <label>{{ t('destination') }}<input v-model.trim="draft.fields.destination_host" name="destination_host" required maxlength="253" dir="ltr" autocapitalize="none" spellcheck="false"></label>
          </template>
          <template v-if="draft.kind === 'feeds'">
            <label>{{ t('partners') }}<select v-model="draft.fields.partner_id" name="partner_id" required>
              <option v-for="partner in partners" :key="partner.id" :value="partner.id">{{ networksById.get(partner.network_id)?.name }} · {{ partner.name }}</option>
            </select></label>
            <label>{{ global('affiliateAdmin.type') }}<select v-model="draft.fields.type" name="type">
              <option value="gear">{{ global('affiliateAdmin.gear') }}</option>
              <option value="membership">{{ global('affiliateAdmin.membership') }}</option>
            </select></label>
            <label>{{ t('sourceUrl') }}
              <input v-model.trim="draft.fields.source_url" name="source_url" type="url" required maxlength="2048" dir="ltr" aria-describedby="affiliate-source-url-hint" autocapitalize="none" spellcheck="false">
              <small id="affiliate-source-url-hint">{{ t('urlHint') }}</small>
            </label>
            <label>{{ t('interval') }}<input v-model.number="draft.fields.interval_minutes" name="interval_minutes" type="number" required min="15" max="43200" step="1"></label>
          </template>
          <label class="checkbox"><input v-model="draft.fields.enabled" name="enabled" type="checkbox">{{ t('enabled') }}</label>
          <div class="source-controls">
            <button type="submit">{{ global('affiliateAdmin.save') }}</button>
            <button type="button" class="secondary" @click="closeEditor">{{ global('affiliateAdmin.cancel') }}</button>
          </div>
        </fieldset>
      </form>

      <ul v-if="visibleRows.length" class="source-list">
        <li v-for="row in visibleRows" :key="`${row.kind}-${row.id}`" :data-source-id="row.id">
          <div class="source-controls source-row">
            <div>
              <strong>{{ row.label }}</strong>
              <p v-if="row.info" class="muted">{{ row.info }}</p>
              <p>{{ row.enabled ? t('enabled') : global('adminCenter.status.disabled') }}<template v-if="row.enabled && row.parentDisabled"> · {{ t('parentDisabled') }}</template></p>
            </div>
            <div class="source-controls">
              <button type="button" class="secondary" :disabled="busy || Boolean(draft)" @click="openEditor($event, row)">{{ global('affiliateAdmin.edit') }}</button>
              <button v-if="row.kind === 'feeds'" type="button" class="secondary" :disabled="busy || Boolean(draft)" @click="validate(row.id)">{{ t('check') }}</button>
            </div>
          </div>
          <template v-if="row.kind === 'feeds'">
            <details :key="historyGeneration" @toggle="openHistory(row.id, $event)">
              <summary>
                {{ t('history') }}
                <template v-if="row.lastCheck">
                  · {{ t(row.lastCheck.outcome) }} · {{ dateFormat.format(new Date(row.lastCheck.created_at)) }}
                </template>
              </summary>
              <p v-if="row.history?.loading" role="status">{{ global('adminCenter.loading') }}</p>
              <div v-if="row.history?.retry" class="source-controls">
                <p role="alert">{{ row.history.error }}</p>
                <button type="button" class="secondary" @click="loadHistory(row.id, row.history.retry)">{{ global('ui.retry') }}</button>
              </div>
              <ul v-if="row.history?.page?.checks.length">
                <li v-for="run in row.history.page.checks" :key="run.id" :data-policy-check-id="run.id">
                  <time :datetime="run.created_at">{{ dateFormat.format(new Date(run.created_at)) }}</time> · {{ t(run.outcome) }}
                </li>
              </ul>
              <p v-else-if="row.history?.page && !row.history.loading && !row.history.retry" class="muted">{{ t('noRuns') }}</p>
              <div v-if="row.history?.page && (row.history.cursors.length > 1 || row.history.page.next_before_id)" class="source-controls">
                <button type="button" class="secondary" :aria-disabled="row.history.loading || row.history.cursors.length === 1"
                  @click="previousHistoryPage(row.id)">{{ global('adminCenter.previous') }}</button>
                <span role="status">{{ global('adminCenter.page') }} {{ row.history.cursors.length }}</span>
                <button type="button" class="secondary" :aria-disabled="row.history.loading || !row.history.page.next_before_id"
                  @click="nextHistoryPage(row.id)">{{ global('adminCenter.next') }}</button>
              </div>
            </details>
          </template>
        </li>
      </ul>
      <p v-else>{{ global('adminCenter.empty') }}</p>
      <div v-if="pages > 1" class="source-controls">
        <button type="button" class="secondary" :disabled="page === 1" @click="page--">{{ global('adminCenter.previous') }}</button>
        <span>{{ global('adminCenter.page') }} {{ page }} / {{ pages }}</span>
        <button type="button" class="secondary" :disabled="page === pages" @click="page++">{{ global('adminCenter.next') }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.source-panel { display: grid; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); scroll-margin-block-start: 1rem; }
.source-panel :is(h2, p) { margin: 0; overflow-wrap: anywhere; }
.source-controls { display: flex; align-items: end; flex-wrap: wrap; gap: .55rem; }
.source-controls:first-child, .source-row { justify-content: space-between; }
.source-row { align-items: start; }
.source-controls > * { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
.source-panel fieldset { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: var(--space-grid); min-inline-size: 0; margin: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); }
.source-panel label { display: grid; gap: .3rem; min-inline-size: 0; color: var(--secondary); font-size: .85rem; font-weight: 700; }
.source-panel label.checkbox { display: flex; align-items: center; align-self: end; gap: .45rem; min-block-size: var(--control-min-size); }
.source-panel :is(input, select) { inline-size: 100%; min-inline-size: 0; padding: .4rem .6rem; border: 1px solid var(--border); border-radius: var(--radius-control); color: var(--foreground); background: var(--background); }
.source-panel input[type='checkbox'] { inline-size: 1.1rem; block-size: 1.1rem; accent-color: var(--electric-strong); }
.source-panel :is(button, select, input:not([type='checkbox']), summary) { min-block-size: max(44px, var(--control-min-size)); }
.source-panel button { padding: .45rem .7rem; border: 1px solid transparent; border-radius: var(--radius-control); color: #fff; background: var(--electric-strong, #2563eb); font-weight: 750; cursor: pointer; }
.source-panel button.secondary { border-color: var(--border); color: var(--foreground); background: var(--surface); }
.source-panel button[aria-pressed='true'] { border-color: var(--electric-strong); color: var(--electric-strong); font-weight: 800; }
.source-panel button:is(:disabled, [aria-disabled='true']) { opacity: .55; cursor: not-allowed; }
.source-list { display: grid; gap: .55rem; padding: 0; margin: 0; list-style: none; }
.source-list > li { display: grid; gap: .35rem; min-inline-size: 0; padding: var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface); overflow-wrap: anywhere; }
.source-panel summary { align-content: center; cursor: pointer; }
.muted { color: var(--secondary); }
</style>
