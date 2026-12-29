<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'

type Condition = { condition_type: string; condition_value: unknown }
type Promotion = {
  id: string
  code: string
  name: string
  status: 'draft' | 'active' | 'paused' | 'expired'
  ends_at: string
  fromContentPromotionConditionsPromotionId: Condition[]
}
type PromotionsPage = { data: Promotion[]; total: number }

const statusLabel = { draft: 'ฉบับร่าง', active: 'เปิดใช้งาน', paused: 'พักใช้งาน', expired: 'หมดอายุ' }
const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
const page = ref(1)
const pageSize = 25
const search = ref('')
const appliedSearch = ref('')
const query = computed(() => new URLSearchParams({ page: String(page.value), pageSize: String(pageSize), q: appliedSearch.value }).toString())
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData(
  () => `admin-promotions:${query.value}`,
  () => $api.listAdminPromotions<PromotionsPage>(query.value).catch(asNuxtApiError),
  { server: false },
)
const canManage = computed(() => status.value === 'success' && !error.value)
const busy = ref(false)
const notice = ref<{ text: string; error: boolean }>()
const editor = ref<{ id: string; name: string; accounts: string; hasRoles: boolean }>()
const editorInput = ref<HTMLTextAreaElement>()
const createOpen = ref(false)
const heading = ref<HTMLElement>()
const draftName = ref<HTMLInputElement>()
const createButton = ref<HTMLButtonElement>()
const editButtons = new Map<string, HTMLButtonElement>()

function newDraft() {
  return { code: '', name: '', discountType: 'percent' as 'percent' | 'fixed', amount: '', currency: '', starts: '', ends: '', accounts: '' }
}
const draft = reactive(newDraft())

function segments(promotion: Promotion) {
  return promotion.fromContentPromotionConditionsPromotionId.filter(item => item.condition_type === 'customer_segment')
}

function segmentValues(condition: Condition | undefined) {
  const value = condition?.condition_value
  const fields = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
  const ids = Array.isArray(fields.user_ids) ? fields.user_ids.filter((id): id is string => typeof id === 'string') : []
  const roles = Array.isArray(fields.role_codes) ? fields.role_codes.filter((role): role is string => typeof role === 'string') : []
  return { ids, roles }
}

function audience(promotion: Promotion) {
  const conditions = segments(promotion)
  if (!conditions.length) return 'ทั่วไป'
  if (conditions.length > 1) return 'หลายกลุ่มเงื่อนไข'
  const { ids, roles } = segmentValues(conditions[0])
  if (roles.length) return ids.length ? `${ids.length} บัญชี หรือ ${roles.length} บทบาท` : `${roles.length} บทบาท`
  return ids.length ? `${ids.length} บัญชี` : 'ไม่มีบัญชีในกลุ่ม'
}

function accountIds(text: string) {
  const ids = [...new Set(text.toLowerCase().split(/[\s,]+/u).filter(Boolean))]
  return ids.length <= 500 && ids.every(id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(id)) ? ids : null
}

function findPromotions() {
  page.value = 1
  appliedSearch.value = search.value
}

async function openDraft() {
  editor.value = undefined
  notice.value = undefined
  createOpen.value = true
  await nextTick()
  draftName.value?.focus()
}

async function restoreFormFocus(promotionId?: string) {
  await nextTick()
  const trigger = promotionId ? editButtons.get(promotionId) : createButton.value
  if (trigger?.isConnected && !trigger.disabled) { trigger.focus(); return }
  heading.value?.focus()
}

function setEditButton(promotionId: string, element: unknown) {
  if (element instanceof HTMLButtonElement) editButtons.set(promotionId, element)
  else editButtons.delete(promotionId)
}

async function closeEditor() {
  const promotionId = editor.value?.id
  editor.value = undefined
  await restoreFormFocus(promotionId)
}

async function closeDraft() {
  createOpen.value = false
  await restoreFormFocus()
}

async function openAccountEditor(promotion: Promotion) {
  if (busy.value || promotion.status !== 'draft') return
  const conditions = segments(promotion)
  if (conditions.length > 1) return
  const { ids, roles } = segmentValues(conditions[0])
  createOpen.value = false
  notice.value = undefined
  editor.value = { id: promotion.id, name: promotion.name, accounts: ids.join('\n'), hasRoles: Boolean(roles.length) }
  await nextTick()
  editorInput.value?.focus()
}

async function save(task: () => Promise<unknown>, success: string, onSaved: () => void) {
  if (busy.value || !canManage.value) return
  busy.value = true
  notice.value = undefined
  const promotionId = editor.value?.id
  try {
    await task()
  } catch (cause) {
    const status = cause instanceof ApiRequestError ? cause.status : undefined
    const messages: Record<number, string> = {
      400: 'ข้อมูลไม่ถูกต้องหรือมีเงื่อนไขที่แก้ไขผ่านฟอร์มนี้ไม่ได้',
      401: 'เข้าสู่ระบบอีกครั้งเพื่อบันทึก',
      403: 'บัญชีนี้ไม่มีสิทธิ์จัดการคูปอง',
      404: 'ไม่พบคูปองนี้ กรุณาโหลดรายการใหม่',
      409: 'ข้อมูลขัดแย้งกับรายการล่าสุด กรุณาโหลดรายการใหม่',
    }
    notice.value = { text: (status && messages[status]) || 'บันทึกคูปองไม่สำเร็จ กรุณาตรวจรายการก่อนลองใหม่', error: true }
    busy.value = false
    await nextTick()
    if (promotionId) editorInput.value?.focus()
    else draftName.value?.focus()
    return
  }
  onSaved()
  try {
    await refresh()
    notice.value = error.value ? { text: 'บันทึกแล้ว แต่โหลดรายการล่าสุดไม่สำเร็จ', error: true } : { text: success, error: false }
  } catch {
    notice.value = { text: 'บันทึกแล้ว แต่โหลดรายการล่าสุดไม่สำเร็จ', error: true }
  } finally {
    busy.value = false
    await restoreFormFocus(promotionId)
  }
}

async function createDraft() {
  const ids = accountIds(draft.accounts)
  const start = new Date(draft.starts)
  const end = new Date(draft.ends)
  if (!ids?.length) {
    notice.value = { text: 'กรอก UUID ของบัญชีที่ได้รับคูปองให้ถูกต้อง 1–500 บัญชี', error: true }
    return
  }
  if (!(start < end)) {
    notice.value = { text: 'วันหมดอายุต้องอยู่หลังวันเริ่มต้น', error: true }
    return
  }
  if (draft.discountType === 'percent' && Number(draft.amount) > 100) {
    notice.value = { text: 'ส่วนลดแบบเปอร์เซ็นต์ต้องไม่เกิน 100', error: true }
    return
  }
  await save(() => $api.createAdminPromotion({
    code: draft.code,
    name: draft.name,
    status: 'draft',
    discount_type: draft.discountType,
    discount_value: draft.amount,
    currency_code: draft.currency.toUpperCase() || null,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    conditions: [{ condition_type: 'customer_segment', condition_value: { user_ids: ids }, sort_order: 0 }],
  }), 'สร้างคูปองฉบับร่างแล้ว', () => {
    createOpen.value = false
    Object.assign(draft, newDraft())
  })
}

async function saveAccounts() {
  if (!editor.value) return
  const { id, accounts } = editor.value
  const ids = accountIds(accounts)
  if (!ids) {
    notice.value = { text: 'กรอก UUID ให้ถูกต้อง โดยกำหนดได้สูงสุด 500 บัญชี', error: true }
    return
  }
  await save(
    () => $api.patchJson(`v1/content/admin/promotions/${encodeURIComponent(id)}/accounts`, { user_ids: ids }),
    'บันทึกบัญชีที่ได้รับคูปองแล้ว',
    () => { editor.value = undefined },
  )
}

type ActivityStatus = 'draft' | 'scheduled' | 'published' | 'paused' | 'archived'
type ActivityType = 'news' | 'article' | 'event' | 'skin' | 'guide' | 'announcement'
type Activity = {
  id: string; slug: string; content_type: ActivityType; status: ActivityStatus
  body: unknown; starts_at: string | null; ends_at: string | null
}
type ActivitiesPage = { data: Activity[]; total: number; page: number; pageSize: number }
const activityTypes: Record<ActivityType, string> = {
  news: 'ข่าว', article: 'บทความ', event: 'กิจกรรม', skin: 'สกินและไอเทม', guide: 'คู่มือ', announcement: 'ประกาศ',
}
const activityStatuses: Record<ActivityStatus, string> = {
  draft: 'ฉบับร่าง', scheduled: 'รอเผยแพร่', published: 'เผยแพร่', paused: 'พักการเผยแพร่', archived: 'เก็บถาวร',
}
const activityPage = ref(1)
const activitySize = 25
const activitySearch = ref('')
const activityApplied = ref('')
const activityType = ref<ActivityType | ''>('')
const activityStatus = ref<ActivityStatus | ''>('')
const activityQuery = computed(() => new URLSearchParams({
  page: String(activityPage.value), pageSize: String(activitySize),
  ...(activityApplied.value ? { q: activityApplied.value } : {}),
  ...(activityType.value ? { type: activityType.value } : {}),
}).toString())
const { data: activityData, status: activityLoadStatus, error: activityError, refresh: refreshActivity, clear: clearActivity } =
  await useAsyncData<ActivitiesPage>(
    () => 'admin-promotion-activities:' + activityQuery.value,
    () => $api.getJson<ActivitiesPage>('v1/content/admin/activities?' + activityQuery.value).catch(asNuxtApiError),
    { server: false, immediate: false },
  )
watch(canManage, allowed => {
  if (allowed) void refreshActivity()
  else clearActivity()
}, { immediate: true })
const visibleActivities = computed(() => (activityData.value?.data ?? []).filter(
  item => !activityStatus.value || item.status === activityStatus.value,
))
const activitySummary = computed(() => {
  const rows = activityData.value?.data ?? []
  return [
    { label: 'ทั้งหมด', value: activityData.value?.total },
    { label: 'เผยแพร่ (หน้านี้)', value: rows.filter(item => item.status === 'published').length },
    { label: 'ฉบับร่าง (หน้านี้)', value: rows.filter(item => item.status === 'draft').length },
    { label: 'รอเผยแพร่ (หน้านี้)', value: rows.filter(item => item.status === 'scheduled').length },
  ]
})
function activityTitle(item: Activity) {
  const body = item.body
  const title = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>).title : undefined
  return typeof title === 'string' && title.trim() ? title : item.slug
}
function applyActivitySearch() {
  activityPage.value = 1
  activityApplied.value = activitySearch.value.trim().slice(0, 120)
}
function resetActivityFilters() {
  activityPage.value = 1
  activitySearch.value = ''
  activityApplied.value = ''
  activityType.value = ''
  activityStatus.value = ''
}

</script>

<template>
  <AdminWorkspace>
  <section class="coupon-admin" data-v49-screen-id="92">
    <header class="coupon-heading">
      <h1 ref="heading" tabindex="-1">จัดการกิจกรรมและคูปอง</h1>
      <p lang="en">Activity &amp; Coupon Management</p>
    </header>

    <p v-if="notice" class="notice" :role="notice.error ? 'alert' : 'status'">{{ notice.text }}</p>
    <section v-if="error?.statusCode === 401 || error?.statusCode === 403" class="activity-panel locked-panel" aria-labelledby="locked-activity-heading">
      <header class="activity-panel-heading">
        <div><h2 id="locked-activity-heading">จัดการกิจกรรมและโปสเตอร์</h2><p>จัดการข่าวใหม่ กิจกรรม และคูปองของแต่ละตลาด</p></div>
        <button type="button" class="button-secondary" disabled>จัดการกิจกรรมใน CMS</button>
      </header>
      <div class="activity-summary" aria-label="สรุปกิจกรรม">
        <div v-for="label in ['ทั้งหมด', 'เผยแพร่', 'ฉบับร่าง', 'รอเผยแพร่']" :key="label"><span>{{ label }}</span><strong>—</strong></div>
      </div>
      <div class="activity-filters">
        <label>ประเภท<select disabled><option>ทุกประเภท</option></select></label>
        <label>สถานะ<select disabled><option>ทุกสถานะ</option></select></label>
        <label>ค้นหากิจกรรม<input type="search" placeholder="ชื่อกิจกรรมหรือรหัส" disabled></label>
        <button type="button" class="button-secondary" disabled>ล้างตัวกรอง</button>
      </div>
      <div class="activity-table-frame">
        <table class="activity-table"><thead><tr><th scope="col">โปสเตอร์ / กิจกรรม</th><th scope="col">ประเภท</th><th scope="col">ช่วงเวลา</th><th scope="col">สถานะ</th></tr></thead></table>
        <div class="locked-message" role="alert">
          <span>{{ error.statusCode === 401 ? 'เข้าสู่ระบบเพื่อดูรายการคูปอง' : 'บัญชีนี้ไม่มีสิทธิ์ดูรายการคูปอง' }}</span>
          <NuxtLink v-if="error.statusCode === 401" class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: '/admin/promotions' } }">เข้าสู่ระบบ</NuxtLink>
          <button v-else type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
        </div>
      </div>
    </section>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      โหลดรายการคูปองไม่สำเร็จ
      <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <p v-else-if="!data" class="state-panel" role="status">กำลังโหลดรายการคูปอง…</p>
    <template v-if="data && !error">
      <section class="activity-panel" aria-labelledby="activity-panel-heading">
        <header class="activity-panel-heading">
          <div>
            <h2 id="activity-panel-heading">จัดการกิจกรรมและโปสเตอร์</h2>
            <p>จัดการข่าวใหม่ กิจกรรม และคูปองของแต่ละตลาด</p>
          </div>
          <NuxtLink class="coupon-primary-link" to="/admin/cms-activities">จัดการกิจกรรมใน CMS</NuxtLink>
        </header>
        <p v-if="activityError" class="state-panel" role="alert">
          {{ activityError.statusCode === 403 ? 'บัญชีนี้ไม่มีสิทธิ์ดูกิจกรรม' : activityError.statusCode === 401 ? 'เข้าสู่ระบบเพื่อดูกิจกรรม' : 'โหลดกิจกรรมไม่สำเร็จ' }}
          <button type="button" class="button-secondary" @click="refreshActivity()">ลองอีกครั้ง</button>
        </p>
        <p v-else-if="activityLoadStatus !== 'success' || !activityData" class="state-panel" role="status">กำลังโหลดกิจกรรม…</p>
        <template v-else>
          <div class="activity-summary" aria-label="สรุปกิจกรรม">
            <div v-for="item in activitySummary" :key="item.label"><span>{{ item.label }}</span><strong>{{ item.value }}</strong></div>
          </div>
          <div class="activity-filters">
            <label>ประเภท
              <select v-model="activityType" @change="activityPage = 1">
                <option value="">ทุกประเภท</option>
                <option v-for="(label, key) in activityTypes" :key="key" :value="key">{{ label }}</option>
              </select>
            </label>
            <label>สถานะในหน้านี้
              <select v-model="activityStatus">
                <option value="">ทุกสถานะ</option>
                <option v-for="(label, key) in activityStatuses" :key="key" :value="key">{{ label }}</option>
              </select>
            </label>
            <form class="activity-search" role="search" @submit.prevent="applyActivitySearch">
              <label for="activity-search">ค้นหากิจกรรม</label>
              <input id="activity-search" v-model="activitySearch" type="search" maxlength="120" placeholder="ชื่อกิจกรรมหรือรหัส">
              <button class="button-secondary" type="submit">ค้นหา</button>
            </form>
            <button class="button-secondary" type="button" @click="resetActivityFilters">ล้างตัวกรอง</button>
          </div>
          <div class="activity-table-frame">
            <table class="activity-table" aria-label="รายการกิจกรรม">
              <thead><tr><th scope="col">โปสเตอร์ / กิจกรรม</th><th scope="col">ประเภท</th><th scope="col">ช่วงเวลา</th><th scope="col">สถานะ</th></tr></thead>
              <tbody>
                <tr v-for="item in visibleActivities" :key="item.id">
                  <th scope="row">
                    <div class="activity-name">
                      <span class="activity-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 16 5-5 4 4 3-3 5 5"/><circle cx="16" cy="8" r="1"/></svg></span>
                      <span>{{ activityTitle(item) }}<small>{{ item.slug }}</small></span>
                    </div>
                  </th>
                  <td><span class="activity-mobile-label">ประเภท</span>{{ activityTypes[item.content_type] }}</td>
                  <td><span class="activity-mobile-label">ช่วงเวลา</span>
                    <time v-if="item.starts_at" :datetime="item.starts_at">{{ dateFormat.format(new Date(item.starts_at)) }}</time><small v-else>ไม่กำหนดวันเริ่ม</small>
                    <time v-if="item.ends_at" :datetime="item.ends_at">{{ dateFormat.format(new Date(item.ends_at)) }}</time><small v-else>ไม่กำหนดวันสิ้นสุด</small>
                  </td>
                  <td><span class="activity-mobile-label">สถานะ</span><span class="activity-badge" :data-status="item.status">{{ activityStatuses[item.status] }}</span></td>
                </tr>
                <tr v-if="!visibleActivities.length"><td colspan="4" class="activity-empty">ไม่พบกิจกรรมในรายการนี้</td></tr>
              </tbody>
            </table>
          </div>
          <nav v-if="activityData.total > activitySize" class="activity-pagination" aria-label="หน้ารายการกิจกรรม">
            <button type="button" class="button-secondary" :disabled="activityPage === 1" @click="activityPage--">ก่อนหน้า</button>
            <span>หน้า {{ activityPage }} จาก {{ Math.ceil(activityData.total / activitySize) }}</span>
            <button type="button" class="button-secondary" :disabled="activityPage * activitySize >= activityData.total" @click="activityPage++">ถัดไป</button>
          </nav>
        </template>
      </section>

      <section class="coupon-panel" aria-labelledby="coupon-panel-heading">
        <h2 id="coupon-panel-heading">จัดการคูปอง</h2>
      <div class="toolbar">
        <form class="toolbar" role="search" @submit.prevent="findPromotions">
          <label for="promotion-search">ค้นหาคูปอง</label>
          <input id="promotion-search" v-model.trim="search" type="search" maxlength="120" :disabled="busy" placeholder="ชื่อหรือรหัส">
          <button class="button-secondary" :disabled="busy">ค้นหา</button>
        </form>
        <button type="button" class="button-secondary" :disabled="busy || status === 'pending'" @click="refresh()">โหลดใหม่</button>
        <button ref="createButton" type="button" class="button-primary" :disabled="busy || !canManage" @click="openDraft">สร้างคูปองเฉพาะบัญชี</button>
      </div>

      <form v-if="createOpen" class="coupon-card" aria-labelledby="create-coupon-heading" @submit.prevent="createDraft">
        <h2 id="create-coupon-heading">สร้างคูปองเฉพาะบัญชี</h2>
        <fieldset :disabled="busy || !canManage">
          <div class="form-grid">
            <label>ชื่อคูปอง<input ref="draftName" v-model.trim="draft.name" required maxlength="160"></label>
            <label>รหัสคูปอง<input v-model.trim="draft.code" required minlength="3" maxlength="64" pattern="[A-Za-z0-9_\-]+"></label>
            <label>ประเภทส่วนลด<select v-model="draft.discountType"><option value="percent">เปอร์เซ็นต์</option><option value="fixed">จำนวนเงินคงที่</option></select></label>
            <label>{{ draft.discountType === 'fixed' ? 'จำนวนเงิน (หน่วยย่อย)' : 'ส่วนลด (%)' }}<input v-model.trim="draft.amount" required inputmode="decimal" :pattern="draft.discountType === 'fixed' ? '[0-9]+' : '[0-9]+(\\.[0-9]{1,8})?'"></label>
            <label>สกุลเงิน<input v-model.trim="draft.currency" :required="draft.discountType === 'fixed'" pattern="[A-Za-z]{3}" maxlength="3" placeholder="THB"></label>
            <label>วันเริ่มต้น<input v-model="draft.starts" type="datetime-local" required></label>
            <label>วันหมดอายุ<input v-model="draft.ends" type="datetime-local" required></label>
          </div>
          <small>วันและเวลาใช้เขตเวลาของอุปกรณ์นี้</small>
          <label>UUID บัญชีที่ได้รับคูปอง<textarea v-model="draft.accounts" rows="3" required aria-describedby="create-coupon-accounts" spellcheck="false" /></label>
          <small id="create-coupon-accounts">แยกแต่ละ UUID ด้วยบรรทัดใหม่หรือเครื่องหมายจุลภาค</small>
        </fieldset>
        <div class="toolbar form-actions">
          <button class="button-primary" :disabled="busy || !canManage">บันทึกฉบับร่าง</button>
          <button class="button-secondary" type="button" :disabled="busy" @click="closeDraft">ยกเลิก</button>
        </div>
      </form>

      <form v-if="editor" class="coupon-card" aria-labelledby="edit-coupon-heading" @submit.prevent="saveAccounts">
        <h2 id="edit-coupon-heading">บัญชีที่ได้รับคูปอง {{ editor.name }}</h2>
        <p v-if="editor.hasRoles">สมาชิกในบทบาทที่ตั้งไว้เดิมยังมีสิทธิ์ตามเงื่อนไขของคูปอง</p>
        <label>UUID บัญชีที่ได้รับคูปอง<textarea ref="editorInput" v-model="editor.accounts" rows="3" :disabled="busy || !canManage" aria-describedby="edit-coupon-accounts" spellcheck="false" /></label>
        <small id="edit-coupon-accounts">แยกแต่ละ UUID ด้วยบรรทัดใหม่หรือเครื่องหมายจุลภาค เว้นว่างเพื่อล้างบัญชีที่กำหนด</small>
        <div class="toolbar form-actions">
          <button class="button-primary" :disabled="busy || !canManage">บันทึกบัญชี</button>
          <button class="button-secondary" type="button" :disabled="busy" @click="closeEditor">ยกเลิก</button>
        </div>
      </form>

      <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายการคูปอง…</p>
      <p v-else-if="!data.data.length" class="state-panel">ไม่พบคูปอง</p>
      <div v-else class="table-frame">
        <table role="table" aria-label="รายการคูปอง">
          <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">คูปอง</th><th scope="col" role="columnheader">กลุ่มผู้มีสิทธิ์</th><th scope="col" role="columnheader">หมดอายุ</th><th scope="col" role="columnheader">สถานะ</th><th scope="col" role="columnheader">จัดการ</th></tr></thead>
          <tbody role="rowgroup">
            <tr v-for="promotion in data.data" :key="promotion.id" role="row">
              <th scope="row" role="rowheader">{{ promotion.name }}<small>{{ promotion.code }}</small></th>
              <td role="cell"><span class="mobile-cell-label" aria-hidden="true">กลุ่มผู้มีสิทธิ์</span>{{ audience(promotion) }}</td>
              <td role="cell"><span class="mobile-cell-label" aria-hidden="true">หมดอายุ</span><time :datetime="promotion.ends_at">{{ dateFormat.format(new Date(promotion.ends_at)) }}</time></td>
              <td role="cell"><span class="mobile-cell-label" aria-hidden="true">สถานะ</span>{{ statusLabel[promotion.status] }}</td>
              <td role="cell">
                <button v-if="promotion.status === 'draft' && segments(promotion).length <= 1" :ref="(button: unknown) => setEditButton(promotion.id, button)" class="button-secondary" type="button" :aria-label="`แก้ไขบัญชีสำหรับ ${promotion.name}`" :disabled="busy" @click="openAccountEditor(promotion)">แก้ไขบัญชี</button>
                <span v-else-if="promotion.status === 'draft'">มีหลายกลุ่มเงื่อนไข</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="data.total > pageSize" class="toolbar form-actions" aria-label="หน้ารายการคูปอง">
        <button type="button" class="button-secondary" :disabled="busy || page === 1" @click="page -= 1">ก่อนหน้า</button>
        <span>หน้า {{ page }} จาก {{ Math.ceil(data.total / pageSize) }}</span>
        <button type="button" class="button-secondary" :disabled="busy || page * pageSize >= data.total" @click="page += 1">ถัดไป</button>
      </nav>
      </section>
    </template>
  </section>
  </AdminWorkspace>
</template>

<style scoped>
.coupon-admin { max-width: 1040px; margin: auto; }
.toolbar { display: flex; gap: .75rem; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.admin-nav { display: flex; flex-wrap: wrap; gap: 7px; margin-block: .5rem 1rem; }
.admin-nav a { padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; color: var(--muted); background: var(--surface); font-size: 11px; text-decoration: none; }
.admin-nav a[aria-current="page"] { color: #fff; border-color: var(--primary); background: var(--primary); }
.coupon-card, .notice { margin-block: 1rem; padding: 1rem; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.coupon-card h2 { margin-top: 0; }
.coupon-card fieldset { margin: 0; padding: 0; border: 0; }
.coupon-card label { display: grid; gap: .35rem; margin-block: .65rem; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: 0 1rem; }
.coupon-admin input, .coupon-admin select, .coupon-admin textarea { min-width: 0; padding: .6rem .75rem; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); color: var(--text); font: inherit; }
.form-actions { justify-content: flex-start; margin-top: .85rem; }
.table-frame { margin-top: 1rem; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; overflow-wrap: anywhere; }
th, td { padding: .75rem; border-bottom: 1px solid var(--border); text-align: start; }
small { display: block; color: var(--muted); }
.mobile-cell-label { display: none; }
@media (max-width: 640px) {
  table, tbody { display: block; }
  thead { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-bottom: 1px solid var(--border); }
  tbody th { grid-column: 1 / -1; }
  tbody th, td { border: 0; }
  .mobile-cell-label { display: block; font-size: .75rem; color: var(--muted); }
}

.coupon-admin { width: 100%; max-width: none; margin: 0; }
.coupon-heading { padding-bottom: 15px; margin-bottom: 16px; border-bottom: 1px solid var(--border); }
.coupon-heading h1 { margin: 0; font-size: clamp(24px, 2.2vw, 30px); font-weight: 700; }
.coupon-heading p, .activity-panel-heading p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
.activity-panel, .coupon-panel { padding: 18px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.coupon-panel { margin-top: 16px; }
.coupon-panel h2, .activity-panel-heading h2 { margin: 0; font-size: 18px; font-weight: 700; }
.activity-panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.coupon-primary-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 13px; border: 1px solid var(--primary); border-radius: 7px; background: var(--primary); color: white; text-decoration: none; font-size: 14px; font-weight: 700; }
.activity-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 12px 0; }
.activity-summary > div { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 50px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--page); color: var(--muted); font-size: 14px; }
.activity-summary strong { color: var(--text); font-size: 20px; }
.activity-filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; gap: 10px; margin-bottom: 12px; }
.activity-filters label { display: grid; gap: 5px; font-size: 14px; color: var(--text); }
.activity-filters select { width: 100%; min-height: 38px; }
.activity-search { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
.activity-search label { grid-column: 1 / -1; }
.activity-filters > button, .activity-search button { min-height: 38px; }
.activity-table-frame { overflow-x: auto; border: 1px solid var(--border); border-radius: 8px; }
.activity-table { table-layout: auto; }
.activity-table thead { background: var(--surface-soft); }
.activity-table th, .activity-table td { padding: 9px 10px; }
.activity-table th:first-child { width: 46%; }
.activity-name { display: flex; align-items: center; gap: 9px; }
.activity-placeholder { display: grid; place-items: center; width: 72px; height: 42px; flex: none; border-radius: 5px; background: var(--navy); color: #b5c9dd; }
.activity-placeholder svg { width: 21px; height: 21px; }
.activity-badge { display: inline-block; padding: 4px 8px; border-radius: 5px; color: var(--text); background: var(--surface-soft); font-size: 12px; }
.activity-badge[data-status="published"] { color: #176348; background: #d5eee5; }
.activity-empty { height: 74px; color: var(--muted); text-align: center; }
.activity-pagination { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.activity-mobile-label { display: none; }
@media (max-width: 700px) {
  .activity-panel, .coupon-panel { padding: 12px; }
  .activity-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .coupon-heading h1 { font-size: 20px; }
  .activity-panel-heading h2, .coupon-panel h2 { font-size: 16px; }
  .activity-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .activity-search { grid-column: 1 / -1; }
  .activity-filters > button { grid-column: 1 / -1; }
  .activity-table, .activity-table tbody { display: block; }
  .activity-table thead { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .activity-table tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-bottom: 1px solid var(--border); }
  .activity-table tbody th { grid-column: 1 / -1; }
  .activity-table th, .activity-table td { border: 0; }
  .activity-mobile-label { display: block; color: var(--muted); font-size: 12px; }
}

</style>

<style scoped>
.locked-message { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:10px; padding:16px; color:var(--muted); }
.locked-panel .activity-filters > button { min-height:38px; }
</style>
