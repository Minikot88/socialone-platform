<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../utils/nuxt-api-error'

const typeLabel = {
  news: 'ข่าว', article: 'บทความ', event: 'กิจกรรม', skin: 'สกินและไอเทม', guide: 'คู่มือ', announcement: 'ประกาศ',
}
const statusLabel = { draft: 'ฉบับร่าง', scheduled: 'กำหนดเวลา', published: 'เผยแพร่แล้ว', paused: 'พักการเผยแพร่', archived: 'เก็บถาวร' }
type Activity = {
  id: string
  content_type: keyof typeof typeLabel
  slug: string
  status: keyof typeof statusLabel
  body: unknown
  published_at: string | null
  updated_at: string
}
type ActivitiesPage = { data: Activity[]; page: number; pageSize: number; total: number }
type Editor = { mode: 'create' } | { mode: 'edit' | 'archive'; activity: Activity }
type SaveAttempt = { activity?: Activity; contentType: Activity['content_type']; slug: string; body: Record<string, unknown> }

const { $api } = useNuxtApp()
const endpoint = 'v1/content/admin/activities'
const pageSize = 25
const search = ref('')
type ListCriteria = { page: number; q: string; type: Activity['content_type'] | '' }
const contentTypeFilter = ref<ListCriteria['type']>('')
const criteria = ref<ListCriteria>({ page: 1, q: '', type: '' })
const query = computed(() => new URLSearchParams({
  page: String(criteria.value.page), pageSize: String(pageSize), q: criteria.value.q,
  ...(criteria.value.type ? { type: criteria.value.type } : {}),
}))
const { data, status, error, refresh } = await useAsyncData<ActivitiesPage>(
  () => `admin-cms-activities:${query.value}`,
  () => $api.getJson<ActivitiesPage>(`${endpoint}?${query.value}`).catch(asNuxtApiError),
)
const canManage = computed(() => status.value === 'success' && !error.value)
const interactive = ref(false)
onMounted(() => { interactive.value = true })
const busy = ref(false)
const stale = ref(false)
const editor = ref<Editor>()
const uncertain = ref<SaveAttempt>()
const inputsLocked = computed(() => busy.value || !!uncertain.value)
const notice = ref<{ text: string; error: boolean }>()
const noticeElement = ref<HTMLParagraphElement>()
const heading = ref<HTMLElement>()
const createButton = ref<HTMLButtonElement>()
const titleInput = ref<HTMLInputElement>()
const editButtons = new Map<string, HTMLButtonElement>()
const archiveButtons = new Map<string, HTMLButtonElement>()
const archiveCancel = ref<HTMLButtonElement>()
const accessPanel = ref<HTMLElement>()
const retryListButton = ref<HTMLButtonElement>()
const resultsSummary = ref<HTMLParagraphElement>()
const archiveRecovery = ref(false)
let focusAfterListRead = false
const form = reactive({ contentType: 'news' as Activity['content_type'], slug: '', title: '', summary: '', content: '' })
const errorText = computed(() => {
  const code = error.value?.statusCode ?? error.value?.status
  if (code === 401) return 'เข้าสู่ระบบเพื่อจัดการเนื้อหา'
  if (code === 403) return 'บัญชีนี้ไม่มีสิทธิ์จัดการเนื้อหา'
  return 'โหลดรายการเนื้อหาไม่สำเร็จ'
})

function jsonFields(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function originalBody(activity?: Activity) {
  return jsonFields(activity?.body)
}

function textField(body: Record<string, unknown>, field: string) {
  const value = body[field]
  return typeof value === 'string' ? value : ''
}

function activityTitle(activity: Activity) {
  return textField(originalBody(activity), 'title').trim() || activity.slug
}

function updateList(next: ListCriteria, trigger: EventTarget | null) {
  if (!interactive.value || editor.value || !canManage.value) return
  if (next.page === criteria.value.page && next.q === criteria.value.q && next.type === criteria.value.type) return
  focusAfterListRead = trigger instanceof HTMLElement &&
    (trigger.contains(document.activeElement) || document.activeElement === document.body)
  criteria.value = next
}

function searchActivities(event: SubmitEvent) {
  updateList({ page: 1, q: search.value.trim(), type: contentTypeFilter.value }, event.currentTarget)
}

function changeListPage(direction: -1 | 1, event: MouseEvent) {
  const nextPage = criteria.value.page + direction
  if (nextPage < 1 || (direction === 1 && criteria.value.page * pageSize >= (data.value?.total ?? 0))) return
  updateList({ ...criteria.value, page: nextPage }, event.currentTarget)
}

async function restoreListFocus(hadFocus: boolean) {
  await nextTick()
  if (!hadFocus || document.activeElement !== document.body) return
  const code = error.value?.statusCode ?? error.value?.status
  const target = code === 401 || code === 403 ? accessPanel.value : retryListButton.value ?? resultsSummary.value
  target?.focus()
}

watch([data, status, error], () => {
  if (!focusAfterListRead || status.value === 'pending' || status.value === 'idle') return
  focusAfterListRead = false
  void restoreListFocus(true)
}, { flush: 'post' })

async function retryList() {
  const hadFocus = document.activeElement === retryListButton.value
  await refresh()
  await restoreListFocus(hadFocus)
}

function setDraftButton(kind: 'edit' | 'archive', id: string, element: unknown) {
  const buttons = kind === 'edit' ? editButtons : archiveButtons
  if (element instanceof HTMLButtonElement) buttons.set(id, element)
  else buttons.delete(id)
}

async function openEditor(activity?: Activity) {
  if (!interactive.value || busy.value || !canManage.value || (activity && activity.status !== 'draft')) return
  const body = originalBody(activity)
  Object.assign(form, {
    contentType: activity?.content_type ?? 'news', slug: activity?.slug ?? '', title: textField(body, 'title'),
    summary: textField(body, 'summary'), content: textField(body, 'content'),
  })
  editor.value = activity ? { mode: 'edit', activity } : { mode: 'create' }
  notice.value = undefined
  stale.value = false
  uncertain.value = undefined
  await nextTick()
  titleInput.value?.focus()
}

async function restoreFocus(id?: string, action: 'edit' | 'archive' = 'edit') {
  await nextTick()
  const button = id ? (action === 'archive' ? archiveButtons : editButtons).get(id) : createButton.value
  if (button?.isConnected && !button.disabled) button.focus()
  else heading.value?.focus()
}

async function cancel() {
  const current = editor.value
  editor.value = undefined
  uncertain.value = undefined
  archiveRecovery.value = false
  notice.value = undefined
  await restoreFocus(current && current.mode !== 'create' ? current.activity.id : undefined, current?.mode === 'archive' ? 'archive' : 'edit')
}

async function showFailure(text: string) {
  notice.value = { text, error: true }
  await nextTick()
  noticeElement.value?.focus()
}

async function finishSave(id: string | undefined, text: string) {
  editor.value = undefined
  uncertain.value = undefined
  try {
    await refresh()
    notice.value = error.value ? { text: 'ยืนยันข้อมูลแล้ว แต่โหลดรายการล่าสุดไม่สำเร็จ', error: true } : { text, error: false }
  } catch {
    notice.value = { text: 'ยืนยันข้อมูลแล้ว แต่โหลดรายการล่าสุดไม่สำเร็จ', error: true }
  }
  await restoreFocus(id)
}

function sameFields(left: Record<string, unknown>, right: Record<string, unknown>) {
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every(key => Object.is(left[key], right[key]))
}

function sameBody(left: Record<string, unknown>, right: Record<string, unknown>) {
  const { metadata: leftMetadata, ...leftFields } = left
  const { metadata: rightMetadata, ...rightFields } = right
  return sameFields(leftFields, rightFields) && sameFields(jsonFields(leftMetadata), jsonFields(rightMetadata))
}

async function checkReceipt() {
  const attempt = uncertain.value
  if (!attempt || busy.value) return
  busy.value = true
  try {
    const lookup = new URLSearchParams({ slug: attempt.slug, type: attempt.contentType, pageSize: '1' })
    const latest = attempt.activity
      ? await $api.getJson<Activity>(`${endpoint}/${encodeURIComponent(attempt.activity.id)}`)
      : (await $api.getJson<ActivitiesPage>(`${endpoint}?${lookup}`)).data[0]
    if (latest?.status === 'draft' && latest.slug === attempt.slug && sameBody(originalBody(latest), attempt.body)) {
      await finishSave(attempt.activity?.id, 'พบฉบับร่างที่ตรงกับข้อมูลที่ส่งแล้ว')
    } else if (!latest || (latest.status === 'draft' && latest.updated_at === attempt.activity?.updated_at)) {
      uncertain.value = undefined
      notice.value = { text: 'ยังไม่พบข้อมูลที่ส่ง ตรวจรายละเอียดแล้วจึงลองบันทึกอีกครั้ง', error: false }
      busy.value = false
      await nextTick()
      titleInput.value?.focus()
    } else {
      uncertain.value = undefined
      stale.value = true
      await showFailure('ข้อมูลล่าสุดไม่ตรงกับร่างนี้ กรุณาโหลดรายการก่อนแก้ไขต่อ')
    }
  } catch (cause) {
    if (await stopForAccess(cause)) return
    await showFailure('ตรวจผลการบันทึกไม่สำเร็จ กรุณาลองตรวจอีกครั้ง')
  } finally {
    busy.value = false
  }
}

async function save() {
  const current = editor.value
  if (!current || current.mode === 'archive' || busy.value || stale.value || uncertain.value || !canManage.value) return
  const slug = form.slug.trim()
  const title = form.title.trim()
  if (!title || title.length > 180 || slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) {
    await showFailure('กรอกหัวข้อและ Slug ให้ถูกต้อง')
    return
  }

  const activity = current.mode === 'edit' ? current.activity : undefined
  const previous = originalBody(activity)
  const body: Record<string, unknown> = { ...previous, title }
  if (form.summary !== textField(previous, 'summary')) body.summary = form.summary.trim()
  if (form.content !== textField(previous, 'content')) body.content = form.content
  busy.value = true
  notice.value = undefined
  let submitted = false
  try {
    if (activity) {
      const path = `${endpoint}/${encodeURIComponent(activity.id)}`
      const latest = await $api.getJson<Activity>(path)
      if (latest.status !== 'draft' || latest.updated_at !== activity.updated_at) {
        stale.value = true
        await showFailure('ฉบับร่างเปลี่ยนแปลงแล้ว กรุณาโหลดรายการล่าสุด')
        return
      }
      submitted = true
      await $api.patchJson(path, {
        slug, body, expected_updated_at: activity.updated_at, original: { slug: activity.slug, body: activity.body },
      })
    } else {
      submitted = true
      await $api.postJson(endpoint, { content_type: form.contentType, slug, body, status: 'draft' })
    }
  } catch (cause) {
    if (await stopForAccess(cause)) return
    const code = cause instanceof ApiRequestError ? cause.status : undefined
    if (submitted && (code === undefined || code >= 500 || (!activity && code === 409))) {
      uncertain.value = { activity, contentType: form.contentType, slug, body }
      await showFailure('ยืนยันผลการบันทึกไม่ได้ กรุณาตรวจผลก่อนบันทึกอีกครั้ง')
      return
    }
    if (code === 409 || code === 404) stale.value = true
    const messages: Record<number, string> = {
      400: 'ข้อมูลไม่ผ่านเงื่อนไข กรุณาตรวจหัวข้อและเนื้อหา',
      401: 'เข้าสู่ระบบอีกครั้งเพื่อบันทึก',
      403: 'บัญชีนี้ไม่มีสิทธิ์จัดการเนื้อหา',
      404: 'ไม่พบรายการนี้ กรุณาโหลดรายการล่าสุด',
      409: 'ข้อมูลขัดแย้งกับรายการล่าสุด กรุณาโหลดใหม่',
    }
    await showFailure((code && messages[code]) || 'บันทึกไม่สำเร็จ กรุณาตรวจรายการก่อนลองใหม่')
    return
  } finally {
    busy.value = false
  }

  await finishSave(activity?.id, 'บันทึกฉบับร่างแล้ว')
}

async function openArchive(activity: Activity) {
  if (!interactive.value || busy.value || !canManage.value || editor.value || activity.status !== 'draft') return
  editor.value = { mode: 'archive', activity }
  notice.value = undefined
  stale.value = false
  archiveRecovery.value = false
  await nextTick()
  archiveCancel.value?.focus()
}

async function stopForAccess(cause: unknown) {
  if (!(cause instanceof ApiRequestError) || (cause.status !== 401 && cause.status !== 403)) return false
  editor.value = undefined
  uncertain.value = undefined
  stale.value = false
  archiveRecovery.value = false
  Object.assign(form, { contentType: 'news', slug: '', title: '', summary: '', content: '' })
  notice.value = undefined
  data.value = undefined
  error.value = createError({ statusCode: cause.status })
  await nextTick()
  accessPanel.value?.focus()
  return true
}

async function archiveDraft() {
  const current = editor.value
  if (current?.mode !== 'archive' || busy.value || stale.value || archiveRecovery.value || !canManage.value) return
  busy.value = true
  notice.value = undefined
  const { id, slug, body, updated_at } = current.activity
  try {
    const saved = await $api.patchJson<{
      status: 'archived'; expected_updated_at: string; original: { slug: string; body: unknown }
    }, Activity>(`${endpoint}/${encodeURIComponent(id)}`, {
      status: 'archived', expected_updated_at: updated_at, original: { slug, body },
    })
    if (saved?.id !== id || saved.status !== 'archived') throw new Error('Unexpected archive response')
    await finishSave(id, 'เก็บฉบับร่างถาวรแล้ว')
  } catch (cause) {
    if (await stopForAccess(cause)) return
    const code = cause instanceof ApiRequestError ? cause.status : undefined
    if (code === 400) {
      stale.value = true
      await showFailure('ข้อมูลฉบับร่างไม่ผ่านเงื่อนไข กรุณาโหลดรายการล่าสุด')
    } else {
      archiveRecovery.value = true
      await showFailure('ยังยืนยันผลไม่ได้ กรุณาตรวจสถานะก่อนส่งอีกครั้ง')
    }
  } finally {
    busy.value = false
  }
}

async function checkArchiveReceipt() {
  const current = editor.value
  if (current?.mode !== 'archive' || busy.value || !archiveRecovery.value) return
  busy.value = true
  notice.value = undefined
  try {
    const latest = await $api.getJson<Activity>(`${endpoint}/${encodeURIComponent(current.activity.id)}`, { cache: 'no-store' })
    if (latest?.id !== current.activity.id) throw new Error('Unexpected activity')
    archiveRecovery.value = false
    if (latest.status === 'archived') {
      await finishSave(latest.id, 'ตรวจสอบแล้ว ฉบับร่างอยู่ในสถานะเก็บถาวร')
    } else if (latest.status === 'draft' && latest.updated_at === current.activity.updated_at &&
      latest.slug === current.activity.slug && sameBody(originalBody(latest), originalBody(current.activity))) {
      await showFailure('ยังไม่เก็บถาวร ตรวจสอบฉบับร่างก่อนยืนยันอีกครั้ง')
    } else {
      stale.value = true
      await showFailure('ฉบับร่างเปลี่ยนแปลงแล้ว กรุณาโหลดรายการล่าสุด')
    }
  } catch (cause) {
    if (await stopForAccess(cause)) return
    if (cause instanceof ApiRequestError && cause.status === 404) {
      archiveRecovery.value = false
      stale.value = true
      await showFailure('ไม่พบฉบับร่าง กรุณาโหลดรายการล่าสุด')
    } else {
      await showFailure('ตรวจสถานะไม่สำเร็จ กรุณาลองอ่านสถานะอีกครั้ง')
    }
  } finally {
    busy.value = false
  }
}

async function reloadAfterConflict() {
  await cancel()
  await refresh()
}
</script>

<template>
  <AdminWorkspace>
  <section class="page-wrap cms-activities" data-v49-screen-id="94">
    <p class="breadcrumb"><NuxtLink to="/admin">ผู้ดูแล</NuxtLink> / CMS</p>
    <h1 ref="heading" tabindex="-1" class="page-title">จัดการเนื้อหา CMS</h1>
    <p class="cms-subtitle">CMS Management</p>
    <p v-if="status === 'pending'" role="status">กำลังโหลดรายการ…</p>
    <div v-if="error" ref="accessPanel" class="state-panel error-panel" role="alert" tabindex="-1">
      {{ errorText }}
      <NuxtLink v-if="(error.statusCode ?? error.status) === 401" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      <button ref="retryListButton" class="button-secondary" type="button" @click="retryList">ลองอีกครั้ง</button>
    </div>
    <p v-if="notice" ref="noticeElement" tabindex="-1" :role="notice.error ? 'alert' : 'status'" :class="notice.error ? 'form-error' : 'form-success'">{{ notice.text }}</p>

    <template v-if="canManage">
      <div class="cms-summary" aria-label="สรุปรายการ">
        <span>{{ data?.total ?? 0 }} รายการ</span>
        <span title="จำนวนในหน้านี้"><b class="cms-badge published">เผยแพร่</b> {{ data?.data.filter(item => item.status === 'published').length ?? 0 }}</span>
        <span title="จำนวนในหน้านี้"><b class="cms-badge draft">ฉบับร่าง</b> {{ data?.data.filter(item => item.status === 'draft').length ?? 0 }}</span>
      </div>
      <section class="cms-panel" aria-labelledby="cms-panel-title">
      <div class="cms-panel-heading">
        <div><h2 id="cms-panel-title">เนื้อหาเว็บไซต์</h2><p>ข้อมูลจากระบบ</p></div>
        <button ref="createButton" type="button" class="button-primary" :disabled="!interactive || !!editor" @click="openEditor()">เพิ่มเนื้อหาเว็บไซต์</button>
      </div>
      <form class="cms-toolbar" aria-label="ค้นหาเนื้อหา" @submit.prevent="searchActivities">
        <label class="cms-filter cms-search">ค้นหาหัวข้อหรือ Slug
          <input id="cms-search" v-model="search" maxlength="120" :disabled="!interactive || !!editor">
        </label>
        <label class="cms-filter cms-type-filter">ประเภทเนื้อหาที่ค้นหา
          <select v-model="contentTypeFilter" :disabled="!interactive || !!editor">
            <option value="">ทุกประเภท</option>
            <option v-for="(label, value) in typeLabel" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <button type="submit" class="button-secondary" :disabled="!interactive || !!editor">ค้นหา</button>
      </form>

      <form v-if="editor?.mode === 'archive'" class="state-panel cms-editor" aria-label="เก็บฉบับร่างถาวร" :aria-busy="busy" @submit.prevent="archiveDraft">
        <h2>เก็บฉบับร่างถาวร</h2>
        <p>{{ activityTitle(editor.activity) }}</p>
        <p>ฉบับร่างนี้จะถูกเก็บถาวรพร้อมเนื้อหาเดิม</p>
        <div class="cms-actions">
          <button v-if="archiveRecovery" type="button" class="button-secondary" :disabled="busy" @click="checkArchiveReceipt">ตรวจสถานะล่าสุด</button>
          <template v-else>
            <button type="submit" class="button-secondary" :disabled="busy || stale">ยืนยันเก็บถาวร</button>
            <button ref="archiveCancel" type="button" class="button-secondary" :disabled="busy" @click="cancel">กลับโดยไม่เก็บถาวร</button>
            <button v-if="stale" type="button" class="button-secondary" :disabled="busy" @click="reloadAfterConflict">โหลดรายการล่าสุด</button>
          </template>
        </div>
      </form>

      <form v-else-if="editor" class="state-panel cms-editor" :aria-label="editor.mode === 'create' ? 'สร้างเนื้อหาฉบับร่าง' : 'แก้ไขเนื้อหาฉบับร่าง'" @submit.prevent="save">
        <h2>{{ editor.mode === 'create' ? 'สร้างเนื้อหาฉบับร่าง' : 'แก้ไขเนื้อหาฉบับร่าง' }}</h2>
        <label class="form-field">หัวข้อ
          <input ref="titleInput" v-model="form.title" maxlength="180" required :disabled="inputsLocked">
        </label>
        <label class="form-field">Slug
          <input v-model="form.slug" maxlength="160" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required :disabled="inputsLocked">
        </label>
        <label v-if="editor.mode === 'create'" class="form-field">ประเภทเนื้อหา
          <select v-model="form.contentType" :disabled="inputsLocked">
            <option v-for="(label, value) in typeLabel" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <div class="form-field">
          <label for="cms-summary">สรุป</label>
          <textarea id="cms-summary" v-model="form.summary" rows="2" maxlength="1000" :disabled="inputsLocked" />
        </div>
        <div class="form-field">
          <label for="cms-content">เนื้อหา</label>
          <textarea id="cms-content" v-model="form.content" rows="5" maxlength="30000" :disabled="inputsLocked" />
        </div>
        <div class="cms-actions">
          <button type="submit" class="form-submit" :disabled="busy || stale || !!uncertain">บันทึกฉบับร่าง</button>
          <button v-if="uncertain" type="button" class="button-secondary" :disabled="busy" @click="checkReceipt">ตรวจผลการบันทึก</button>
          <button type="button" class="button-secondary" :disabled="busy" @click="cancel">ยกเลิก</button>
          <button v-if="stale" type="button" class="button-secondary" @click="reloadAfterConflict">โหลดรายการล่าสุด</button>
        </div>
      </form>

      <div class="cms-table-wrap" role="region" aria-labelledby="cms-panel-title" tabindex="0">
        <table class="cms-table">
          <thead><tr><th scope="col">หัวข้อเนื้อหา</th><th scope="col">ประเภท</th><th scope="col">ลิงก์</th><th scope="col">สถานะ</th><th scope="col">จัดการ</th></tr></thead>
          <tbody>
            <tr v-for="activity in data?.data ?? []" :key="activity.id">
              <td data-label="หัวข้อเนื้อหา"><strong>{{ activityTitle(activity) }}</strong><small>{{ activity.slug }}</small></td>
              <td data-label="ประเภท">{{ typeLabel[activity.content_type] }}</td>
              <td data-label="ลิงก์">—</td>
              <td data-label="สถานะ"><span class="cms-badge" :class="activity.status">{{ statusLabel[activity.status] }}</span></td>
              <td data-label="จัดการ">
                <div v-if="activity.status === 'draft'" class="cms-row-actions">
                  <button :ref="el => setDraftButton('edit', activity.id, el)" type="button" class="button-secondary" :aria-label="`แก้ไข ${activityTitle(activity)}`" :disabled="!interactive || !!editor" @click="openEditor(activity)">แก้ไข</button>
                  <button :ref="el => setDraftButton('archive', activity.id, el)" type="button" class="button-secondary" :aria-label="'เก็บถาวร ' + activityTitle(activity)" :disabled="!interactive || !!editor" @click="openArchive(activity)">เก็บถาวร</button>
                </div>
                <span v-else>—</span>
              </td>
            </tr>
            <tr v-if="!data?.data.length"><td colspan="5" class="cms-empty">{{ criteria.q || criteria.type ? 'ไม่พบเนื้อหาตามตัวกรอง' : 'ยังไม่มีเนื้อหา' }}</td></tr>
          </tbody>
        </table>
      </div>
      <p ref="resultsSummary" tabindex="-1" class="cms-results">{{ data?.total ?? 0 }} รายการ</p>
      <nav v-if="data && data.total > pageSize" class="cms-actions" aria-label="หน้ารายการเนื้อหา">
        <button type="button" class="button-secondary" :disabled="!interactive || criteria.page <= 1 || !!editor" @click="changeListPage(-1, $event)">ก่อนหน้า</button>
        <span>หน้า {{ criteria.page }}</span>
        <button type="button" class="button-secondary" :disabled="!interactive || criteria.page * pageSize >= data.total || !!editor" @click="changeListPage(1, $event)">ถัดไป</button>
      </nav>
      </section>
    </template>
  </section>
  </AdminWorkspace>
</template>

<style scoped>

.cms-activities { max-width: none; margin: 0; }
.cms-activities > .page-title { margin: 8px 0 3px; font-size: 28px; font-weight: 700; }
.cms-subtitle { margin: 0 0 16px; padding-bottom: 14px; color: var(--muted); border-bottom: 1px solid var(--border); font-size: 14px; }
.cms-summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.cms-summary > span { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); font-size: 13px; }
.cms-panel { padding: 20px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); }
.cms-panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.cms-panel-heading h2, .cms-panel-heading p { margin: 0; }
.cms-panel-heading h2 { font-size: 18px; }
.cms-panel-heading p { margin-top: 3px; color: var(--muted); font-size: 13px; }
.cms-panel-heading .button-primary { background: var(--primary); border-color: var(--primary); color: #fff; padding: 0 13px; }
.cms-toolbar { align-items: end; gap: 8px; }
.cms-toolbar .cms-filter { font-size: 0; }
.cms-toolbar .cms-filter :is(input, select) { font-size: 14px; width: 100%; min-height: 39px; }
.cms-toolbar .cms-search { flex: 1 1 180px; }
.cms-toolbar .cms-type-filter { flex: 0 1 180px; }
.cms-table-wrap { overflow: auto; border: 1px solid var(--border); border-radius: 8px; }
.cms-table-wrap:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.cms-table { width: 100%; border-collapse: collapse; font-size: 14px; }
.cms-table th, .cms-table td { padding: 11px; text-align: left; border-bottom: 1px solid var(--border); vertical-align: middle; }
.cms-table th { background: var(--surface-soft); font-size: 13px; }
.cms-table tr:last-child td { border-bottom: 0; }
.cms-table small { display: block; margin-top: 3px; color: var(--muted); }
.cms-badge { display: inline-block; padding: 4px 8px; border-radius: 5px; background: var(--surface-soft); font-size: 12px; font-weight: 700; }
.cms-badge.published { color: #09634f; background: #d4ede4; }
.cms-badge.draft { color: #86530c; background: #f5e9ce; }
.cms-row-actions { display: flex; flex-wrap: wrap; gap: 5px; }
.cms-row-actions button { padding: 5px 9px; font-size: 13px; }
.cms-table .cms-empty { padding: 24px 12px; color: var(--muted); text-align: center; }
.cms-panel .cms-results { margin-bottom: 0; font-size: 13px; }
@media (max-width: 640px) {
  .cms-activities > .page-title { font-size: 22px; }
  .cms-panel { padding: 12px; }
  .cms-panel-heading { align-items: flex-start; }
  .cms-toolbar { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  .cms-search { grid-column: 1 / -1; }
  .cms-type-filter { max-width: none; }
  .cms-table-wrap { border: 0; overflow: visible; }
  .cms-table, .cms-table tbody { display: block; }
  .cms-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .cms-table tr { display: block; padding: 9px; margin-bottom: 8px; border: 1px solid var(--border); border-radius: 8px; }
  .cms-table td { display: grid; grid-template-columns: 44% minmax(0, 1fr); gap: 4px; padding: 7px 0; overflow-wrap: anywhere; }
  .cms-table td::before { content: attr(data-label); color: var(--muted); font-size: 12px; font-weight: 700; }
  .cms-table td small { grid-column: 2; }
  .cms-table td .cms-badge { justify-self: start; }
  .cms-table .cms-empty { display: block; }
  .cms-table .cms-empty::before { content: none; }
}

.cms-activities { max-width: none; }
.cms-toolbar, .cms-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin: 14px 0; }
.cms-toolbar { align-items: end; }
.cms-filter { display: grid; gap: 5px; min-width: 0; }
.cms-search { flex: 1 1 240px; }
.cms-type-filter { flex: 1 1 160px; max-width: 220px; }
.cms-results { margin: 14px 0; color: var(--muted); }
.cms-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: stretch;
  justify-content: stretch;
  gap: 0;
  max-width: 720px;
  margin: 16px 0;
}
.cms-editor .form-field { grid-template-columns: minmax(0, 1fr); }
.cms-editor input, .cms-editor select, .cms-editor textarea, .cms-toolbar input, .cms-toolbar select {
  min-width: 0;
  max-width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.cms-entries { display: grid; gap: 10px; list-style: none; padding: 0; }
.cms-entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px; }
.cms-entry h2, .cms-entry p { margin: 0 0 5px; overflow-wrap: anywhere; }
.cms-entry p { color: var(--muted); }
@media (max-width: 480px) {
  .cms-entry { grid-template-columns: minmax(0, 1fr); justify-items: start; }
}
</style>
