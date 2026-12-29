<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../../components/CustomerSurface.vue'

type Session = {
  id: string
  current: boolean
  auth_strength: string
  expires_at: string
  last_seen_at: string | null
  created_at: string
}
const { $api } = useNuxtApp()
const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  account: 'Account', title: 'Active sessions', loading: 'Loading sessions…', signIn: 'Sign in',
  signInPrompt: 'Sign in to manage sessions', loadFailed: 'Could not load sessions', retry: 'Try again',
  empty: 'No active sessions found', current: 'Current session', session: 'Session', mfa: 'MFA verified',
  strength: 'Account session', started: 'Started', last: 'Last seen', unknown: 'No information yet', expires: 'Expires',
  currentPrompt: 'Revoking this session signs you out', prompt: 'Revoke this session?', confirm: 'Confirm revocation',
  cancel: 'Cancel', revoke: 'Revoke', revoked: 'Session revoked', missing: 'Active session not found',
  failed: 'Could not revoke the session. Try again.',
} : {
  account: 'บัญชี', title: 'เซสชันที่ใช้งาน', loading: 'กำลังโหลดเซสชัน…', signIn: 'เข้าสู่ระบบ',
  signInPrompt: 'เข้าสู่ระบบเพื่อจัดการเซสชัน', loadFailed: 'โหลดเซสชันไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  empty: 'ไม่พบเซสชันที่กำลังใช้งาน', current: 'เซสชันปัจจุบัน', session: 'เซสชัน', mfa: 'ยืนยัน MFA',
  strength: 'เซสชันบัญชี', started: 'เริ่ม', last: 'ใช้งานล่าสุด', unknown: 'ยังไม่มีข้อมูล', expires: 'หมดอายุ',
  currentPrompt: 'การเพิกถอนครั้งนี้จะออกจากบัญชี', prompt: 'เพิกถอนเซสชันนี้หรือไม่', confirm: 'ยืนยันเพิกถอน',
  cancel: 'ยกเลิก', revoke: 'เพิกถอน', revoked: 'เพิกถอนเซสชันแล้ว', missing: 'ไม่พบเซสชันที่ยังใช้งาน',
  failed: 'เพิกถอนเซสชันไม่สำเร็จ กรุณาลองอีกครั้ง',
})
const dateLocale = computed(() => locale.value === 'en' ? 'en' : 'th-TH')
const { data, error, status, refresh } = await useAsyncData(
  'account-sessions',
  async () => {
    try { return await $api.getJson<Session[]>('v1/users/me/sessions') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const pendingId = ref('')
const busy = ref(false)
const notice = ref('')
const failure = ref('')
const needsSignIn = ref(false)
const signInNotice = ref<HTMLDivElement | null>(null)
const heading = ref<HTMLHeadingElement | null>(null)
let activeCard: Element | null = null

async function startRevoke(session: Session, event: MouseEvent) {
  if (busy.value) return
  activeCard = (event.currentTarget as HTMLButtonElement).closest('article')
  pendingId.value = session.id
  notice.value = ''
  failure.value = ''
  await nextTick()
  activeCard?.querySelector<HTMLButtonElement>('[data-session-cancel]')?.focus()
}

async function cancelRevoke() {
  if (busy.value) return
  const card = activeCard
  activeCard = null
  pendingId.value = ''
  failure.value = ''
  await nextTick()
  card?.querySelector<HTMLButtonElement>('[data-session-trigger]')?.focus()
}

async function revoke(session: Session) {
  if (busy.value || pendingId.value !== session.id) return
  const submissionFocus = document.activeElement
  const card = activeCard
  let refreshed = false
  busy.value = true
  failure.value = ''
  try {
    const result = await $api.deleteJson<{ revoked: boolean }>(`v1/users/me/sessions/${encodeURIComponent(session.id)}`)
    pendingId.value = ''
    if (result.revoked && session.current) {
      await navigateTo({ path: localePath('/auth/login'), query: { returnTo: route.path } })
      return
    }
    await refresh()
    refreshed = true
    notice.value = result.revoked ? copy.value.revoked : copy.value.missing
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      needsSignIn.value = true
      pendingId.value = ''
      activeCard = null
    } else failure.value = copy.value.failed
  } finally {
    busy.value = false
    await nextTick()
    const currentFocus = document.activeElement
    if (currentFocus === document.body || currentFocus === submissionFocus) {
      if (needsSignIn.value) signInNotice.value?.querySelector('a')?.focus()
      else if (refreshed) heading.value?.focus()
      else if (failure.value) card?.querySelector<HTMLButtonElement>('[data-session-confirm]')?.focus()
    }
  }
}
</script>

<template>
  <CustomerSurface :group="copy.account" :title="copy.title" subtitle="Active sessions" icon="user">
    <template #heading><h1 ref="heading" tabindex="-1">{{ copy.title }}</h1></template>
    <section class="account-page" :lang="locale">
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">{{ copy.loading }}</p>
    <div v-else-if="needsSignIn || error?.statusCode === 401" ref="signInNotice" class="account-locked" role="status">
      <span class="locked-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></span>
      <h2>{{ copy.title }}</h2><p>{{ copy.signInPrompt }}</p>
      <NuxtLink class="locked-link" :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <template v-if="needsSignIn || error?.statusCode === 401">
        {{ copy.signInPrompt }} <NuxtLink :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
      </template>
      <template v-else>
        {{ copy.loadFailed }} <button type="button" class="button-secondary" @click="refresh()">{{ copy.retry }}</button>
      </template>
    </div>
    <p v-else-if="!data?.length" class="state-panel empty-state">{{ copy.empty }}</p>
    <div v-else class="session-list">
      <article v-for="(item, position) in data" :key="item.id" class="session-card">
        <div>
          <h2>{{ item.current ? copy.current : copy.session + ' ' + (position + 1) }}</h2>
          <p>{{ item.auth_strength === 'mfa' ? copy.mfa : copy.strength }}</p>
          <p>{{ copy.started }} <time :datetime="item.created_at">{{ new Date(item.created_at).toLocaleString(dateLocale) }}</time></p>
          <p>{{ copy.last }} {{ item.last_seen_at ? new Date(item.last_seen_at).toLocaleString(dateLocale) : copy.unknown }}</p>
          <p>{{ copy.expires }} <time :datetime="item.expires_at">{{ new Date(item.expires_at).toLocaleString(dateLocale) }}</time></p>
        </div>
        <div v-if="pendingId === item.id" class="session-actions" @keydown.esc.prevent="cancelRevoke">
          <p id="session-revoke-prompt">{{ item.current ? copy.currentPrompt : copy.prompt }}</p>
          <button
            type="button"
            class="button-secondary"
            data-session-confirm
            :disabled="busy"
            :aria-describedby="failure ? 'session-revoke-prompt session-revoke-error' : 'session-revoke-prompt'"
            @click="revoke(item)"
          >{{ copy.confirm }}</button>
          <button type="button" class="button-secondary" data-session-cancel :disabled="busy" @click="cancelRevoke">{{ copy.cancel }}</button>
        </div>
        <button v-else type="button" class="button-secondary" data-session-trigger :disabled="busy" :aria-label="copy.revoke + (locale === 'en' ? ' ' : '') + (item.current ? copy.current : copy.session + ' ' + (position + 1))" @click="startRevoke(item, $event)">{{ copy.revoke }}</button>
      </article>
    </div>
    <p v-if="failure" id="session-revoke-error" class="state-panel error-panel" role="alert">{{ failure }}</p>
    <p v-if="notice" class="state-panel" role="status">{{ notice }}</p>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.account-page { width: 100%; }
.session-list { display: grid; gap: 10px; margin-top: 16px; }
.session-card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.session-card h2 { font-size: 1rem; margin: 0; }
.session-card p { margin: 5px 0; overflow-wrap: anywhere; }
.session-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.session-actions p { flex-basis: 100%; }
.account-locked { display: grid; justify-items: center; align-content: center; gap: 9px; min-height: 254px; padding: 24px 16px; text-align: center; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.locked-icon { display: grid; place-items: center; width: 66px; height: 66px; color: var(--primary-text); background: var(--surface-soft); border: 1px solid var(--border); border-radius: 15px; }
.locked-icon svg { width: 35px; height: 35px; }
.account-locked h2, .account-locked p { margin: 0; }
.account-locked h2 { font-size: 20px; font-weight: 700; }
.account-locked p { color: var(--muted); font-size: 14px; }
.locked-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 13px; border-radius: 7px; background: var(--primary); color: white; font-size: 14px; font-weight: 700; text-decoration: none; }
@media (max-width: 700px) { .account-locked { min-height: 220px; } }
</style>
