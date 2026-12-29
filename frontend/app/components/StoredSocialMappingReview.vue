<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Match = 'exact' | 'compatible' | 'unknown' | 'mismatch'
type Decision = 'verified' | 'rejected'
const props = defineProps<{ mappingId: string; provider: 'rexzy' | 'ads4u' | 'byshop'; productVersion: number }>()
const emit = defineEmits<{ refresh: []; denied: [status: number] }>()
const { $api } = useNuxtApp()
const open = ref(false)
const decision = ref<Decision | ''>('')
const region = ref<Match | ''>('')
const input = ref<Match | ''>('')
const state = ref<'ready' | 'saving' | 'done' | 'denied' | 'uncertain'>('ready')
const matches: Match[] = ['exact', 'compatible', 'unknown', 'mismatch']
const valid = computed(() => Number.isSafeInteger(props.productVersion) && props.productVersion >= 1 && !!decision.value && !!region.value && !!input.value &&
  (decision.value === 'rejected' || (['exact', 'compatible'].includes(region.value) && ['exact', 'compatible'].includes(input.value))))

async function submit() {
  if (state.value !== 'ready' || !valid.value) return
  const requested = decision.value
  state.value = 'saving'
  try {
    const requestedRegion = region.value
    const requestedInput = input.value
    const result = await $api.patchJson<object, { id: string; verification_state: Decision; region_match: Match; input_match: Match; active: boolean; product_version?: number }>(
      `v1/admin/providers/${props.provider}/mappings/${encodeURIComponent(props.mappingId)}/review`,
      { expected_product_version: props.productVersion, expected_verification_state: 'pending', verification_state: requested, region_match: requestedRegion, input_match: requestedInput },
    )
    if (result.id !== props.mappingId || result.verification_state !== requested || result.region_match !== requestedRegion ||
      result.input_match !== requestedInput || result.active !== false ||
      result.product_version !== props.productVersion + 1) throw new Error('Invalid receipt')
    state.value = 'done'
  } catch (cause) {
    state.value = cause instanceof ApiRequestError && [401, 403].includes(cause.status) ? 'denied' : 'uncertain'
    if (cause instanceof ApiRequestError && [401, 403].includes(cause.status)) emit('denied', cause.status)
  }
}
</script>

<template>
  <div class="mapping-review">
    <button v-if="!open" type="button" @click="open = true">ตรวจสอบ Mapping</button>
    <p v-else-if="state === 'saving'" role="status">กำลังบันทึกผลตรวจสอบ</p>
    <div v-else-if="state !== 'ready'" :role="state === 'done' ? 'status' : 'alert'">
      <p>{{ state === 'done' ? 'บันทึกผลแล้ว โดยยังไม่เปิดใช้งาน' : state === 'denied' ? 'ไม่มีสิทธิ์ดำเนินการ' : 'ยังยืนยันผลไม่ได้ กรุณาโหลดรายการใหม่' }}</p>
      <button type="button" @click="emit('refresh')">โหลดรายการใหม่</button>
    </div>
    <form v-else @submit.prevent="submit">
      <p>บันทึกผลตามหลักฐานที่ตรวจสอบแล้ว การตรวจสอบนี้ไม่เปิดใช้งาน Mapping</p>
      <label>ผลตรวจสอบ <select v-model="decision" required>
        <option value="" disabled>เลือกผล</option><option value="verified">ยืนยัน</option><option value="rejected">ปฏิเสธ</option>
      </select></label>
      <label>ภูมิภาค <select v-model="region" required>
        <option value="" disabled>เลือกผล</option><option v-for="value in matches" :key="value" :value="value">{{ value }}</option>
      </select></label>
      <label>ข้อมูลนำเข้า <select v-model="input" required>
        <option value="" disabled>เลือกผล</option><option v-for="value in matches" :key="value" :value="value">{{ value }}</option>
      </select></label>
      <button type="submit" :disabled="!valid">บันทึกผลตรวจสอบ</button>
    </form>
  </div>
</template>

<style scoped>
.mapping-review, form, label { display: grid; gap: 6px; }
form { max-width: 520px; }
select, button { min-height: 36px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); }
button:not(:disabled) { cursor: pointer; }
button:disabled { opacity: .5; }
</style>
