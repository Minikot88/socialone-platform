<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const { $api } = useNuxtApp()
const identifier = ref('')
const password = ref('')
const rememberMe = ref(false)
const busy = ref(false)
const message = ref('')
const failure = ref(false)
const route = useRoute()
const returnTo = computed(() => typeof route.query.returnTo === 'string' && route.query.returnTo.startsWith('/') && !route.query.returnTo.startsWith('//') ? route.query.returnTo : '/account')
async function submit() {
  busy.value = true; message.value = ''; failure.value = false
  try {
    const result = await $api.postJson<{ identifier: string; password: string; rememberMe: boolean }, { mfaRequired?: boolean }>('v1/auth/login', { identifier: identifier.value, password: password.value, rememberMe: rememberMe.value })
    if (result.mfaRequired) { const challenge = result as { mfaRequired: true; challengeToken: string }; sessionStorage.setItem('socialone.mfa.challenge', challenge.challengeToken); sessionStorage.setItem('socialone.mfa.returnTo', returnTo.value); await navigateTo('/auth/mfa') } else await navigateTo(returnTo.value)
  } catch (error) {
    failure.value = true
    message.value = error instanceof ApiRequestError && error.status === 503 ? 'ระบบเข้าสู่ระบบยังไม่พร้อมใช้งาน กรุณาลองอีกครั้งภายหลัง' : 'เข้าสู่ระบบไม่สำเร็จ โปรดตรวจสอบข้อมูลหรือสถานะบัญชี'
  } finally { busy.value = false }
}
</script>
<template>
  <section class="auth-card"><span class="eyebrow">ยินดีต้อนรับกลับ</span><h1 class="page-title">เข้าสู่ระบบ</h1><p class="page-intro">ใช้ชื่อผู้ใช้หรืออีเมลที่ลงทะเบียนไว้</p><form @submit.prevent="submit"><label class="form-field">ชื่อผู้ใช้หรืออีเมล<input v-model="identifier" autocomplete="username" required ></label><label class="form-field">รหัสผ่าน<input v-model="password" type="password" autocomplete="current-password" required ></label><label class="remember-row"><input v-model="rememberMe" type="checkbox" > จดจำการเข้าสู่ระบบ</label><button class="form-submit" :disabled="busy">{{ busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ' }}</button><p v-if="message" :class="failure ? 'form-error' : 'form-success'" role="status">{{ message }}</p></form><div class="auth-links"><NuxtLink to="/auth/register">สมัครสมาชิก</NuxtLink><NuxtLink to="/auth/recovery">ลืมรหัสผ่าน?</NuxtLink></div></section>
</template>
<style scoped>.remember-row{display:flex;align-items:center;gap:8px;margin:15px 0;font-size:13px}.form-error{color:#b42318}.form-success{color:#176b45}.auth-links{display:flex;justify-content:space-between;margin-top:17px;font-size:13px;color:var(--primary)}</style>
