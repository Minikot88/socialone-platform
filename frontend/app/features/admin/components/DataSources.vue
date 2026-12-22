<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

type Entity = 'game' | 'package' | 'game_account' | 'affiliate_gear' | 'affiliate_membership' | 'news' | 'skin' | 'event' | 'promotion'
type Policy = 'PROVIDER' | 'PRESERVE'
interface SourceRow {
  entity_type: Entity; entity_id: string; title: string; source_type: string | null; origin: string; status: string
  updated_at: string | null; verified: boolean; issues: string[]; policy: Policy | null; version: number
  description?: string; price_minor?: number; game_id?: number | null; converted_id?: string | null
}
interface SourceResponse {
  items: SourceRow[]; total: number; page: number; page_size: number
  summary: { unresolved: number; total: number; real: number; simulated: number; unverified: number; incomplete: number; by_source: Record<string, number>; by_entity: Record<string, number>; by_issue: Record<string, number>; environment: string }
  sync: { provider: string; last_success: string | null; last_attempt: string | null; outcome: string | null }[]
  imports: { origin: string; outcome: string; created_at: string | null; received: number }[]
  entity_types: string[]; issue_types: string[]; statuses: string[]
}
interface HistoryResponse { items: { event: string; created_at: string; source_type: string | null; actor_id: string | null; version: number; details: Record<string, unknown> }[] }
type Action = 'save' | 'archive' | 'restore' | 'convert' | 'policy'
interface Editor { action: Action; row?: SourceRow }
const { locale } = useI18n()
const session = useSession()
const isThai = computed(() => String(locale.value).startsWith('th'))
const text = (th: string, en: string) => isThai.value ? th : en
const data = ref<SourceResponse>()
const busy = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const entity = ref('')
const sourceType = ref('')
const status = ref('')
const issue = ref('')
const query = ref('')
const applied = ref({ entity: '', source_type: '', status: '', issue: '', q: '' })
const page = ref(1)
const pageSize = ref(25)
const editor = ref<Editor>()
const sampleKind = ref<Entity>('news')
const title = ref('')
const description = ref('')
const price = ref('')
const gameId = ref('')
const reason = ref('')
const confirmed = ref(false)
const chosenPolicy = ref<Policy>('PRESERVE')
const convertedId = ref('')
const history = ref<HistoryResponse['items']>()
const lastPage = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / pageSize.value)))
const rowIsSample = (row: SourceRow) => row.source_type === 'SIMULATED' && ['game_account','affiliate_gear','affiliate_membership','news','skin','event','promotion'].includes(row.entity_type)
const supportsPolicy = (row: SourceRow) => row.policy !== null && ['game','package'].includes(row.entity_type)
const requestQuery = () => new URLSearchParams({
  entity_type: applied.value.entity, source_type: applied.value.source_type, status: applied.value.status,
  issue: applied.value.issue, q: applied.value.q, page: String(page.value), page_size: String(pageSize.value),
}).toString()
async function load() {
  busy.value = true; error.value = ''
  try { data.value = await api<SourceResponse>('admin-center/sources?' + requestQuery()) }
  catch (failure) { error.value = (failure as Error).message; data.value = undefined }
  finally { busy.value = false }
}
function search() {
  applied.value = { entity: entity.value, source_type: sourceType.value, status: status.value, issue: issue.value, q: query.value.trim() }
  page.value = 1
  return load()
}
function startSample(row?: SourceRow) {
  editor.value = { action: 'save', row }
  sampleKind.value = row?.entity_type ?? 'news'; title.value = row?.title ?? ''; description.value = row?.description ?? ''
  gameId.value = row?.game_id ? String(row.game_id) : ''
  price.value = row?.price_minor == null ? '' : String(row.price_minor / 100); reason.value = ''; confirmed.value = false; convertedId.value = ''; notice.value = ''
}
function startAction(row: SourceRow, action: Exclude<Action, 'save'>) {
  editor.value = { action, row }; reason.value = ''; confirmed.value = false; convertedId.value = ''; notice.value = ''
  chosenPolicy.value = row.policy ?? 'PRESERVE'
  history.value = undefined
}
async function showHistory(row: SourceRow) {
  editor.value = undefined; history.value = undefined; error.value = ''; notice.value = ''
  try {
    const params = new URLSearchParams({ entity_type: row.entity_type, entity_id: row.entity_id })
    history.value = (await api<HistoryResponse>('admin-center/sources/history?' + params)).items
  } catch (failure) { error.value = (failure as Error).message }
}
async function submit() {
  const current = editor.value
  if (!current || !confirmed.value || reason.value.trim().length < 10 || reason.value.trim().length > 300) return
  const row = current.row
  saving.value = true; error.value = ''; notice.value = ''
  try {
    if (current.action === 'policy' && row) {
      await api('admin-center/sources/policy', { csrf: session.account?.csrf, body: {
        entity_type: row.entity_type, entity_id: row.entity_id, policy: chosenPolicy.value,
        expected_version: row.version, confirm: true, reason: reason.value.trim(),
      } })
    } else {
      const action = current.action === 'policy' ? 'save' : current.action
      const body: Record<string, unknown> = {
        entity_type: row?.entity_type ?? sampleKind.value, entity_id: row?.entity_id ?? null,
        action, expected_version: row?.version ?? 0, confirm: true, reason: reason.value.trim(),
      }
      if (action === 'save') {
        if (body.entity_type === 'game_account' && gameId.value) body.game_id = Number(gameId.value)
        body.title = title.value.trim(); body.description = description.value.trim()
        if (['game_account','affiliate_gear','affiliate_membership'].includes(String(body.entity_type)) && price.value !== '') body.price_minor = Math.round(Number(price.value) * 100)
      }
      if (action === 'convert') body.converted_id = convertedId.value.trim()
      await api('admin-center/sources/samples', { csrf: session.account?.csrf, body })
    }
    editor.value = undefined; history.value = undefined
    notice.value = text('บันทึกการเปลี่ยนแปลงแล้ว', 'Change saved.')
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
function pageTo(target: number) { page.value = Math.min(lastPage.value, Math.max(1, target)); return load() }
function close() { editor.value = undefined; history.value = undefined }
function date(value: string | null) { return value ? new Intl.DateTimeFormat(isThai.value ? 'th-TH' : 'en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value)) : '—' }
function labelEntity(value: string) { return value.replaceAll('_', ' ') }
onMounted(load)
</script>

<template>
  <section class="source-panel" aria-labelledby="data-sources-title">
    <header class="source-heading">
      <div><p class="source-eyebrow">{{ text('ตรวจสอบที่มา · นโยบาย · รายการจำลอง', 'Provenance · policy · simulated records') }}</p>
        <h2 id="data-sources-title" data-testid="data-sources-title">{{ text('แหล่งข้อมูล', 'Data sources') }}</h2>
        <p>{{ text('ค่า LIVE จะแสดงเฉพาะเมื่อระบบยืนยันแหล่งข้อมูลแล้วเท่านั้น', 'LIVE is shown only when provenance is established by the system.') }}</p>
      </div>
      <button type="button" data-testid="source-new" @click="startSample()">{{ text('เพิ่มรายการจำลอง', 'New simulated record') }}</button>
    </header>
    <p v-if="error" role="alert" class="source-alert">{{ error }} <button v-if="!data" type="button" @click="load">{{ text('ลองอีกครั้ง','Retry') }}</button></p>
    <p v-if="notice" role="status" class="source-notice">{{ notice }}</p>
    <div v-if="data" class="source-summary" aria-label="Source summary">
      <article><span>{{ data.summary.environment }} · {{ text('ทั้งหมด','Total') }}</span><strong>{{ data.summary.total }}</strong></article>
      <article><span>{{ text('ยืนยันแหล่งจริง','Verified sources') }}</span><strong>{{ data.summary.real }}</strong></article>
      <article><span>{{ text('จำลอง','Simulated') }}</span><strong>{{ data.summary.simulated }}</strong></article>
      <article><span>{{ text('ไม่ยืนยัน','Unverified') }}</span><strong>{{ data.summary.unverified }}</strong></article>
      <article><span>{{ text('ข้อมูลไม่ครบ','Incomplete') }}</span><strong>{{ data.summary.incomplete }}</strong></article>
    </div>
    <form class="source-filters" @submit.prevent="search">
      <label>{{ text('ประเภทข้อมูล','Entity type') }}
        <select v-model="entity" data-testid="source-kind"><option value="">{{ text('ทั้งหมด','All') }}</option><option v-for="value in data?.entity_types ?? []" :key="value" :value="value">{{ labelEntity(value) }}</option></select>
      </label>
      <label>{{ text('แหล่งที่มา','Source') }}
        <select v-model="sourceType"><option value="">{{ text('ทั้งหมด','All') }}</option><option v-for="value in Object.keys(data?.summary.by_source ?? {})" :key="value" :value="value">{{ value }} ({{ data?.summary.by_source[value] }})</option><option value="UNRESOLVED">{{ text('ไม่ทราบที่มา','Unresolved') }} ({{ data?.summary.unresolved ?? 0 }})</option></select>
      </label>
      <label>{{ text('สถานะ','Status') }}
        <select v-model="status"><option value="">{{ text('ทั้งหมด','All') }}</option><option v-for="value in data?.statuses ?? []" :key="value" :value="value">{{ value }}</option></select>
      </label>
      <label>{{ text('ปัญหา','Issue') }}
        <select v-model="issue"><option value="">{{ text('ทั้งหมด','All') }}</option><option v-for="value in data?.issue_types ?? []" :key="value" :value="value">{{ value }} ({{ data?.summary.by_issue[value] ?? 0 }})</option></select>
      </label>
      <label class="source-query-label">{{ text('ค้นหา','Search') }}
        <input v-model="query" type="search" data-testid="source-query" :placeholder="text('ชื่อหรือรหัส','Title or ID')" />
      </label>
      <button type="submit" data-testid="source-search" :disabled="busy">{{ text('ค้นหา','Search') }}</button>
    </form>
    <p v-if="busy" role="status">{{ text('กำลังโหลด…','Loading…') }}</p>
    <div v-else-if="data" class="source-table-wrap" tabindex="0">
      <table><thead><tr><th>{{ text('รายการ','Record') }}</th><th>{{ text('ประเภท','Type') }}</th><th>{{ text('ที่มา','Source') }}</th><th>{{ text('สถานะ / ปัญหา','Status / issues') }}</th><th>{{ text('เวอร์ชัน','Version') }}</th><th>{{ text('จัดการ','Actions') }}</th></tr></thead>
        <tbody><tr v-for="row in data.items" :key="row.entity_type + ':' + row.entity_id" :data-source-id="row.entity_id">
          <td><strong>{{ row.title }}</strong><small>{{ row.entity_id }} · {{ date(row.updated_at) }}{{ row.updated_at ? ' UTC' : '' }}</small></td>
          <td>{{ labelEntity(row.entity_type) }}<small>{{ row.verified ? text('ยืนยันแล้ว','Verified') : text('ยังไม่ยืนยัน','Unverified') }}</small></td>
          <td>{{ row.source_type ?? text('ไม่ทราบ','Unknown') }}<small>{{ row.origin }}</small></td>
          <td>{{ row.status }}<small v-if="row.issues.length">{{ row.issues.join(', ') }}</small><small v-else>{{ text('ไม่มีปัญหาที่รายงาน','No reported issues') }}</small></td>
          <td>{{ row.version }}<small v-if="row.policy">{{ row.policy }}</small></td>
          <td class="source-actions">
            <template v-if="rowIsSample(row) && row.status !== 'converted'">
              <button v-if="row.status !== 'archived'" type="button" data-testid="source-edit" @click="startSample(row)">{{ text('แก้ไข','Edit') }}</button>
              <button v-if="row.status !== 'archived'" type="button" data-testid="source-archive" @click="startAction(row, 'archive')">{{ text('เก็บถาวร','Archive') }}</button>
              <button v-if="row.status === 'archived'" type="button" data-testid="source-restore" @click="startAction(row, 'restore')">{{ text('กู้คืน','Restore') }}</button>
              <button v-if="row.status !== 'archived'" type="button" data-testid="source-convert" @click="startAction(row, 'convert')">{{ text('แปลงเป็นรายการจริง','Convert') }}</button>
            </template>
            <button v-if="supportsPolicy(row)" type="button" data-testid="source-policy" @click="startAction(row, 'policy')">{{ text('ตั้งนโยบาย','Policy') }}</button>
            <button type="button" data-testid="source-history" @click="showHistory(row)">{{ text('ประวัติ','History') }}</button>
          </td>
        </tr><tr v-if="!data.items.length"><td colspan="6">{{ text('ไม่พบรายการตามตัวกรอง','No records match these filters.') }}</td></tr></tbody>
      </table>
      <nav class="source-pages" aria-label="Pagination">
        <span>{{ text('รายการ','Rows') }} {{ data.total === 0 ? 0 : (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, data.total) }} / {{ data.total }}</span>
        <label>{{ text('ต่อหน้า','Per page') }} <select v-model.number="pageSize" @change="pageTo(1)"><option :value="25">25</option><option :value="50">50</option><option :value="100">100</option></select></label>
        <button type="button" :disabled="page <= 1 || busy" @click="pageTo(page - 1)">{{ text('ก่อนหน้า','Previous') }}</button><span>{{ page }} / {{ lastPage }}</span>
        <button type="button" :disabled="page >= lastPage || busy" @click="pageTo(page + 1)">{{ text('ถัดไป','Next') }}</button>
      </nav>
    </div>
    <div v-if="data" class="source-meta">
      <section><h3>{{ text('การซิงก์','Synchronization') }}</h3><p v-for="item in data.sync" :key="item.provider">{{ item.provider }} · {{ item.outcome ?? '—' }} · {{ text('พยายามครั้งล่าสุด','Last attempt') }} {{ date(item.last_attempt) }} UTC · {{ text('สำเร็จล่าสุด','Last success') }} {{ date(item.last_success) }} UTC</p><p v-if="!data.sync.length">{{ text('ไม่มีประวัติ','No synchronization history') }}</p></section>
      <section><h3>{{ text('การนำเข้า','Imports') }}</h3><p v-for="(item, index) in data.imports" :key="item.origin + index">{{ item.origin }} · {{ item.outcome }} · {{ item.received }} · {{ date(item.created_at) }} UTC</p><p v-if="!data.imports.length">{{ text('ไม่มีประวัติ','No import history') }}</p></section>
    </div>
    <section v-if="history" class="source-dialog" aria-labelledby="source-history-title"><h3 id="source-history-title">{{ text('ประวัติรายการ','Record history') }}</h3><button type="button" @click="close">{{ text('ปิด','Close') }}</button><ul><li v-for="(item,index) in history" :key="item.version + ':' + index">{{ item.event }} · {{ date(item.created_at) }} UTC <span v-if="item.version">· v{{ item.version }}</span> · {{ item.source_type ?? '—' }}<small>{{ item.actor_id ?? text('ระบบ','System') }}</small><p v-if="item.details.reason">{{ item.details.reason }}</p><p v-if="item.details.after">{{ item.details.before }} → {{ item.details.after }}</p></li></ul><p v-if="!history.length">{{ text('ไม่มีประวัติ','No history available') }}</p></section>
    <form v-if="editor" class="source-dialog" aria-labelledby="source-action-title" @submit.prevent="submit">
      <h3 id="source-action-title">{{ editor.action === 'save' ? text(editor.row ? 'แก้ไขรายการจำลอง' : 'เพิ่มรายการจำลอง', editor.row ? 'Edit simulated record' : 'New simulated record') : editor.action === 'policy' ? text('ปรับนโยบายแหล่งข้อมูล','Change source policy') : text('ยืนยันการจัดการรายการ','Confirm record action') }}</h3>
      <label v-if="editor.action === 'save' && !editor.row">{{ text('ประเภท','Type') }}<select v-model="sampleKind" data-testid="sample-kind"><option v-for="kind in ['game_account','affiliate_gear','affiliate_membership','news','skin','event','promotion']" :key="kind" :value="kind">{{ labelEntity(kind) }}</option></select></label>
      <template v-if="editor.action === 'save'"><label>{{ text('ชื่อ','Title') }}<input v-model="title" required minlength="3" maxlength="150" data-testid="sample-title" /></label><label>{{ text('รายละเอียด','Description') }}<textarea v-model="description" required minlength="10" maxlength="1500" data-testid="sample-description" /></label><label v-if="['game_account','affiliate_gear','affiliate_membership'].includes(editor.row?.entity_type ?? sampleKind)">{{ text('ราคา (THB)','Price (THB)') }}<input v-model="price" type="number" min="0.01" max="1000000000" required step="0.01" data-testid="sample-price" /></label><label v-if="(editor.row?.entity_type ?? sampleKind) === 'game_account'">{{ text('รหัสเกม (ถ้ามี)', 'Game ID (optional)') }}<input v-model="gameId" inputmode="numeric" pattern="[1-9][0-9]{0,15}" /></label></template>
      <label v-if="editor.action === 'policy'">{{ text('นโยบาย','Policy') }}<select v-model="chosenPolicy" data-testid="source-policy-value"><option value="PRESERVE">PRESERVE</option><option value="PROVIDER">PROVIDER</option></select></label>
      <label v-if="editor.action === 'convert'">{{ text('รหัสรายการที่ผ่านการตรวจสอบ','Reviewed target ID') }}<input v-model="convertedId" required inputmode="numeric" pattern="[0-9]+" /></label>
      <label>{{ text('เหตุผล (10–300 ตัวอักษร)','Reason (10–300 characters)') }}<textarea v-model="reason" required minlength="10" maxlength="300" data-testid="sample-reason" /></label>
      <label class="source-confirm"><input v-model="confirmed" type="checkbox" data-testid="sample-confirm" />{{ text('ฉันยืนยันการเปลี่ยนแปลงนี้','I confirm this change') }}</label>
      <div class="source-dialog-actions"><button type="button" @click="close">{{ text('ยกเลิก','Cancel') }}</button><button type="submit" data-testid="sample-submit" :disabled="saving || !confirmed || reason.trim().length < 10 || (editor.action === 'save' && (title.trim().length < 3 || description.trim().length < 10)) || (editor.action === 'convert' && !convertedId.trim())">{{ saving ? text('กำลังบันทึก…','Saving…') : text('ยืนยันและบันทึก','Confirm and save') }}</button></div>
    </form>
  </section>
</template>

<style scoped>
.source-panel{display:grid;min-width:0;grid-template-columns:minmax(0,1fr);gap:1rem;color:var(--ink)}.source-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem}.source-heading h2{margin:.2rem 0}.source-heading p,.source-eyebrow{color:var(--secondary);margin:.25rem 0}.source-eyebrow{font-size:.78rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em}.source-panel button,.source-panel input,.source-panel select,.source-panel textarea{font:inherit}.source-panel button{min-height:2.5rem;border:1px solid var(--border);border-radius:var(--radius-control);padding:.45rem .75rem;background:var(--surface-raised);color:var(--ink);cursor:pointer}.source-panel button:disabled{opacity:.55;cursor:not-allowed}.source-panel button[type=submit],.source-heading>button{background:var(--electric-strong);color:white;border-color:var(--electric-strong)}.source-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.6rem}.source-summary article{display:grid;gap:.3rem;padding:.8rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface-raised)}.source-summary span,.source-table-wrap small{color:var(--secondary);font-size:.8rem}.source-summary strong{font-size:1.35rem;color:var(--electric-strong)}.source-filters{display:flex;flex-wrap:wrap;align-items:end;gap:.65rem;padding:.8rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface-sunken)}.source-filters label,.source-dialog>label{display:grid;gap:.3rem;flex:1 1 9rem;font-size:.82rem;font-weight:700}.source-filters input,.source-filters select,.source-dialog input:not([type=checkbox]),.source-dialog select,.source-dialog textarea{width:100%;min-height:2.5rem;padding:.45rem .6rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface);color:var(--ink)}.source-query-label{flex:2 1 13rem!important}.source-table-wrap{max-width:100%;overflow:auto;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface)}.source-table-wrap table{width:100%;border-collapse:collapse;font-size:.86rem}.source-table-wrap th,.source-table-wrap td{text-align:start;padding:.65rem;border-bottom:1px solid var(--border);vertical-align:top}.source-table-wrap th{position:sticky;top:0;background:var(--surface-sunken);font-size:.76rem}.source-table-wrap td small{display:block;margin-top:.25rem;overflow-wrap:anywhere}.source-actions{min-width:13rem;display:flex;flex-wrap:wrap;gap:.35rem}.source-actions button{min-height:2.75rem;padding:.25rem .5rem;font-size:.78rem}.source-pages{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;padding:.7rem}.source-pages label{display:flex;align-items:center;gap:.4rem}.source-pages select{min-height:2.3rem}.source-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:.8rem}.source-meta section,.source-dialog{padding:1rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface-raised)}.source-meta h3,.source-dialog h3{margin-top:0}.source-meta p{font-size:.85rem;overflow-wrap:anywhere}.source-dialog{display:grid;gap:.8rem}.source-dialog textarea{min-height:5rem;resize:vertical}.source-confirm{display:flex!important;align-items:center;gap:.55rem}.source-confirm input{min-width:1.2rem;min-height:1.2rem}.source-dialog-actions{display:flex;justify-content:flex-end;gap:.6rem}.source-alert{padding:.75rem;border:1px solid var(--danger);border-radius:var(--radius-control);color:var(--alert)}.source-notice{color:var(--success);font-weight:700}.source-dialog ul{display:grid;gap:.7rem;padding-inline-start:1.2rem}.source-dialog li small{display:block;color:var(--secondary)}@media(max-width:700px){.source-heading{align-items:stretch;flex-direction:column}.source-heading>button{align-self:start}.source-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr))}.source-table-wrap th,.source-table-wrap td{padding:.45rem}.source-pages{justify-content:flex-start}}
</style>
