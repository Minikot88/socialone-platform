<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const { $api } = useNuxtApp(); const code = ref(''); const busy = ref(false); const errorText = ref('')
async function submit() {
  const challengeToken = sessionStorage.getItem('socialone.mfa.challenge')
  if (!challengeToken) { errorText.value = 'ขั้นตอนยืนยันหมดอายุ กรุณาเข้าสู่ระบบใหม่'; return }
  busy.value = true; errorText.value = ''
  try { await $api.postJson('v1/auth/mfa/login', { challengeToken, code: code.value.trim() }); const destination = sessionStorage.getItem('socialone.mfa.returnTo'); sessionStorage.removeItem('socialone.mfa.challenge'); sessionStorage.removeItem('socialone.mfa.returnTo'); await navigateTo(destination?.startsWith('/') && !destination.startsWith('//') ? destination : '/account') }
  catch (error) { errorText.value = error instanceof ApiRequestError ? 'รหัสไม่ถูกต้องหรือหมดอายุ' : 'เชื่อมต่อระบบไม่ได้' }
  finally { busy.value = false }
}
</script>
<template><section class="auth-card"><span class="eyebrow">การยืนยันตัวตน</span><h1 class="page-title">ยืนยันตัวตนสองขั้นตอน</h1><p class="page-intro">กรอกรหัสจากแอป Authenticator หรือ Recovery Code หนึ่งครั้ง</p><form @submit.prevent="submit"><label class="form-field">รหัสยืนยัน<input v-model.trim="code" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="64" required></label><p v-if="errorText" class="form-error" role="alert">{{ errorText }}</p><button class="form-submit" :disabled="busy">{{ busy ? 'กำลังตรวจสอบ…' : 'ยืนยันและเข้าสู่ระบบ' }}</button></form><NuxtLink to="/auth/login">กลับไปเข้าสู่ระบบ</NuxtLink></section></template>
<style scoped>.form-error{color:#b42318}</style>
