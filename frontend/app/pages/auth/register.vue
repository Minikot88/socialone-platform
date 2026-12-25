<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const { $api } = useNuxtApp()
const form = reactive({ username: '', email: '', displayName: '', password: '', confirmPassword: '' })
const busy = ref(false); const message = ref(''); const failed = ref(false)
async function submit() {
  if (form.password !== form.confirmPassword) { failed.value = true; message.value = 'รหัสผ่านทั้งสองช่องไม่ตรงกัน'; return }
  busy.value = true; failed.value = false; message.value = ''
  try {
    await $api.postJson('v1/auth/register', { username: form.username, email: form.email, displayName: form.displayName || undefined, password: form.password })
    message.value = 'รับคำขอสมัครแล้ว หากอีเมลใช้งานได้ ระบบจะส่งวิธียืนยันบัญชีให้'
  } catch (error) { failed.value = true; message.value = error instanceof ApiRequestError ? 'สมัครสมาชิกไม่สำเร็จ โปรดตรวจสอบข้อมูลหรือชื่อผู้ใช้/อีเมล' : 'เชื่อมต่อระบบไม่ได้ กรุณาลองอีกครั้ง' }
  finally { busy.value = false }
}
</script>
<template><section class="auth-card"><span class="eyebrow">บัญชี SocialOne</span><h1 class="page-title">สมัครสมาชิก</h1><p class="page-intro">ยืนยันอีเมลก่อนทำรายการสั่งซื้อ</p><form @submit.prevent="submit"><label class="form-field">ชื่อผู้ใช้<input v-model.trim="form.username" autocomplete="username" minlength="3" maxlength="40" pattern="[A-Za-z0-9_.-]+" required></label><label class="form-field">อีเมล<input v-model.trim="form.email" type="email" autocomplete="email" required></label><label class="form-field">ชื่อที่แสดง<input v-model.trim="form.displayName" autocomplete="name" maxlength="120"></label><label class="form-field">รหัสผ่าน<input v-model="form.password" type="password" autocomplete="new-password" minlength="12" required></label><label class="form-field">ยืนยันรหัสผ่าน<input v-model="form.confirmPassword" type="password" autocomplete="new-password" minlength="12" required></label><button class="form-submit" :disabled="busy">{{ busy ? 'กำลังส่ง…' : 'สมัครสมาชิก' }}</button><p v-if="message" :class="failed ? 'form-error' : 'form-success'" role="status">{{ message }}</p></form><div class="auth-links"><NuxtLink to="/auth/login">กลับเข้าสู่ระบบ</NuxtLink></div></section></template>
<style scoped>.form-error{color:#b42318}.form-success{color:#176b45}.auth-links{margin-top:16px;font-size:13px}</style>
