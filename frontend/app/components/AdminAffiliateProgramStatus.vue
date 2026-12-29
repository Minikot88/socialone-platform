<script lang="ts">
import { ApiRequestError } from '@socialone/api-client'
type ProgramStatus = 'inactive' | 'active' | 'suspended'
type Attempt = { version: string; target: ProgramStatus; receiptVersion?: string }
const attemptsByApp = new WeakMap<object, Map<string, Attempt>>()
function attemptsFor(app: object) {
  let attempts = attemptsByApp.get(app)
  if (!attempts) { attempts = new Map(); attemptsByApp.set(app, attempts) }
  return attempts
}
</script>
<script setup lang="ts">
type Program = { id: string; name: string; status: ProgramStatus; version: string }
const props = defineProps<{ program: Program }>()
const emit = defineEmits<{ close: []; changed: []; denied: []; conflict: []; unconfirmed: [] }>()
const app = useNuxtApp()
const { $api } = app
const attempts = attemptsFor(app)
let attempt = attempts.get(props.program.id)
const labels: Record<ProgramStatus, string> = { inactive: 'ไม่ใช้งาน', active: 'ใช้งาน', suspended: 'ระงับ' }
const validStatus = (value: unknown): value is ProgramStatus => value === 'inactive' || value === 'active' || value === 'suspended'
const validVersion = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(value)
const selected = ref<ProgramStatus | ''>('')
const step = ref<'edit' | 'confirm' | 'check'>(attempt ? 'check' : 'edit')
const busy = ref(false)
const message = ref('')
const picker = ref<HTMLSelectElement>()
const confirmButton = ref<HTMLButtonElement>()
const checkButton = ref<HTMLButtonElement>()
let mounted = true
onMounted(() => {
  if (attempt) { checkButton.value?.focus(); void check() }
  else picker.value?.focus()
})
onBeforeUnmount(() => { mounted = false })
async function readProgram() {
  const programs = await $api.getJson<Program[]>('v1/digital/admin/affiliate-programs', { cache: 'no-store' })
  const current = Array.isArray(programs) ? programs.find(p => p.id === props.program.id) : undefined
  if (!current || !validStatus(current.status) || !validVersion(current.version)) throw new Error('Unexpected program')
  return current
}
function denied(cause: unknown) {
  return cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)
}
function forget() {
  if (attempts.get(props.program.id) === attempt) attempts.delete(props.program.id)
  attempt = undefined
}
async function focusCheck() {
  busy.value = false
  await nextTick()
  checkButton.value?.focus()
}
async function review() {
  if (busy.value || !validStatus(selected.value) || selected.value === props.program.status) return
  message.value = ''
  step.value = 'confirm'
  await nextTick()
  confirmButton.value?.focus()
}
async function back() {
  if (busy.value || step.value !== 'confirm') return
  step.value = 'edit'
  await nextTick()
  picker.value?.focus()
}
async function check() {
  if (busy.value || !attempt) return
  busy.value = true
  message.value = ''
  step.value = 'check'
  try {
    const current = await readProgram()
    if (!mounted || !attempt) return
    // Versions are fixed-width UTC strings with six fractional digits.
    if (current.version <= attempt.version || (attempt.receiptVersion && current.version < attempt.receiptVersion)) {
      message.value = 'ยังยืนยันผลไม่ได้ กรุณาอ่านสถานะล่าสุดอีกครั้ง'
      await focusCheck()
      return
    }
    const matches = current.status === attempt.target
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
  if (busy.value || step.value !== 'confirm' || attempts.has(props.program.id) ||
      !validStatus(selected.value) || selected.value === props.program.status || !validVersion(props.program.version)) return
  const target = selected.value
  busy.value = true
  message.value = ''
  try {
    const current = await readProgram()
    if (!mounted) return
    if (current.status !== props.program.status || current.version !== props.program.version) { emit('conflict'); return }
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
  attempt = { version: props.program.version, target }
  attempts.set(props.program.id, attempt)
  busy.value = true
  step.value = 'check'
  try {
    const result = await $api.patchJson<
      { status: ProgramStatus; expected_status: ProgramStatus; expected_version: string },
      { id: string; status: string; version: string }
    >('v1/digital/admin/affiliate-programs/' + encodeURIComponent(props.program.id), {
      status: target, expected_status: props.program.status, expected_version: props.program.version,
    })
    if (result?.id !== props.program.id || result.status !== target || !validVersion(result.version) ||
        result.version <= props.program.version) throw new Error('Unexpected response')
    if (attempt) attempt.receiptVersion = result.version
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
  <section class="state-panel" aria-labelledby="affiliate-status-heading" :aria-busy="busy">
    <h2 id="affiliate-status-heading">เปลี่ยนสถานะ {{ program.name }}</h2>
    <p>สถานะปัจจุบัน {{ labels[program.status] }}</p>
    <form v-if="step === 'edit'" @submit.prevent="review">
      <label for="affiliate-status">สถานะใหม่</label>
      <select id="affiliate-status" ref="picker" v-model="selected" required>
        <option value="" disabled>เลือกสถานะ</option>
        <option v-for="(label, value) in labels" :key="value" :value="value" :disabled="value === program.status">{{ label }}</option>
      </select>
      <button class="button-secondary" type="submit" :disabled="!selected || selected === program.status">ตรวจสอบการเปลี่ยนแปลง</button>
      <button class="button-secondary" type="button" @click="emit('close')">ยกเลิก</button>
    </form>
    <div v-else-if="step === 'confirm'">
      <p>ยืนยันเปลี่ยนเป็น {{ selected ? labels[selected] : '' }}</p>
      <button ref="confirmButton" class="button-secondary" type="button" :disabled="busy" @click="save">ยืนยันการเปลี่ยนสถานะ</button>
      <button class="button-secondary" type="button" :disabled="busy" @click="back">กลับ</button>
    </div>
    <button v-else ref="checkButton" class="button-secondary" type="button" :disabled="busy" @click="check">ตรวจสอบสถานะล่าสุด</button>
    <p v-if="message" role="alert">{{ message }}</p>
  </section>
</template>
