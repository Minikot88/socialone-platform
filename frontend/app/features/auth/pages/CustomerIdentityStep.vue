<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import {
  EmailVerificationConfirmSchema, MfaEnrollmentRequestSchema, MfaEnrollmentResultSchema, MfaVerifyRequestSchema,
  ResendVerificationRequestSchema, ResendVerificationResultSchema, type MfaEnrollmentResult, type ResendVerificationResult,
} from '@socialone/contracts'

const props = defineProps<{ mode: 'email' | 'mfa' }>()
const { locale } = useI18n()
const th = computed(() => locale.value === 'th')
const title = computed(() => props.mode === 'email' ? (th.value ? 'ยืนยันบัญชีอีเมล' : 'Verify your email') : (th.value ? 'ยืนยันตัวตนสองขั้นตอน' : 'Two-factor authentication'))
const email = ref('')
const code = ref('')
const challengeId = ref('')
const result = ref<ResendVerificationResult | MfaEnrollmentResult>()
const recipientHint = computed(() => result.value && 'recipient_hint' in result.value ? result.value.recipient_hint : '')
const provisioningUri = computed(() => result.value && 'provisioning_uri' in result.value ? result.value.provisioning_uri : '')
const busy = ref(false)
const error = ref('')
const verified = ref(false)
const fixture = ref(false)

async function begin() {
  if (busy.value) return
  error.value = ''; result.value = undefined; verified.value = false; busy.value = true
  try {
    if (props.mode === 'email') {
      const request = ResendVerificationRequestSchema.parse({ email: email.value })
      const response = ResendVerificationResultSchema.parse(await api('customer/verification/request', { body: request }))
      challengeId.value = response.challenge_id; result.value = response
    } else {
      const request = MfaEnrollmentRequestSchema.parse({ method: 'totp' })
      const response = MfaEnrollmentResultSchema.parse(await api('customer/mfa/enrollment', { body: request }))
      challengeId.value = response.enrollment_id; result.value = response
    }
    fixture.value = typeof document !== 'undefined' && document.documentElement.dataset.fixtures === 'true'
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function verify() {
  if (busy.value || !challengeId.value) return
  error.value = ''; busy.value = true
  try {
    const body = props.mode === 'email'
      ? EmailVerificationConfirmSchema.parse({ challenge_id: challengeId.value, code: code.value })
      : MfaVerifyRequestSchema.parse({ challenge_id: challengeId.value, code: code.value })
    const response = await api(props.mode === 'email' ? 'customer/verification/confirm' : 'customer/mfa/verify', { body })
    verified.value = props.mode === 'email' ? Boolean((response as { verified?: unknown }).verified) : Boolean((response as { verified?: unknown }).verified)
    if (!verified.value) throw new Error(th.value ? 'รหัสยืนยันไม่สำเร็จ' : 'Verification was not accepted')
    code.value = ''; result.value = undefined; challengeId.value = ''
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
</script>

<template>
  <main class="identity-step page-container">
    <section class="identity-card surface">
      <p class="eyebrow">SocialOne Security</p><h1>{{ title }}</h1>
      <p v-if="mode === 'email'">{{ th ? 'ส่งรหัสยืนยันไปยังอีเมลของคุณ รหัสจะหมดอายุภายใน 10 นาที' : 'We will send a one-time code to your email. It expires in 10 minutes.' }}</p>
      <p v-else>{{ th ? 'ตั้งค่าแอปยืนยันตัวตนและกรอกรหัส 6 หลักเพื่อยืนยันการตั้งค่า' : 'Set up an authenticator and enter its six-digit code to confirm enrollment.' }}</p>
      <p v-if="error" role="alert">{{ error }}</p><p v-if="verified" role="status">{{ th ? 'ยืนยันสำเร็จ' : 'Verification complete' }}</p>
      <form v-if="!result && !verified" @submit.prevent="begin">
        <label v-if="mode === 'email'">{{ th ? 'อีเมล' : 'Email' }}<input v-model="email" type="email" autocomplete="email" maxlength="254" required></label>
        <button type="submit" :disabled="busy">{{ busy ? (th ? 'กำลังส่ง' : 'Sending') : mode === 'email' ? (th ? 'ส่งรหัสยืนยัน' : 'Send verification code') : (th ? 'เริ่มตั้งค่า MFA' : 'Begin MFA setup') }}</button>
      </form>
      <form v-else-if="result && !verified" @submit.prevent="verify">
        <p v-if="mode === 'email'">{{ recipientHint }}</p>
        <p v-else class="provisioning-uri">{{ provisioningUri }}</p>
        <p v-if="fixture && result.local_test_code" class="local-code" role="note">{{ th ? 'รหัสสำหรับ Local QA เท่านั้น:' : 'Local QA code only:' }} <code>{{ result.local_test_code }}</code></p>
        <label>{{ th ? 'รหัส 6 หลัก' : 'Six-digit code' }}<input v-model="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required></label>
        <p>{{ th ? 'หมดอายุ:' : 'Expires:' }} {{ new Date(result.expires_at).toLocaleTimeString(locale) }}</p>
        <div class="identity-actions"><button type="submit" :disabled="busy || code.length !== 6">{{ busy ? (th ? 'กำลังตรวจสอบ' : 'Verifying') : (th ? 'ยืนยัน' : 'Verify') }}</button><button v-if="mode === 'email'" type="button" :disabled="busy" @click="begin">{{ th ? 'ส่งรหัสใหม่' : 'Resend code' }}</button></div>
      </form>
      <LocaleLink to="/account">{{ th ? 'กลับบัญชีของฉัน' : 'Return to account' }}</LocaleLink>
    </section>
  </main>
</template>

<style scoped>
.identity-step { display:grid; min-block-size:65vh; place-items:center; padding-block:2rem; }.identity-card { inline-size:min(100%,38rem); padding:clamp(1.25rem,4vw,2.5rem); }.identity-card form { display:grid; gap:1rem; margin-block:1rem; }.identity-card label { display:grid; gap:.4rem; font-weight:650; }.identity-card input { min-block-size:2.75rem; padding:.65rem; border:1px solid var(--border); border-radius:var(--radius-control); background:var(--surface-raised); color:var(--text); font:inherit; }.identity-card button { min-block-size:2.75rem; padding:.65rem 1rem; border:1px solid var(--border); border-radius:var(--radius-control); background:var(--electric-strong); color:white; font-weight:700; }.identity-actions { display:flex; flex-wrap:wrap; gap:.65rem; }.provisioning-uri { overflow-wrap:anywhere; }.local-code { padding:.7rem; border:1px dashed var(--border); border-radius:var(--radius-control); }
</style>
