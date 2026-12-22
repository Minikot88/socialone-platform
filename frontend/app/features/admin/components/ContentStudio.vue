<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import SafeRichContent from '../../../components/SafeRichContent.vue'

type Kind = 'news' | 'skin' | 'event' | 'promotion' | 'faq' | 'help' | 'page' | 'banner'
interface Item { id: number; slug: string; kind: Kind; data_source: 'MANUAL'|'SIMULATED'; source_evidence: string|null; title: string; summary: string; body: string; image_url: string | null; image_alt: string; source_url: string; source_owner: string; license_note: string; translations: Record<string,Record<string,string>>; region: string; starts_at: string | null; ends_at: string | null; publish_at: string | null; status: string; rights_verified: boolean; author_id: number }
interface Revision { actor_id: number; action: string; snapshot: Partial<Item>; created_at: string }
const session = useSession()
const rows = ref<Item[]>([])
const revisions = ref<Revision[]>([])
const bodyEditor = ref<HTMLTextAreaElement | null>(null)
const selected = ref<number>()
const busy = ref(false)
const error = ref('')
const notice = ref('')
const preview = ref(false)
const query = ref('')
const form = reactive({ slug: '', kind: 'news' as Kind, data_source:'MANUAL' as 'MANUAL'|'SIMULATED', proof:'', title: '', summary: '', body: '', image_url: '', image_alt: '', source_url: '', source_owner: '', license_note: '', translations_json: '{}', region: '', starts_at: '', ends_at: '', publish_at: '' })
const canEdit = computed(() => session.account?.permissions.some(p => ['catalog','support'].includes(p)) === true)
const canPublish = computed(() => session.account?.permissions.includes('publish') === true)
const canManageKind = (kind: Kind) => session.account?.permissions.includes(kind === 'faq' || kind === 'help' ? 'support' : 'catalog') === true
const visible = computed(() => rows.value.filter(row => canManageKind(row.kind) && `${row.title} ${row.slug} ${row.kind}`.toLowerCase().includes(query.value.toLowerCase())))
const selectedItem = computed(() => rows.value.find(item => item.id === selected.value))
const selectedKind = computed(() => selectedItem.value?.kind || form.kind)
const canManageSelected = computed(() => canManageKind(selectedKind.value))
const editable = computed(() => canManageSelected.value && (!selectedItem.value || selectedItem.value.status === 'draft'))
const canReview = computed(() => !!selectedItem.value && selectedItem.value.status === 'draft' && canManageSelected.value)
const canApproveRights = computed(() => !!selectedItem.value && selectedItem.value.status === 'review' && !selectedItem.value.rights_verified && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id)
const canPublishItem = computed(() => !!selectedItem.value && selectedItem.value.status === 'review' && selectedItem.value.rights_verified && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id)
const canSchedule = computed(() => canPublishItem.value && !!form.publish_at && new Date(form.publish_at).getTime() > Date.now())
const canPromote = computed(() => !!selectedItem.value && selectedItem.value.status === 'draft' && selectedItem.value.data_source === 'SIMULATED' && !!form.proof.trim() && /^https:\/\//i.test(form.proof) && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id)
function localTime(value: string | null) { return value ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000).toISOString().slice(0,16) : '' }
function toUtc(value: string) { return value ? new Date(value).toISOString() : null }
async function load() { rows.value = (await api<{items: Item[]}>('studio/items')).items }
async function loadRevisions(id?: number) {
  revisions.value = []
  if (!id) return
  try {
    const result = await api<{revisions?: Revision[]}>(`studio/items/${id}/revisions`)
    if (selected.value === id) revisions.value = Array.isArray(result.revisions) ? result.revisions : []
  } catch (e) { error.value = (e as Error).message }
}
function edit(item?: Item) {
  selected.value = item?.id
  Object.assign(form, item ? { slug:item.slug, kind:item.kind, data_source:item.data_source || 'MANUAL', proof:item.source_evidence || '', title:item.title, summary:item.summary, body:item.body,
    image_alt:item.image_alt, source_url:item.source_url, source_owner:item.source_owner, license_note:item.license_note,
    region:item.region, image_url: item.image_url || '', translations_json:JSON.stringify(item.translations || {},null,2), starts_at: localTime(item.starts_at), ends_at: localTime(item.ends_at), publish_at: localTime(item.publish_at) } :
    { slug:'',kind:session.account?.permissions.includes('catalog') ? 'news' : 'help',data_source:'MANUAL',proof:'',title:'',summary:'',body:'',image_url:'',image_alt:'',source_url:'',source_owner:'',license_note:'',translations_json:'{}',region:'',starts_at:'',ends_at:'',publish_at:'' })
  preview.value = false; notice.value = ''; error.value = ''
  void loadRevisions(item?.id)
}
function insertFormat(before: string, after = '') {
  const editor = bodyEditor.value
  if (!editor || !editable.value) return
  const start = editor.selectionStart
  const end = editor.selectionEnd
  const selectedText = form.body.slice(start, end) || 'ข้อความ'
  const replacement = `${before}${selectedText}${after}`
  form.body = form.body.slice(0, start) + replacement + form.body.slice(end)
  const cursor = start + replacement.length
  requestAnimationFrame(() => { editor.focus(); editor.setSelectionRange(cursor, cursor) })
}
function isPublicNow(item: Item) {
  const now=Date.now()
  return item.rights_verified && ['published','scheduled'].includes(item.status) && !!item.publish_at && new Date(item.publish_at).getTime()<=now && (!item.starts_at || new Date(item.starts_at).getTime()<=now) && (!item.ends_at || new Date(item.ends_at).getTime()>now)
}
async function promote() {
  if (!selected.value || !canPromote.value || busy.value) return
  busy.value=true; error.value=''; notice.value=''
  try { await api(`studio/items/${selected.value}/transition`, {csrf:session.account?.csrf,body:{action:'promote',proof:form.proof.trim()}}); await load(); const promoted=rows.value.find(item=>item.id===selected.value); if(promoted) edit(promoted); notice.value='ส่งเสริมสำเร็จ; รายการกลับไปตรวจสิทธิ์ก่อนเผยแพร่' }
  catch(e) { error.value=(e as Error).message }
  finally { busy.value=false }
}
async function save() {
  if (busy.value) return
  busy.value = true; error.value=''; notice.value=''
  try {
    const translations = JSON.parse(form.translations_json) as Record<string,Record<string,string>>
    const { translations_json: _translationText, proof: _proof, ...content } = form
    void _translationText; void _proof
    const result = await api<{id:number}>('studio/items', { csrf: session.account?.csrf, body: { ...content, translations, id:selected.value ?? null, image_url: form.image_url || null, starts_at:toUtc(form.starts_at), ends_at:toUtc(form.ends_at), publish_at:toUtc(form.publish_at) } })
    selected.value = result.id; notice.value='บันทึกฉบับร่างแล้ว'; await load(); await loadRevisions(result.id)
  } catch(e) { error.value=(e as Error).message } finally { busy.value=false }
}
async function transition(action: 'preview'|'review'|'approve_rights'|'publish'|'schedule'|'archive'|'rollback') {
  if (!selected.value || busy.value) return
  if (action === 'preview') { preview.value = true; return }
  busy.value=true; error.value=''; notice.value=''
  try { await api(`studio/items/${selected.value}/transition`, { csrf:session.account?.csrf, body:{action} }); notice.value=`ดำเนินการ ${action} แล้ว`; await load(); await loadRevisions(selected.value) }
  catch(e) { error.value=(e as Error).message }
  finally { busy.value=false }
}
onMounted(async()=>{ try { await load() } catch(e) { error.value=(e as Error).message } })
</script>

<template>
  <section class="studio surface space-y-3" aria-labelledby="studio-title">
    <header class="section-heading"><div><p class="eyebrow">CONTENT MANAGEMENT</p><h2 id="studio-title">Content Studio</h2></div><button type="button" :disabled="busy || !canEdit" @click="edit()">สร้างเนื้อหา</button></header>
    <p>เนื้อหาจริงต้องระบุแหล่งที่มา เจ้าของและสิทธิ์ก่อนส่งตรวจ ตัวอย่างทดสอบไม่สามารถเผยแพร่ได้</p>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="notice" role="status">{{ notice }}</p>
    <label>ค้นหา<input v-model="query" type="search"></label>
    <div class="studio-items"><div v-for="item in visible" :key="item.id" class="studio-item"><button type="button" :aria-pressed="selected===item.id" @click="edit(item)"><b>{{ item.title }} <span v-if="item.data_source==='SIMULATED'" class="simulated-badge">SIMULATED EXAMPLE</span></b><small>{{ item.kind }} · {{ item.status }} · {{ item.rights_verified ? 'สิทธิ์ตรวจแล้ว' : 'รอตรวจสิทธิ์' }}</small></button><LocaleLink v-if="isPublicNow(item)" :to="'/pages/'+item.slug">เปิดหน้าสาธารณะ</LocaleLink></div></div>
    <form class="studio-form" @submit.prevent="save">
      <label>ประเภท<select v-model="form.kind" :disabled="!!selected || !editable"><option value="news">ข่าว</option><option value="skin">สกิน</option><option value="event">อีเวนต์</option><option value="promotion">โปรโมชัน</option><option value="faq">FAQ</option><option value="help">คู่มือช่วยเหลือ</option><option value="page">หน้าเพจ</option><option value="banner">แบนเนอร์</option></select></label>
      <label>แหล่งเนื้อหา<select v-model="form.data_source" :disabled="!!selected || !editable"><option value="MANUAL">MANUAL · เนื้อหาจากแหล่งจริง</option><option value="SIMULATED">SIMULATED · ตัวอย่างติดป้าย</option></select></label>
      <label>Slug<input v-model="form.slug" :readonly="!editable" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxlength="100"></label>
      <label>หัวข้อ<input v-model="form.title" :readonly="!editable" required minlength="2" maxlength="180"></label>
      <label>สรุป<textarea v-model="form.summary" :readonly="!editable" maxlength="500"></textarea></label>
      <label class="studio-body-editor">เนื้อหา (Markdown แบบปลอดภัย)
        <div class="format-tools" role="group" aria-label="เครื่องมือจัดรูปแบบเนื้อหา">
          <button type="button" :disabled="!editable" aria-label="ตัวหนา" @click="insertFormat('**','**')"><strong>B</strong></button>
          <button type="button" :disabled="!editable" aria-label="ตัวเอียง" @click="insertFormat('*','*')"><em>I</em></button>
          <button type="button" :disabled="!editable" aria-label="หัวข้อย่อย" @click="insertFormat('### ')">หัวข้อย่อย</button>
          <button type="button" :disabled="!editable" aria-label="รายการหัวข้อย่อย" @click="insertFormat('- ')">รายการ</button>
        </div>
        <textarea ref="bodyEditor" v-model="form.body" :readonly="!editable" required minlength="1" maxlength="50000" rows="6" aria-describedby="studio-markdown-help"></textarea>
        <small id="studio-markdown-help">รองรับหัวข้อ, รายการ, ตัวหนา และตัวเอียง; HTML ที่วางลงมาจะแสดงเป็นข้อความ</small>
      </label>
      <label>URL ภาพทางการ<input v-model="form.image_url" :readonly="!editable" type="url"></label>
      <label>คำอธิบายภาพ<input v-model="form.image_alt" :readonly="!editable" maxlength="180"></label>
      <label>URL แหล่งที่มา<input v-model="form.source_url" :readonly="!editable" type="url" required></label>
      <label>เจ้าของเนื้อหา<input v-model="form.source_owner" :readonly="!editable" required minlength="2" maxlength="180"></label>
      <label>ใบอนุญาต / หลักฐานสิทธิ์<textarea v-model="form.license_note" :readonly="!editable" required minlength="10" maxlength="1000"></textarea></label>
      <label>คำแปล JSON สำหรับ th, en, zh-hans, zh-hant, ja, ko, id, ms, vi, es, pt, fr, de, ar<textarea v-model="form.translations_json" :readonly="!editable" rows="5" placeholder='{"en":{"title":"Title","summary":"Summary","body":"Text"}}'></textarea></label>
      <label>ภูมิภาค<input v-model="form.region" :readonly="!editable" maxlength="80"></label>
      <label>เริ่มแสดง<input v-model="form.starts_at" :readonly="!editable" type="datetime-local"></label><label>สิ้นสุด<input v-model="form.ends_at" :readonly="!editable" type="datetime-local"></label>
      <label>กำหนดเผยแพร่<input v-model="form.publish_at" :readonly="!editable" type="datetime-local"></label>
      <div class="studio-actions"><button class="primary" type="submit" :disabled="busy || !editable">บันทึกฉบับร่าง</button><button type="button" :disabled="busy || !selected || !canManageSelected" @click="transition('preview')">ดูตัวอย่าง</button><button type="button" :disabled="busy || !canReview" @click="transition('review')">ส่งตรวจ</button><button type="button" :disabled="busy || !canApproveRights" @click="transition('approve_rights')">รับรองสิทธิ์</button><button type="button" :disabled="busy || !canPublishItem" @click="transition('publish')">เผยแพร่</button><button type="button" :disabled="busy || !canSchedule" @click="transition('schedule')">ตั้งเวลาเผยแพร่</button><button type="button" :disabled="busy || !canPublish || !canManageSelected || !selectedItem || !['published','scheduled'].includes(selectedItem.status)" @click="transition('archive')">เก็บถาวร</button><button type="button" :disabled="busy || !canPublish || !canManageSelected || selectedItem?.status !== 'archived'" @click="transition('rollback')">กู้คืนฉบับเผยแพร่</button></div>
      <fieldset v-if="selectedItem?.data_source==='SIMULATED'" class="studio-promotion"><legend>ตรวจหลักฐานเพื่อส่งเสริม</legend><label>URL หลักฐานสาธารณะ<input v-model="form.proof" type="url" maxlength="1000" :readonly="selectedItem.source_evidence !== null"></label><button type="button" :disabled="busy || !canPromote" @click="promote">ส่งเสริมจาก SIMULATED เป็น MANUAL</button><p>ระบุ URL หลักฐานก่อนส่งเสริมเท่านั้น; การบันทึกฉบับร่างไม่ต้องใช้หลักฐาน ส่วนหลังส่งเสริมจะกลับไปตรวจสิทธิ์ก่อนเผยแพร่</p></fieldset>
    </form>
    <article v-if="preview" class="studio-preview" aria-label="ตัวอย่างเนื้อหา"><p>{{ form.kind }} · {{ form.slug }}</p><h3>{{ form.title }}</h3><p>{{ form.summary }}</p><img v-if="form.image_url" :src="form.image_url" :alt="form.image_alt"><SafeRichContent :source="form.body" /><a :href="form.source_url" target="_blank" rel="noopener noreferrer">แหล่งที่มา</a></article>
    <section v-if="selected" class="studio-history" aria-labelledby="studio-history-title"><h3 id="studio-history-title">ประวัติการแก้ไข</h3><p v-if="!revisions.length">ยังไม่มีประวัติการแก้ไข</p><ol v-else><li v-for="(revision,index) in revisions" :key="revision.created_at + revision.action + index"><time :datetime="revision.created_at">{{ new Date(revision.created_at).toLocaleString() }}</time> · {{ revision.action }} · ผู้ดำเนินการ {{ revision.actor_id }}<details><summary>ดูฉบับก่อนหน้า</summary><strong>{{ revision.snapshot.title }}</strong><p>{{ revision.snapshot.summary }}</p><pre>{{ revision.snapshot.body }}</pre></details></li></ol></section>
  </section>
</template>

<style scoped>
.studio{min-width:0;overflow-wrap:anywhere}.studio-items,.studio-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:var(--space-grid)}.studio-items{max-block-size:18rem;overflow:auto}.studio-item{display:grid;align-content:start}.studio-item button{text-align:start;display:grid}.studio-item small{color:var(--text-muted)}.studio-item a{min-block-size:var(--touch-control)}.studio-form{align-items:end}.studio-form :is(input,select,textarea){inline-size:100%;min-inline-size:0}.studio-actions,.format-tools{display:flex;flex-wrap:wrap;gap:var(--space-grid);grid-column:1/-1}.format-tools button{min-block-size:var(--touch-control)}.studio-body-editor{grid-column:1/-1}.studio-promotion{grid-column:1/-1;display:grid;gap:var(--space-grid);min-inline-size:0}.studio-promotion input{inline-size:100%}.studio-preview,.studio-history{border:1px solid var(--border);padding:var(--space-panel);border-radius:var(--radius-card)}.studio-preview img{max-inline-size:100%;max-block-size:24rem;object-fit:contain}.studio-history ol{display:grid;gap:var(--space-grid);padding-inline-start:1.5rem}.studio-history pre{white-space:pre-wrap;overflow-wrap:anywhere}.simulated-badge{display:inline-block;padding:.1rem .35rem;border-radius:var(--radius-control);background:var(--warning-soft);color:var(--warning);font-size:.7rem}
</style>
