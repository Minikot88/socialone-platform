<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Provider = 'rexzy' | 'ads4u' | 'byshop'
type Run = {
  id: string; sync_type: string; status: string; complete_snapshot: boolean
  items_seen: number; error_code: string | null; finished_at: string | null; started_at: string
}
type Schedule = {
  revision: string | null; enabled: boolean; interval_seconds: number; state: 'idle' | 'queued' | 'running' | 'interrupted'
  next_scheduled_sync: string | null; lease_expires_at: string | null
  last_result: { status: string; requests: number | null; changed_records: number | null; failed_records: number | null; error_code: string | null } | null
}
type Controls = {
  provider: Provider; control_enabled: boolean; schedule: Schedule | null
  policy: { data_type: 'catalog'; data_types: string[] } | null
  last_successful_sync: { finished_at: string | null; items_seen: number } | null
}

const props = defineProps<{ provider: Provider }>()
const emit = defineEmits<{ denied: [status: 401 | 403] }>()
const { $api } = useNuxtApp()
const runs = ref<Run[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'error' | 'denied'>('idle')
const historyExpanded = ref(false)
const controls = ref<Controls>()
const controlState = ref<'idle' | 'loading' | 'ready' | 'error' | 'denied'>('idle')
const expanded = ref(false)
const busy = ref(false)
const statusMessage = ref('')
const enabled = ref(false)
const minutes = ref(720)
let request = 0
let controller: AbortController | undefined
let controlRequest = 0
let controlController: AbortController | undefined
let active = true
const controlPath = computed(() => `v1/admin/providers/${props.provider}/catalog-sync`)
const disabled = computed(() => busy.value || controlState.value !== 'ready' || controls.value?.schedule?.state === 'running')

async function loadControls() {
  const current = ++controlRequest
  controlController?.abort()
  controlController = new AbortController()
  controls.value = undefined
  controlState.value = 'loading'
  try {
    const receipt = await $api.getJson<Controls>(controlPath.value, { cache: 'no-store', signal: controlController.signal })
    if (current !== controlRequest) return
    if (receipt.provider !== props.provider) throw new Error('Unexpected schedule')
    controls.value = receipt
    enabled.value = receipt.schedule?.enabled ?? false
    minutes.value = (receipt.schedule?.interval_seconds ?? 43_200) / 60
    controlState.value = 'ready'
  } catch (cause) {
    if (current !== controlRequest) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      controlState.value = 'denied'
      emit('denied', cause.status)
    } else controlState.value = 'error'
  }
}

function toggleControls(event: Event) {
  expanded.value = (event.target as HTMLDetailsElement).open
  if (expanded.value && controlState.value === 'idle') void loadControls()
}

async function submitControl(action: 'request' | 'configure') {
  const current = controls.value
  if (!current?.control_enabled || !current.schedule || disabled.value) return
  if (action === 'configure' && (!Number.isInteger(minutes.value) || minutes.value < 60 || minutes.value > 10_080)) return
  const revision = current.schedule.revision
  const selectedProvider = props.provider
  const path = controlPath.value
  busy.value = true
  statusMessage.value = ''
  try {
    if (action === 'configure') {
      const body = { expected_revision: revision, enabled: enabled.value, interval_seconds: minutes.value * 60 }
      await $api.patchJson<typeof body, Schedule>(path, body)
    } else {
      const body = { expected_revision: revision, data_type: 'catalog' as const }
      await $api.postJson<typeof body, Schedule>(path, body)
    }
    if (props.provider === selectedProvider) statusMessage.value = action === 'request' ? 'ส่งคำขอซิงก์แล้ว' : 'บันทึกการตั้งค่าแล้ว'
  } catch (cause) {
    if (active && props.provider === selectedProvider) {
      if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
        controlState.value = 'denied'
        emit('denied', cause.status)
      } else statusMessage.value = 'ยืนยันผลไม่ได้ ตรวจสถานะล่าสุดก่อนส่งคำขออีกครั้ง'
    }
  } finally {
    if (active && props.provider === selectedProvider && controlState.value !== 'denied') await loadControls()
    busy.value = false
  }
}

async function load() {
  const current = ++request
  controller?.abort()
  controller = new AbortController()
  runs.value = []
  state.value = 'loading'
  try {
    const result = await $api.getJson<{ data: Run[] }>(`v1/admin/providers/${props.provider}/sync-runs?page=1&pageSize=10`,
      { cache: 'no-store', signal: controller.signal })
    if (current !== request) return
    if (!Array.isArray(result.data)) throw new Error('Invalid sync history')
    runs.value = result.data
    state.value = 'ready'
  } catch (cause) {
    if (current !== request) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      state.value = 'denied'
      emit('denied', cause.status)
    } else state.value = 'error'
  }
}

function toggleHistory(event: Event) {
  historyExpanded.value = (event.target as HTMLDetailsElement).open
  if (historyExpanded.value && state.value === 'idle') void load()
}

watch(() => props.provider, () => {
  if (historyExpanded.value) void load()
  else { request++; controller?.abort(); runs.value = []; state.value = 'idle' }
  statusMessage.value = ''
  if (expanded.value) void loadControls()
  else { controlRequest++; controlController?.abort(); controls.value = undefined; controlState.value = 'idle' }
})
onBeforeUnmount(() => { active = false; request++; controller?.abort(); controlRequest++; controlController?.abort() })
</script>

<template>
  <section class="sync-status">
    <h2>Catalog Sync</h2>
    <details @toggle="toggleHistory">
      <summary>ประวัติการซิงก์</summary>
      <p v-if="state === 'loading'" role="status">กำลังโหลดประวัติ</p>
      <p v-else-if="state === 'denied'" role="alert">ไม่มีสิทธิ์ดูประวัติ</p>
      <p v-else-if="state === 'error'" role="alert">โหลดประวัติไม่สำเร็จ</p>
      <template v-else-if="state === 'ready'">
        <p v-if="!runs.length">ยังไม่มีประวัติ</p>
        <ul v-else>
          <li v-for="run in runs" :key="run.id">
            {{ run.sync_type }} · {{ run.status }} · {{ run.items_seen }} รายการ · {{ run.finished_at ?? run.started_at }}
            <span v-if="!run.complete_snapshot"> · snapshot ไม่สมบูรณ์</span>
            <span v-if="run.error_code"> · {{ run.error_code }}</span>
          </li>
        </ul>
      </template>
      <button v-if="state !== 'denied'" type="button" :disabled="state === 'loading'" @click="load">โหลดประวัติใหม่</button>
    </details>
    <details v-if="state !== 'denied'" @toggle="toggleControls">
      <summary>จัดการ Catalog Sync</summary>
      <p v-if="controlState === 'loading'" role="status">กำลังตรวจสถานะ</p>
      <p v-else-if="controlState === 'denied'" role="alert">ไม่มีสิทธิ์ตรวจสถานะ</p>
      <p v-else-if="controlState === 'error'" role="alert">โหลดสถานะไม่สำเร็จ</p>
      <template v-else-if="controls">
        <p v-if="!controls.control_enabled">การสั่งซิงก์ยังไม่เปิดใช้งาน</p>
        <template v-if="controls.schedule">
          <p>สถานะ {{ controls.schedule.state }} · รอบถัดไป {{ controls.schedule.next_scheduled_sync ?? '—' }}</p>
          <p v-if="controls.schedule.lease_expires_at">สิทธิ์ประมวลผลหมดอายุ {{ controls.schedule.lease_expires_at }}</p>
          <p>ซิงก์สำเร็จล่าสุด {{ controls.last_successful_sync?.finished_at ?? '—' }}</p>
          <p v-if="controls.policy">ข้อมูลในรอบเดียว {{ controls.policy.data_types.join(' · ') }}</p>
          <p v-if="controls.schedule.last_result">
            {{ controls.schedule.last_result.status }} · คำขอ {{ controls.schedule.last_result.requests ?? '—' }}
            · รายการที่เปลี่ยน {{ controls.schedule.last_result.changed_records ?? '—' }}
            · รายการผิดพลาด {{ controls.schedule.last_result.failed_records ?? '—' }}
            {{ controls.schedule.last_result.error_code ?? '' }}
          </p>
          <form v-if="controls.control_enabled" @submit.prevent="submitControl('configure')">
            <label><input v-model="enabled" type="checkbox" :disabled="disabled"> เปิดตามรอบ</label>
            <label>ช่วงเวลาเป็นนาที <input v-model.number="minutes" type="number" min="60" max="10080" step="1" required :disabled="disabled"></label>
            <button type="submit" :disabled="disabled">บันทึกรอบเวลา</button>
            <button type="button" :disabled="disabled || controls.schedule.state === 'queued'" @click="submitControl('request')">ขอซิงก์ Catalog</button>
          </form>
        </template>
      </template>
      <p v-if="statusMessage" role="status">{{ statusMessage }}</p>
      <button v-if="controlState !== 'denied'" type="button" :disabled="busy || controlState === 'loading'" @click="loadControls">โหลดสถานะล่าสุด</button>
    </details>
    <details>
      <summary>รอบซิงก์ที่เสนอ · ยังไม่เปิดใช้งาน</summary>
      <ul>
        <li>Catalog / หมวดหมู่: 24 ชั่วโมง</li>
        <li>แพ็กเกจ / บริการ: 12 ชั่วโมง</li>
        <li>ต้นทุน: 6 ชั่วโมง</li>
        <li>Availability: 30–60 นาที เฉพาะที่จำเป็น</li>
        <li>ยอดคงเหลือ Provider: 60 นาที</li>
        <li>ภาพและข้อกำหนดข้อมูล: เมื่อข้อมูลต้นทางเปลี่ยน</li>
      </ul>
      <p>รวมการอ่านที่ใช้ข้อมูลร่วมกันเพื่อลดคำขอภายนอก</p>
    </details>
  </section>
</template>

<style scoped>
.sync-status { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); padding: 16px; }
h2 { margin-top: 0; }
button { min-height: 36px; border: 1px solid var(--border); border-radius: 7px; padding: 6px 12px; color: var(--text); background: var(--surface); }
summary, button:not(:disabled) { cursor: pointer; }
details { margin-top: 12px; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 10px; }
li { overflow-wrap: anywhere; }
</style>
