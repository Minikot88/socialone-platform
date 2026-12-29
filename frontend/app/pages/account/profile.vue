<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../../components/CustomerSurface.vue'

type Profile = { display_name?: string | null; phone_e164?: string | null }
type Preferences = { locale?: string; theme?: 'system' | 'light' | 'dark'; timezone?: string }
type User = {
  email_normalized: string
  username_normalized: string
  fromIdentityUserProfilesUserId?: Profile | Profile[] | null
  fromIdentityUserPreferencesUserId?: Preferences | Preferences[] | null
}
const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  customer: 'Customer account', account: 'My account', heading: 'Profile and preferences',
  loading: 'Loading account…', signInPrompt: 'Sign in to manage your account', signIn: 'Sign in',
  loadFailed: 'Could not load account', retry: 'Try again', username: 'Username', email: 'Email',
  profile: 'Personal information', displayName: 'Display name', phone: 'Phone number (international)',
  saveProfile: 'Save profile', resetProfile: 'Reset profile', preferences: 'Preferences', language: 'Language',
  theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark', timezone: 'Time zone',
  savePreferences: 'Save preferences', resetPreferences: 'Reset preferences', profileSaved: 'Profile saved',
  preferencesSaved: 'Preferences saved', failed: 'Could not save. Try again.',
} : {
  customer: 'บัญชีลูกค้า', account: 'บัญชีของฉัน', heading: 'ข้อมูลส่วนตัวและการตั้งค่า',
  loading: 'กำลังโหลดข้อมูล…', signInPrompt: 'เข้าสู่ระบบเพื่อจัดการบัญชี', signIn: 'เข้าสู่ระบบ',
  loadFailed: 'โหลดข้อมูลไม่สำเร็จ', retry: 'ลองอีกครั้ง', username: 'ชื่อผู้ใช้', email: 'อีเมล',
  profile: 'ข้อมูลส่วนตัว', displayName: 'ชื่อที่แสดง', phone: 'เบอร์โทรศัพท์',
  saveProfile: 'บันทึกข้อมูลส่วนตัว', resetProfile: 'คืนค่าข้อมูลส่วนตัว', preferences: 'การตั้งค่า', language: 'ภาษา',
  theme: 'ธีม', system: 'ตามอุปกรณ์', light: 'สว่าง', dark: 'มืด', timezone: 'เขตเวลา',
  savePreferences: 'บันทึกการตั้งค่า', resetPreferences: 'คืนค่าการตั้งค่า', profileSaved: 'บันทึกข้อมูลส่วนตัวแล้ว',
  preferencesSaved: 'บันทึกการตั้งค่าแล้ว', failed: 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง',
})
const { $api } = useNuxtApp()
const { data, error, status, refresh } = await useAsyncData(
  'account-profile',
  async () => {
    try { return await $api.getJson<User>('v1/users/me') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const profile = computed(() => {
  const value = data.value?.fromIdentityUserProfilesUserId
  return Array.isArray(value) ? value[0] : value
})
const preferences = computed(() => {
  const value = data.value?.fromIdentityUserPreferencesUserId
  return Array.isArray(value) ? value[0] : value
})
const personal = reactive({ displayName: '', phoneE164: '' })
const settings = reactive({ locale: 'th-TH', theme: 'system' as 'system' | 'light' | 'dark', timezone: 'Asia/Bangkok' })
const busy = ref(false)
const notice = ref('')
const failure = ref('')
const writeSessionExpired = ref(false)
const expiredDraft = ref<{ name: string; phone: string; timezone: string }>()
const needsSignIn = computed(() => writeSessionExpired.value || error.value?.statusCode === 401)
const signInNotice = ref<HTMLDivElement>()
const saveFailure = ref<HTMLParagraphElement>()
const color = useColorMode()

function resetProfile() {
  personal.displayName = profile.value?.display_name ?? ''
  personal.phoneE164 = profile.value?.phone_e164 ?? ''
}
function resetPreferences() {
  settings.locale = preferences.value?.locale ?? 'th-TH'
  settings.theme = preferences.value?.theme ?? 'system'
  settings.timezone = preferences.value?.timezone ?? 'Asia/Bangkok'
}
watch(profile, resetProfile, { immediate: true })
watch(preferences, resetPreferences, { immediate: true })

async function save(kind: 'profile' | 'preferences') {
  if (busy.value || needsSignIn.value || !data.value) return
  const trigger = document.activeElement
  busy.value = true
  failure.value = ''
  notice.value = ''
  try {
    if (kind === 'profile') {
      const profile = await $api.patchJson<{ displayName: string; phoneE164: string | null }, Profile>(
        'v1/users/me/profile', { ...personal, phoneE164: personal.phoneE164 || null },
      )
      data.value = { ...data.value, fromIdentityUserProfilesUserId: profile }
      notice.value = copy.value.profileSaved
    } else {
      const preferences = await $api.patchJson<typeof settings, Preferences>('v1/users/me/preferences', { ...settings })
      data.value = { ...data.value, fromIdentityUserPreferencesUserId: preferences }
      if (preferences.theme) color.preference = preferences.theme
      notice.value = copy.value.preferencesSaved
    }
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      // Keep only changes typed in this session. Never retain the fetched account on expiry.
      expiredDraft.value = {
        name: personal.displayName !== (profile.value?.display_name ?? '') ? personal.displayName : '',
        phone: personal.phoneE164 !== (profile.value?.phone_e164 ?? '') ? personal.phoneE164 : '',
        timezone: settings.timezone !== (preferences.value?.timezone ?? 'Asia/Bangkok') ? settings.timezone : '',
      }
      writeSessionExpired.value = true
      data.value = undefined
      personal.displayName = ''
      personal.phoneE164 = ''
    }
    else failure.value = copy.value.failed
  } finally {
    busy.value = false
  }
  if (writeSessionExpired.value || failure.value) {
    await nextTick()
    if (document.activeElement === document.body || document.activeElement === trigger) {
      if (writeSessionExpired.value) signInNotice.value?.querySelector('a')?.focus()
      else saveFailure.value?.focus()
    }
  } else if (notice.value && trigger instanceof HTMLElement && trigger.isConnected) {
    await nextTick()
    if (document.activeElement === document.body) trigger.focus()
  }
}

const activePreference = ref<'locale' | 'theme' | null>(null)
const profileChanged = computed(() => personal.displayName !== (profile.value?.display_name ?? '')
  || personal.phoneE164 !== (profile.value?.phone_e164 ?? ''))
const labels = computed(() => locale.value === 'en' ? {
  myProfile: 'My profile', settings: 'Settings', security: 'Security and password', region: 'Language and region',
  appearance: 'Display mode', notifications: 'Notifications', privacy: 'Privacy policy', configure: 'Configure',
  view: 'View', saved: 'Saved information', addresses: 'Saved addresses', sessions: 'Active sessions',
} : {
  myProfile: 'โปรไฟล์ของฉัน', settings: 'การตั้งค่า', security: 'ความปลอดภัยและรหัสผ่าน', region: 'ภาษาและภูมิภาค',
  appearance: 'โหมดการแสดงผล', notifications: 'การแจ้งเตือน', privacy: 'ความเป็นส่วนตัว', configure: 'ตั้งค่า',
  view: 'ดู', saved: 'ข้อมูลที่บันทึก', addresses: 'ที่อยู่ที่บันทึกไว้', sessions: 'เซสชันที่ใช้งาน',
})
function togglePreference(kind: 'locale' | 'theme') {
  activePreference.value = activePreference.value === kind ? null : kind
}
</script>

<template>
  <CustomerSurface wide :group="copy.customer" :title="copy.account" subtitle="My Account" icon="user">
    <template #heading><h1 class="page-title">{{ copy.account }}</h1></template>
    <section class="account-page" :lang="locale">
      <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">{{ copy.loading }}</p>
      <div v-else-if="error && !needsSignIn" class="state-panel error-panel" role="alert">
        <template v-if="needsSignIn">
          {{ copy.signInPrompt }}
          <NuxtLink :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
        </template>
        <template v-else>
          {{ copy.loadFailed }} <button type="button" class="button-secondary" @click="refresh()">{{ copy.retry }}</button>
        </template>
      </div>
      <div v-if="writeSessionExpired" ref="signInNotice" class="state-panel error-panel" role="alert">
        {{ copy.signInPrompt }}
        <NuxtLink :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
      </div>
      <div v-if="writeSessionExpired && expiredDraft" class="profile-grid">
        <section class="profile-card"><h2>{{ labels.myProfile }}</h2>
          <fieldset disabled>
            <label class="profile-field">{{ copy.displayName }} <input :value="expiredDraft.name"></label>
            <label class="profile-field">{{ copy.phone }} <input :value="expiredDraft.phone"></label>
            <button type="button" class="profile-save" disabled>{{ copy.saveProfile }}</button>
          </fieldset>
        </section>
        <section class="profile-card"><h2>{{ labels.settings }}</h2>
          <fieldset disabled>
            <label class="profile-field">{{ copy.timezone }} <input :value="expiredDraft.timezone"></label>
            <button type="button" class="profile-save" disabled>{{ copy.savePreferences }}</button>
          </fieldset>
        </section>
      </div>
      <div v-else-if="needsSignIn" class="profile-grid">
        <section class="profile-card">
          <h2>{{ labels.myProfile }}</h2>
          <fieldset disabled>
            <label v-for="field in [copy.displayName, copy.email, copy.phone]" :key="field" class="profile-field">{{ field }}
              <input :placeholder="field" value="">
            </label>
            <button type="button" class="profile-save" disabled>{{ copy.saveProfile }}</button>
          </fieldset>
          <p class="profile-signin"><NuxtLink :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink></p>
        </section>
        <section class="profile-card settings-card">
          <h2>{{ labels.settings }}</h2>
          <div v-for="item in [labels.security, labels.region, labels.appearance, labels.notifications, labels.privacy]" :key="item" class="setting-row">
            <span>{{ item }}</span><NuxtLink class="setting-link" :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }" :aria-label="labels.configure + ' ' + item">{{ labels.configure }}</NuxtLink>
          </div>
        </section>
      </div>
      <template v-if="status === 'success' && data && !needsSignIn">
        <p v-if="failure" ref="saveFailure" class="state-panel error-panel" role="alert" tabindex="-1">{{ failure }}</p>
        <p v-if="notice" class="state-panel" role="status">{{ notice }}</p>
        <div class="profile-grid">
          <form class="profile-card" @submit.prevent="save('profile')">
            <h2>{{ labels.myProfile }}</h2>
            <fieldset :disabled="busy || needsSignIn">
              <label class="profile-field">{{ copy.displayName }}
                <input v-model.trim="personal.displayName" :placeholder="copy.displayName" maxlength="120" required autocomplete="name">
              </label>
              <label class="profile-field">{{ copy.email }}
                <input :value="data.email_normalized" type="email" readonly autocomplete="email">
              </label>
              <label class="profile-field">{{ copy.phone }}
                <input v-model.trim="personal.phoneE164" :placeholder="copy.phone" type="tel" autocomplete="tel" title="+[country code][number]" pattern="\+[1-9][0-9]{7,14}">
              </label>
              <div class="profile-actions">
                <button type="submit" class="profile-save">{{ copy.saveProfile }}</button>
                <button v-if="profileChanged" type="button" class="button-secondary" @click="resetProfile">{{ copy.resetProfile }}</button>
              </div>
            </fieldset>
          </form>
          <section class="profile-card settings-card" aria-labelledby="profile-settings-title">
            <h2 id="profile-settings-title">{{ labels.settings }}</h2>
            <div class="setting-row">
              <span>{{ labels.security }}</span>
              <NuxtLink class="setting-link" :to="localePath('/account/security')" :aria-label="labels.configure + ' ' + labels.security">{{ labels.configure }}</NuxtLink>
            </div>
            <div class="setting-row">
              <span>{{ labels.region }}</span>
              <button type="button" class="setting-link" :aria-expanded="activePreference === 'locale'" aria-controls="locale-settings" :aria-label="labels.configure + ' ' + labels.region" @click="togglePreference('locale')">{{ labels.configure }}</button>
            </div>
            <div v-show="activePreference === 'locale'" id="locale-settings" class="preference-panel">
              <form @submit.prevent="save('preferences')">
                <fieldset :disabled="busy || needsSignIn">
                  <label class="profile-field">{{ copy.language }} <select v-model="settings.locale"><option value="th-TH">ไทย</option><option value="en">English</option></select></label>
                  <label class="profile-field">{{ copy.timezone }} <input v-model.trim="settings.timezone" maxlength="80" required></label>
                  <div class="profile-actions"><button type="submit" class="profile-save">{{ copy.savePreferences }}</button><button type="button" class="button-secondary" @click="resetPreferences">{{ copy.resetPreferences }}</button></div>
                </fieldset>
              </form>
            </div>
            <div class="setting-row">
              <span>{{ labels.appearance }}</span>
              <button type="button" class="setting-link" :aria-expanded="activePreference === 'theme'" aria-controls="theme-settings" :aria-label="labels.configure + ' ' + labels.appearance" @click="togglePreference('theme')">{{ labels.configure }}</button>
            </div>
            <div v-show="activePreference === 'theme'" id="theme-settings" class="preference-panel">
              <form @submit.prevent="save('preferences')">
                <fieldset :disabled="busy || needsSignIn">
                  <label class="profile-field">{{ copy.theme }} <select v-model="settings.theme"><option value="system">{{ copy.system }}</option><option value="light">{{ copy.light }}</option><option value="dark">{{ copy.dark }}</option></select></label>
                  <div class="profile-actions"><button type="submit" class="profile-save">{{ copy.savePreferences }}</button><button type="button" class="button-secondary" @click="resetPreferences">{{ copy.resetPreferences }}</button></div>
                </fieldset>
              </form>
            </div>
            <div class="setting-row">
              <span>{{ labels.notifications }}</span>
              <NuxtLink class="setting-link" :to="localePath('/account/notifications/preferences')" :aria-label="labels.configure + ' ' + labels.notifications">{{ labels.configure }}</NuxtLink>
            </div>
            <div class="setting-row">
              <span>{{ labels.privacy }}</span>
              <NuxtLink class="setting-link" :to="localePath('/privacy')" :aria-label="labels.view + ' ' + labels.privacy">{{ labels.view }}</NuxtLink>
            </div>
          </section>
        </div>
        <section class="profile-card related-card">
          <div><h2>{{ labels.saved }}</h2><p>{{ labels.addresses }} · {{ labels.sessions }}</p></div>
          <nav class="profile-actions" :aria-label="labels.saved">
            <NuxtLink class="setting-link" :to="localePath('/account/addresses')">{{ labels.addresses }}</NuxtLink>
            <NuxtLink class="setting-link" :to="localePath('/account/sessions')">{{ labels.sessions }}</NuxtLink>
          </nav>
        </section>
        <section class="profile-card related-card">
          <div><h2>{{ labels.notifications }}</h2><p>{{ locale === 'en' ? 'View your notifications' : 'ดูการแจ้งเตือนของคุณ' }}</p></div>
          <NuxtLink class="setting-link" :to="localePath('/notifications')">{{ labels.view }}</NuxtLink>
        </section>
      </template>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.account-page { width: 100%; }
.profile-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 12px; width: min(1160px, 100%); margin: 0 auto; align-items: start; }
.profile-card { min-width: 0; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.profile-card h2 { margin: 0 0 12px; font-size: 20px; line-height: 1.35; font-weight: 750; }
fieldset { padding: 0; border: 0; min-width: 0; }
.profile-field { display: grid; gap: 5px; margin-bottom: 10px; font-size: 14px; font-weight: 700; }
.profile-field input, .profile-field select { width: 100%; min-width: 0; min-height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); font: inherit; font-weight: 400; }
.profile-signin { margin: 10px 0 0; font-size: 14px; }
.profile-save:disabled { cursor: not-allowed; opacity: .7; }
.profile-field input[readonly] { color: var(--muted); }
.profile-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.profile-save, .setting-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 5px 12px; border-radius: 7px; font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.profile-save { border: 1px solid var(--primary); background: var(--primary); color: white; }
.setting-link { border: 1px solid var(--border); background: var(--surface); color: var(--text); }
.setting-link:hover, .profile-save:hover { border-color: var(--primary); }
.setting-link:focus-visible, .profile-save:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.settings-card h2 { margin-bottom: 4px; }
.setting-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 53px; color: var(--muted); font-size: 14px; }
.setting-row + .setting-row { border-top: 1px solid var(--border); }
.preference-panel { padding: 10px 0; border-top: 1px solid var(--border); }
.related-card { min-height: 120px; margin-top: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.related-card h2 { font-size: 17px; margin: 0 0 6px; }
.related-card p { margin: 0; color: var(--muted); font-size: 14px; }
.related-card:last-child { min-height: 95px; }
@media (min-width: 801px) { .account-page { padding-bottom: 15px; } }
@media (max-width: 800px) {
  .profile-grid { grid-template-columns: minmax(0, 1fr); }
  .profile-card { padding: 11px; }
  .profile-field input, .profile-field select { min-height: 40px; }
  .profile-save, .setting-link { min-height: 40px; }
  .profile-card h2 { font-size: 19px; }
}
</style>