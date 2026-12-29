<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '~/utils/nuxt-api-error'

type Permission = { id: string; key: string }
type RolePermissions = { id: string; name: string; assigned: Permission[]; editable: Permission[] }
const route = useRoute()
const { $api } = useNuxtApp()
const endpoint = computed(() => `v1/admin/roles/${encodeURIComponent(String(route.params.id))}/permissions`)
const { data, status, error, refresh } = await useAsyncData(
  () => endpoint.value,
  () => $api.getJson<RolePermissions>(endpoint.value).catch(asNuxtApiError),
  { server: false },
)
const ready = ref(false)
onMounted(() => { ready.value = true })
const editable = computed(() => new Set(data.value?.editable.map(permission => permission.id)))
const unassigned = computed(() => data.value?.editable.filter(permission => !data.value?.assigned.some(item => item.id === permission.id)) ?? [])
const selected = ref('')
const removal = ref<Permission | null>(null)
const roleHeading = ref<HTMLElement | null>(null)
const removalPrompt = ref<HTMLElement | null>(null)
let removalTrigger: HTMLButtonElement | null = null
const busy = ref(false)
const uncertain = ref(false)
const denied = ref<401 | 403 | null>(null)
const recoveryBusy = ref(false)
const accessNotice = ref<HTMLElement | null>(null)
const feedback = ref('')
const failure = ref('')
let roleGeneration = 0
watch(() => String(route.params.id), () => {
  roleGeneration++
  uncertain.value = false
  denied.value = null
  recoveryBusy.value = false
  removal.value = null
  removalTrigger = null
  selected.value = ''
  feedback.value = ''
  failure.value = ''
}, { flush: 'sync' })

async function startRemoval(permission: Permission, event: MouseEvent) {
  removalTrigger = event.currentTarget as HTMLButtonElement
  removal.value = permission
  failure.value = ''
  feedback.value = ''
  await nextTick()
  removalPrompt.value?.focus()
}

async function cancelRemoval() {
  removal.value = null
  failure.value = ''
  await nextTick()
  const target = removalTrigger?.isConnected ? removalTrigger : roleHeading.value
  target?.focus()
  removalTrigger = null
}

async function reconcile() {
  if (recoveryBusy.value) return
  const generation = roleGeneration
  recoveryBusy.value = true
  try {
    await refresh()
    if (generation !== roleGeneration) return
    if (error.value?.statusCode === 401 || error.value?.statusCode === 403) {
      denied.value = error.value.statusCode
      uncertain.value = false
      failure.value = denied.value === 401 ? 'กรุณาเข้าสู่ระบบอีกครั้ง' : 'คุณไม่มีสิทธิ์เปลี่ยนการตั้งค่านี้'
      return
    }
    if (status.value === 'success' && data.value?.id === String(route.params.id)) {
      uncertain.value = false
      failure.value = ''
      feedback.value = 'ตรวจสอบสิทธิ์ล่าสุดแล้ว'
    }
  } finally {
    if (generation === roleGeneration) recoveryBusy.value = false
  }
}

async function save() {
  const removing = removal.value !== null
  const id = removal.value?.id ?? selected.value
  if (!ready.value || busy.value || uncertain.value || denied.value || !id || !editable.value.has(id) || data.value?.id !== String(route.params.id)) return
  const trigger = document.activeElement
  const generation = roleGeneration
  const target = endpoint.value
  busy.value = true
  feedback.value = ''
  failure.value = ''
  try {
    if (removing) {
      await $api.deleteJson(`${target}/${encodeURIComponent(id)}`)
      if (generation !== roleGeneration) return
      feedback.value = 'ถอนสิทธิ์แล้ว'
      removal.value = null
    } else {
      await $api.postJson(target, { permissionId: id })
      if (generation !== roleGeneration) return
      feedback.value = 'เพิ่มสิทธิ์แล้ว'
      selected.value = ''
    }
    await refresh()
  } catch (cause) {
    if (generation !== roleGeneration) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      denied.value = cause.status
      selected.value = ''
      removal.value = null
      removalTrigger = null
      failure.value = cause.status === 401 ? 'กรุณาเข้าสู่ระบบอีกครั้ง' : 'คุณไม่มีสิทธิ์เปลี่ยนการตั้งค่านี้'
    } else {
      // A failed response may follow a committed permission change. Read back before another write.
      uncertain.value = true
      selected.value = ''
      removal.value = null
      failure.value = 'ยังยืนยันผลการเปลี่ยนสิทธิ์ไม่ได้ กรุณาตรวจสอบสิทธิ์ล่าสุด'
    }
    await nextTick()
    if (document.activeElement === trigger || document.activeElement === document.body) accessNotice.value?.focus()
  } finally {
    busy.value = false
    if (removing && generation === roleGeneration && !denied.value && !uncertain.value) {
      await nextTick()
      if (removal.value) removalPrompt.value?.focus()
      else {
        roleHeading.value?.focus()
        removalTrigger = null
      }
    }
  }
}
</script>

<template>
  <AdminWorkspace>
  <section class="role-settings">
    <p class="breadcrumb"><NuxtLink to="/admin/roles">บทบาทและสิทธิ์</NuxtLink></p>
    <h1 ref="roleHeading" class="page-title" tabindex="-1">{{ denied || status === 'error' || data?.id !== String(route.params.id) ? 'สิทธิ์ของบทบาท' : (data?.name ?? 'สิทธิ์ของบทบาท') }}</h1>
    <div v-if="denied" ref="accessNotice" tabindex="-1" class="state-panel error-panel" role="alert">
      <p>{{ failure }}</p>
      <NuxtLink v-if="denied === 401" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
    </div>
    <p v-else-if="status === 'pending' || status === 'idle'" role="status">กำลังโหลดสิทธิ์…</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <span>{{ error.statusCode === 403 ? 'คุณไม่มีสิทธิ์ดูบทบาทนี้' : 'โหลดสิทธิ์ไม่สำเร็จ' }}</span>
      <button v-if="error.statusCode !== 403" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data && !uncertain">
      <h2>สิทธิ์ที่ได้รับ</h2>
      <p v-if="!data.assigned.length">ยังไม่มีสิทธิ์ที่ได้รับ</p>
      <ul v-else class="permission-list">
        <li v-for="permission in data.assigned" :key="permission.id">
          <span>{{ permission.key }}</span>
          <button
            v-if="editable.has(permission.id)" type="button" class="button-secondary"
            :aria-label="`ถอนสิทธิ์ ${permission.key}`" :disabled="!ready || busy"
            @click="startRemoval(permission, $event)">ถอนสิทธิ์</button>
        </li>
      </ul>
      <form v-if="removal" class="permission-form" aria-labelledby="revoke-permission-prompt" @submit.prevent="save">
        <p id="revoke-permission-prompt" ref="removalPrompt" tabindex="-1">ถอนสิทธิ์ {{ removal.key }} จากบทบาทนี้</p>
        <button class="button-secondary" :disabled="busy">ยืนยันถอนสิทธิ์</button>
        <button type="button" class="button-secondary" :disabled="busy" @click="cancelRemoval">ยกเลิก</button>
      </form>
      <form v-else-if="unassigned.length" class="permission-form" @submit.prevent="save">
        <label for="permission-option">สิทธิ์ที่จะเพิ่ม</label>
        <select id="permission-option" v-model="selected" :disabled="!ready || busy" required>
          <option value="">เลือกสิทธิ์</option>
          <option v-for="permission in unassigned" :key="permission.id" :value="permission.id">{{ permission.key }}</option>
        </select>
        <button class="button-secondary" :disabled="!selected || busy">เพิ่มสิทธิ์</button>
      </form>
    </template>
    <div v-if="uncertain" ref="accessNotice" tabindex="-1" class="state-panel error-panel">
      <p role="alert">{{ failure }}</p>
      <button type="button" class="button-secondary" :disabled="recoveryBusy" @click="reconcile">ตรวจสอบสิทธิ์ล่าสุด</button>
    </div>
    <p v-if="feedback" role="status">{{ feedback }}</p>
    <p v-if="failure && !denied && !uncertain" role="alert">{{ failure }}</p>
  </section>
  </AdminWorkspace>
</template>

<style scoped>
.role-settings { max-width: 880px; margin-inline: auto; }
.permission-list { padding: 0; list-style: none; }
.permission-list li, .permission-form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 0; }
.permission-list li { justify-content: space-between; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
.permission-form select { max-inline-size: 100%; }
</style>
