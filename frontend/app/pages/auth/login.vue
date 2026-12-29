<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const copy = computed(() => locale.value === 'en' ? {
  welcome: 'Welcome back', title: 'Sign in', intro: 'Use your registered username or email.',
  identifier: 'Username or email', password: 'Password', remember: 'Remember me',
  pending: 'Signing in…', register: 'Create an account', recovery: 'Forgot your password?',
  unavailable: 'Sign-in is temporarily unavailable. Try again later.',
  failed: 'Could not sign in. Check your credentials or account status.',
} : {
  welcome: 'ยินดีต้อนรับกลับ', title: 'เข้าสู่ระบบ', intro: 'ใช้ชื่อผู้ใช้หรืออีเมลที่ลงทะเบียนไว้',
  identifier: 'ชื่อผู้ใช้หรืออีเมล', password: 'รหัสผ่าน', remember: 'จดจำการเข้าสู่ระบบ',
  pending: 'กำลังเข้าสู่ระบบ…', register: 'สมัครสมาชิก', recovery: 'ลืมรหัสผ่าน?',
  unavailable: 'ระบบเข้าสู่ระบบยังไม่พร้อมใช้งาน กรุณาลองอีกครั้งภายหลัง',
  failed: 'เข้าสู่ระบบไม่สำเร็จ โปรดตรวจสอบข้อมูลหรือสถานะบัญชี',
})
const identifier = ref('')
const password = ref('')
const rememberMe = ref(false)
const ready = ref(false)
const busy = ref(false)
const error = ref<'unavailable' | 'failed' | null>(null)
const returnTo = computed(() => {
  const target = route.query.returnTo
  return typeof target === 'string' && /^\/(?!\/)[^\\\p{Cc}]*$/u.test(target)
    ? target : localePath('/account')
})

onMounted(() => { ready.value = true })
useSeoMeta({ title: () => copy.value.title })

async function submit() {
  if (!ready.value || busy.value) return
  busy.value = true
  error.value = null
  try {
    const result = await $api.postJson<{ identifier: string; password: string; rememberMe: boolean }, { mfaRequired?: boolean; challengeToken?: string }>(
      'v1/auth/login', { identifier: identifier.value, password: password.value, rememberMe: rememberMe.value },
    )
    if (result.mfaRequired) {
      if (!result.challengeToken) {
        error.value = 'failed'
        return
      }
      sessionStorage.setItem('socialone.mfa.challenge', result.challengeToken)
      sessionStorage.setItem('socialone.mfa.returnTo', returnTo.value)
      await navigateTo(localePath('/auth/mfa'))
    } else {
      await navigateTo(returnTo.value)
    }
  } catch (cause) {
    error.value = cause instanceof ApiRequestError && cause.status === 503 ? 'unavailable' : 'failed'
  } finally {
    busy.value = false
  }
}
import AuthWorkspace from '../../components/AuthWorkspace.vue'
</script>
<template>
  <AuthWorkspace :title="copy.title">
  <section class="auth-card login-card" :lang="locale">
    <span class="eyebrow">{{ copy.welcome }}</span>
    <h1 class="page-title">{{ copy.title }}</h1>
    <p class="login-intro">{{ copy.intro }}</p>
    <form @submit.prevent="submit">
      <label class="form-field">{{ copy.identifier }}<input v-model="identifier" autocomplete="username" :placeholder="copy.identifier" required></label>
      <label class="form-field">{{ copy.password }}<input v-model="password" type="password" autocomplete="current-password" :placeholder="copy.password" required></label>
      <div class="login-options"><label class="remember-row"><input v-model="rememberMe" type="checkbox"> {{ copy.remember }}</label><NuxtLink :to="localePath('/auth/recovery')">{{ copy.recovery }}</NuxtLink></div>
      <button class="form-submit" type="submit" :disabled="!ready || busy">{{ busy ? copy.pending : copy.title }}</button>
      <p v-if="error" class="form-error" role="alert">{{ copy[error] }}</p>
    </form>
    <div class="auth-links">
      <span>{{ locale === 'en' ? 'New to SocialOne?' : 'ยังไม่มีบัญชี?' }} <NuxtLink :to="localePath('/auth/register')">{{ copy.register }}</NuxtLink></span>
      <span aria-hidden="true">·</span><NuxtLink :to="localePath('/auth/login')" aria-current="page">{{ copy.title }}</NuxtLink>
    </div>
  </section>

  </AuthWorkspace>
</template>
<style scoped>.login-intro{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.auth-links{justify-content:flex-start!important;gap:4px!important;margin-top:14px!important;color:var(--muted)}.auth-links a{color:var(--primary-text)}.login-options{min-height:28px;margin:0 0 10px;font-size:16px!important}.remember-row{margin:0!important;font-size:16px!important}.remember-row input{width:17px;height:17px}.login-options a{font-size:16px}.login-options{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.login-options a{color:var(--primary-text)}.remember-row{display:flex;align-items:center;gap:8px;margin:15px 0;font-size:13px}.form-error{color:var(--danger,#b42318)}.auth-links{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:17px;font-size:13px;color:var(--primary)}</style>

<style scoped>
@media (min-width: 701px) {
  :global(.auth-workspace:has(.login-card) .auth-art p) { max-width: 210px; }
  :global(.auth-workspace:has(.login-card) .auth-art-content) { transform: translateY(-4px); }
  :deep(.auth-form-inner .login-card .page-title) { margin-top: 26px; }
}
</style>
