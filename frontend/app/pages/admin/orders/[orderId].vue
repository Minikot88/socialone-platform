<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '~/utils/nuxt-api-error'
type OrderLine = { id: string; canonical_id: string; product_name_snapshot: string; variant_name_snapshot: string; quantity: string; unit_price_minor: string; discount_minor: string; line_total_minor: string; currency_code: string }
type History = { old_status: string | null; new_status: string; reason: string | null; created_at: string }
type AdminOrder = { id: string; order_number: string; user_id: string; status: string; can_cancel?: boolean; admin_cancellation_note?: { reason: string | null; created_at: string } | null; currency_code: string; subtotal_minor: string; discount_minor: string; total_minor: string; created_at: string; completed_at: string | null; fromCommerceOrderItemsOrderId: OrderLine[]; fromCommerceOrderStatusHistoryOrderId: History[] }
const route = useRoute(); const { $api } = useNuxtApp(); const orderId = computed(() => String(route.params.orderId ?? ''))
const formatCurrency = useCurrencyPrecision()
const orderEndpoint = (id: string) => `v1/commerce/admin/orders/${encodeURIComponent(id)}`
const { data, status, error, refresh } = await useAsyncData<AdminOrder>(
  computed(() => `admin-order:${orderId.value}`),
  () => $api.getJson<AdminOrder>(orderEndpoint(orderId.value)).catch(asNuxtApiError),
)
const errorStatus = computed(() => error.value?.statusCode)
const heading = ref<HTMLElement | null>(null)
const errorPanel = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
const errorMessage = computed(() => {
  switch (errorStatus.value) {
    case 401: return 'เข้าสู่ระบบด้วยบัญชีผู้ดูแล'
    case 403: return 'บัญชีนี้ไม่มีสิทธิ์ดูรายละเอียดคำสั่งซื้อ'
    case 404: return 'ไม่พบคำสั่งซื้อนี้'
    default: return 'โหลดรายละเอียดไม่สำเร็จ'
  }
})
async function retryOrder() {
  const path = route.path
  await refresh()
  await nextTick()
  if (route.path !== path) return
  if (error.value) (retryButton.value ?? errorPanel.value)?.focus()
  else heading.value?.focus()
}
const showCancelForm = ref(false)
const cancelBusy = ref(false)
const checkRequired = ref(false)
const cancelReason = ref('')
const cancelAlert = ref('')
const cancelResult = ref('')
const cancelOpener = ref<HTMLButtonElement | null>(null)
const cancelInput = ref<HTMLTextAreaElement | null>(null)
const cancelCheck = ref<HTMLButtonElement | null>(null)
const cancelFeedback = ref<HTMLElement | null>(null)
const hydrated = ref(false)
let cancelAttempt = 0
let acknowledgedCancellation = false

onMounted(() => { hydrated.value = true })

watch(orderId, () => {
  cancelAttempt++
  cancelBusy.value = false
  resetCancelForm()
  cancelResult.value = ''
}, { flush: 'sync' })

function resetCancelForm() {
  showCancelForm.value = false
  checkRequired.value = false
  acknowledgedCancellation = false
  cancelReason.value = ''
  cancelAlert.value = ''
}

async function openCancelForm() {
  if (!hydrated.value || !data.value?.can_cancel || data.value.status !== 'awaiting_payment') return
  cancelResult.value = ''
  showCancelForm.value = true
  await nextTick()
  cancelInput.value?.focus()
}

async function closeCancelForm() {
  if (cancelBusy.value || checkRequired.value) return
  resetCancelForm()
  await nextTick()
  cancelOpener.value?.focus()
}

function accessChanged(cause: unknown, fromRead = false): boolean {
  if (!(cause instanceof ApiRequestError)) return false
  if (cause.status !== 401 && cause.status !== 403 && cause.status !== 404) return false
  resetCancelForm()
  if (cause.status === 401 || cause.status === 404 || fromRead) {
    data.value = undefined
    error.value = createError({ statusCode: cause.status })
  } else {
    if (data.value) data.value = { ...data.value, can_cancel: false }
    cancelAlert.value = 'คำขอถูกปฏิเสธ กรุณาตรวจสอบสิทธิ์ก่อนดำเนินการอีกครั้ง'
  }
  return true
}

async function focusCancelResult(attempt: number) {
  await nextTick()
  if (attempt !== cancelAttempt) return
  if (error.value) errorPanel.value?.focus()
  else if (checkRequired.value) cancelCheck.value?.focus()
  else if (cancelAlert.value || cancelResult.value) cancelFeedback.value?.focus()
  else cancelInput.value?.focus()
}

async function checkCancelledOrder() {
  if (cancelBusy.value || !checkRequired.value) return
  const id = orderId.value
  const attempt = ++cancelAttempt
  cancelBusy.value = true
  cancelAlert.value = ''
  try {
    const order = await $api.getJson<AdminOrder>(orderEndpoint(id), { cache: 'no-store' })
    if (attempt !== cancelAttempt) return
    if (order?.id !== id) throw new Error('Unexpected order')
    data.value = order
    if (order.status === 'awaiting_payment' && order.can_cancel) {
      checkRequired.value = acknowledgedCancellation
      cancelAlert.value = acknowledgedCancellation
        ? 'ระบบรับคำขอยกเลิกแล้ว แต่ข้อมูลยังไม่ตรงกัน กรุณาตรวจสอบสถานะอีกครั้ง'
        : 'คำสั่งซื้อยังรอการชำระเงิน ตรวจสอบเหตุผลก่อนยืนยันอีกครั้ง'
    } else {
      resetCancelForm()
      cancelResult.value = order.status === 'cancelled'
        ? 'ตรวจสอบแล้ว คำสั่งซื้ออยู่ในสถานะยกเลิก'
        : 'สถานะหรือสิทธิ์เปลี่ยนแล้ว กรุณาตรวจสอบข้อมูลล่าสุด'
    }
  } catch (cause) {
    if (attempt !== cancelAttempt) return
    if (!accessChanged(cause, true)) cancelAlert.value = 'ตรวจสอบสถานะไม่สำเร็จ ลองอ่านสถานะอีกครั้ง'
  } finally {
    if (attempt === cancelAttempt) {
      cancelBusy.value = false
      await focusCancelResult(attempt)
    }
  }
}

async function submitOrderCancellation() {
  if (!showCancelForm.value || cancelBusy.value || checkRequired.value
    || !data.value?.can_cancel || data.value.status !== 'awaiting_payment') return
  const id = orderId.value
  const reason = cancelReason.value.trim()
  const attempt = ++cancelAttempt
  if (reason.length < 3 || reason.length > 300) {
    cancelAlert.value = 'กรอกเหตุผล 3 ถึง 300 ตัวอักษร'
    await focusCancelResult(attempt)
    return
  }
  cancelBusy.value = true
  cancelAlert.value = ''
  try {
    const saved = await $api.patchJson<{ status: 'cancelled'; reason: string }, { id: string; status: string }>(
      `${orderEndpoint(id)}/status`, { status: 'cancelled', reason },
    )
    if (attempt !== cancelAttempt) return
    if (saved?.id !== id || saved.status !== 'cancelled') throw new Error('Unexpected cancellation response')
    acknowledgedCancellation = true
    checkRequired.value = true
  } catch (cause) {
    if (attempt !== cancelAttempt) return
    if (!accessChanged(cause)) {
      if (cause instanceof ApiRequestError && cause.status === 400) {
        cancelAlert.value = 'ข้อมูลไม่ถูกต้อง ตรวจสอบเหตุผลก่อนยืนยัน'
      } else {
        checkRequired.value = true
        cancelAlert.value = 'ยังยืนยันผลการยกเลิกไม่ได้ กรุณาตรวจสอบสถานะก่อนส่งคำขออีกครั้ง'
      }
    }
  } finally {
    if (attempt === cancelAttempt) cancelBusy.value = false
  }
  if (attempt !== cancelAttempt) return
  if (acknowledgedCancellation) await checkCancelledOrder()
  else await focusCancelResult(attempt)
}

function minor(value: string, currency: string) { return formatCurrency(value, currency) }
</script>
<template>
  <AdminWorkspace>
  <section class="order-detail" data-v49-screen-id="74">
    <p class="breadcrumb"><NuxtLink to="/admin/dashboard">Admin Center</NuxtLink> / <NuxtLink to="/admin/orders">จัดการคำสั่งซื้อ</NuxtLink> / จัดการรายละเอียดคำสั่งซื้อ</p>
    <div class="detail-heading"><div><h1 ref="heading" tabindex="-1">จัดการรายละเอียดคำสั่งซื้อ</h1><p>Order Detail Management</p></div><NuxtLink class="button-secondary" to="/admin/orders">กลับรายการ</NuxtLink></div>
    <div v-if="status==='pending'" class="state-panel" aria-live="polite">กำลังโหลดรายละเอียด…</div>
    <div v-else-if="error && (errorStatus === 401 || errorStatus === 403)" class="denied-layout">
      <section class="denied-records">
        <h2>คำสั่งซื้อ</h2>
        <label class="denied-search">ค้นหารายการ <input type="search" disabled placeholder="ค้นหารายการ"></label>
        <div class="denied-table" role="region" aria-label="หัวตารางคำสั่งซื้อ" tabindex="0">
          <table><thead><tr><th scope="col">เลขคำสั่งซื้อ</th><th scope="col">สินค้า / แพ็กเกจ</th><th scope="col">ยอดรวม</th><th scope="col">สถานะ</th><th scope="col">จัดการ</th></tr></thead>
            <tbody><tr><td colspan="5" class="denied-cell"><div ref="errorPanel" role="alert" tabindex="-1">
              <strong>{{ errorMessage }}</strong>
              <NuxtLink v-if="errorStatus === 401" class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
            </div></td></tr></tbody>
          </table>
        </div>
      </section>
      <section class="denied-records"><h2>จัดการส่งมอบสมาชิก</h2><p>เข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์เพื่อดูข้อมูล</p></section>
    </div>
    <div v-else-if="error" ref="errorPanel" class="state-panel error-panel" role="alert" tabindex="-1">
      <strong>{{ errorMessage }}</strong>
      <NuxtLink v-if="errorStatus === 401" class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      <button v-else-if="errorStatus !== 403 && errorStatus !== 404" ref="retryButton" type="button" class="button-secondary" @click="retryOrder">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data">
      <article class="detail-card"><div class="order-title"><div><span class="muted">เลขคำสั่งซื้อ</span><h2>{{ data.order_number }}</h2></div><span class="status-pill">{{ data.status }}</span></div><dl class="order-meta"><dt>บัญชี</dt><dd>{{ data.user_id }}</dd><dt>สร้างเมื่อ</dt><dd>{{ new Date(data.created_at).toLocaleString('th-TH') }}</dd><dt>เสร็จเมื่อ</dt><dd>{{ data.completed_at ? new Date(data.completed_at).toLocaleString('th-TH') : '—' }}</dd><dt>ยอดรวม</dt><dd>{{ minor(data.total_minor, data.currency_code) }} <small>(minor units: {{ data.total_minor }})</small></dd><dt>ส่วนลด</dt><dd>{{ minor(data.discount_minor, data.currency_code) }}</dd></dl></article>
      <section class="detail-card">
        <h2 id="order-items-title">รายการสินค้า</h2>
        <div v-if="data.fromCommerceOrderItemsOrderId.length" class="table-frame" role="region" aria-labelledby="order-items-title" tabindex="0">
          <table>
            <thead><tr><th scope="col">สินค้า</th><th scope="col">ตัวเลือก</th><th scope="col">จำนวน</th><th scope="col">ราคาต่อหน่วย</th><th scope="col">ยอดรายการ</th></tr></thead>
            <tbody><tr v-for="line in data.fromCommerceOrderItemsOrderId" :key="line.id">
              <td class="item-name">{{ line.product_name_snapshot }}</td><td class="item-name">{{ line.variant_name_snapshot }}</td>
              <td>{{ line.quantity }}</td><td>{{ minor(line.unit_price_minor, line.currency_code) }}</td><td>{{ minor(line.line_total_minor, line.currency_code) }}</td>
            </tr></tbody>
          </table>
        </div>
        <p v-else class="muted">ไม่มีรายการสินค้าในข้อมูลที่ส่งกลับ</p>
      </section>
      <section class="detail-card"><h2>ประวัติสถานะ</h2><ol v-if="data.fromCommerceOrderStatusHistoryOrderId.length" class="history-list"><li v-for="(entry,index) in data.fromCommerceOrderStatusHistoryOrderId" :key="`${entry.created_at}:${index}`"><strong>{{ entry.old_status ?? 'เริ่มต้น' }} → {{ entry.new_status }}</strong><time>{{ new Date(entry.created_at).toLocaleString('th-TH') }}</time><p v-if="entry.reason">{{ entry.reason }}</p></li></ol><p v-else class="muted">ยังไม่มีประวัติการเปลี่ยนสถานะ</p></section>
      <section v-if="data.admin_cancellation_note?.reason" class="detail-card">
        <h2>หมายเหตุผู้ดูแล</h2>
        <p class="admin-note">{{ data.admin_cancellation_note.reason }}</p>
        <time :datetime="data.admin_cancellation_note.created_at">{{ new Date(data.admin_cancellation_note.created_at).toLocaleString('th-TH') }}</time>
      </section>
      <p v-if="cancelResult" ref="cancelFeedback" class="state-panel" role="status" tabindex="-1">{{ cancelResult }}</p>
      <p v-if="cancelAlert" id="order-cancel-alert" ref="cancelFeedback" class="state-panel error-panel" role="alert" tabindex="-1">{{ cancelAlert }}</p>
      <section v-if="showCancelForm || (data.can_cancel && data.status === 'awaiting_payment')" class="detail-card">
        <h2>ยกเลิกคำสั่งซื้อ</h2>
        <button v-if="!showCancelForm" ref="cancelOpener" type="button" class="button-secondary" :disabled="!hydrated" @click="openCancelForm">ยกเลิกคำสั่งซื้อ</button>
        <form v-else class="cancel-form" aria-label="ยืนยันการยกเลิกคำสั่งซื้อ" :aria-busy="cancelBusy" @submit.prevent="submitOrderCancellation">
          <p>เมื่อยกเลิก ระบบจะคืนยอดและสต็อกที่กันไว้สำหรับรายการนี้ หากมี</p>
          <label for="order-cancel-reason">เหตุผลในการยกเลิก</label>
          <textarea id="order-cancel-reason" ref="cancelInput" v-model="cancelReason" rows="3" maxlength="300" :readonly="cancelBusy || checkRequired" :aria-describedby="cancelAlert ? 'order-cancel-alert' : undefined" />
          <div class="cancel-actions">
            <button v-if="checkRequired" ref="cancelCheck" type="button" class="button-secondary" :disabled="cancelBusy" @click="checkCancelledOrder">ตรวจสอบสถานะล่าสุด</button>
            <template v-else>
              <button type="submit" class="button-secondary" :disabled="cancelBusy">ยืนยันการยกเลิก</button>
              <button type="button" class="button-secondary" :disabled="cancelBusy" @click="closeCancelForm">กลับโดยไม่ยกเลิก</button>
            </template>
          </div>
        </form>
      </section>
    </template>
  </section>
  </AdminWorkspace>
</template>
<style scoped>
.order-detail{max-width:1120px;margin:auto}.detail-heading{display:flex;align-items:center;justify-content:space-between;margin:20px 0}.detail-heading h1{font-size:27px;margin:5px 0}.detail-heading p,.muted{color:var(--muted)}.detail-card{padding:17px;margin:14px 0;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.detail-card h2{font-size:16px;margin:0 0 12px}.order-title{display:flex;align-items:center;justify-content:space-between}.order-title h2{margin:5px 0 0;font-size:21px}.status-pill{padding:5px 10px;border-radius:99px;background:var(--surface-soft);font-size:12px}.order-meta{display:grid;gap:9px 14px;margin:16px 0 0;font-size:13px}.order-meta dt{color:var(--muted)}.order-meta dd{margin:0;overflow-wrap:anywhere}.order-meta small{color:var(--muted)}.table-frame{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:10px;text-align:left;white-space:nowrap;border-bottom:1px solid var(--border)}th{font-size:11px;color:var(--muted)}.history-list{padding-left:20px}.history-list li{padding:4px 0 12px}.history-list time{display:block;color:var(--muted);font-size:12px}.history-list p{margin:5px 0}.detail-note{color:var(--muted);font-size:12px}@media(max-width:620px){.detail-heading{align-items:flex-start}.order-meta dd{font-size:12px}}
.cancel-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.cancel-form textarea { display: block; width: 100%; max-width: 36rem; margin-top: 6px; padding: 8px; color: var(--text); background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
.admin-note { white-space: pre-wrap; overflow-wrap: anywhere; }
.detail-heading, .order-title { gap: 12px; }
.detail-heading > div, .order-title > div { min-width: 0; }
.detail-heading h1, .order-title h2, .history-list p { overflow-wrap: anywhere; }
.order-meta { grid-template-columns: 130px minmax(0, 1fr); }
.table-frame:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.item-name { min-width: 9rem; white-space: normal; overflow-wrap: anywhere; }
@media (max-width: 620px) {
  .detail-heading { flex-wrap: wrap; }
  .order-meta { grid-template-columns: 92px minmax(0, 1fr); }
}
</style>

<style scoped>
.order-detail { max-width:none; }
.detail-heading { margin:12px 0; padding-bottom:14px; border-bottom:1px solid var(--border); }
.detail-heading h1 { font-size:28px; font-weight:750; margin:0; }
.detail-heading p { margin:4px 0 0; font-size:15px; }
.denied-layout { display:grid; gap:12px; }
.denied-records { padding:18px; border:1px solid var(--border); border-radius:10px; background:var(--surface); min-width:0; }
.denied-records h2 { font-size:18px; margin:0 0 10px; }
.denied-records p { color:var(--muted); margin:0; }
.denied-search { display:grid; gap:5px; margin-bottom:10px; color:var(--muted); font-size:13px; }
.denied-search input { width:100%; min-height:38px; padding:6px 10px; border:1px solid var(--border); border-radius:7px; background:var(--surface-soft); }
.denied-table { overflow:auto; }
.denied-table table { min-width:530px; }
.denied-table th { font-size:13px; color:var(--text); background:var(--surface-soft); }
.denied-cell { height:80px; text-align:center; white-space:normal; color:var(--muted); }
.denied-cell .button-secondary { margin-inline-start:8px; }
@media(max-width:620px) { .denied-records { padding:12px; } .detail-heading h1 { font-size:21px; } }
</style>
