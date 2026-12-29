<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

const route = useRoute()
const { $api } = useNuxtApp()
const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '')
const email = ref('')
const busy = ref(false)
const hydrated = ref(false)
const accepted = ref(false)
const message = ref('')
onMounted(() => { hydrated.value = true })

async function accept() {
  if (busy.value || !token.value || accepted.value) return
  busy.value = true
  message.value = ''
  try {
    await $api.postJson('v1/auth/accept-invitation', { email: email.value, token: token.value })
    accepted.value = true
  } catch (error) {
    message.value = error instanceof ApiRequestError && error.status === 401
      ? 'เปิดคำเชิญไม่ได้ โปรดใช้อีเมลที่ได้รับเชิญและยืนยันบัญชีก่อน'
      : 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="auth-card">
    <h1 class="page-title">ตอบรับคำเชิญ</h1>
    <p v-if="accepted" role="status">ตอบรับคำเชิญแล้ว</p>
    <p v-else-if="!token" role="alert">กรุณาเปิดลิงก์คำเชิญจากอีเมล</p>
    <form v-else @submit.prevent="accept">
      <p class="page-intro">ใช้อีเมลเดียวกับที่ได้รับเชิญและยืนยันบัญชีแล้ว</p>
      <label class="form-field">อีเมลที่ได้รับเชิญ
        <input v-model.trim="email" type="email" autocomplete="email" required :disabled="!hydrated || busy">
      </label>
      <p v-if="message" class="state-panel error-panel" role="alert">{{ message }}</p>
      <button class="form-submit" :disabled="!hydrated || busy">{{ busy ? 'กำลังตอบรับ…' : 'ตอบรับคำเชิญ' }}</button>
    </form>
    <NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink>
  </section>
</template>
