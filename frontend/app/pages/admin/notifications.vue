<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'

type Delivery = {
  id: string
  channel: string
  status: string
  created_at: string
  relatedNotificationId: { notification_type: string }
}
type TemplateStatus = 'draft' | 'active' | 'retired'
type TemplateVersion = {
  id: string
  template_key: string
  channel: string
  locale: string
  version: number
  status: TemplateStatus
  updated_at: string
}
type TemplateDraft = { templateKey: string; locale: string; title: string; body: string; status: TemplateStatus }
type TemplateWrite = TemplateDraft & { expectedVersion: number; attemptId: string }
type Recovery = Pick<TemplateWrite, 'templateKey' | 'locale' | 'expectedVersion' | 'attemptId'>
type Receipt = Pick<TemplateVersion, 'id' | 'template_key' | 'channel' | 'locale' | 'version' | 'status'>
type RecoveryState = 'check' | 'retry' | 'found' | 'conflict' | 'discarded'
type AttemptStatus = { version: number; state: 'committed' | 'absent' | 'conflict' | 'discarded'; receipt: Receipt | null }
type Paged<T> = { data: T[]; total: number; page: number; pageSize: number }

const { $api } = useNuxtApp()
const pageSize = 25
const deliveryPage = ref(1)
const templatePage = ref(1)
const deliveryHeading = ref<HTMLHeadingElement>()
const templateHeading = ref<HTMLHeadingElement>()
const editorHeading = ref<HTMLHeadingElement>()
const deliveries = await useAsyncData<Paged<Delivery>>(
  () => `admin-notification-deliveries:${deliveryPage.value}`,
  () => $api.getJson<Paged<Delivery>>(`v1/notifications/admin/deliveries?page=${deliveryPage.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
  { server: false },
)
const templates = await useAsyncData<Paged<TemplateVersion>>(
  () => `admin-notification-templates:${templatePage.value}`,
  () => $api.getJson<Paged<TemplateVersion>>(`v1/notifications/admin/templates?page=${templatePage.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
  { server: false },
)

const templateStatuses: Record<TemplateStatus, string> = { draft: 'ฉบับร่าง', active: 'เปิดใช้งาน', retired: 'เลิกใช้' }
const templateKeyPattern = /^[a-z](?:[a-z0-9_.]|-){1,79}$/u
const attemptIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const recoveryKey = 'socialone.notifications.template-recovery.v1'
const blankDraft: TemplateDraft = { templateKey: '', locale: '', title: '', body: '', status: 'draft' }
const draft = reactive<TemplateDraft>({ ...blankDraft })
const saving = ref(false)
const storageReady = ref(false)
const permissionDenied = ref(false)
const pendingWrite = ref<TemplateWrite>()
const recovery = ref<Recovery>()
const recoveryState = ref<RecoveryState>('check')
const recovered = ref<Receipt>()
const saveFailure = ref('')
const savedTemplate = ref<Receipt>()
const canSubmit = computed(() => storageReady.value && !saving.value && !permissionDenied.value && (!recovery.value || recoveryState.value === 'retry'))
const fieldsLocked = computed(() => saving.value || !!pendingWrite.value || (!!recovery.value && recoveryState.value !== 'retry'))
const recoveryStatus = ref<HTMLParagraphElement>()
const saveAlert = ref<HTMLParagraphElement>()
const saveReceipt = ref<HTMLParagraphElement>()
const templateKeyInput = ref<HTMLInputElement>()
const signIn = { path: '/auth/login', query: { returnTo: '/admin/notifications' } }

function validVersion(version: unknown): version is number {
  return typeof version === 'number' && Number.isInteger(version) && version >= 0 && version <= 2147483646
}

function readRecovery(value: unknown): Recovery | undefined {
  if (!value || typeof value !== 'object' || !('templateKey' in value) || !('locale' in value) || !('expectedVersion' in value) || !('attemptId' in value)) return
  const { templateKey, locale, expectedVersion, attemptId } = value
  if (typeof templateKey !== 'string' || !templateKeyPattern.test(templateKey) || typeof locale !== 'string' ||
      locale.length < 2 || locale.length > 20 || !validVersion(expectedVersion) || typeof attemptId !== 'string' || !attemptIdPattern.test(attemptId)) return
  return { templateKey, locale, expectedVersion, attemptId }
}

onMounted(() => {
  try {
    const stored = sessionStorage.getItem(recoveryKey)
    if (stored !== null) {
      const pending = readRecovery(JSON.parse(stored))
      if (!pending) throw new Error('Invalid template recovery metadata')
      recovery.value = pending
      Object.assign(draft, { templateKey: pending.templateKey, locale: pending.locale })
    }
    storageReady.value = true
  } catch {
    saveFailure.value = 'เปิดข้อมูลตรวจผลในแท็บนี้ไม่ได้ จึงยังบันทึกแม่แบบไม่ได้'
  }
})

function readFailure(status: number | undefined, label: string) {
  if (status === 401) return `เข้าสู่ระบบเพื่อดู${label}`
  if (status === 403) return `บัญชีนี้ไม่มีสิทธิ์ดู${label}`
  return `โหลด${label}ไม่สำเร็จ`
}

function changeDeliveryPage(next: number) {
  deliveryHeading.value?.focus()
  deliveryPage.value = next
}

function changeTemplatePage(next: number) {
  templateHeading.value?.focus()
  templatePage.value = next
}

function reloadDeliveries() {
  deliveryHeading.value?.focus()
  return deliveries.refresh()
}

async function reloadTemplates() {
  templateHeading.value?.focus()
  await templates.refresh()
  if (templates.status.value !== 'success') return
  if (permissionDenied.value) {
    permissionDenied.value = false
    saveFailure.value = ''
  }
}

async function showSaveFailure(text: string) {
  saveFailure.value = text
  await nextTick()
  saveAlert.value?.focus()
}

function forgetRecovery() {
  sessionStorage.removeItem(recoveryKey)
  pendingWrite.value = undefined
  recovery.value = undefined
  recovered.value = undefined
  recoveryState.value = 'check'
}

async function acknowledgeRecovery() {
  if (saving.value || !recovery.value || !['found', 'conflict', 'discarded'].includes(recoveryState.value)) return
  try {
    forgetRecovery()
    Object.assign(draft, blankDraft)
    saveFailure.value = ''
    await nextTick()
    templateKeyInput.value?.focus()
  } catch {
    await showSaveFailure('ล้างข้อมูลตรวจผลในแท็บนี้ไม่ได้ กรุณาลองอีกครั้ง')
  }
}

async function checkRecovery() {
  const pending = recovery.value
  if (!pending || saving.value || templates.status.value !== 'success') return
  saving.value = true
  saveFailure.value = ''
  try {
    const query = new URLSearchParams({ ...pending, expectedVersion: String(pending.expectedVersion) })
    const result = await $api.getJson<AttemptStatus>(`v1/notifications/admin/templates/revision?${query}`)
    const receipt = result.receipt
    if (result.state === 'committed' && receipt?.template_key === pending.templateKey && receipt.locale === pending.locale &&
        receipt.channel === 'in_app' && receipt.version === pending.expectedVersion + 1) {
      recovered.value = receipt
      recoveryState.value = 'found'
    } else if (result.state === 'absent' && result.version === pending.expectedVersion) {
      recoveryState.value = 'retry'
    } else if (result.state === 'discarded') {
      recoveryState.value = 'discarded'
    } else {
      recoveryState.value = 'conflict'
    }
  } catch {
    await showSaveFailure('ตรวจผลการบันทึกไม่ได้ กรุณาลองตรวจอีกครั้ง')
    return
  } finally {
    saving.value = false
  }
  await nextTick()
  recoveryStatus.value?.focus()
}

async function discardAttempt() {
  const pending = recovery.value
  if (!pending || saving.value || recoveryState.value !== 'retry') return
  saving.value = true
  recoveryState.value = 'check'
  try {
    const discarded = await $api.postJson<Recovery, { discarded: boolean }>('v1/notifications/admin/templates/discard-attempt', pending)
    if (!discarded.discarded) throw new Error('Discard not confirmed')
    recoveryState.value = 'discarded'
  } catch {
    await showSaveFailure('ยืนยันการยกเลิกไม่ได้ กรุณาตรวจผลคำขออีกครั้ง')
    return
  } finally {
    saving.value = false
  }
  await acknowledgeRecovery()
}

async function saveTemplate() {
  if (templates.status.value !== 'success' || !canSubmit.value) return
  const values = { ...draft, title: draft.title.trim(), body: draft.body.trim() }
  if (!pendingWrite.value) {
    if (!templateKeyPattern.test(values.templateKey) || values.locale.length < 2 || values.locale.length > 20 ||
      !values.title || values.title.length > 180 || !values.body || values.body.length > 2000) {
      await showSaveFailure('กรุณาตรวจรหัสแม่แบบ ภาษา หัวข้อ และข้อความ')
      return
    }
    if (values.status !== 'draft' && !confirm(`บันทึกเวอร์ชันใหม่ในสถานะ ${templateStatuses[values.status]} หรือไม่?`)) return
  }

  saving.value = true
  saveFailure.value = ''
  savedTemplate.value = undefined
  const recovering = !!recovery.value
  try {
    if (!pendingWrite.value) {
      if (!recovery.value) {
        const query = new URLSearchParams({ templateKey: values.templateKey, locale: values.locale })
        const revision = await $api.getJson<{ version: number }>(`v1/notifications/admin/templates/revision?${query}`)
        if (!validVersion(revision.version)) throw new Error('Invalid template version')
        const metadata = { templateKey: values.templateKey, locale: values.locale, expectedVersion: revision.version, attemptId: crypto.randomUUID() }
        try {
          sessionStorage.setItem(recoveryKey, JSON.stringify(metadata))
        } catch {
          await showSaveFailure('บันทึกข้อมูลตรวจผลในแท็บนี้ไม่ได้ จึงยังไม่ได้ส่งคำขอบันทึก')
          return
        }
        recovery.value = metadata
      }
      pendingWrite.value = { ...values, ...recovery.value }
    }
    recoveryState.value = 'check'
    savedTemplate.value = await $api.postJson('v1/notifications/admin/templates', { ...pendingWrite.value })
  } catch (cause) {
    const status = cause instanceof ApiRequestError ? cause.status : undefined
    if (!recovering && (status === 400 || status === 422 || status === 401 || status === 403) && recovery.value) {
      try { forgetRecovery() } catch { /* A preserved marker still requires explicit reconciliation. */ }
    }
    if (status === 401 || status === 403) {
      permissionDenied.value = true
      await showSaveFailure(status === 401 ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'บัญชีนี้ไม่มีสิทธิ์บันทึกแม่แบบ')
    } else if (status === 400 || status === 422) {
      pendingWrite.value = undefined
      await showSaveFailure('ข้อมูลแม่แบบไม่ถูกต้อง กรุณาตรวจรายละเอียดแล้วลองอีกครั้ง')
    } else if (status === 409) {
      await showSaveFailure('เวอร์ชันแม่แบบเปลี่ยนแล้ว กรุณาตรวจผลก่อนเริ่มร่างใหม่')
    } else {
      await showSaveFailure(recovery.value
        ? 'ยืนยันผลการบันทึกไม่ได้ กรุณาตรวจผลก่อนลองอีกครั้ง'
        : 'ตรวจเวอร์ชันล่าสุดไม่สำเร็จ กรุณาลองอีกครั้ง')
    }
    return
  } finally {
    saving.value = false
  }

  try {
    forgetRecovery()
  } catch {
    recovered.value = savedTemplate.value
    recoveryState.value = 'found'
    await showSaveFailure('บันทึกเวอร์ชันแล้ว แต่ล้างข้อมูลตรวจผลในแท็บนี้ไม่ได้')
  }
  Object.assign(draft, blankDraft)
  await nextTick()
  saveReceipt.value?.focus()
  await templates.refresh()
}
</script>

<template>
  <AdminWorkspace>
  <section class="admin-page notification-admin" data-v49-screen-id="97">
    <p class="breadcrumb"><NuxtLink to="/admin">ผู้ดูแล</NuxtLink> / การแจ้งเตือน</p>
    <header class="notification-page-heading">
      <h1>การแจ้งเตือน</h1>
      <button v-if="templates.status.value === 'success'" type="button" class="button-secondary" aria-controls="notification-template-form" @click="editorHeading?.focus()">
        ไปที่แบบฟอร์มแม่แบบ
      </button>
    </header>

    <section class="admin-card" aria-labelledby="delivery-history-title">
      <h2 id="delivery-history-title" ref="deliveryHeading" tabindex="-1">ประวัติการส่ง</h2>
      <p v-if="deliveries.status.value === 'idle' || deliveries.status.value === 'pending'" class="state-panel" role="status">กำลังโหลดประวัติการส่ง…</p>
      <div v-else-if="deliveries.error.value" class="state-panel error-panel" role="alert">
        {{ readFailure(deliveries.error.value.statusCode, 'ประวัติการส่ง') }}
        <NuxtLink v-if="deliveries.error.value.statusCode === 401" :to="signIn">เข้าสู่ระบบ</NuxtLink>
      </div>
      <p v-else-if="!deliveries.data.value?.data.length" class="state-panel">ยังไม่มีประวัติการส่ง</p>
      <div v-else class="notification-table">
        <table aria-labelledby="delivery-history-title">
          <thead><tr><th scope="col">ประเภท</th><th scope="col">ช่องทาง</th><th scope="col">สถานะ</th><th scope="col">เวลา</th></tr></thead>
          <tbody><tr v-for="row in deliveries.data.value.data" :key="row.id">
            <td>{{ row.relatedNotificationId.notification_type }}</td>
            <td>{{ row.channel }}</td>
            <td>{{ row.status }}</td>
            <td><time :datetime="row.created_at">{{ row.created_at }}</time></td>
          </tr></tbody>
        </table>
      </div>
      <div class="notification-actions">
        <button type="button" class="button-secondary" :disabled="deliveries.status.value === 'pending'" @click="reloadDeliveries">โหลดประวัติการส่งใหม่</button>
        <nav v-if="deliveryPage > 1 || deliveries.data.value?.total" class="notification-actions" aria-label="แบ่งหน้าประวัติการส่ง">
          <button type="button" class="button-secondary" :disabled="deliveryPage <= 1 || deliveries.status.value === 'pending'" @click="changeDeliveryPage(deliveryPage - 1)">ก่อนหน้า</button>
          <span aria-live="polite">หน้า {{ deliveryPage }} · {{ deliveries.data.value?.total ?? 0 }} รายการ</span>
          <button type="button" class="button-secondary" :disabled="deliveryPage * pageSize >= (deliveries.data.value?.total ?? 0) || deliveries.status.value !== 'success'" @click="changeDeliveryPage(deliveryPage + 1)">ถัดไป</button>
        </nav>
      </div>
    </section>

    <section class="admin-card" aria-labelledby="notification-templates-title">
      <h2 id="notification-templates-title" ref="templateHeading" tabindex="-1">แม่แบบการแจ้งเตือน</h2>
      <p v-if="templates.status.value === 'idle' || templates.status.value === 'pending'" class="state-panel" role="status">กำลังโหลดแม่แบบ…</p>
      <div v-else-if="templates.error.value" class="state-panel error-panel" role="alert">
        {{ readFailure(templates.error.value.statusCode, 'แม่แบบการแจ้งเตือน') }}
        <NuxtLink v-if="templates.error.value.statusCode === 401" :to="signIn">เข้าสู่ระบบ</NuxtLink>
      </div>
      <p v-else-if="!templates.data.value?.data.length" class="state-panel">ยังไม่มีแม่แบบ</p>
      <div v-else class="notification-table">
        <table aria-labelledby="notification-templates-title">
          <thead><tr><th scope="col">รหัสแม่แบบ</th><th scope="col">ภาษา</th><th scope="col">ช่องทาง</th><th scope="col">เวอร์ชัน</th><th scope="col">สถานะ</th></tr></thead>
          <tbody><tr v-for="row in templates.data.value.data" :key="row.id">
            <td>{{ row.template_key }}</td>
            <td>{{ row.locale }}</td>
            <td>{{ row.channel }}</td>
            <td>{{ row.version }}</td>
            <td>{{ templateStatuses[row.status] ?? row.status }}</td>
          </tr></tbody>
        </table>
      </div>
      <div class="notification-actions">
        <button type="button" class="button-secondary" :disabled="saving || templates.status.value === 'pending'" @click="reloadTemplates">โหลดแม่แบบใหม่</button>
        <nav v-if="templatePage > 1 || templates.data.value?.total" class="notification-actions" aria-label="แบ่งหน้าแม่แบบ">
          <button type="button" class="button-secondary" :disabled="saving || templatePage <= 1 || templates.status.value === 'pending'" @click="changeTemplatePage(templatePage - 1)">ก่อนหน้า</button>
          <span aria-live="polite">หน้า {{ templatePage }} · {{ templates.data.value?.total ?? 0 }} รายการ</span>
          <button type="button" class="button-secondary" :disabled="saving || templatePage * pageSize >= (templates.data.value?.total ?? 0) || templates.status.value !== 'success'" @click="changeTemplatePage(templatePage + 1)">ถัดไป</button>
        </nav>
      </div>
      <p v-if="savedTemplate" ref="saveReceipt" class="state-panel" role="status" tabindex="-1">
        บันทึก {{ savedTemplate.template_key }} ({{ savedTemplate.locale }}) เวอร์ชัน {{ savedTemplate.version }} แล้ว
      </p>
      <form v-if="templates.status.value === 'success'" id="notification-template-form" class="notification-form" aria-labelledby="notification-template-form-title" aria-describedby="notification-template-form-note" @submit.prevent="saveTemplate">
        <h3 id="notification-template-form-title" ref="editorHeading" tabindex="-1">สร้างเวอร์ชันแม่แบบ</h3>
        <p id="notification-template-form-note">ใช้รหัสและภาษาเดิมเพื่อเพิ่มเวอร์ชันสำหรับการแจ้งเตือนในเว็บไซต์</p>
        <div v-if="recovery" class="state-panel recovery-panel">
          <p ref="recoveryStatus" tabindex="-1" role="status">
            {{ recovery.templateKey }} ({{ recovery.locale }}) เวอร์ชัน {{ recovery.expectedVersion + 1 }}.
            <template v-if="recoveryState === 'check'">ตรวจผลก่อนส่งคำขออีกครั้ง</template>
            <template v-else-if="recoveryState === 'retry'">ยังไม่พบเวอร์ชันนี้ สามารถบันทึกด้วยเวอร์ชันเดิมได้</template>
            <template v-else-if="recovered">พบเวอร์ชันที่บันทึกด้วยคำขอนี้แล้ว</template>
            <template v-else-if="recoveryState === 'discarded'">ยกเลิกคำขอนี้แล้ว</template>
            <template v-else>พบเวอร์ชันที่ขัดแย้งกับคำขอนี้ กรุณาตรวจรายการก่อนเริ่มร่างใหม่</template>
          </p>
          <button v-if="recoveryState === 'check' || recoveryState === 'retry'" type="button" class="button-secondary" :disabled="saving" @click="checkRecovery">ตรวจผลการบันทึก</button>
          <button v-else type="button" class="button-secondary" :disabled="saving" @click="acknowledgeRecovery">ตรวจแล้วและเริ่มร่างใหม่</button>
          <button v-if="recoveryState === 'retry'" type="button" class="button-secondary" :disabled="saving" @click="discardAttempt">ยกเลิกคำขอเดิม</button>
        </div>
        <fieldset :disabled="fieldsLocked">
          <label class="form-field">รหัสแม่แบบ
            <input ref="templateKeyInput" v-model.trim="draft.templateKey" :pattern="templateKeyPattern.source" minlength="2" maxlength="80" required :readonly="!!recovery">
          </label>
          <label class="form-field">รหัสภาษา
            <input v-model.trim="draft.locale" placeholder="th-TH" minlength="2" maxlength="20" required :readonly="!!recovery">
          </label>
          <label class="form-field">หัวข้อ
            <input v-model.trim="draft.title" maxlength="180" required>
          </label>
          <label class="form-field">ข้อความ
            <textarea v-model.trim="draft.body" rows="4" maxlength="2000" required />
          </label>
          <label class="form-field">สถานะ
            <select v-model="draft.status">
              <option v-for="(label, value) in templateStatuses" :key="value" :value="value">{{ label }}</option>
            </select>
          </label>
        </fieldset>
        <p v-if="saveFailure" ref="saveAlert" class="state-panel error-panel" role="alert" tabindex="-1">{{ saveFailure }}</p>
        <button type="submit" class="form-submit" :disabled="!canSubmit">{{ recovery ? 'ลองบันทึกด้วยเวอร์ชันเดิม' : 'บันทึกเวอร์ชัน' }}</button>
      </form>
    </section>
  </section>
  </AdminWorkspace>
</template>

<style scoped>
.notification-admin { display: grid; gap: 16px; }
.notification-page-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.notification-page-heading h1 { margin: 0; }
.notification-admin .admin-card { min-width: 0; }
.notification-table { overflow-x: auto; }
.notification-table table { width: 100%; border-collapse: collapse; }
.notification-table :is(th, td) { padding: 8px; text-align: start; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
.notification-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.notification-form { margin-top: 16px; }
.notification-form fieldset { display: grid; gap: 8px; border: 0; padding: 0; margin: 0; min-inline-size: 0; }
.notification-form .form-submit { justify-self: start; }
.recovery-panel { flex-wrap: wrap; margin-bottom: 12px; }
.recovery-panel p { overflow-wrap: anywhere; }
</style>
