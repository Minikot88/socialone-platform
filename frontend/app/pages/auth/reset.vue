<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import AuthWorkspace from '../../components/AuthWorkspace.vue'

definePageMeta({ alias: ['/auth/reset-password'] })
const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  security: 'Account security', title: 'Set a new password', password: 'New password', confirm: 'Confirm password',
  submit: 'Set new password', saving: 'Saving…', mismatch: 'Passwords do not match.',
  length: 'Use 12–1024 characters.', invalid: 'This reset link is invalid, expired or already used.',
  retry: 'We could not confirm the reset. Try signing in with your new password or try again.',
  done: 'Password updated.', login: 'Sign in', request: 'Request a new link',
} : {
  security: 'ความปลอดภัยบัญชี', title: 'ตั้งรหัสผ่านใหม่', password: 'รหัสผ่านใหม่', confirm: 'ยืนยันรหัสผ่าน',
  submit: 'ตั้งรหัสผ่านใหม่', saving: 'กำลังบันทึก…', mismatch: 'รหัสผ่านไม่ตรงกัน',
  length: 'ใช้รหัสผ่าน 12–1024 ตัวอักษร', invalid: 'ลิงก์ไม่ถูกต้อง หมดอายุ หรือถูกใช้แล้ว',
  retry: 'ยังยืนยันผลการตั้งรหัสผ่านไม่ได้ ลองเข้าสู่ระบบด้วยรหัสผ่านใหม่หรือกรุณาลองใหม่',
  done: 'ตั้งรหัสผ่านใหม่แล้ว', login: 'เข้าสู่ระบบ', request: 'ขอลิงก์ใหม่',
})
const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '')
const validToken = computed(() => token.value.length >= 32 && token.value.length <= 128)
const password = ref('')
const confirm = ref('')
const hydrated = ref(false)
const busy = ref(false)
const done = ref(false)
const expired = ref(false)
const failure = ref<'mismatch' | 'length' | 'retry' | null>(null)
const feedback = ref<HTMLElement>()
const confirmation = ref<HTMLInputElement>()
const passwordInput = ref<HTMLInputElement>()
const invalidLink = computed(() => !validToken.value || expired.value)

onMounted(async () => {
  hydrated.value = true
  if (invalidLink.value) {
    await nextTick()
    feedback.value?.focus()
  }
})
watch(token, () => {
  password.value = ''
  confirm.value = ''
  expired.value = false
  done.value = false
  failure.value = null
})
function clearValidation() {
  if (failure.value === 'mismatch' || failure.value === 'length') failure.value = null
}
async function submit() {
  if (!hydrated.value || busy.value || done.value || invalidLink.value) return
  const trigger = document.activeElement
  const submittedToken = token.value
  failure.value = null
  if (password.value.length < 12 || password.value.length > 1024) {
    failure.value = 'length'
    await nextTick()
    passwordInput.value?.focus()
    return
  }
  if (password.value !== confirm.value) {
    failure.value = 'mismatch'
    await nextTick()
    confirmation.value?.focus()
    return
  }
  busy.value = true
  try {
    await $api.postJson('v1/auth/password-reset', { token: submittedToken, password: password.value })
    if (token.value !== submittedToken) return
    password.value = ''
    confirm.value = ''
    done.value = true
  } catch (error) {
    if (token.value !== submittedToken) return
    if (error instanceof ApiRequestError && [400, 401].includes(error.status)) {
      password.value = ''
      confirm.value = ''
      expired.value = true
    } else {
      failure.value = 'retry'
    }
  } finally {
    busy.value = false
  }
  await nextTick()
  if (document.activeElement === trigger || document.activeElement === document.body) feedback.value?.focus()
}
</script>

<template>
  <AuthWorkspace :title="copy.title">
    <section class="auth-card" :lang="locale">
      <span class="eyebrow">{{ copy.security }}</span>
      <h1 class="page-title">{{ copy.title }}</h1>
      <div v-if="done" ref="feedback" class="form-success" role="status" tabindex="-1">
        {{ copy.done }} <NuxtLink :to="localePath('/auth/login')">{{ copy.login }}</NuxtLink>
      </div>
      <template v-else-if="invalidLink">
        <p ref="feedback" class="form-error" role="alert" tabindex="-1">{{ copy.invalid }}</p>
        <NuxtLink :to="localePath('/auth/recovery')">{{ copy.request }}</NuxtLink>
        <NuxtLink :to="localePath('/auth/login')">{{ copy.login }}</NuxtLink>
      </template>
      <template v-else>
        <form novalidate @submit.prevent="submit">
          <label class="form-field">{{ copy.password }}
            <input ref="passwordInput" v-model="password" type="password" autocomplete="new-password"
              minlength="12" maxlength="1024" required :disabled="!hydrated" :readonly="busy"
              :aria-invalid="failure === 'length'" :aria-describedby="failure === 'length' ? 'reset-error' : undefined" @input="clearValidation">
          </label>
          <label class="form-field">{{ copy.confirm }}
            <input ref="confirmation" v-model="confirm" type="password" autocomplete="new-password"
              minlength="12" maxlength="1024" required :disabled="!hydrated" :readonly="busy"
              :aria-invalid="failure === 'mismatch'" :aria-describedby="failure === 'mismatch' ? 'reset-error' : undefined" @input="clearValidation">
          </label>
          <p v-if="failure" id="reset-error" ref="feedback" class="form-error" role="alert" tabindex="-1">{{ copy[failure] }}</p>
          <button class="form-submit" type="submit" :disabled="!hydrated || busy">{{ busy ? copy.saving : copy.submit }}</button>
        </form>
        <NuxtLink v-if="failure === 'retry'" :to="localePath('/auth/login')">{{ copy.login }}</NuxtLink>
        <NuxtLink :to="localePath('/auth/recovery')">{{ copy.request }}</NuxtLink>
      </template>
    </section>
  </AuthWorkspace>
</template>

<style scoped>
.form-error { color: var(--danger, #b42318); }
.form-success { color: var(--success, #176b45); }
.auth-card a { display: inline-block; margin: 8px 12px 0 0; }
</style>
