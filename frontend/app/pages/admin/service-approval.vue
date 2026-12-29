<script setup lang="ts">
import AdminWorkspace from '../../components/AdminWorkspace.vue'
import { ApiRequestError } from '@socialone/api-client'

type Review = 'pending' | 'approved' | 'rejected'
type Service = {
  id: string
  name: string
  status: 'draft' | 'published' | 'archived'
  row_version?: number
  fromSocialServiceDetailsProductId?: { compliance_review?: Review } | null
}
type ServiceList = { data: Service[]; total: number; page: number; pageSize: number }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const copy = computed(() => locale.value === 'en' ? {
  title: 'Service review and publication', intro: 'Review compliance before publishing a social service.',
  search: 'Search services', searchButton: 'Search', clear: 'Clear', loading: 'Loading services…', empty: 'No services found.',
  denied: 'Your account cannot manage this catalog.', signIn: 'Sign in to manage services.', login: 'Sign in',
  failed: 'Could not load services.', retry: 'Try again', previous: 'Previous', next: 'Next',
  review: 'Compliance review', status: 'Status', open: 'Review', save: 'Save review', publish: 'Publish',
  confirm: 'Confirm publication', cancel: 'Cancel', draft: 'Draft', published: 'Published', archived: 'Archived',
  pending: 'Pending', approved: 'Approved', rejected: 'Rejected', saved: 'Service updated.',
  changed: 'Changing a published review returns the service to draft.',
  conflict: 'This service changed. Reload the latest version before saving.', reload: 'Reload service',
  unavailable: 'The service has no valid review or version. Reload before editing.',
  loadFailed: 'Could not load the service. Try reloading it.',
  saveFailed: 'Could not confirm the update. Reload the service before trying again.',
  confirmText: 'Publish this approved service?', close: 'Close review',
} : {
  title: 'ตรวจสอบและเผยแพร่บริการ', intro: 'ตรวจผลการปฏิบัติตามข้อกำหนดก่อนเผยแพร่บริการ Social',
  search: 'ค้นหาบริการ', searchButton: 'ค้นหา', clear: 'ล้าง', loading: 'กำลังโหลดบริการ…', empty: 'ไม่พบบริการ',
  denied: 'บัญชีนี้ไม่มีสิทธิ์จัดการแค็ตตาล็อก', signIn: 'เข้าสู่ระบบเพื่อจัดการบริการ', login: 'เข้าสู่ระบบ',
  failed: 'โหลดบริการไม่สำเร็จ', retry: 'ลองอีกครั้ง', previous: 'ก่อนหน้า', next: 'ถัดไป',
  review: 'ผลตรวจ', status: 'สถานะ', open: 'ตรวจสอบ', save: 'บันทึกผลตรวจ', publish: 'เผยแพร่',
  confirm: 'ยืนยันเผยแพร่', cancel: 'ยกเลิก', draft: 'ฉบับร่าง', published: 'เผยแพร่แล้ว', archived: 'เก็บถาวร',
  pending: 'รอตรวจ', approved: 'ผ่านการตรวจสอบ', rejected: 'ไม่ผ่านการตรวจสอบ', saved: 'อัปเดตบริการแล้ว',
  changed: 'การเปลี่ยนผลตรวจของบริการที่เผยแพร่แล้วจะนำกลับเป็นฉบับร่าง',
  conflict: 'บริการถูกแก้ไขแล้ว กรุณาโหลดข้อมูลล่าสุดก่อนบันทึก', reload: 'โหลดบริการอีกครั้ง',
  unavailable: 'ไม่พบผลตรวจหรือเวอร์ชันที่ถูกต้อง กรุณาโหลดอีกครั้งก่อนแก้ไข',
  loadFailed: 'โหลดบริการไม่สำเร็จ กรุณาลองโหลดอีกครั้ง',
  saveFailed: 'ยังยืนยันผลการอัปเดตไม่ได้ กรุณาโหลดข้อมูลอีกครั้งก่อนลองใหม่',
  confirmText: 'ยืนยันเผยแพร่บริการที่ผ่านการตรวจสอบนี้หรือไม่', close: 'ปิดการตรวจสอบ',
})
const reviews: Review[] = ['pending', 'approved', 'rejected']
const access = ref<'loading' | 'allowed' | 'denied' | 'login' | 'error'>('loading')
const rows = ref<Service[]>([])
const total = ref(0)
const page = ref(1)
const searchInput = ref('')
const query = ref('')
const listBusy = ref(false)
const busy = ref(false)
const selected = ref<Service | null>(null)
const reviewDraft = ref<Review>('pending')
const conflict = ref(false)
const confirmPublish = ref(false)
const feedback = ref<'saved' | 'conflict' | 'unavailable' | 'loadFailed' | 'saveFailed' | null>(null)
const failedDetailId = ref('')
const heading = ref<HTMLElement | null>(null)
const editorHeading = ref<HTMLElement | null>(null)
const reviewSelect = ref<HTMLSelectElement | null>(null)
const publishButton = ref<HTMLButtonElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const notice = ref<HTMLElement | null>(null)
const accessNotice = ref<HTMLElement | null>(null)
let trigger: HTMLElement | null = null
const pageSize = 25
function reviewOf(service: Service | null): Review | null {
  const value = service?.fromSocialServiceDetailsProductId?.compliance_review
  return value && reviews.includes(value) ? value : null
}
function validVersion(service: Service | null) {
  return !!service && Number.isSafeInteger(service.row_version) && Number(service.row_version) >= 1 && Number(service.row_version) <= 2147483647
}
const canEdit = computed(() => access.value === 'allowed' && validVersion(selected.value) &&
  !!reviewOf(selected.value) && (selected.value?.status === 'draft' || selected.value?.status === 'published'))
const canPublish = computed(() => canEdit.value && !conflict.value && selected.value?.status === 'draft' &&
  reviewOf(selected.value) === 'approved' && reviewDraft.value === 'approved')
const canSave = computed(() => canEdit.value && !conflict.value && reviewDraft.value !== reviewOf(selected.value))
function handleAccess(cause: unknown) {
  if (!(cause instanceof ApiRequestError) || (cause.status !== 401 && cause.status !== 403)) return false
  access.value = cause.status === 401 ? 'login' : 'denied'
  rows.value = []
  total.value = 0
  selected.value = null
  confirmPublish.value = false
  feedback.value = null
  failedDetailId.value = ''
  return true
}
async function loadList(nextPage: number, nextQuery: string) {
  if (listBusy.value || busy.value) return
  listBusy.value = true
  // Retain the requested criteria even when the read fails.
  page.value = nextPage
  query.value = nextQuery
  selected.value = null
  confirmPublish.value = false
  feedback.value = null
  conflict.value = false
  const params = new URLSearchParams({ page: String(nextPage), pageSize: String(pageSize) })
  if (nextQuery) params.set('q', nextQuery)
  try {
    const result = await $api.getJson<ServiceList>('v1/social/admin/services?' + params)
    rows.value = Array.isArray(result.data) ? result.data : []
    total.value = Number.isFinite(result.total) ? result.total : 0
    page.value = nextPage
    query.value = nextQuery
    access.value = 'allowed'
  } catch (cause) {
    if (!handleAccess(cause)) {
      rows.value = []
      total.value = 0
      access.value = 'error'
    }
  } finally {
    listBusy.value = false
  }
}
function search() { return loadList(1, searchInput.value.trim().slice(0, 120)) }
function clearSearch() {
  searchInput.value = ''
  return loadList(1, '')
}
async function openPublish() {
  if (!canPublish.value || busy.value) return
  confirmPublish.value = true
  await nextTick()
  cancelButton.value?.focus()
}
async function cancelPublish() {
  confirmPublish.value = false
  await nextTick()
  publishButton.value?.focus()
}
async function loadDetail(id: string, event?: MouseEvent) {
  if (busy.value || listBusy.value || access.value !== 'allowed') return
  if (event) trigger = event.currentTarget as HTMLElement
  const previousFocus = document.activeElement
  busy.value = true
  if (selected.value?.id !== id) selected.value = null
  failedDetailId.value = ''
  feedback.value = null
  confirmPublish.value = false
  try {
    const result = await $api.getJson<Service>('v1/social/admin/services/' + encodeURIComponent(id))
    if (result.id !== id) throw new Error('Unexpected service')
    selected.value = result
    reviewDraft.value = reviewOf(result) ?? 'pending'
    conflict.value = false
    if (!validVersion(result) || !reviewOf(result)) feedback.value = 'unavailable'
  } catch (cause) {
    if (!handleAccess(cause)) {
      conflict.value = true
      feedback.value = 'loadFailed'
      failedDetailId.value = id
    }
  } finally {
    busy.value = false
    await nextTick()
    if (document.activeElement === document.body || document.activeElement === previousFocus) {
      if (access.value !== 'allowed') accessNotice.value?.focus()
      else if (feedback.value) notice.value?.focus()
      else editorHeading.value?.focus()
    }
  }
}
async function closeReview() {
  if (busy.value) return
  selected.value = null
  feedback.value = null
  conflict.value = false
  confirmPublish.value = false
  await nextTick()
  trigger?.focus()
}
async function save(kind: 'review' | 'publish') {
  const service = selected.value
  if (busy.value || !service || !validVersion(service) || conflict.value ||
    (kind === 'review' ? !canSave.value : !canPublish.value || !confirmPublish.value)) return
  busy.value = true
  feedback.value = null
  const previousFocus = document.activeElement
  const requestedReview = kind === 'review' ? reviewDraft.value : 'approved'
  const expectedStatus = kind === 'publish' ? 'published' : service.status === 'published' ? 'draft' : service.status
  try {
    const payload = kind === 'review'
      ? { compliance_review: requestedReview, expected_version: service.row_version }
      : { status: 'published', expected_version: service.row_version }
    const result = await $api.patchJson<typeof payload, Service>('v1/social/admin/services/' + encodeURIComponent(service.id), payload)
    if (result.id !== service.id || !validVersion(result) ||
      result.row_version !== Number(service.row_version) + 1 || result.status !== expectedStatus ||
      reviewOf(result) !== requestedReview) throw new Error('Unconfirmed service update')
    selected.value = result
    reviewDraft.value = reviewOf(result)!
    rows.value = rows.value.map(row => row.id === result.id ? result : row)
    confirmPublish.value = false
    feedback.value = 'saved'
  } catch (cause) {
    confirmPublish.value = false
    if (!handleAccess(cause)) {
      conflict.value = true
      feedback.value = cause instanceof ApiRequestError && cause.status === 409 ? 'conflict' : 'saveFailed'
    }
  } finally {
    busy.value = false
    await nextTick()
    if (document.activeElement === document.body || document.activeElement === previousFocus) {
      if (access.value !== 'allowed') accessNotice.value?.focus()
      else notice.value?.focus()
    }
  }
}
function labelStatus(status: Service['status']) { return copy.value[status] ?? status }
function labelReview(service: Service) {
  const review = reviewOf(service)
  return review ? copy.value[review] : '—'
}
onMounted(() => { void loadList(1, '') })
</script>

<template>
  <AdminWorkspace>
    <section class="approval-page" :lang="locale" data-v49-screen="82">
      <header class="approval-heading">
        <h1 ref="heading" tabindex="-1">{{ copy.title }}</h1>
        <p lang="en">Service Approval</p>
      </header>
      <div v-if="access === 'allowed' || access === 'login' || access === 'denied'" class="approval-summary">
        <span>{{ access === 'allowed' ? total : '—' }} {{ locale === 'en' ? 'services' : 'รายการ' }}</span>
        <span>{{ locale === 'en' ? 'Published on page' : 'เผยแพร่ในหน้านี้' }} {{ access === 'allowed' ? rows.filter(row => row.status === 'published').length : '—' }}</span>
        <span>{{ locale === 'en' ? 'Draft on page' : 'ฉบับร่างในหน้านี้' }} {{ access === 'allowed' ? rows.filter(row => row.status === 'draft').length : '—' }}</span>
        <NuxtLink v-if="access === 'allowed'" class="button-secondary" :to="localePath('/admin/social')">{{ locale === 'en' ? 'Manage services' : 'จัดการบริการ' }}</NuxtLink>
        <button v-else type="button" class="button-secondary" disabled>{{ locale === 'en' ? 'Manage services' : 'จัดการบริการ' }}</button>
      </div>
      <p v-if="access === 'loading' || listBusy" role="status">{{ copy.loading }}</p>
      <section v-else-if="access === 'login' || access === 'denied'" class="approval-panel" aria-labelledby="approval-locked-title">
        <h2 id="approval-locked-title">{{ locale === 'en' ? 'Service review' : 'อนุมัติรายการบริการ' }}</h2>
        <p class="approval-intro">{{ copy.intro }}</p>
        <div class="locked-tools">
          <input type="search" :placeholder="copy.search" :aria-label="copy.search" disabled>
          <select :aria-label="copy.status" disabled><option>{{ copy.status }}</option></select>
        </div>
        <div class="locked-table">
          <table><thead><tr><th scope="col">{{ locale === 'en' ? 'Service' : 'ชื่อบริการ' }}</th><th scope="col">{{ copy.review }}</th><th scope="col">{{ copy.status }}</th><th scope="col">{{ locale === 'en' ? 'Manage' : 'จัดการ' }}</th></tr></thead></table>
          <div ref="accessNotice" class="locked-message" role="alert" tabindex="-1">
            {{ access === 'login' ? copy.signIn : copy.denied }}
            <NuxtLink v-if="access === 'login'" class="button-secondary" :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.login }}</NuxtLink>
          </div>
        </div>
      </section>
      <div v-else-if="access === 'error'" ref="accessNotice" class="state-panel error-panel" role="alert" tabindex="-1">
        {{ copy.failed }} <button type="button" @click="loadList(page, query)">{{ copy.retry }}</button>
      </div>
      <section v-if="access === 'allowed'" class="approval-panel" aria-labelledby="approval-title">
        <h2 id="approval-title">{{ locale === 'en' ? 'Service review' : 'อนุมัติรายการบริการ' }}</h2>
        <p class="approval-intro">{{ copy.intro }}</p>
        <form class="search-form" @submit.prevent="search">
          <label>{{ copy.search }} <input v-model="searchInput" maxlength="120" :disabled="busy || listBusy"></label>
          <button type="submit" :disabled="busy || listBusy">{{ copy.searchButton }}</button>
          <button type="button" :disabled="busy || listBusy" @click="clearSearch">{{ copy.clear }}</button>
        </form>
        <p v-if="!listBusy && !rows.length" class="state-panel">{{ copy.empty }}</p>
        <div v-if="rows.length" class="service-list">
          <article v-for="row in rows" :key="row.id" class="state-panel">
            <h2>{{ row.name }}</h2>
            <p>{{ copy.review }} · {{ labelReview(row) }}</p>
            <p>{{ copy.status }} · {{ labelStatus(row.status) }}</p>
            <button type="button" :disabled="busy || listBusy" :aria-label="copy.open + ' ' + row.name" @click="loadDetail(row.id, $event)">{{ copy.open }}</button>
          </article>
        </div>
        <div class="actions">
          <button type="button" :disabled="busy || listBusy || page <= 1" @click="loadList(page - 1, query)">{{ copy.previous }}</button>
          <span>{{ page }}</span>
          <button type="button" :disabled="busy || listBusy || page * pageSize >= total" @click="loadList(page + 1, query)">{{ copy.next }}</button>
        </div>
        <div v-if="!selected && failedDetailId && feedback" class="state-panel">
          <p ref="notice" role="alert" tabindex="-1">{{ copy[feedback] }}</p>
          <button type="button" :disabled="busy" @click="loadDetail(failedDetailId)">{{ copy.reload }}</button>
        </div>
        <section v-if="selected" class="state-panel editor">
          <h2 ref="editorHeading" tabindex="-1">{{ selected.name }}</h2>
          <p>{{ copy.status }} · {{ labelStatus(selected.status) }}</p>
          <p>{{ copy.review }} · {{ labelReview(selected) }}</p>
          <p v-if="selected.status === 'published'">{{ copy.changed }}</p>
          <form @submit.prevent="save('review')">
            <label>{{ copy.review }}
              <select ref="reviewSelect" v-model="reviewDraft" :disabled="!canEdit || busy || conflict || confirmPublish">
                <option v-for="option in reviews" :key="option" :value="option">{{ copy[option] }}</option>
              </select>
            </label>
            <button type="submit" :disabled="!canSave || busy || confirmPublish">{{ copy.save }}</button>
          </form>
          <button v-if="canPublish && !confirmPublish" ref="publishButton" type="button" :disabled="busy" @click="openPublish">{{ copy.publish }}</button>
          <div v-if="confirmPublish" class="actions" role="group" aria-labelledby="publish-prompt" @keydown.esc.prevent="cancelPublish">
            <p id="publish-prompt">{{ copy.confirmText }}</p>
            <button type="button" :disabled="busy" @click="save('publish')">{{ copy.confirm }}</button>
            <button ref="cancelButton" type="button" :disabled="busy" @click="cancelPublish">{{ copy.cancel }}</button>
          </div>
          <p v-if="feedback" ref="notice" :role="feedback === 'saved' ? 'status' : 'alert'" tabindex="-1">{{ copy[feedback] }}</p>
          <div class="actions">
            <button v-if="conflict || feedback === 'unavailable'" type="button" :disabled="busy" @click="loadDetail(selected.id)">{{ copy.reload }}</button>
            <button type="button" :disabled="busy" @click="closeReview">{{ copy.close }}</button>
          </div>
        </section>
      </section>
    </section>
  </AdminWorkspace>
</template>

<style scoped>
.approval-page { max-width: 1050px; margin: 0 auto; }
.search-form, .actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 12px 0; }
.service-list { display: grid; gap: 10px; margin: 12px 0; }
.service-list h2, .editor h2 { font-size: 1.1rem; margin: 0 0 8px; }
.editor { margin-top: 16px; }
label { display: inline-grid; gap: 5px; margin: 6px 8px 6px 0; }
input, select { padding: 8px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); max-width: 100%; }
button { padding: 8px 12px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); }
button:disabled { opacity: .55; }
</style>

<style scoped>
.approval-page { max-width:none; }
.approval-heading { padding-bottom:15px; margin-bottom:16px; border-bottom:1px solid var(--border); }
.approval-heading h1 { margin:0; font-size:clamp(24px,2.2vw,30px); font-weight:700; }
.approval-heading p, .approval-intro { margin:3px 0 0; color:var(--muted); font-size:14px; }
.approval-panel { padding:18px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.approval-panel h2 { margin:0; font-size:18px; }
.locked-tools { display:flex; gap:8px; margin:12px 0; }
.locked-tools input { flex:1; min-width:0; }
.locked-table { border:1px solid var(--border); border-radius:8px; overflow:hidden; }
.locked-table table { width:100%; border-collapse:collapse; font-size:13px; text-align:start; }
.locked-table th { padding:9px 10px; background:var(--surface-soft); text-align:start; }
.locked-message { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:10px; padding:18px; color:var(--muted); }
@media(max-width:700px) { .approval-heading h1 { font-size:20px; } .approval-panel { padding:12px; } .locked-tools { flex-wrap:wrap; } }
</style>

<style scoped>
.approval-summary { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:12px 0; }
.approval-summary > span { padding:6px 9px; border:1px solid var(--border); border-radius:7px; background:var(--surface); color:var(--muted); font-size:13px; }
.approval-summary > :last-child { margin-inline-start:auto; }
</style>
