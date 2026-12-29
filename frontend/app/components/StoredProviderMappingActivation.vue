<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const props = defineProps<{
  provider: 'rexzy' | 'ads4u' | 'byshop'
  mappingId: string
  active: boolean
  productVersion: number
}>()
const emit = defineEmits<{ refresh: []; denied: [status: number] }>()
const { $api } = useNuxtApp()
const state = ref<'ready' | 'saving' | 'done' | 'uncertain' | 'denied'>('ready')
const confirm = ref(false)
async function submit() {
  if (!confirm.value || state.value !== 'ready' || !Number.isSafeInteger(props.productVersion) || props.productVersion < 1) return
  state.value = 'saving'
  try {
    const result = await $api.patchJson<object, { id: string; active: boolean; product_version: number }>(
      `v1/admin/providers/${props.provider}/mappings/${encodeURIComponent(props.mappingId)}/activation`,
      { expected_product_version: props.productVersion, expected_active: props.active, active: !props.active },
    )
    if (result.id !== props.mappingId || result.active !== !props.active || result.product_version !== props.productVersion + 1) throw new Error('Invalid receipt')
    state.value = 'done'
  } catch (cause) {
    if (cause instanceof ApiRequestError && [401, 403].includes(cause.status)) {
      state.value = 'denied'
      emit('denied', cause.status)
    } else state.value = 'uncertain'
  }
}
</script>

<template>
  <div class="mapping-activation">
    <template v-if="state === 'ready'">
      <button v-if="!confirm" type="button" @click="confirm = true">{{ active ? 'ปิด Mapping' : 'เปิด Mapping' }}</button>
      <template v-else>
        <p>เปลี่ยนสถานะ Mapping เท่านั้น โดยยังไม่เผยแพร่สินค้า</p>
        <button type="button" @click="submit">ยืนยัน</button>
        <button type="button" @click="confirm = false">ยกเลิก</button>
      </template>
    </template>
    <p v-else-if="state === 'saving'" role="status">กำลังบันทึก</p>
    <template v-else>
      <p :role="state === 'done' ? 'status' : 'alert'">{{ state === 'done' ? 'บันทึกสถานะแล้ว' : 'กรุณาโหลดรายการใหม่เพื่อตรวจสอบสถานะ' }}</p>
      <button type="button" @click="emit('refresh')">โหลดรายการใหม่</button>
    </template>
  </div>
</template>

<style scoped>
.mapping-activation { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
button { min-height:36px; padding:6px 10px; border:1px solid var(--border); border-radius:6px; color:var(--text); background:var(--surface); cursor:pointer; }
</style>
