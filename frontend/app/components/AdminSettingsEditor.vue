<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type EditableSetting = {
  key: string
  updated_at: string
} & ({ value_type: 'string'; value: string } |
  { value_type: 'integer'; value: number } |
  { value_type: 'boolean'; value: boolean })

const props = defineProps<{
  rows: Record<string, unknown>[]
  available: boolean
  denied: boolean
  reload: () => Promise<boolean>
}>()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const copy = computed(() => locale.value === 'en' ? {
  title: 'Edit system settings', setting: 'Setting', choose: 'Select a setting', edit: 'Edit',
  value: 'Value', enabled: 'On', disabled: 'Off', save: 'Save', cancel: 'Cancel', reload: 'Reload settings',
  stale: 'The setting changed. Reload before editing again.',
  uncertain: 'The save result could not be verified. Reload to see the current setting.',
  rejected: 'The value was rejected. Check the entry and try again.',
  denied: 'You no longer have access to edit settings.',
  invalid: 'Enter a whole number within the supported range.',
  saved: 'Setting saved.',
} : {
  title: 'แก้ไขการตั้งค่าระบบ', setting: 'การตั้งค่า', choose: 'เลือกการตั้งค่า', edit: 'แก้ไข',
  value: 'ค่า', enabled: 'เปิด', disabled: 'ปิด', save: 'บันทึก', cancel: 'ยกเลิก', reload: 'โหลดการตั้งค่าใหม่',
  stale: 'การตั้งค่าเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่ก่อนแก้ไข',
  uncertain: 'ยืนยันผลการบันทึกไม่ได้ กรุณาโหลดข้อมูลใหม่เพื่อตรวจค่าปัจจุบัน',
  rejected: 'ระบบไม่รับค่านี้ กรุณาตรวจค่าที่กรอกแล้วลองอีกครั้ง',
  denied: 'คุณไม่มีสิทธิ์แก้ไขการตั้งค่าแล้ว',
  invalid: 'กรอกจำนวนเต็มที่อยู่ในช่วงที่ระบบรองรับ',
  saved: 'บันทึกการตั้งค่าแล้ว',
})

function editable(row: Record<string, unknown>): row is EditableSetting {
  return typeof row.key === 'string' && typeof row.updated_at === 'string' && Number.isFinite(Date.parse(row.updated_at)) &&
    ((row.value_type === 'string' && typeof row.value === 'string') ||
      (row.value_type === 'integer' && typeof row.value === 'number' && Number.isSafeInteger(row.value)) ||
      (row.value_type === 'boolean' && typeof row.value === 'boolean'))
}

const canUpdate = ref(false)
const editableKeys = ref(new Set<string>())
const settings = computed(() => props.rows.filter(editable).filter(row => editableKeys.value.has(row.key)))
const key = ref('')
const draft = ref<EditableSetting | null>(null)
const value = ref('')
const busy = ref(false)
const error = ref<'stale' | 'uncertain' | 'rejected' | 'denied' | 'invalid' | null>(null)
const saved = ref(false)
const chooser = ref<HTMLSelectElement | null>(null)
const control = ref<HTMLElement | null>(null)
const message = ref<HTMLElement | null>(null)
const confirmation = ref<HTMLElement | null>(null)
const focusChooserAfterReload = ref(false)
const needsReload = computed(() => error.value === 'stale' || error.value === 'uncertain')

watch(() => props.available, async (available, _, onCleanup) => {
  canUpdate.value = false
  editableKeys.value = new Set()
  if (!available) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  const result = await $api.getJson<{ canUpdate: boolean; editableKeys: string[] }>('v1/system/settings/write-access', { signal: controller.signal }).catch(() => null)
  if (!controller.signal.aborted && result?.canUpdate === true && Array.isArray(result.editableKeys)) {
    editableKeys.value = new Set(result.editableKeys.filter(key => typeof key === 'string'))
    canUpdate.value = true
  }
}, { immediate: true })

watch(canUpdate, async (allowed) => {
  if (!allowed || !focusChooserAfterReload.value) return
  focusChooserAfterReload.value = false
  await nextTick()
  chooser.value?.focus()
})

watch(() => props.denied, (denied) => {
  if (!denied) return
  draft.value = null
  value.value = ''
  key.value = ''
  error.value = null
  saved.value = false
  focusChooserAfterReload.value = false
})
onBeforeUnmount(() => { draft.value = null })

async function open() {
  const row = settings.value.find(setting => setting.key === key.value)
  if (!row || busy.value || !canUpdate.value || !props.available) return
  draft.value = { ...row }
  value.value = String(row.value)
  error.value = null
  saved.value = false
  await nextTick()
  control.value?.focus()
}

async function cancel() {
  draft.value = null
  error.value = null
  await nextTick()
  chooser.value?.focus()
}

function parsedValue(setting: EditableSetting) {
  if (setting.value_type === 'boolean') return value.value === 'true'
  if (setting.value_type === 'string') return value.value
  const number = Number(value.value)
  return /^-?\d+$/u.test(value.value) && Number.isSafeInteger(number) ? number : undefined
}

async function save() {
  const current = draft.value
  if (!current || busy.value || needsReload.value || !canUpdate.value || !editableKeys.value.has(current.key) || !props.available) return
  const nextValue = parsedValue(current)
  if (nextValue === undefined) {
    error.value = 'invalid'
    await nextTick()
    control.value?.focus()
    return
  }
  busy.value = true
  error.value = null
  try {
    await $api.patchJson(`v1/system/settings/${encodeURIComponent(current.key)}`, {
      value: nextValue,
      valueType: current.value_type === 'integer' ? 'number' : current.value_type,
      expectedUpdatedAt: current.updated_at,
    })
    if (draft.value !== current || props.denied) return
    draft.value = null
    saved.value = true
    await props.reload()
    await nextTick()
    confirmation.value?.focus()
  } catch (cause) {
    if (draft.value !== current || props.denied) return
    const status = cause instanceof ApiRequestError ? cause.status : 0
    if (status === 401 || status === 403) {
      canUpdate.value = false
      editableKeys.value = new Set()
      draft.value = null
      value.value = ''
      key.value = ''
      error.value = 'denied'
      if (status === 401) await props.reload()
    } else {
      error.value = status === 409 ? 'stale' : status === 400 ? 'rejected' : 'uncertain'
    }
    await nextTick()
    message.value?.focus()
  } finally {
    busy.value = false
  }
}

async function retryListRead() {
  if (busy.value) return
  busy.value = true
  focusChooserAfterReload.value = true
  try {
    if (await props.reload()) {
      await cancel()
    } else {
      focusChooserAfterReload.value = false
      await nextTick()
      message.value?.focus()
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section v-if="canUpdate || error === 'denied' || saved" class="settings-editor" aria-labelledby="settings-editor-title">
    <h2 id="settings-editor-title">{{ copy.title }}</h2>
    <p v-if="saved" ref="confirmation" role="status" tabindex="-1">{{ copy.saved }}</p>
    <p v-if="error" id="settings-editor-error" ref="message" role="alert" tabindex="-1">{{ copy[error] }}</p>
    <template v-if="available && canUpdate">
      <div v-if="!draft && settings.length" class="settings-controls">
        <label class="form-field">
          {{ copy.setting }}
          <select ref="chooser" v-model="key">
            <option value="">{{ copy.choose }}</option>
            <option v-for="setting in settings" :key="setting.key" :value="setting.key">{{ setting.key }}</option>
          </select>
        </label>
        <button type="button" class="button-secondary" :disabled="!key" @click="open">{{ copy.edit }}</button>
      </div>
      <form v-else-if="draft" :aria-label="`${copy.title} ${draft.key}`" @submit.prevent="save" @keydown.esc.prevent="!busy && cancel()">
        <label class="form-field">
          {{ copy.value }} · {{ draft.key }}
          <select v-if="draft.value_type === 'boolean'" ref="control" v-model="value" :disabled="busy || needsReload">
            <option value="true">{{ copy.enabled }}</option>
            <option value="false">{{ copy.disabled }}</option>
          </select>
          <input
            v-else ref="control" v-model="value" :disabled="busy || needsReload"
            :maxlength="draft.value_type === 'string' ? 500 : 17" :inputmode="draft.value_type === 'integer' ? 'numeric' : undefined"
            :aria-invalid="error === 'invalid' || error === 'rejected' || undefined"
            :aria-describedby="error ? 'settings-editor-error' : undefined"
          >
        </label>
        <div class="settings-controls">
          <button v-if="needsReload" type="button" class="button-primary" :disabled="busy" @click="retryListRead">{{ copy.reload }}</button>
          <button v-else type="submit" class="button-primary" :disabled="busy || value === String(draft.value)">{{ copy.save }}</button>
          <button type="button" class="button-secondary" :disabled="busy" @click="cancel">{{ copy.cancel }}</button>
        </div>
      </form>
    </template>
  </section>
</template>

<style scoped>
.settings-editor { margin-block: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); overflow-wrap: anywhere; }
.settings-editor h2 { margin: 0 0 12px; font-size: 1.1rem; }
.settings-editor .form-field { margin-block: 6px; min-width: 0; }
.settings-editor :is(input, select) { width: 100%; min-width: 0; }
.settings-controls { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.settings-controls .form-field { flex: 1 1 220px; }
[role="alert"] { color: var(--danger, #b42318); }
</style>
