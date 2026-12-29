<script lang="ts">
import { ApiRequestError } from '@socialone/api-client'
type Status = 'active' | 'inactive'
type Attempt = { productId: string; version: number; target: Status }
const attemptsByApp = new WeakMap<object, Map<string, Attempt>>()
function attemptsFor(app: object) {
  let attempts = attemptsByApp.get(app)
  if (!attempts) { attempts = new Map(); attemptsByApp.set(app, attempts) }
  return attempts
}
</script>
<script setup lang="ts">
type Variant = { id: string; product_id: string; product_version: number; name: string; status: Status }
type Product = { id: string; product_type: string; row_version: number; fromCatalogProductVariantsProductId: Array<{ id: string; status: string }> }
const props = defineProps<{ variant: Variant }>()
const emit = defineEmits<{ close: []; changed: []; denied: []; conflict: []; unconfirmed: [] }>()
const app = useNuxtApp()
const { $api } = app
const attempts = attemptsFor(app)
let attempt = attempts.get(props.variant.id)
const target = ref<Status>(attempt?.target ?? (props.variant.status === 'active' ? 'inactive' : 'active'))
const step = ref<'confirm' | 'check'>(attempt ? 'check' : 'confirm')
const busy = ref(false)
const message = ref('')
const checkButton = ref<HTMLButtonElement>()
const confirmButton = ref<HTMLButtonElement>()
const labels: Record<Status, string> = { active: 'เปิดใช้งาน', inactive: 'ปิดใช้งาน' }
let mounted = true
onMounted(() => {
  if (attempt) { checkButton.value?.focus(); void check() }
  else confirmButton.value?.focus()
})
onBeforeUnmount(() => { mounted = false })
async function readStatus() {
  const product = await $api.getJson<Product>('v1/catalog/admin/products/' + encodeURIComponent(props.variant.product_id), { cache: 'no-store' })
  if (product.id !== props.variant.product_id || product.product_type !== 'game' || !Number.isSafeInteger(product.row_version)) throw new Error('Unexpected product')
  const variant = product.fromCatalogProductVariantsProductId?.find(item => item.id === props.variant.id)
  if (!variant) throw new Error('Missing variant')
  return { status: variant.status, version: product.row_version }
}
function denied(cause: unknown) {
  return cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)
}
function forget() {
  if (attempts.get(props.variant.id) === attempt) attempts.delete(props.variant.id)
  attempt = undefined
}
async function focusCheck() {
  busy.value = false
  await nextTick()
  checkButton.value?.focus()
}
async function check() {
  if (busy.value || !attempt) return
  busy.value = true
  message.value = ''
  step.value = 'check'
  try {
    const latest = await readStatus()
    if (!mounted || !attempt) return
    if (latest.version <= attempt.version) {
      message.value = 'ยังยืนยันผลไม่ได้ กรุณาอ่านสถานะล่าสุดอีกครั้ง'
      await focusCheck()
      return
    }
    const matches = latest.status === attempt.target
    forget()
    if (matches) emit('changed')
    else emit('unconfirmed')
  } catch (cause) {
    if (!mounted) return
    if (denied(cause)) { emit('denied'); return }
    message.value = 'ยังยืนยันผลไม่ได้ กรุณาอ่านสถานะล่าสุดอีกครั้ง'
    await focusCheck()
  } finally { busy.value = false }
}
async function save() {
  if (busy.value || step.value !== 'confirm' || attempts.has(props.variant.id)) return
  busy.value = true
  message.value = ''
  try {
    const latest = await readStatus()
    if (!mounted) return
    if (latest.status !== props.variant.status || latest.version !== props.variant.product_version) { emit('conflict'); return }
  } catch (cause) {
    if (!mounted) return
    if (denied(cause)) { emit('denied'); return }
    message.value = 'อ่านสถานะล่าสุดไม่สำเร็จ ยังไม่ได้ส่งคำขอ'
    busy.value = false
    await nextTick()
    confirmButton.value?.focus()
    return
  } finally { busy.value = false }
  if (!mounted) return
  attempt = { productId: props.variant.product_id, version: props.variant.product_version, target: target.value }
  attempts.set(props.variant.id, attempt)
  busy.value = true
  step.value = 'check'
  try {
    const result = await $api.patchJson<
      { status: Status; expected_status: Status; expected_product_version: number },
      { id: string; status: string; product_version: number }
    >('v1/catalog/variants/' + encodeURIComponent(props.variant.id), {
      status: target.value, expected_status: props.variant.status, expected_product_version: props.variant.product_version,
    })
    if (result?.id !== props.variant.id || result.status !== target.value || result.product_version !== props.variant.product_version + 1) throw new Error('Unexpected response')
  } catch (cause) {
    if (denied(cause)) { forget(); if (mounted) emit('denied'); busy.value = false; return }
    if (cause instanceof ApiRequestError && cause.status === 409) { forget(); if (mounted) emit('conflict'); busy.value = false; return }
    if (!mounted) return
  }
  busy.value = false
  if (mounted) await check()
}
</script>
<template>
  <section class="state-panel" aria-labelledby="package-status-heading" :aria-busy="busy">
    <h2 id="package-status-heading">เปลี่ยนสถานะแพ็กเกจ {{ variant.name }}</h2>
    <p v-if="step === 'confirm'">จาก {{ labels[variant.status] }} เป็น {{ labels[target] }}</p>
    <template v-if="step === 'confirm'">
      <button ref="confirmButton" type="button" class="button-secondary" :disabled="busy" @click="save">ยืนยันการเปลี่ยนสถานะ</button>
      <button type="button" class="button-secondary" :disabled="busy" @click="emit('close')">ยกเลิก</button>
    </template>
    <button v-else ref="checkButton" type="button" class="button-secondary" :disabled="busy" @click="check">ตรวจสอบสถานะล่าสุด</button>
    <p v-if="message" role="alert">{{ message }}</p>
  </section>
</template>
