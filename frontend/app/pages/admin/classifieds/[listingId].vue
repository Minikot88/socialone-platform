<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../../utils/nuxt-api-error'
import { listingStatusLabels } from '../../../utils/marketplace-listing-status'
const formatMinorUnits = useCurrencyPrecision()

type Listing = {
  id: string
  title: string
  description?: string | null
  seller_id: string
  status: string
  row_version: number
  fromMarketplaceListingDetailsListingId?: {
    rank: string | null
    features?: { asking_price_minor?: unknown; currency_code?: unknown } | null
    relatedGameId?: { relatedProductId?: { name: string } }
  } | null
}
type ModerationAction = 'unpublished' | 'rejected'

definePageMeta({ key: route => route.path })
const route = useRoute()
const { $api } = useNuxtApp()
const endpoint = computed(() => `v1/marketplace/admin/listings/${encodeURIComponent(String(route.params.listingId))}`)
const { data: listing, status, error, refresh } = await useAsyncData(
  () => endpoint.value,
  () => $api.getJson<Listing>(endpoint.value).catch(asNuxtApiError),
  { server: false },
)

const action = ref<ModerationAction>()
const reason = ref('')
const saving = ref(false)
const accessError = ref<number>()
const feedbackError = ref('')
const receipt = ref('')
const trigger = ref<HTMLButtonElement>()
const cancelButton = ref<HTMLButtonElement>()
const confirmButton = ref<HTMLButtonElement>()
const errorNotice = ref<HTMLDivElement>()
const successNotice = ref<HTMLParagraphElement>()
const readHeading = ref<HTMLHeadingElement>()
const readRetryButton = ref<HTMLButtonElement>()
const readError = computed(() => accessError.value ?? error.value?.statusCode)
const canModerate = computed(() => listing.value?.status === 'published' || listing.value?.status === 'review')
const actionLabel = computed(() => action.value === 'unpublished' ? 'ซ่อนประกาศ' : 'ปฏิเสธประกาศ')
const askingPrice = computed(() => {
  const features = listing.value?.fromMarketplaceListingDetailsListingId?.features
  const amount = features?.asking_price_minor
  const currency = features?.currency_code
  if (typeof amount !== 'string' || !/^[1-9]\d{0,14}$/u.test(amount) || typeof currency !== 'string' || !/^[A-Z]{3}$/u.test(currency)) return
  return formatMinorUnits(amount, currency)
})

async function retryRead() {
  const path = endpoint.value
  const previousFocus = document.activeElement
  await refresh()
  await nextTick()
  if (endpoint.value !== path || (document.activeElement !== document.body && document.activeElement !== previousFocus)) return
  const target = readRetryButton.value ?? errorNotice.value ?? readHeading.value
  target?.focus()
}

async function openAction() {
  if (!canModerate.value || saving.value || readError.value) return
  action.value = listing.value?.status === 'published' ? 'unpublished' : 'rejected'
  reason.value = ''
  receipt.value = ''
  feedbackError.value = ''
  await nextTick()
  cancelButton.value?.focus()
}

async function cancelAction() {
  if (saving.value) return
  action.value = undefined
  feedbackError.value = ''
  await nextTick()
  trigger.value?.focus()
}

async function moderate() {
  const original = listing.value
  const selection = action.value
  if (!original || !selection || !canModerate.value || saving.value || readError.value) return
  const path = endpoint.value
  const requestedStatus = selection === 'unpublished' ? 'draft' : 'rejected'
  const submissionFocus = document.activeElement
  const notes = reason.value.trim()
  saving.value = true
  feedbackError.value = ''
  receipt.value = ''
  try {
    const current = await $api.getJson<Listing>(path)
    if (endpoint.value !== path) return
    if (current.id !== original.id || current.row_version !== original.row_version || current.status !== original.status) {
      listing.value = current
      action.value = undefined
      feedbackError.value = 'สถานะประกาศเปลี่ยนแล้ว กรุณาตรวจสอบข้อมูลล่าสุด'
      return
    }
    const updated = await $api.patchJson<{ status: ModerationAction, row_version: number, reason?: string }, { id: string, status: string }>(
      `${path}/moderation`, { status: selection, row_version: current.row_version, ...(notes ? { reason: notes } : {}) },
    )
    if (endpoint.value !== path) return
    if (updated.id !== original.id || updated.status !== requestedStatus) {
      feedbackError.value = 'ยังยืนยันผลการบันทึกไม่ได้ กรุณาตรวจสอบสถานะ'
      return
    }
    listing.value = { ...current, status: updated.status }
    action.value = undefined
    receipt.value = 'อัปเดตสถานะประกาศแล้ว'
  } catch (cause) {
    if (endpoint.value !== path) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403 || cause.status === 404)) {
      accessError.value = cause.status
      action.value = undefined
    } else {
      feedbackError.value = 'บันทึกสถานะไม่สำเร็จ กรุณาลองอีกครั้ง'
    }
  } finally {
    saving.value = false
    await nextTick()
    if (endpoint.value === path && (document.activeElement === document.body || document.activeElement === submissionFocus)) {
      const focus = successNotice.value ?? confirmButton.value ?? errorNotice.value
      focus?.focus()
    }
  }
}
</script>

<template>
  <AdminWorkspace>
  <section class="classified-detail">
    <p class="breadcrumb"><NuxtLink to="/admin/classifieds">จัดการประกาศไอดีเกม</NuxtLink> / รายละเอียด</p>
    <div class="classified-heading">
      <h1 ref="readHeading" class="page-title" tabindex="-1">{{ !readError && listing ? listing.title : 'รายละเอียดประกาศไอดีเกม' }}</h1>
      <NuxtLink class="button-secondary" to="/admin/classifieds">กลับรายการ</NuxtLink>
    </div>
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดประกาศ…</p>
    <div v-else-if="readError || error" ref="errorNotice" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="readError === 401">
        เข้าสู่ระบบด้วยบัญชีผู้ดูแล
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="readError === 403">บัญชีนี้ไม่มีสิทธิ์ตรวจสอบประกาศ</template>
      <template v-else-if="readError === 404">ไม่พบประกาศนี้</template>
      <template v-else>
        โหลดประกาศไม่สำเร็จ <button ref="readRetryButton" type="button" class="button-secondary" @click="retryRead">ลองอีกครั้ง</button>
      </template>
    </div>
    <section v-else-if="listing" class="classified-card" aria-labelledby="classified-details">
      <h2 id="classified-details">ข้อมูลประกาศ</h2>
      <dl>
        <dt>เกม</dt><dd>{{ listing.fromMarketplaceListingDetailsListingId?.relatedGameId?.relatedProductId?.name ?? '—' }}</dd>
        <dt>รายละเอียดอันดับ</dt><dd>{{ listing.fromMarketplaceListingDetailsListingId?.rank ?? '—' }}</dd>
        <dt>รหัสผู้ลงประกาศ</dt><dd>{{ listing.seller_id }}</dd>
        <template v-if="askingPrice"><dt>ราคาเสนอขาย</dt><dd>{{ askingPrice }}</dd></template>
        <dt>สถานะ</dt><dd>{{ listingStatusLabels[listing.status] ?? listing.status }}</dd>
      </dl>
      <details v-if="listing.description" class="classified-description">
        <summary>ข้อความประกาศ</summary>
        <p>{{ listing.description }}</p>
      </details>
      <p v-if="receipt" ref="successNotice" role="status" tabindex="-1">{{ receipt }}</p>
      <div v-if="feedbackError" ref="errorNotice" class="form-error" role="alert" tabindex="-1">{{ feedbackError }}</div>
      <button v-if="canModerate && !action" ref="trigger" type="button" class="button-secondary" @click="openAction">
        {{ listing.status === 'published' ? 'ซ่อนประกาศ' : 'ปฏิเสธประกาศ' }}
      </button>
      <form v-if="action" :aria-label="actionLabel" :aria-busy="saving" @submit.prevent="moderate" @keydown.esc.prevent="cancelAction">
        <label class="form-field">เหตุผล (ไม่บังคับ)<textarea v-model="reason" rows="3" maxlength="500" :readonly="saving" /></label>
        <div class="classified-actions">
          <button ref="confirmButton" class="form-submit" type="submit" :disabled="saving">
            {{ action === 'unpublished' ? 'ยืนยันการซ่อน' : 'ยืนยันการปฏิเสธ' }}
          </button>
          <button ref="cancelButton" class="button-secondary" type="button" :disabled="saving" @click="cancelAction">ยกเลิก</button>
        </div>
      </form>
    </section>
  </section>
  </AdminWorkspace>
</template>

<style scoped>
.classified-detail { max-width: 980px; margin: auto; }
.classified-heading, .classified-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.classified-heading { justify-content: space-between; }
.classified-heading h1, .classified-card dd { overflow-wrap: anywhere; }
.classified-card { margin-block: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.classified-card h2 { margin-top: 0; }
.classified-card dl { display: grid; grid-template-columns: minmax(100px, 30%) minmax(0, 1fr); gap: 8px 12px; }
.classified-card dt { color: var(--muted); }
.classified-card dd { margin: 0; }
.classified-description { margin-block: 12px; }
.classified-description summary { padding-block: 6px; cursor: pointer; }
.classified-description p { margin: 4px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
