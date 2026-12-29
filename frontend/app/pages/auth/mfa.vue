<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import authHero from '../../../../references/assets/v49-design-references/01_Web_Assets/assets/socialone-auth-hero.webp'

const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  title: 'Two-factor authentication', signIn: 'Sign in', breadcrumb: 'Breadcrumb',
  guidance: 'Enter the six-digit code from your authenticator app or a one-time recovery code.',
  code: 'Verification code', submit: 'Verify and sign in', checking: 'Verifying…', login: 'Back to sign in',
  expired: 'This sign-in challenge is unavailable or has expired.', invalid: 'The code is invalid or has expired.',
  retry: 'Could not connect. Try again.', complete: 'Verification complete', next: 'Continue',
} : {
  title: 'ยืนยันตัวตนสองขั้นตอน', signIn: 'เข้าสู่ระบบ', breadcrumb: 'เส้นทางหน้า',
  guidance: 'กรอกรหัส 6 หลักจากแอป Authenticator หรือรหัสกู้คืนแบบใช้ครั้งเดียว',
  code: 'รหัสยืนยัน', submit: 'ยืนยันและเข้าสู่ระบบ', checking: 'กำลังตรวจสอบ…', login: 'กลับไปเข้าสู่ระบบ',
  expired: 'ขั้นตอนยืนยันหมดอายุ กรุณาเข้าสู่ระบบใหม่', invalid: 'รหัสไม่ถูกต้องหรือหมดอายุ',
  retry: 'เชื่อมต่อระบบไม่ได้ กรุณาลองอีกครั้ง', complete: 'ยืนยันตัวตนสำเร็จ', next: 'ดำเนินการต่อ',
})
const challengeKey = 'socialone.mfa.challenge'
const returnKey = 'socialone.mfa.returnTo'
const challengeToken = ref<string | null>(null)
const destination = ref('')
const ready = ref(false)
const busy = ref(false)
const complete = ref(false)
const error = ref<'invalid' | 'retry' | null>(null)
const field = ref<HTMLInputElement | null>(null)
const expiredNotice = ref<HTMLElement | null>(null)
const completedHeading = ref<HTMLElement | null>(null)

useSeoMeta({ title: () => copy.value.title })

onMounted(async () => {
  challengeToken.value = sessionStorage.getItem(challengeKey)
  const target = sessionStorage.getItem(returnKey)
  destination.value = target && /^\/(?!\/)[^\\\p{Cc}]*$/u.test(target)
    ? localePath(target) || target : localePath('/account')
  ready.value = true
  if (!challengeToken.value) {
    await nextTick()
    expiredNotice.value?.focus()
  }
})

async function submit(event: SubmitEvent) {
  if (!challengeToken.value || busy.value || complete.value || !(event.currentTarget instanceof HTMLFormElement)) return
  const value = new FormData(event.currentTarget).get('code')
  const code = typeof value === 'string' ? value.trim() : ''
  error.value = null
  busy.value = true
  try {
    if (code.length < 6 || code.length > 20) {
      error.value = 'invalid'
      return
    }
    await $api.postJson('v1/auth/mfa/login', { challengeToken: challengeToken.value, code })
  } catch (failure) {
    error.value = failure instanceof ApiRequestError && [400, 401].includes(failure.status) ? 'invalid' : 'retry'
    return
  } finally {
    busy.value = false
    if (error.value) {
      await nextTick()
      field.value?.focus()
    }
  }

  sessionStorage.removeItem(challengeKey)
  sessionStorage.removeItem(returnKey)
  challengeToken.value = null
  complete.value = true
  try {
    await navigateTo(destination.value)
  } catch {
    // Keep the manual continuation visible after the challenge has been consumed.
  } finally {
    await nextTick()
    completedHeading.value?.focus()
  }
}
import AuthWorkspace from '../../components/AuthWorkspace.vue'
</script>

<template>
  <AuthWorkspace :title="copy.title">
  <section class="mfa-page" :lang="locale" data-v49-screen="34">
    <nav class="breadcrumb" :aria-label="copy.breadcrumb">
      <NuxtLink :to="localePath('/auth/login')">{{ copy.signIn }}</NuxtLink>
      <span aria-hidden="true"> / </span><span aria-current="page">{{ copy.title }}</span>
    </nav>
    <div class="auth-card mfa-card">
      <header class="mfa-banner">
        <img :src="authHero" alt="">
        <h1 class="page-title">{{ copy.title }}</h1>
      </header>
      <div class="mfa-content">
        <section v-if="complete" aria-labelledby="mfa-complete">
          <h2 id="mfa-complete" ref="completedHeading" tabindex="-1">{{ copy.complete }}</h2>
          <NuxtLink class="mfa-link" :to="destination">{{ copy.next }}</NuxtLink>
        </section>
        <template v-else>
          <form v-if="challengeToken" :aria-label="copy.title" :aria-busy="busy" @submit.prevent="submit">
            <p id="mfa-guidance" class="page-intro">{{ copy.guidance }}</p>
            <label class="form-field">{{ copy.code }}
              <input
ref="field" name="code" autocomplete="one-time-code" spellcheck="false" autocapitalize="off"
                required minlength="6" maxlength="20" :readonly="busy"
                :aria-invalid="error === 'invalid' || undefined"
                :aria-describedby="error ? 'mfa-guidance mfa-error' : 'mfa-guidance'" @input="error = null">
            </label>
            <p v-if="error" id="mfa-error" class="form-error" role="alert">{{ copy[error] }}</p>
            <button type="submit" class="form-submit" :disabled="busy">{{ busy ? copy.checking : copy.submit }}</button>
          </form>
          <p v-else-if="ready" ref="expiredNotice" class="state-panel" tabindex="-1">{{ copy.expired }}</p>
          <NuxtLink class="mfa-link" :to="localePath('/auth/login')">{{ copy.login }}</NuxtLink>
        </template>
      </div>
    </div>
  </section>

  </AuthWorkspace>
</template>

<style scoped>
.mfa-page { width: min(460px, 100%); margin: 16px auto 32px; overflow-wrap: anywhere; }
.mfa-card { width: 100%; margin: 10px 0 0; padding: 0; }
.mfa-banner { position: relative; isolation: isolate; display: grid; align-items: center; min-height: 104px; padding: 16px; border-radius: 12px 12px 0 0; background: var(--navy); color: #fff; }
.mfa-banner img { position: absolute; z-index: -2; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 44%; border-radius: inherit; }
.mfa-banner::after { position: absolute; z-index: -1; inset: 0; border-radius: inherit; background: linear-gradient(90deg, #10263f 10%, rgb(16 38 63 / 78%)); content: ''; }
.mfa-banner h1 { margin: 0; font-size: clamp(21px, 5vw, 26px); font-weight: 700; }
.mfa-content { padding: clamp(14px, 4vw, 22px); }
.mfa-content .page-intro { margin: 0; }
.mfa-content input { width: 100%; min-width: 0; min-height: 40px; }
.form-error { color: #b42318; }
:global(.dark .mfa-card .form-error) { color: #ffb4ab; }
.mfa-link { display: inline-block; margin-top: 12px; color: var(--primary-text); text-decoration: underline; }
</style>
