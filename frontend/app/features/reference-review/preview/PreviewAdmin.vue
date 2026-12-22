<script setup lang="ts">
import { computed, onDeactivated, reactive, ref, watch } from 'vue'
import { Activity, ArrowDownToLine, BarChart3, ClipboardList, Coins, Database, Layers, Plus, UsersRound } from 'lucide-vue-next'
import { adminDemoRows, adminPageNotes, adminSections, type AdminDemoRow, type AdminPageId } from './admin-data'
import { adminRowsCsv } from './admin-csv'
import { usePreviewCopy } from './preview-i18n'
import { usePreviewPortalCopy } from './preview-portal-copy'
import { usePreviewModuleCopy } from './preview-module-copy'

const props = defineProps<{ page: string }>()
const { copy, sectionLabel, pageLabel: localizedPage } = usePreviewCopy()
const { adminChart, chartAxisLabels } = usePreviewModuleCopy()
const { locale, portalCopy, statusCopy, timeCopy, t } = usePreviewPortalCopy()
const number = computed(() => new Intl.NumberFormat(locale.value))
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }))
const pageId = computed<AdminPageId>(() => adminSections[0].pages.some(item => item.id === props.page)
  ? props.page as AdminPageId : 'overview')
const pageLabel = computed(() => localizedPage('admin', pageId.value, adminSections[0].pages.find(item => item.id === pageId.value)?.label ?? 'ภาพรวมและ KPI'))
const pageRows = reactive<Partial<Record<AdminPageId, AdminDemoRow[]>>>({})
const rows = computed(() => pageRows[pageId.value] ?? [])
const search = ref('')
const statusFilter = ref('')
const dialog = ref<HTMLDialogElement>()
const chartPeriod = ref<'week' | 'month'>('week')
const dialogMode = ref<'edit' | 'detail' | 'remove'>('edit')
const editId = ref<string | null>(null)
const activeRow = computed(() => rows.value.find(row => row.id === editId.value))
const tablePage = ref(1)
const pageSize = 5
let nextDraftId = 1
const message = ref('')
const form = ref({ name: '', detail: '', amount: '', status: 'ฉบับร่าง' })
const statuses = computed(() => ['', ...new Set(rows.value.map(row => row.status))])
const editableStatuses = computed(() => [...new Set(['ฉบับร่าง', 'รอตรวจสอบ', 'เปิดใช้งาน', 'ปิดใช้งาน', activeRow.value?.status || 'ฉบับร่าง'])])
const statusLabel = (status: string) => status ? status === 'ตัวอย่าง' ? copy('sample') : statusCopy(status) : copy('all')
const visibleRows = computed(() => rows.value.filter(row => {
  const term = search.value.trim().toLocaleLowerCase(locale.value)
  return (!statusFilter.value || row.status === statusFilter.value) &&
    (!term || [row.id, row.name, row.detail, statusLabel(row.status)].join(' ').toLocaleLowerCase(locale.value).includes(term))
}))
const tablePages = computed(() => Math.max(1, Math.ceil(visibleRows.value.length / pageSize)))
const pagedRows = computed(() => visibleRows.value.slice((tablePage.value - 1) * pageSize, tablePage.value * pageSize))
const overview = computed(() => pageId.value === 'overview')
const chartValues = computed(() => chartPeriod.value === 'week'
  ? [38, 51, 46, 68, 58, 78, 63] : [40, 49, 57, 66, 59, 72, 83])
const chartLabels = computed(() => chartAxisLabels(chartPeriod.value))
const financialMetrics = computed(() => [
  { label: t('financeReport.metrics.testRevenue'), value: currency.value.format(28450) },
  { label: t('financeReport.metrics.estimatedTestCost'), value: currency.value.format(16900) },
  { label: t('financeReport.metrics.estimatedTestGrossProfit'), value: currency.value.format(11550) },
  { label: t('adminCenter.analytics.metrics.affiliateCommission'), value: currency.value.format(1480) },
])

watch(pageId, id => {
  pageRows[id] ??= adminDemoRows[id].map(row => ({ ...row }))
  search.value = ''
  statusFilter.value = ''
  message.value = ''
  dialog.value?.close()
}, { immediate: true })

watch([pageId, search, statusFilter], () => { tablePage.value = 1 })
watch(tablePages, count => { tablePage.value = Math.min(tablePage.value, count) })
watch(locale, () => { message.value = '' })
onDeactivated(() => { dialog.value?.close() })

function validateRecordName(event: Event) {
  const field = event.target as HTMLInputElement
  field.setCustomValidity(field.value.trim() ? '' : t('validation.required'))
}

function openNew() {
  dialogMode.value = 'edit'
  editId.value = null
  form.value = { name: '', detail: '', amount: '', status: 'ฉบับร่าง' }
  if (!dialog.value?.open) dialog.value?.showModal()
}
function openEdit(row: AdminDemoRow) {
  dialogMode.value = 'edit'
  editId.value = row.id
  form.value = { name: row.name, detail: row.detail, amount: row.amount, status: row.status }
  if (!dialog.value?.open) dialog.value?.showModal()
}
function openRow(row: AdminDemoRow, mode: 'detail' | 'remove') {
  editId.value = row.id
  dialogMode.value = mode
  if (!dialog.value?.open) dialog.value?.showModal()
}
function save() {
  const name = form.value.name.trim()
  if (!name) return
  if (editId.value) {
    const row = rows.value.find(item => item.id === editId.value)
    if (row) Object.assign(row, form.value, { name, updated: 'ตอนนี้' })
  } else {
    rows.value.unshift({ id: `DRAFT-${String(nextDraftId++).padStart(2, '0')}`, ...form.value, name, updated: 'ตอนนี้' })
    tablePage.value = 1
  }
  message.value = portalCopy('sampleSaved')
  dialog.value?.close()
}
function removeRecord() {
  const row = activeRow.value
  if (!row || dialogMode.value !== 'remove') return
  pageRows[pageId.value] = rows.value.filter(item => item.id !== row.id)
  message.value = portalCopy('sampleSaved') + ' · ' + row.id
  dialog.value?.close()
}
function changeStatus(row: AdminDemoRow) {
  row.status = row.status === 'ฉบับร่าง' || row.status === 'รอตรวจสอบ' ? 'อนุมัติแล้ว' : 'ปิดใช้งาน'
  row.updated = 'ตอนนี้'
  message.value = portalCopy('sampleSaved') + ' · ' + row.id
}
function exportRows() {
  const url = URL.createObjectURL(new Blob(['\uFEFF', adminRowsCsv(visibleRows.value)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `socialone-demo-${pageId.value}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  message.value = portalCopy('previewExport')
}
</script>

<template>
  <section class="preview-admin" :aria-label="sectionLabel('admin', 'ศูนย์จัดการ')">
    <header class="preview-admin-head">
      <Activity :size="25" aria-hidden="true" />
      <div><p class="preview-admin-eyebrow">{{ sectionLabel('admin', 'ศูนย์จัดการ') }}</p><h1>{{ pageLabel }}</h1></div>
      <span class="preview-admin-badge">{{ copy('sample') }}</span>
    </header>

    <div class="preview-admin-layout">
      <section class="preview-admin-content" :aria-labelledby="`preview-admin-title-${pageId}`">
        <div class="preview-admin-title-row">
          <div><h2 :id="`preview-admin-title-${pageId}`">{{ overview ? adminChart.overview : pageLabel }}</h2><p>{{ number.format(rows.length) }} · {{ copy('sample') }}</p></div>
          <button class="preview-admin-primary" type="button" @click="openNew"><Plus :size="16" aria-hidden="true" /> {{ portalCopy('addRecord') }}</button>
        </div>

        <div v-if="overview" class="preview-admin-kpis" :aria-label="adminChart.overview">
          <article><BarChart3 :size="19" aria-hidden="true" /><span>{{ t('adminCenter.metrics.sales') }}</span><strong>{{ currency.format(28450) }}</strong><small>{{ number.format(126) }} {{ t('adminCenter.itemCount') }}</small></article>
          <article><ClipboardList :size="19" aria-hidden="true" /><span>{{ copy('pending') }}</span><strong>{{ number.format(8) }}</strong><small>{{ copy('sample') }}</small></article>
          <article><UsersRound :size="19" aria-hidden="true" /><span>{{ t('adminCenter.metrics.customers') }}</span><strong>{{ number.format(326) }}</strong><small>{{ number.format(12) }} · {{ t('adminCenter.metrics.support') }}</small></article>
          <article><Layers :size="19" aria-hidden="true" /><span>{{ t('adminCenter.metrics.catalog') }}</span><strong>{{ number.format(53) }}</strong><small>{{ localizedPage('admin', 'system', 'สถานะระบบ') }} · {{ copy('sample') }}</small></article>
        </div>
        <div v-if="pageId === 'analytics' || pageId === 'ledger'" class="preview-admin-kpis" :aria-label="t('financeReport.title')">
          <article v-for="metric in financialMetrics" :key="metric.label"><Coins :size="19" aria-hidden="true" /><span>{{ metric.label }}</span><strong>{{ metric.value }}</strong><small>{{ copy('sample') }}</small></article>
        </div>

        <section v-if="overview || pageId === 'analytics'" class="preview-admin-chart preview-admin-panel">
          <div class="preview-admin-panel-head"><div><h3>{{ adminChart.title }}</h3><p>{{ adminChart.subtitle }} · {{ copy('sample') }}</p></div>
            <div class="preview-admin-period"><button type="button" :aria-pressed="chartPeriod === 'week'" @click="chartPeriod = 'week'">{{ adminChart.week }}</button><button type="button" :aria-pressed="chartPeriod === 'month'" @click="chartPeriod = 'month'">{{ adminChart.month }}</button></div>
          </div>
          <ol class="preview-admin-bars" :aria-label="adminChart[chartPeriod]">
            <li v-for="(value, index) in chartValues" :key="index" :title="`${chartLabels[index]}: ${number.format(value)}`"><span>{{ number.format(value) }}</span><i :style="{ blockSize: value + '%' }" aria-hidden="true" /><small>{{ chartLabels[index] }}</small></li>
          </ol>
        </section>

        <aside v-if="adminPageNotes[pageId]" class="preview-admin-note"><span aria-hidden="true">ⓘ</span>{{ pageId === 'system' ? portalCopy('sampleSystem') : pageId === 'analytics' ? t('adminCenter.analytics.simulatedNotice') : portalCopy('sampleMemory') }}</aside>

        <section class="preview-admin-panel" :aria-label="pageLabel">
          <div class="preview-admin-panel-head"><div><h3>{{ overview ? adminChart.latest : adminChart.items }}</h3><p>{{ number.format(visibleRows.length) }}</p></div><button type="button" class="preview-admin-export" @click="exportRows"><ArrowDownToLine :size="16" aria-hidden="true" /> {{ copy('export') }}</button></div>
          <form class="preview-admin-filters" @submit.prevent>
            <label>{{ copy('search') }}<input v-model="search" type="search" :placeholder="copy('search')" autocomplete="off"></label>
            <label>{{ copy('status') }}<select v-model="statusFilter"><option v-for="status in statuses" :key="status" :value="status">{{ statusLabel(status) }}</option></select></label>
            <button type="button" @click="search = ''; statusFilter = ''">{{ copy('clear') }}</button>
          </form>
          <div class="preview-admin-table-wrap">
            <table>
              <thead><tr><th scope="col">{{ copy('label') }}</th><th scope="col">{{ t('adminCenter.analytics.details') }}</th><th scope="col">{{ copy('amount') }}</th><th scope="col">{{ copy('status') }}</th><th scope="col">{{ t('adminCenter.field.updated') }}</th><th scope="col"><span class="preview-admin-sr">{{ copy('actions') }}</span></th></tr></thead>
              <tbody>
                <tr v-for="row in pagedRows" :key="row.id">
                  <td><button class="preview-admin-row-name" type="button" :aria-label="`${copy('details')} · ${row.name}`" @click="openRow(row, 'detail')"><span :lang="/[\u0E01-\u0E5B]/u.test(row.name) ? 'th' : undefined">{{ row.name }}</span></button><small>{{ row.id }}</small></td><td :lang="/[\u0E01-\u0E5B]/u.test(row.detail) ? 'th' : undefined">{{ row.detail }}</td><td>{{ row.amount }}</td>
                  <td><span class="preview-admin-status" :class="{ 'is-waiting': /รอ|ฉบับร่าง|จำกัด/.test(row.status), 'is-off': /ปิด|ไม่ได้/.test(row.status) }">{{ statusLabel(row.status) }}</span></td>
                  <td>{{ timeCopy(row.updated) }}</td><td class="preview-admin-actions"><button type="button" @click="openEdit(row)">{{ copy('edit') }}</button><button type="button" @click="changeStatus(row)">{{ portalCopy('changeStatus') }}</button></td>
                </tr>
                <tr v-if="visibleRows.length === 0"><td colspan="6" class="preview-admin-empty">{{ copy('noResults') }}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="preview-admin-pagination"><span>{{ portalCopy('showing', { visible: number.format(pagedRows.length), total: number.format(visibleRows.length) }) }}</span><div><button type="button" :disabled="tablePage === 1" :aria-label="copy('previous')" @click="tablePage--">‹</button><span class="preview-admin-current-page" aria-current="page">{{ number.format(tablePage) }} / {{ number.format(tablePages) }}</span><button type="button" :disabled="tablePage === tablePages" :aria-label="copy('next')" @click="tablePage++">›</button></div></div>
        </section>
        <p v-if="message" class="preview-admin-message" role="status">{{ message }}</p>
        <p v-if="pageId === 'system'" class="preview-admin-footnote"><Database :size="16" aria-hidden="true" /> {{ portalCopy('sampleSystem') }}</p>
      </section>
    </div>

    <dialog ref="dialog" class="preview-admin-dialog" aria-labelledby="preview-admin-dialog-title" @click.self="dialog?.close()">
      <form v-if="dialogMode === 'edit'" @submit.prevent="save">
        <div class="preview-admin-dialog-head"><div><p class="preview-admin-eyebrow">{{ copy('sample') }}</p><h2 id="preview-admin-dialog-title">{{ editId ? portalCopy('editRecord') : portalCopy('addRecord') }}</h2></div><button type="button" :aria-label="copy('close')" @click="dialog?.close()">×</button></div>
        <label>{{ portalCopy('recordName') }}<input v-model="form.name" required maxlength="120" autofocus @invalid="validateRecordName" @input="validateRecordName"></label>
        <label>{{ t('adminCenter.analytics.details') }}<input v-model="form.detail" maxlength="180"></label>
        <label>{{ copy('amount') }}<input v-model="form.amount" maxlength="40"></label>
        <label>{{ copy('status') }}<select v-model="form.status"><option v-for="status in editableStatuses" :key="status" :value="status">{{ statusCopy(status) }}</option></select></label>
        <p>{{ portalCopy('sampleMemory') }}</p>
        <div class="preview-admin-dialog-actions"><button type="button" @click="dialog?.close()">{{ copy('cancel') }}</button><button class="preview-admin-primary" type="submit">{{ portalCopy('savePreview') }}</button></div>
      </form>
      <section v-else-if="activeRow && dialogMode === 'detail'" class="preview-admin-record">
        <div class="preview-admin-dialog-head"><div><p class="preview-admin-eyebrow">{{ copy('sample') }} · {{ activeRow.id }}</p><h2 id="preview-admin-dialog-title">{{ activeRow.name }}</h2></div><button type="button" :aria-label="copy('close')" autofocus @click="dialog?.close()">×</button></div>
        <p>{{ activeRow.detail }}</p>
        <dl>
          <div><dt>{{ copy('status') }}</dt><dd>{{ statusLabel(activeRow.status) }}</dd></div>
          <div><dt>{{ copy('amount') }}</dt><dd>{{ activeRow.amount || '—' }}</dd></div>
          <div><dt>{{ t('adminCenter.field.updated') }}</dt><dd>{{ timeCopy(activeRow.updated) }}</dd></div>
        </dl>
        <div class="preview-admin-dialog-actions"><button type="button" class="preview-admin-remove" @click="openRow(activeRow, 'remove')">{{ t('ui.remove') }}</button><button type="button" class="preview-admin-primary" @click="openEdit(activeRow)">{{ copy('edit') }}</button></div>
      </section>
      <form v-else-if="activeRow" @submit.prevent="removeRecord">
        <div class="preview-admin-dialog-head"><div><p class="preview-admin-eyebrow">{{ copy('sample') }} · {{ activeRow.id }}</p><h2 id="preview-admin-dialog-title">{{ t('ui.remove') }}</h2></div></div>
        <p>{{ activeRow.name }} · {{ portalCopy('sampleMemory') }}</p>
        <div class="preview-admin-dialog-actions"><button type="button" autofocus @click="dialog?.close()">{{ copy('cancel') }}</button><button type="submit" class="preview-admin-remove">{{ t('ui.remove') }}</button></div>
      </form>
    </dialog>
  </section>
</template>

<style scoped>
.preview-admin { color: var(--ink); max-width: var(--content-width, 1280px); margin-inline: auto; padding: var(--workspace-gutter, 1rem); }
.preview-admin-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding:clamp(1rem,2vw,1.5rem); border-radius:var(--radius-card, .8rem); color:#f5faff; background:radial-gradient(ellipse at 82% 8%,#168aff55,transparent 40%),linear-gradient(120deg,#0b1c34,#102d54 62%,#102445); box-shadow:var(--shadow-card); }
.preview-admin-head h1 { margin:.1rem 0 .35rem; color:inherit; }
.preview-admin-head p { margin:.2rem 0; color:#c2d8f4; }
.preview-admin-eyebrow { font-size:.68rem; font-weight:800; letter-spacing:.14em; color:#6bcdf7!important; }
.preview-admin-badge { flex:none; display:flex; align-items:center; gap:.45rem; padding:.5rem .75rem; border:1px solid #67e8f966; border-radius:99px; background:#0b203caa; color:#b8f6ff; font-weight:750; font-size:.8rem; }
.preview-admin-badge span { color:#34d399; font-size:.65rem; }
.preview-admin-layout { display:grid; grid-template-columns:minmax(0,1fr); align-items:start; gap:var(--space-grid,1rem); margin-top:var(--space-grid,1rem); }
.preview-admin-panel { min-width:0; border:1px solid var(--border); border-radius:var(--radius-card,.8rem); background:var(--surface); box-shadow:var(--shadow-card); }
.preview-admin-content { display:grid; min-width:0; gap:var(--space-grid,1rem); }
.preview-admin-crumb { color:var(--secondary); font-size:.8rem; }.preview-admin-crumb span { padding-inline:.4rem; color:var(--border); }.preview-admin-crumb strong { color:var(--ink); }
.preview-admin-title-row,.preview-admin-panel-head { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.75rem; }
.preview-admin-title-row h2,.preview-admin-panel-head h3 { margin:0; color:var(--ink); }.preview-admin-title-row p,.preview-admin-panel-head p { margin:.25rem 0 0; color:var(--secondary); font-size:.84rem; }
.preview-admin-primary { border-color:var(--pv-press); background:var(--pv-press); color:#fff; font-weight:780; }.preview-admin-primary:hover { filter:brightness(1.08)!important; }
.preview-admin-kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,10.5rem),1fr)); gap:.7rem; }
.preview-admin-kpis article { display:grid; gap:.35rem; padding:1rem; border:1px solid var(--border); border-radius:var(--radius-card,.8rem); background:linear-gradient(145deg,var(--surface-raised),var(--surface-sunken)); box-shadow:var(--shadow-card); }
.preview-admin-kpis article span,.preview-admin-kpis article small { color:var(--secondary); font-size:.78rem; font-weight:650; }.preview-admin-kpis article strong { color:var(--electric-strong); font-size:1.65rem; letter-spacing:-.03em; }
.preview-admin-note { display:flex; align-items:flex-start; gap:.55rem; padding:.75rem .9rem; border:1px solid #1e88ff55; border-radius:var(--radius-control,.55rem); background:var(--electric-glow); color:var(--ink); font-size:.82rem; line-height:1.55; }.preview-admin-note span { color:var(--electric-strong); font-weight:800; }
.preview-admin-panel { overflow:hidden; }.preview-admin-panel-head { padding:1rem 1rem .85rem; }.preview-admin-export { color:var(--electric-strong); background:var(--surface); }
.preview-admin-filters { display:grid; grid-template-columns:minmax(10rem,2fr) minmax(9rem,1fr) auto; gap:.65rem; align-items:end; padding:.8rem 1rem; border-block:1px solid var(--border); background:var(--surface-sunken); }
.preview-admin-filters label,.preview-admin-dialog label { display:grid; gap:.3rem; min-width:0; color:var(--secondary); font-size:.78rem; font-weight:750; }.preview-admin-filters input,.preview-admin-filters select { width:100%; }
.preview-admin-filters button { background:var(--surface); color:var(--secondary); }
.preview-admin-table-wrap { max-width:100%; overflow:auto; }.preview-admin table { width:100%; border-collapse:collapse; font-size:.8rem; }.preview-admin th,.preview-admin td { padding:.68rem .75rem; border-bottom:1px solid var(--border); text-align:start; vertical-align:middle; }.preview-admin th { position:sticky; top:0; color:var(--secondary); background:var(--surface-sunken); font-size:.7rem; font-weight:800; white-space:nowrap; }.preview-admin td { max-width:18rem; overflow-wrap:anywhere; }.preview-admin tbody tr:nth-child(even) { background:color-mix(in srgb,var(--soft) 38%,var(--surface)); }.preview-admin tbody tr:hover { background:var(--electric-glow); }
.preview-admin td:first-child { min-width:8.5rem; }.preview-admin td:first-child strong,.preview-admin td:first-child small { display:block; }.preview-admin td:first-child small { margin-top:.2rem; color:var(--secondary); font-size:.7rem; }
.preview-admin-status { display:inline-flex; align-items:center; padding:.26rem .52rem; border-radius:99px; color:#087b57; background:#d8f6e9; font-size:.7rem; font-weight:800; white-space:nowrap; }.preview-admin-status.is-waiting { color:#8a5200; background:#fff0c5; }.preview-admin-status.is-off { color:#9f1239; background:#ffe2e8; }
.preview-admin-actions { min-width:8rem; white-space:nowrap; }.preview-admin-actions button { min-height:2rem; margin:.12rem; padding:.25rem .45rem; color:var(--electric-strong); background:transparent; font-size:.72rem; }
.preview-admin-empty { padding:2.2rem!important; text-align:center!important; color:var(--secondary); }.preview-admin-pagination { display:flex; align-items:center; justify-content:space-between; gap:.8rem; padding:.65rem 1rem; color:var(--secondary); font-size:.75rem; }.preview-admin-pagination div { display:flex; gap:.25rem; }.preview-admin-pagination button { min-height:2rem; min-width:2rem; padding:.2rem; }.preview-admin-pagination [aria-current] { color:#fff; background:var(--pv-press); }
.preview-admin-message { margin:0; padding:.7rem .9rem; border-radius:var(--radius-control); color:var(--success); background:color-mix(in srgb,var(--success) 10%,var(--surface)); font-weight:700; }.preview-admin-footnote { color:var(--secondary); font-size:.76rem; }
.preview-admin-dialog { inset:0; margin:auto; width:min(34rem,calc(100vw - 2rem)); max-height:min(90dvh,45rem); padding:0; overflow:auto; border:1px solid var(--border); border-radius:var(--radius-card); background:var(--surface); color:var(--ink); box-shadow:var(--shadow-float); }.preview-admin-dialog[open] { display:block; }.preview-admin-dialog::backdrop { background:#071629aa; backdrop-filter:blur(3px); }.preview-admin-dialog form { display:grid; gap:.85rem; padding:1.2rem; }.preview-admin-dialog-head { display:flex; justify-content:space-between; gap:.8rem; align-items:flex-start; }.preview-admin-dialog-head h2 { margin:.2rem 0; }.preview-admin-dialog-head button { min-width:2.75rem; font-size:1.3rem; }.preview-admin-dialog form > p { color:var(--secondary); font-size:.8rem; }.preview-admin-dialog-actions { display:flex; justify-content:flex-end; gap:.55rem; padding-top:.35rem; }
.preview-admin-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
@media(max-width:880px) { .preview-admin-filters { grid-template-columns:minmax(0,1fr) minmax(8rem,.65fr); }.preview-admin-filters button { grid-column:1/-1; } }
@media(max-width:560px) { .preview-admin-head { display:grid; }.preview-admin-badge { justify-self:start; }.preview-admin-filters { grid-template-columns:1fr; }.preview-admin-filters button { grid-column:auto; }.preview-admin-title-row { align-items:flex-start; }.preview-admin-title-row > button { width:100%; }.preview-admin-actions button { display:block; width:100%; }.preview-admin-pagination { align-items:flex-start; flex-direction:column; } }
@media(prefers-reduced-motion:reduce) { .preview-admin *, .preview-admin *::before,.preview-admin *::after { scroll-behavior:auto!important; transition:none!important; animation:none!important; } }
.preview-admin { padding: 0; }
.preview-admin-head { justify-content: start; align-items: center; gap: .7rem; padding: .85rem 1rem; box-shadow: none; }
.preview-admin-head > svg { color: #a5ddff; flex: none; }
.preview-admin-head > div { min-inline-size: 0; }
.preview-admin-head h1 { font-size: clamp(1.25rem, 3vw, 1.85rem); overflow-wrap: anywhere; }
.preview-admin-head .preview-admin-badge { margin-inline-start: auto; font-size: .72rem; }
.preview-admin-layout, .preview-admin-content { gap: .75rem; margin-block-start: .75rem; }
.preview-admin-primary, .preview-admin-export { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; }
.preview-admin-kpis article { min-inline-size: 0; box-shadow: none; background: var(--pv-paper); }
.preview-admin-kpis article > svg, .preview-admin-kpis article > strong { color: var(--pv-blue); }
.preview-admin-period { display: flex; gap: .35rem; }
.preview-admin-period button[aria-pressed=true] { color: #fff; background: #225fcb; }
.preview-admin-bars { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); gap: .55rem; margin: 0; padding: .5rem 1rem 1rem; list-style: none; }
.preview-admin-bars li { display: flex; min-inline-size: 0; flex-direction: column; justify-content: end; align-items: center; gap: .22rem; block-size: 112px; color: var(--pv-muted); font-size: .7rem; }
.preview-admin-bars i { display: block; max-block-size: 80%; inline-size: min(100%, 39px); background: #276ce6; border-radius: 5px 5px 1px 1px; }
.preview-admin-chart .preview-admin-panel-head { padding-block-end: .3rem; }
.preview-admin-footnote svg { display: inline; vertical-align: middle; }
.preview-admin-dialog { position: fixed; }
.preview-admin-row-name { border: 0; padding: 0; min-block-size: 2rem; text-align: start; color: var(--pv-link); background: transparent; font-weight: 750; }
.preview-admin-current-page { padding: .4rem .5rem; border-radius: .45rem; }
.preview-admin-record { display: grid; gap: .75rem; padding: 1.2rem; }
.preview-admin-record p, .preview-admin-record dl, .preview-admin-record dd { margin: 0; }
.preview-admin-record dl { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,8.5rem),1fr)); gap: .5rem; }
.preview-admin-record dl > div { min-inline-size: 0; padding: .65rem .75rem; border: 1px solid var(--pv-line); border-radius: .6rem; background: var(--surface-sunken); }
.preview-admin-record dt { font-size: .75rem; color: var(--pv-muted); }
.preview-admin-record dd { font-weight: 700; overflow-wrap: anywhere; }
.preview-admin-dialog .preview-admin-remove { color: #aa2146; border-color: #de9eb0; background: #fff2f5; }
@media(max-width:560px) {
  .preview-admin-head { display: flex; flex-wrap: wrap; }
  .preview-admin-head > div { flex: 1 1 160px; }
  .preview-admin-badge { padding: .25rem .5rem; }
  .preview-admin-kpis { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .preview-admin-kpis article { padding: .65rem; }
}
</style>
