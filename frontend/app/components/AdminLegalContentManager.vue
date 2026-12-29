<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../utils/nuxt-api-error'
import { buildLegalPublishPatch, isLegalDraftPublishable } from '../utils/legal-content'

type LegalVersion = {
  id: string
  locale: string
  version: string
  title: string
  body: string
  status: 'draft' | 'published' | 'retired'
  effective_at: string | null
  published_at: string | null
  content_sha256: string | null
}
type LegalDocument = {
  id: string
  code: string
  required: boolean
  enabled: boolean
  fromContentLegalDocumentVersionsDocumentId: LegalVersion[]
}

const route = useRoute()
const { $api } = useNuxtApp()
const { data: documents, status, error, refresh } = await useAsyncData<LegalDocument[]>(
  'admin-legal-documents',
  () => $api.getJson<LegalDocument[]>('v1/content/admin/legal').catch(asNuxtApiError),
)
const docForm = reactive({ code: 'terms', required: true })
const versionForm = reactive({ documentId: '', locale: 'th-TH', version: '', title: '', body: '', effectiveAt: '' })
const edits = reactive<Record<string, { locale: string; version: string; title: string; body: string; effectiveAt: string }>>({})
const busy = ref(false)
const message = ref('')
const failed = ref(false)

const codes = ['terms', 'privacy', 'refunds', 'service', 'affiliate'] as const
const availableCodes = computed(() => codes.filter((code) => !documents.value?.some((item) => item.code === code)))

function edit(version: LegalVersion) {
  edits[version.id] = {
    locale: version.locale,
    version: version.version,
    title: version.title,
    body: version.body,
    effectiveAt: version.effective_at ? version.effective_at.slice(0, 16) : '',
  }
}

async function run(task: () => Promise<unknown>, success: string) {
  busy.value = true
  failed.value = false
  message.value = ''
  try {
    await task()
    message.value = success
    await refresh()
  } catch (cause) {
    failed.value = true
    message.value = cause instanceof ApiRequestError ? cause.message : 'เชื่อมต่อระบบไม่ได้'
  } finally {
    busy.value = false
  }
}

async function createDocument() {
  if (!availableCodes.value.includes(docForm.code as typeof codes[number])) return
  await run(() => $api.postJson('v1/content/admin/legal', { code: docForm.code, required: docForm.required, enabled: false }), 'สร้างเอกสารแบบปิดใช้งานแล้ว')
}

async function setEnabled(document: LegalDocument, enabled: boolean) {
  const action = enabled ? 'เปิดเผยเอกสารฉบับที่มีผลต่อผู้ใช้' : 'ปิดเอกสารจาก public route'
  if (!confirm(`ยืนยัน${action}หรือไม่?`)) return
  await run(() => $api.patchJson(`v1/content/admin/legal/${encodeURIComponent(document.id)}`, { enabled }), enabled ? 'เปิดเอกสารแล้ว' : 'ปิดเอกสารแล้ว')
}

async function createVersion() {
  if (!versionForm.documentId) return
  await run(() => $api.postJson(`v1/content/admin/legal/${encodeURIComponent(versionForm.documentId)}/versions`, {
    locale: versionForm.locale,
    version: versionForm.version,
    title: versionForm.title,
    body: versionForm.body,
    status: 'draft',
    effective_at: null,
  }), 'บันทึก Legal version แบบ Draft แล้ว')
  versionForm.version = ''
  versionForm.title = ''
  versionForm.body = ''
  versionForm.effectiveAt = ''
}

async function saveDraft(version: LegalVersion) {
  const value = edits[version.id]
  if (!value) return
  await run(() => $api.patchJson(`v1/content/admin/legal/versions/${encodeURIComponent(version.id)}`, {
    locale: value.locale,
    version: value.version,
    title: value.title,
    body: value.body,
    effective_at: null,
  }), 'บันทึก Draft แล้ว')
}

async function publish(version: LegalVersion) {
  const value = edits[version.id]
  if (!value || !isLegalDraftPublishable(value)) return
  if (!confirm('เผยแพร่เนื้อหากฎหมายฉบับนี้ตามวันเวลาที่กำหนดหรือไม่?')) return
  await run(() => $api.patchJson(`v1/content/admin/legal/versions/${encodeURIComponent(version.id)}`, buildLegalPublishPatch(value)), 'เผยแพร่ Legal version ตามกำหนดแล้ว')
}

async function retire(version: LegalVersion) {
  if (!confirm('เก็บ Legal version นี้เป็น Retired หรือไม่?')) return
  await run(() => $api.patchJson(`v1/content/admin/legal/versions/${encodeURIComponent(version.id)}`, { status: 'retired' }), 'เก็บ version แล้ว')
}
</script>

<template>
  <section class="legal-manager" aria-labelledby="legal-manager-title">
    <div class="section-heading">
      <div>
        <h2 id="legal-manager-title">Legal Content Management</h2>
        <p>เอกสารใหม่เริ่มเป็น Draft และไม่แสดงสู่สาธารณะจนกว่าจะเปิดใช้งาน</p>
      </div>
    </div>

    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดเอกสาร…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <template v-if="error.statusCode === 401">
        <strong>เข้าสู่ระบบเพื่อจัดการเอกสาร</strong>
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <strong v-else-if="error.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์จัดการเอกสาร</strong>
      <template v-else>
        โหลดเอกสารไม่สำเร็จ
        <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <template v-else>
      <form v-if="availableCodes.length" class="admin-card create-document" @submit.prevent="createDocument">
        <label>ประเภทเอกสาร
          <select v-model="docForm.code">
            <option v-for="code in availableCodes" :key="code" :value="code">{{ code }}</option>
          </select>
        </label>
        <label class="check-label"><input v-model="docForm.required" type="checkbox"> ต้องมีการยอมรับ</label>
        <button class="form-submit" :disabled="busy">สร้างเอกสารแบบ Draft</button>
      </form>

      <form v-if="documents?.length" class="admin-card version-form" @submit.prevent="createVersion">
        <h3>เพิ่ม Legal version</h3>
        <div class="form-grid">
          <label>เอกสาร<select v-model="versionForm.documentId" required><option value="" disabled>เลือกเอกสาร</option><option v-for="document in documents" :key="document.id" :value="document.id">{{ document.code }}</option></select></label>
          <label>Locale<input v-model.trim="versionForm.locale" required maxlength="20"></label>
          <label>Version<input v-model.trim="versionForm.version" required maxlength="40" placeholder="2026-01"></label>
          <label class="wide-field">ชื่อเอกสาร<input v-model.trim="versionForm.title" required maxlength="240"></label>
          <label>เนื้อหา<textarea v-model="versionForm.body" rows="5" required maxlength="200000" /></label>
        </div>
        <button class="form-submit" :disabled="busy">บันทึกเป็น Draft</button>
      </form>

      <article v-for="document in documents" :key="document.id" class="admin-card legal-document">
        <header class="document-heading">
          <div><h3>{{ document.code }}</h3><p>{{ document.required ? 'ต้องมีการยอมรับ' : 'ไม่บังคับ' }} · {{ document.enabled ? 'เปิดใช้' : 'ปิดใช้' }}</p></div>
          <button class="button-secondary" :disabled="busy" @click="setEnabled(document, !document.enabled)">{{ document.enabled ? 'ปิด public' : 'เปิด public' }}</button>
        </header>
        <p v-if="!document.fromContentLegalDocumentVersionsDocumentId.length" class="admin-note">ยังไม่มี version</p>
        <details v-for="version in document.fromContentLegalDocumentVersionsDocumentId" :key="version.id" class="legal-version">
          <summary>{{ version.locale }} · {{ version.version }} · {{ version.status }}</summary>
          <div v-if="version.status === 'draft'" class="version-editor">
            <template v-if="edits[version.id]">
              <label>ชื่อ<input v-model.trim="edits[version.id]!.title" required maxlength="240"></label>
              <label>เนื้อหา<textarea v-model="edits[version.id]!.body" rows="8" required maxlength="200000" /></label>
              <label>มีผลตั้งแต่<input v-model="edits[version.id]!.effectiveAt" type="datetime-local" required></label>
              <div class="button-row"><button class="button-secondary" type="button" :disabled="busy" @click="saveDraft(version)">บันทึก Draft</button><button class="form-submit" type="button" :disabled="busy || !isLegalDraftPublishable(edits[version.id])" @click="publish(version)">เผยแพร่</button></div>
            </template>
            <button v-else class="button-secondary" @click="edit(version)">แก้ไข Draft</button>
          </div>
          <div v-else class="version-readonly">
            <p><strong>{{ version.title }}</strong></p>
            <p>มีผล: {{ version.effective_at ? new Date(version.effective_at).toLocaleString('th-TH') : 'ไม่ระบุ' }}</p>
            <button v-if="version.status === 'published'" class="button-secondary" :disabled="busy" @click="retire(version)">Retire version</button>
          </div>
          <small v-if="version.content_sha256" class="hash">SHA-256: {{ version.content_sha256 }}</small>
        </details>
      </article>
    </template>
    <p v-if="message" :class="failed ? 'form-error' : 'form-success'" role="status">{{ message }}</p>
  </section>
</template>

<style scoped>
.legal-manager{margin-top:24px}.section-heading h2{margin:0}.section-heading p,.document-heading p,.admin-note,.version-readonly p{color:var(--muted)}.admin-card{margin:14px 0;padding:16px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.create-document{display:flex;align-items:end;gap:16px;flex-wrap:wrap}.admin-card label{display:grid;gap:6px;font-size:13px}.check-label{display:flex!important;align-items:center}.admin-card input,.admin-card select,.admin-card textarea{width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text);font:inherit}.check-label input{width:auto}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.wide-field{grid-column:1/-1}.form-submit,.button-secondary{min-height:40px;padding:0 15px;border:1px solid var(--border);border-radius:8px;background:var(--primary);color:#fff;font-weight:700}.button-secondary{background:var(--surface-soft);color:var(--text)}.document-heading{display:flex;justify-content:space-between;align-items:center;gap:12px}.document-heading h3{margin:0}.document-heading p{margin:4px 0}.legal-version{padding:12px 0;border-top:1px solid var(--border)}.legal-version summary{cursor:pointer;font-weight:650}.version-editor{display:grid;gap:12px;padding-top:12px}.button-row{display:flex;gap:8px;flex-wrap:wrap}.hash{display:block;margin-top:10px;color:var(--muted);overflow-wrap:anywhere}.form-error{color:#b42318}.form-success{color:#176b45}@media(max-width:680px){.form-grid{grid-template-columns:1fr}.wide-field{grid-column:auto}.create-document{align-items:stretch;flex-direction:column}.document-heading{align-items:flex-start;flex-direction:column}}
</style>
