<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import AuthWorkspace from '../../components/AuthWorkspace.vue'

const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  title: 'Register', username: 'Username', email: 'Email', password: 'Password', confirm: 'Confirm password',
  display: 'Display name (optional)', submit: 'Register', sending: 'Submitting…', login: 'Sign in',
  account: 'Already have an account?', mismatch: 'Passwords do not match.',
  failed: 'Registration failed. Check your username and email.', unavailable: 'Could not connect. Try again later.',
  success: 'Registration request received. If the email is eligible, you will receive verification instructions.',
} : {
  title: 'สมัครสมาชิก', username: 'ชื่อผู้ใช้', email: 'อีเมล', password: 'รหัสผ่าน', confirm: 'ยืนยันรหัสผ่าน',
  display: 'ชื่อที่แสดง (ไม่บังคับ)', submit: 'สมัครสมาชิก', sending: 'กำลังส่ง…', login: 'เข้าสู่ระบบ',
  account: 'มีบัญชีแล้ว?', mismatch: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน',
  failed: 'สมัครสมาชิกไม่สำเร็จ โปรดตรวจสอบข้อมูลหรือชื่อผู้ใช้/อีเมล', unavailable: 'เชื่อมต่อระบบไม่ได้ กรุณาลองอีกครั้ง',
  success: 'รับคำขอสมัครแล้ว หากอีเมลใช้งานได้ ระบบจะส่งวิธียืนยันบัญชีให้',
})
const form = reactive({ username: '', email: '', displayName: '', password: '', confirmPassword: '' })
const busy = ref(false)
const done = ref(false)
const message = ref('')
const result = ref<HTMLElement | null>(null)
const errorNotice = ref<HTMLElement | null>(null)
const confirm = ref<HTMLInputElement | null>(null)
async function submit() {
  if (busy.value || done.value) return
  message.value = ''
  if (form.password !== form.confirmPassword) {
    message.value = copy.value.mismatch
    await nextTick()
    confirm.value?.focus()
    return
  }
  busy.value = true
  try {
    await $api.postJson('v1/auth/register', {
      username: form.username, email: form.email, displayName: form.displayName || undefined, password: form.password,
    })
    form.password = ''
    form.confirmPassword = ''
    done.value = true
    await nextTick()
    result.value?.focus()
  } catch (error) {
    message.value = error instanceof ApiRequestError && error.status < 500 ? copy.value.failed : copy.value.unavailable
    await nextTick()
    errorNotice.value?.focus()
  } finally {
    busy.value = false
  }
}
useSeoMeta({ title: () => copy.value.title })
</script>

<template>
  <AuthWorkspace :title="copy.title">
    <section class="auth-card">
      <h1 class="page-title">{{ copy.title }}</h1>
      <form v-if="!done" @submit.prevent="submit">
        <label class="form-field">{{ copy.username }}<input v-model.trim="form.username" :placeholder="copy.username" autocomplete="username" minlength="3" maxlength="40" pattern="(?:[A-Za-z0-9_.]|-)+" required :readonly="busy"></label>
        <label class="form-field">{{ copy.email }}<input v-model.trim="form.email" :placeholder="copy.email" type="email" autocomplete="email" required :readonly="busy"></label>
        <label class="form-field">{{ copy.password }}<input v-model="form.password" :placeholder="copy.password" type="password" autocomplete="new-password" minlength="12" maxlength="1024" required :readonly="busy"></label>
        <label class="form-field">{{ copy.confirm }}<input ref="confirm" v-model="form.confirmPassword" :placeholder="copy.confirm" type="password" autocomplete="new-password" minlength="12" maxlength="1024" required :readonly="busy"></label>
        <details class="optional-name">
          <summary>{{ copy.display }}</summary>
          <label class="form-field"><span class="sr-only">{{ copy.display }}</span><input v-model.trim="form.displayName" :placeholder="copy.display" autocomplete="name" maxlength="120" :readonly="busy"></label>
        </details>
        <button class="form-submit" :disabled="busy">{{ busy ? copy.sending : copy.submit }}</button>
        <p v-if="message" ref="errorNotice" class="form-error" role="alert" tabindex="-1">{{ message }}</p>
      </form>
      <p v-else ref="result" class="form-success" role="status" tabindex="-1">{{ copy.success }}</p>
      <div class="auth-links">{{ copy.account }} <NuxtLink :to="localePath('/auth/login')">{{ copy.login }}</NuxtLink></div>
    </section>
  </AuthWorkspace>
</template>

<style scoped>
.optional-name { margin: 0 0 12px; color: var(--muted); font-size: 13px; }
.optional-name summary { cursor: pointer; }
.optional-name .form-field { margin-top: 8px; }
.form-error { color: #b42318; }
.form-success { color: var(--text); }
.auth-links { margin-top: 14px; font-size: 13px; color: var(--muted); }
.auth-links a { color: var(--primary-text); }
:global(.dark .form-error) { color: #ffb0a3; }
</style>
