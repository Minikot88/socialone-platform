<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ShieldCheck } from 'lucide-vue-next'
import PlatformIcon from '../../../components/PlatformIcon.vue'
import { api, money } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import { priceReviewLabel } from '../../../services/sample-label'
import { socialPlatforms, statusNames, type CatalogState } from '../../social-services/services/social-catalog'
import { useSession } from '../../../stores/session'
import '../../../assets/css/social-catalog.css'

interface ImportedService {
  external_id: string; source_name: string; source_category: string; suggested_platform: string
  available: boolean; imported: string; state: CatalogState; restriction: string | null; compliance: string
  fields: { description?: string; type?: string; min?: string; max?: string; rate?: string; currency?: string; unit?: string; rate_unit?: string }
  name: string | null; category: string | null; platform: string | null; description: string | null
  price: number | null; rate_unit: number | null; policy_url: string | null; review_note: string | null
  pricing_verified?: boolean
  reviewed_at: string | null; version: string; is_fixture: boolean
}
type ProviderPrice = Pick<ImportedService['fields'], 'rate' | 'currency' | 'rate_unit' | 'unit'>
interface ServiceDetail extends ImportedService {
  history: { price: number; rate_unit: number; actor_id: number; created: string }[]
  source_price_history?: {
    sync_id: number
    created: string
    change: { previous: ProviderPrice | null; current: ProviderPrice }
  }[]
}
interface Summary {
  imported: number; available: number; screened: number; reviewed: number; eligible: number; restricted: number; held: number
  pending: number; approved: number; published: number; rejected: number
  rejection_enabled?: boolean
  states: Partial<Record<CatalogState, number>>
}
type Action = 'approve' | 'publish' | 'draft' | 'disable' | 'restrict' | 'reject'
const props = defineProps<{ providerAccess: boolean; readEnabled: boolean; serviceId?: string }>()
const session = useSession()
const canEdit = computed(() => session.account?.permissions.includes('catalog'))
const canApprove = computed(() => session.account?.permissions.includes('publish'))
const path = 'market/staff/social-catalog'
const providerPath = 'market/staff/social-provider'
const rows = ref<ImportedService[]>([])
const summary = ref<Summary>()
const selected = ref<ServiceDetail>()
const editorHeading = ref<HTMLElement>()
const platform = ref('')
const category = ref('')
const state = ref('')
const query = ref('')
const page = ref(0)
const pageSize = 20
const busy = ref(false)
const message = ref('')
const error = ref('')
const form = ref({ name: '', platform: '', category: '', description: '', price: null as number | null, rate_unit: null as number | null })
const note = ref('')
const policy = ref('')
const useMarkup = ref(false)
const markup = ref(0)
const platforms = computed(() => [...new Set(rows.value.map(row => row.suggested_platform))].sort())
const categories = computed(() => [...new Set(rows.value.filter(row => !platform.value || row.suggested_platform === platform.value).map(row => row.source_category))].sort())
const matches = computed(() => {
  const terms = query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return rows.value.filter(row => (!platform.value || row.suggested_platform === platform.value) &&
    (!category.value || row.source_category === category.value) && (!state.value || row.state === state.value) &&
    terms.every(term => [row.external_id, row.source_name, row.source_category, row.name, row.description, row.suggested_platform, row.fields.description].join(' ').toLocaleLowerCase().includes(term)))
})
const visible = computed(() => matches.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
watch(platform, () => { category.value = '' })
watch([query, platform, category, state], () => { page.value = 0 })

async function load() {
  const data = await api<{ services: ImportedService[]; summary: Summary }>(path)
  rows.value = data.services
  summary.value = data.summary
  page.value = Math.min(page.value, Math.max(0, Math.ceil(matches.value.length / pageSize) - 1))
}

function hydrate(row: ServiceDetail) {
  selected.value = row
  form.value = { name: row.name || '', platform: row.platform || row.suggested_platform, category: row.category || '',
    description: row.description || '', price: row.price === null ? null : row.price / 100, rate_unit: row.rate_unit }
  policy.value = row.policy_url || ''
  note.value = row.review_note || ''
  useMarkup.value = false
  markup.value = 0
}

async function run(f: () => Promise<void>) {
  if (busy.value) return
  busy.value = true; error.value = ''; message.value = ''
  try { await f() } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}

async function openService(id: string) {
  await run(async () => {
    hydrate(await api<ServiceDetail>(path + '/' + id))
    await nextTick()
    editorHeading.value?.focus()
  })
}

async function update(action?: Action) {
  const row = selected.value
  if (!row) return
  await run(async () => {
    const body = action ? { action, version: row.version,
      ...(action === 'approve' ? { policy_url: policy.value, note: note.value } : {}),
      ...(action === 'restrict' || action === 'reject' ? { note: note.value } : {}) }
      : { ...form.value, price: !useMarkup.value && form.value.price ? Math.round(Number(form.value.price) * 100) : null,
        rate_unit: form.value.rate_unit || null,
        markup_bps: useMarkup.value ? Math.round(markup.value * 100) : null, version: row.version }
    hydrate(await api<ServiceDetail>(path + '/' + row.external_id + (action ? '/status' : ''), { body, csrf: session.account?.csrf }))
    await load()
    message.value = 'บันทึกบริการแล้ว'
  })
}

async function sync() {
  await run(async () => {
    await api(providerPath, { body: {}, csrf: session.account?.csrf })
    message.value = 'ส่งงานนำเข้าแล้ว กดรีเฟรชเพื่อดูผล'
  })
}

function formatProviderPrice(price: ProviderPrice) {
  const amount = [price.rate ?? '—', price.currency].filter(Boolean).join(' ')
  const unit = price.rate_unit || price.unit
  return unit ? `${amount} / ${unit}` : amount
}

onMounted(async () => {
  await run(load)
  if (props.serviceId && /^\d{1,20}$/.test(props.serviceId)) await openService(props.serviceId)
})
</script>

<template>
  <section class="surface social-admin">
    <div class="section-heading"><div><h2>{{ $t('socialCatalogAdmin.001') }}</h2><p>{{ $t('socialCatalogAdmin.002') }}</p></div>
      <div class="button-row"><button type="button" :disabled="busy" @click="run(load)">{{ $t('socialCatalogAdmin.003') }}</button><button v-if="props.providerAccess" type="button" :disabled="busy || !props.readEnabled" @click="sync">{{ $t('socialCatalogAdmin.004') }}</button></div></div>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="message" role="status">{{ message }}</p>
    <dl v-if="summary" class="social-summary">
      <div><dt>{{ $t('socialCatalogAdmin.005') }}</dt><dd>{{ summary.imported }}</dd></div><div><dt>{{ $t('socialCatalogAdmin.006') }}</dt><dd>{{ summary.available }}</dd></div>
      <div><dt>{{ $t('socialCatalogAdmin.pending') }}</dt><dd>{{ summary.pending }}</dd></div><div><dt>{{ $t('socialCatalogAdmin.approved') }}</dt><dd>{{ summary.approved }}</dd></div>
      <div><dt>{{ $t('socialCatalogAdmin.published') }}</dt><dd>{{ summary.published }}</dd></div><div><dt>{{ $t('socialCatalogAdmin.rejected') }}</dt><dd>{{ summary.rejected }}</dd></div>
      <div><dt>{{ $t('socialCatalogAdmin.reviewed') }}</dt><dd>{{ summary.reviewed }}</dd></div><div><dt>{{ $t('socialCatalogAdmin.009') }}</dt><dd>{{ summary.eligible }}</dd></div>
      <div><dt>Restricted</dt><dd>{{ summary.restricted }}</dd></div><div><dt>{{ $t('socialCatalogAdmin.011') }}</dt><dd>{{ summary.held }}</dd></div>
    </dl>
    <form v-if="selected" :key="selected.external_id" class="social-admin-editor" @submit.prevent="update()">
      <div class="section-heading"><h3 ref="editorHeading" tabindex="-1">{{ $t('socialCatalogAdmin.012') }} #{{ selected.external_id }}</h3><button type="button" :disabled="busy" @click="selected = undefined">{{ $t('socialCatalogAdmin.013') }}</button></div>
      <p><strong>{{ selected.source_name }}</strong></p>
      <p>{{ selected.source_category }} · {{ selected.available ? $t('socialCatalogAdmin.014') : $t('socialCatalogAdmin.015') }}</p>
      <p>{{ $t('ui.status') }} {{ $t('socialCatalogAdmin.state.' + selected.state.toLowerCase()) }} · Compliance {{ selected.compliance }}</p>
      <p v-if="selected.restriction">{{ $t('socialCatalogAdmin.016') }}: {{ selected.restriction }}</p>
      <p>{{ selected.fields.description || $t('socialCatalogAdmin.017') }}</p>
      <p>{{ $t('socialCatalogAdmin.018') }} {{ selected.fields.rate ?? '—' }} {{ selected.fields.currency || '' }} · {{ $t('socialCatalogAdmin.019') }} {{ selected.fields.rate_unit || selected.fields.unit || $t('socialCatalogAdmin.020') }} · {{ $t('socialCatalogAdmin.021') }} {{ selected.fields.min ?? '—' }} · {{ $t('socialCatalogAdmin.022') }} {{ selected.fields.max ?? '—' }}</p>
      <fieldset class="social-admin-fields" :disabled="!canEdit">
        <label>{{ $t('socialCatalogAdmin.023') }}<input v-model="form.name" maxlength="160" required></label>
        <label>{{ $t('ui.platform') }}<select v-model="form.platform" :aria-label="$t('ui.platform')" required><option v-for="item in socialPlatforms" :key="item">{{ item }}</option></select></label>
        <label>{{ $t('socialCatalogAdmin.024') }}<input v-model="form.category" maxlength="100" required></label>
        <label v-if="canEdit" class="inline-choice"><input v-model="useMarkup" type="checkbox"> คำนวณราคาด้วย Markup</label>
        <label v-if="useMarkup">Markup (%)<input v-model.number="markup" type="number" min="0" max="1000" step="0.01" required></label>
        <label v-else>{{ $t('socialCatalogAdmin.025') }}<input v-model.number="form.price" type="number" min="0.01" max="100000" step="0.01" :required="Boolean(form.rate_unit)"></label>
        <label>{{ $t('socialCatalogAdmin.026') }}<input v-model.number="form.rate_unit" type="number" min="1" max="1000000" :required="useMarkup || Boolean(form.price)"></label>
        <label class="social-wide">{{ $t('socialCatalogAdmin.027') }}<textarea v-model="form.description" maxlength="1000" required /></label>
      </fieldset>
      <p v-if="selected.pricing_verified === false">{{ priceReviewLabel($i18n.locale) }}</p>
      <div v-if="canEdit"><button :disabled="busy">{{ $t('socialCatalogAdmin.028') }}</button></div>
      <div class="social-review">
        <h4><ShieldCheck :size="18" aria-hidden="true" /> {{ $t('socialCatalogAdmin.029') }}</h4>
        <label v-if="!selected.restriction">{{ $t('socialCatalogAdmin.030') }}<input v-model="policy" type="url" placeholder="https://…"></label>
        <label>{{ $t('socialCatalogAdmin.031') }}<textarea v-model="note" maxlength="1000" /></label>
        <p v-if="selected.reviewed_at">{{ $t('socialCatalogAdmin.032') }} {{ thaiDate(selected.reviewed_at) }}</p>
        <div class="button-row">
          <button v-if="canApprove && selected.state === 'Draft' && selected.available && selected.name && selected.platform && selected.category && selected.description" type="button" :disabled="busy || !policy || note.trim().length < 10" @click="update('approve')">{{ $t('socialCatalogAdmin.033') }}</button>
          <button v-if="canApprove && selected.state === 'Approved'" type="button" :disabled="busy" @click="update('publish')">{{ $t('providerCatalog.037') }}</button>
          <button v-if="canEdit && summary?.rejection_enabled && ['Draft','Approved'].includes(selected.state)" type="button" :disabled="busy || note.trim().length < 10" @click="update('reject')">{{ $t('socialCatalogAdmin.rejectAction') }}</button>
          <button v-if="canEdit && !selected.restriction && selected.state !== 'Draft'" type="button" :disabled="busy" @click="update('draft')">{{ $t('socialCatalogAdmin.034') }}</button>
          <button v-if="canEdit" type="button" :disabled="busy || note.trim().length < 10" @click="update('restrict')">{{ $t(selected.state === 'Restricted' ? 'socialCatalogAdmin.050' : 'socialCatalogAdmin.035') }}</button>
          <button v-if="canEdit && !selected.restriction && !['Restricted','Disabled'].includes(selected.state)" type="button" :disabled="busy" @click="update('disable')">{{ $t('assetManager.014') }}</button>
        </div>
      </div>
      <h4>{{ $t('socialCatalogAdmin.036') }}</h4><p v-if="!selected.history.length">{{ $t('socialCatalogAdmin.037') }}</p>
      <ul v-else class="social-price-history"><li v-for="(entry, index) in selected.history" :key="index">{{ money(entry.price) }} / {{ entry.rate_unit.toLocaleString() }} {{ $t('socialCatalogAdmin.038') }} · {{ thaiDate(entry.created) }} · Admin #{{ entry.actor_id }}</li></ul>
      <h4>{{ $t('socialCatalogAdmin.sourcePriceHistory') }}</h4>
      <p v-if="!selected.source_price_history?.length">{{ $t('socialCatalogAdmin.037') }}</p>
      <ul v-else class="social-price-history social-source-price-history">
        <li v-for="entry in selected.source_price_history" :key="entry.sync_id">
          <time :datetime="entry.created">{{ thaiDate(entry.created) }}</time> ·
          <template v-if="entry.change.previous"><bdi>{{ formatProviderPrice(entry.change.previous) }}</bdi> → </template>
          <bdi>{{ formatProviderPrice(entry.change.current) }}</bdi>
        </li>
      </ul>
    </form>
    <div class="social-admin-fields">
      <label>{{ $t('socialCatalogAdmin.039') }}<input v-model="query" type="search" :placeholder="$t('socialCatalogAdmin.040')"></label>
      <label>{{ $t('ui.platform') }}<select v-model="platform" :aria-label="$t('ui.platform')"><option value="">{{ $t('common.all') }}</option><option v-for="item in platforms" :key="item">{{ item }}</option></select></label>
      <label>{{ $t('socialCatalogAdmin.041') }}<select v-model="category" :aria-label="$t('socialCatalogAdmin.041')"><option value="">{{ $t('common.all') }}</option><option v-for="item in categories" :key="item">{{ item }}</option></select></label>
      <label>{{ $t('socialCatalogAdmin.042') }}<select v-model="state" :aria-label="$t('socialCatalogAdmin.042')"><option value="">{{ $t('common.all') }}</option><option v-for="item in statusNames" :key="item">{{ item }}</option></select></label>
    </div>
    <p role="status">{{ matches.length }} {{ $t('assetManager.002') }}</p>
    <ul class="social-admin-list"><li v-for="row in visible" :key="row.external_id"><PlatformIcon :platform="row.suggested_platform" /><div>
      <strong>#{{ row.external_id }} {{ row.source_name }}</strong><p>{{ row.suggested_platform }} · {{ row.source_category }}</p>
      <small>{{ row.available ? $t('socialCatalogAdmin.043') : $t('socialCatalogAdmin.044') }} · {{ row.price === null ? $t('socialCatalogAdmin.045') : money(row.price) + ' / ' + row.rate_unit + (" " + $t('socialCatalogAdmin.038')) }}</small></div>
      <span class="social-state" :data-state="row.state">{{ $t('socialCatalogAdmin.state.' + row.state.toLowerCase()) }}</span><button type="button" :disabled="busy" @click="openService(row.external_id)">{{ $t('socialCatalogAdmin.046') }} <span class="sr-only">#{{ row.external_id }}</span></button></li></ul>
    <div v-if="matches.length > pageSize" class="button-row social-pagination"><button type="button" :disabled="page === 0" @click="page--">{{ $t('socialCatalogAdmin.047') }}</button><span>{{ $t('socialCatalogAdmin.048') }} {{ page + 1 }} / {{ Math.ceil(matches.length / pageSize) }}</span><button type="button" :disabled="(page + 1) * pageSize >= matches.length" @click="page++">{{ $t('socialCatalogAdmin.049') }}</button></div>
  </section>
</template>
