<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

const { $api } = useNuxtApp()
const { locale } = useI18n()
const copy = computed(() => locale.value === 'en' ? {
  security: 'Account security',
  title: 'Recover your password',
  intro: 'Enter your account email. If eligible, we’ll send password recovery instructions.',
  email: 'Email',
  sending: 'Sending…',
  submit: 'Send recovery request',
  sent: 'Request received. If eligible, we’ll email instructions.',
  rejected: 'Unable to send the request. Try again later.',
  offline: 'Unable to connect. Try again.',
  back: 'Back to sign in',
} : {
  security: 'ความปลอดภัยบัญชี',
  title: 'กู้คืนรหัสผ่าน',
  intro: 'กรอกอีเมลที่ใช้สมัคร หากบัญชีเข้าเงื่อนไข ระบบจะแจ้งขั้นตอนให้ทางอีเมล',
  email: 'อีเมล',
  sending: 'กำลังส่ง…',
  submit: 'ส่งคำขอกู้คืน',
  sent: 'รับคำขอแล้ว หากอีเมลมีสิทธิ์ ระบบจะส่งคำแนะนำให้',
  rejected: 'ส่งคำขอไม่สำเร็จ กรุณาลองใหม่ภายหลัง',
  offline: 'เชื่อมต่อระบบไม่ได้ กรุณาลองอีกครั้ง',
  back: 'กลับเข้าสู่ระบบ',
})
const localePath = useLocalePath()
const ready = ref(false)
const email = ref('')
const busy = ref(false)
const sent = ref(false)
const failure = ref<'rejected' | 'offline'>()
const result = ref<HTMLParagraphElement>()
onMounted(() => { ready.value = true })

async function submit() {
  if (!ready.value || busy.value || sent.value) return
  const trigger = document.activeElement
  busy.value = true
  failure.value = undefined
  try {
    await $api.postJson('v1/auth/password-recovery', { email: email.value })
    sent.value = true
  } catch (error) {
    failure.value = error instanceof ApiRequestError ? 'rejected' : 'offline'
  } finally {
    busy.value = false
  }
  await nextTick()
  if (document.activeElement === trigger || document.activeElement === document.body) result.value?.focus()
}
import AuthWorkspace from '../../components/AuthWorkspace.vue'
</script>

<template>
  <AuthWorkspace :title="copy.title">
  <section class="auth-card">
    <span class="eyebrow">{{ copy.security }}</span>
    <h1 class="page-title">{{ copy.title }}</h1>
    <p class="sr-only">{{ copy.intro }}</p>
    <form v-if="!sent" @submit.prevent="submit">
      <label class="form-field">
        {{ copy.email }}
        <input v-model.trim="email" :placeholder="copy.email" type="email" autocomplete="email" required :disabled="!ready" :readonly="busy">
      </label>
      <button class="form-submit" type="submit" :disabled="!ready || busy">{{ busy ? copy.sending : copy.submit }}</button>
    </form>
    <p
      v-if="sent || failure"
      ref="result"
      class="state-panel"
      :class="{ 'error-panel': failure }"
      :role="failure ? 'alert' : 'status'"
      tabindex="-1"
    >
      {{ failure ? copy[failure] : copy.sent }}
    </p>
    <NuxtLink :to="localePath('/auth/login')">{{ copy.back }}</NuxtLink>
  </section>

  </AuthWorkspace>
</template>

<style scoped>
.auth-card > a { display: inline-block; margin-top: 14px; color: var(--primary-text); font-size: 14px; }
@media (min-width: 701px) { :deep(.auth-form-inner .auth-card .page-title) { margin-top: 26px; } }
</style>
