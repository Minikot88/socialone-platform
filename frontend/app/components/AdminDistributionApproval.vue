<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Approval = { status: 'approved' | 'revoked'; expires_at: string | null; reviewed_at: string; scope_fingerprint: string; evidence_ref: string }
type State = { enabled: false } | { enabled: true; market_id: string; product_version: number; scope_fingerprint: string; scope_complete: boolean; approval: Approval | null }
const props = defineProps<{ productId: string; version: number }>()
const emit = defineEmits<{ updated: [] }>()
const { $api } = useNuxtApp()
const state = ref<State>()
const loading = ref(false)
const busy = ref(false)
const uncertain = ref(false)
const notice = ref('')
const evidence = ref('')
const expiry = ref('')
const attested = ref(false)
const mounted = ref(false)
let generation = 0
const path = (id: string) => `v1/catalog/admin/products/${encodeURIComponent(id)}/distribution-approval`
onMounted(() => { mounted.value = true })
watch([mounted, () => props.productId, () => props.version], async ([ready, id], _, cleanup) => {
  const token = ++generation
  state.value = undefined
  evidence.value = ''; expiry.value = ''; attested.value = false
  notice.value = ''; uncertain.value = false; busy.value = false
  if (!ready) return
  const controller = new AbortController()
  cleanup(() => controller.abort())
  loading.value = true
  try {
    const result = await $api.getJson<State>(path(id), { cache: 'no-store', signal: controller.signal })
    if (token === generation && result && typeof result.enabled === 'boolean') state.value = result
  } catch (cause) {
    if (token === generation && !(cause instanceof ApiRequestError && [401, 403].includes(cause.status))) {
      notice.value = 'ไม่สามารถตรวจสอบสิทธิ์จำหน่ายได้'
    }
  } finally {
    if (token === generation) loading.value = false
  }
}, { immediate: true })

async function submit(status: 'approved' | 'revoked') {
  const current = state.value
  if (!current?.enabled || (status === 'approved' && !current.scope_complete) || current.product_version !== props.version || !attested.value || evidence.value.trim().length < 3 || busy.value || uncertain.value) return
  const token = generation
  const id = props.productId
  let expires: string | null = null
  if (expiry.value) {
    const date = new Date(expiry.value)
    if (!Number.isFinite(date.getTime()) || date <= new Date()) { notice.value = 'วันหมดอายุต้องอยู่ในอนาคต'; return }
    expires = date.toISOString()
  }
  busy.value = true
  notice.value = ''
  try {
    const result = await $api.postJson<object, { product_id: string; status: string }>(path(id), {
      status, evidence_ref: evidence.value.trim(), expected_scope_fingerprint: current.scope_fingerprint, expected_product_version: current.product_version, expires_at: expires,
    })
    if (token !== generation) return
    if (result.product_id !== id || result.status !== status) { uncertain.value = true; notice.value = 'ยังยืนยันผลไม่ได้ กรุณาตรวจสอบรายการก่อนดำเนินการอีกครั้ง'; return }
    notice.value = 'บันทึกผลการตรวจสอบแล้ว'
    emit('updated')
  } catch (cause) {
    if (token !== generation) return
    if (cause instanceof ApiRequestError && [401, 403].includes(cause.status)) {
      state.value = undefined; evidence.value = ''; attested.value = false
    } else if (cause instanceof ApiRequestError && cause.status === 409) {
      state.value = undefined; notice.value = 'ขอบเขตสินค้าเปลี่ยนแล้ว กรุณาโหลดสินค้าใหม่'
    } else {
      uncertain.value = true; notice.value = 'ยังยืนยันผลไม่ได้ กรุณาโหลดสินค้าใหม่เพื่อตรวจสอบก่อนดำเนินการ'
    }
  } finally {
    if (token === generation) busy.value = false
  }
}
</script>

<template>
  <section v-if="state?.enabled || notice" class="detail-card" aria-labelledby="distribution-title">
    <h2 id="distribution-title">สิทธิ์จำหน่ายสินค้า</h2>
    <p v-if="notice" role="status">{{ notice }}</p>
    <template v-if="state?.enabled">
      <p>ตลาด {{ state.market_id }}</p>
      <p>สถานะ {{ state.approval?.status ?? 'ยังไม่อนุมัติ' }}</p>
      <p v-if="!state.scope_complete">กรุณาจัดทำรายละเอียดสินค้าและตัวเลือกให้ครบก่อนอนุมัติ</p>
      <p class="scope">ขอบเขต {{ state.scope_fingerprint }}</p>
      <label>เลขอ้างอิงหลักฐาน <input v-model="evidence" maxlength="200" :disabled="busy || uncertain"></label>
      <label>วันหมดอายุ (ถ้ามี) <input v-model="expiry" type="datetime-local" :disabled="busy || uncertain"></label>
      <label><input v-model="attested" type="checkbox" :disabled="busy || uncertain"> ฉันตรวจสอบหลักฐานและขอบเขตสินค้าแล้ว</label>
      <div class="actions">
        <button type="button" :disabled="!state.scope_complete || busy || uncertain || !attested || evidence.trim().length < 3" @click="submit('approved')">อนุมัติ</button>
        <button type="button" :disabled="busy || uncertain || !attested || evidence.trim().length < 3" @click="submit('revoked')">เพิกถอน</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
section { display: grid; gap: 10px }
label { display: grid; gap: 5px }
input:not([type="checkbox"]) { min-width: 0; max-width: 100%; padding: 8px; border: 1px solid var(--border-color, #888); border-radius: 6px }
label:has(input[type="checkbox"]) { display: flex; align-items: center }
.scope { overflow-wrap: anywhere; font-size: 12px }
.actions { display: flex; gap: 8px; flex-wrap: wrap }
button { padding: 8px 14px; border: 1px solid currentColor; border-radius: 6px }
button:disabled { opacity: .55; cursor: not-allowed }
</style>
