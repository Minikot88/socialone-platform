<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../../../components/CustomerSurface.vue'
import { asNuxtApiError } from '../../../utils/nuxt-api-error'
type Preference = { channel: string; notification_type: string; enabled: boolean }
type Result = Preference[] | { data?: Preference[] }

const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  title: 'Notification preferences', notifications: 'Notifications', intro: 'Manage in-app notifications',
  loading: 'Loading preferences…', signInPrompt: 'Sign in to manage preferences', signIn: 'Sign in',
  loadFailed: 'Could not load preferences', retry: 'Try again', saveFailed: 'Could not save preferences',
  offline: 'Could not connect to the service', empty: 'No notification preferences are available',
  inApp: 'In-app', notification: 'Notification', saving: 'Saving…', on: 'On', off: 'Off', saved: 'Preferences saved',
} : {
  title: 'ตั้งค่าการแจ้งเตือน', notifications: 'การแจ้งเตือน', intro: 'ควบคุมการแจ้งเตือนภายในเว็บไซต์',
  loading: 'กำลังโหลดการตั้งค่า…', signInPrompt: 'เข้าสู่ระบบเพื่อจัดการการตั้งค่า', signIn: 'เข้าสู่ระบบ',
  loadFailed: 'โหลดการตั้งค่าไม่สำเร็จ', retry: 'ลองอีกครั้ง', saveFailed: 'บันทึกการตั้งค่าไม่สำเร็จ',
  offline: 'เชื่อมต่อระบบไม่ได้', empty: 'ยังไม่มีประเภทการแจ้งเตือนที่ตั้งค่าได้',
  inApp: 'ภายในเว็บไซต์', notification: 'การแจ้งเตือน', saving: 'กำลังบันทึก…', on: 'เปิด', off: 'ปิด', saved: 'บันทึกการตั้งค่าแล้ว',
})
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData<Result>(
  'notification-preferences',
  () => $api.getJson<Result>('v1/notifications/preferences').catch(asNuxtApiError),
  { server: false },
)
const items = computed(() => Array.isArray(data.value) ? data.value : data.value?.data ?? [])
const writeSessionExpired = ref(false)
const needsSignIn = computed(() => writeSessionExpired.value || error.value?.statusCode === 401)
const busy = ref('')
const message = ref<'saveFailed' | 'offline' | null>(null)
const saved = ref(false)
const heading = ref<HTMLHeadingElement>()
const saveError = ref<HTMLParagraphElement>()
const readNotice = ref<HTMLDivElement>()
const preferenceList = ref<HTMLUListElement>()

async function toggle(item: Preference, event: MouseEvent) {
  if (busy.value || needsSignIn.value) return
  const trigger = event.currentTarget as HTMLButtonElement
  heading.value?.focus()
  busy.value = item.notification_type
  message.value = null
  saved.value = false
  try {
    await $api.setNotificationPreference({ channel: 'in_app', notificationType: item.notification_type, enabled: !item.enabled })
    await refresh()
    if (status.value === 'success') saved.value = true
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      writeSessionExpired.value = true
      await nextTick()
      if (document.activeElement === heading.value) readNotice.value?.querySelector('a')?.focus()
      return
    }
    message.value = cause instanceof ApiRequestError ? 'saveFailed' : 'offline'
    await nextTick()
    if (document.activeElement === heading.value) saveError.value?.focus()
  } finally {
    busy.value = ''
    await nextTick()
    if (saved.value && document.activeElement === heading.value) {
      const replacement = Array.from(preferenceList.value?.querySelectorAll<HTMLButtonElement>('button') ?? [])
        .find(button => button.dataset.preferenceType === item.notification_type)
      const focusTarget = trigger.isConnected ? trigger : replacement
      focusTarget?.focus()
    }
  }
}
</script>

<template>
  <CustomerSurface :group="copy.notifications" :title="copy.title" subtitle="Notification preferences" icon="user">
    <template #heading><h1 ref="heading" tabindex="-1">{{ copy.title }}</h1></template>
    <section :lang="locale">
    <p class="page-intro">{{ copy.intro }}</p>
    <div v-if="status === 'idle' || status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</div>
    <div v-else-if="needsSignIn" class="account-locked" role="alert" ref="readNotice">
      <span class="locked-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></span>
      <h2>{{ copy.title }}</h2><p>{{ copy.signInPrompt }}</p>
      <NuxtLink class="locked-link" :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <template v-if="needsSignIn">
        {{ copy.signInPrompt }}
        <NuxtLink :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
      </template>
      <template v-else>
        {{ copy.loadFailed }}
        <button class="button-secondary" type="button" @click="refresh()">{{ copy.retry }}</button>
      </template>
    </div>
    <p v-if="message" ref="saveError" class="form-error" role="alert" tabindex="-1">{{ copy[message] }}</p>
    <p v-if="saved" class="state-panel" role="status">{{ copy.saved }}</p>
    <div v-if="status === 'success' && !needsSignIn && !items.length" class="state-panel empty-state">{{ copy.empty }}</div>
    <ul v-else-if="status === 'success' && !needsSignIn" ref="preferenceList" class="preference-list">
      <li v-for="item in items" :key="item.notification_type">
        <div><strong>{{ item.notification_type }}</strong><small>{{ copy.inApp }}</small></div>
        <button
          class="button-secondary"
          type="button"
          :data-preference-type="item.notification_type"
          :disabled="!!busy"
          :aria-label="`${copy.notification}: ${item.notification_type}`"
          :aria-pressed="item.enabled"
          @click="toggle(item, $event)"
        >{{ busy === item.notification_type ? copy.saving : item.enabled ? copy.on : copy.off }}</button>
      </li>
    </ul>
    </section>
  </CustomerSurface>
</template>
<style scoped>
.account-locked { display: grid; justify-items: center; align-content: center; gap: 9px; min-height: 254px; padding: 24px 16px; text-align: center; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.locked-icon { display: grid; place-items: center; width: 66px; height: 66px; color: var(--primary-text); background: var(--surface-soft); border: 1px solid var(--border); border-radius: 15px; }
.locked-icon svg { width: 35px; height: 35px; }
.account-locked h2, .account-locked p { margin: 0; }
.account-locked h2 { font-size: 20px; font-weight: 700; }
.account-locked p { color: var(--muted); font-size: 14px; }
.locked-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 13px; border-radius: 7px; background: var(--primary); color: white; font-size: 14px; font-weight: 700; text-decoration: none; }
@media (max-width: 700px) { .account-locked { min-height: 220px; } }
.preference-list{list-style:none;padding:0;display:grid;gap:8px}.preference-list li{display:flex;justify-content:space-between;align-items:center;padding:15px;border:1px solid var(--border);border-radius:9px;background:var(--surface)}.preference-list li div{display:grid;gap:5px}.preference-list small{color:var(--muted)}.form-error{color:#b42318}</style>
