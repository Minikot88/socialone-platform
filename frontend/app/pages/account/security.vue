<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../../components/CustomerSurface.vue'

type Security = { mfaEnabled: boolean; recoveryCodesRemaining: number }
type Enrollment = { methodId: string; secret: string }

const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData(
  'account-security',
  async () => {
    try { return await $api.getJson<Security>('v1/users/me/security') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const enrollment = ref<Enrollment>()
const code = ref('')
const recoveryCodes = ref<string[]>([])
const disabling = ref(false)
const password = ref('')
const disableCode = ref('')
const disableFailure = ref('')
const disableCompleted = ref(false)
const disableSuccessHeading = ref<HTMLHeadingElement>()
const signInAfterDisable = { path: '/auth/login', query: { returnTo: '/account/security' } }
const disableOpener = ref<HTMLButtonElement>()
const disableHeading = ref<HTMLHeadingElement>()
const disableAlert = ref<HTMLParagraphElement>()
const busy = ref(false)
const notice = ref('')
const failure = ref('')
const sixDigits = computed(() => /^[0-9]{6}$/.test(code.value))

async function start() {
  if (busy.value) return
  busy.value = true
  failure.value = ''
  try {
    enrollment.value = await $api.postJson('v1/auth/mfa/enroll', {})
  } catch (cause) {
    failure.value = cause instanceof ApiRequestError && cause.status === 401
      ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'
      : 'เริ่มตั้งค่า Authenticator ไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally {
    busy.value = false
  }
}

function cancelEnrollment() {
  enrollment.value = undefined
  code.value = ''
  failure.value = ''
}

async function confirmEnrollment() {
  if (!enrollment.value || !sixDigits.value || busy.value) return
  busy.value = true
  failure.value = ''
  try {
    const result = await $api.postJson<{ methodId: string; code: string }, { recoveryCodes: string[] }>(
      'v1/auth/mfa/confirm', { methodId: enrollment.value.methodId, code: code.value },
    )
    cancelEnrollment()
    recoveryCodes.value = result.recoveryCodes
    notice.value = 'เปิด MFA แล้ว'
    await refresh()
  } catch (cause) {
    failure.value = cause instanceof ApiRequestError && cause.status === 401
      ? 'รหัสยืนยันไม่ถูกต้อง กรุณาตรวจเวลาอุปกรณ์แล้วลองอีกครั้ง'
      : 'ยืนยัน Authenticator ไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally {
    busy.value = false
  }
}

async function copyCodes() {
  failure.value = ''
  try {
    await navigator.clipboard.writeText(recoveryCodes.value.join('\n'))
    notice.value = 'คัดลอก Recovery Codes แล้ว'
  } catch {
    failure.value = 'คัดลอกไม่สำเร็จ เลือกและคัดลอกรหัสจากรายการได้'
  }
}

async function openDisable() {
  disabling.value = true
  await nextTick()
  disableHeading.value?.focus()
}

function resetDisable() {
  disabling.value = false
  password.value = ''
  disableCode.value = ''
  disableFailure.value = ''
}

async function cancelDisable() {
  resetDisable()
  await nextTick()
  disableOpener.value?.focus()
}

async function disableMfa() {
  if (!password.value || disableCode.value.length < 6 || busy.value || disableCompleted.value) return
  busy.value = true
  disableFailure.value = ''
  try {
    await $api.postJson('v1/auth/mfa/disable', { password: password.value, code: disableCode.value })
  } catch (cause) {
    disableFailure.value = cause instanceof ApiRequestError && cause.status === 401
      ? 'ยืนยันตัวตนไม่สำเร็จ กรุณาตรวจรหัสผ่านและรหัสยืนยัน'
      : 'ปิด MFA ไม่สำเร็จ กรุณาลองอีกครั้ง'
    await nextTick()
    disableAlert.value?.focus()
    return
  } finally {
    busy.value = false
  }

  resetDisable()
  recoveryCodes.value = []
  disableCompleted.value = true
  await nextTick()
  disableSuccessHeading.value?.focus()
  try {
    await navigateTo(signInAfterDisable)
  } catch {
    // MFA is already disabled. The sign-in link remains available.
  }
}
</script>

<template>
  <CustomerSurface group="บัญชีลูกค้า" title="ความปลอดภัยบัญชี" subtitle="Account security" icon="user">
    <section class="account-page">
    <section v-if="disableCompleted" class="state-panel" aria-labelledby="mfa-disabled-title">
      <h2 id="mfa-disabled-title" ref="disableSuccessHeading" tabindex="-1">ปิด MFA แล้ว</h2>
      <p>เข้าสู่ระบบอีกครั้งเพื่อจัดการบัญชี</p>
      <NuxtLink :to="signInAfterDisable">เข้าสู่ระบบ</NuxtLink>
    </section>
    <p v-else-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดสถานะความปลอดภัย…</p>
    <div v-else-if="error?.statusCode === 401" class="account-locked" role="status" >
      <span class="locked-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></span>
      <h2>ความปลอดภัยบัญชี</h2><p>เข้าสู่ระบบเพื่อดูความปลอดภัยบัญชี</p>
      <NuxtLink class="locked-link" :to="{ path: '/auth/login', query: { returnTo: '/account/security' } }">เข้าสู่ระบบ</NuxtLink>
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <template v-if="error.statusCode === 401">
        เข้าสู่ระบบเพื่อดูความปลอดภัยบัญชี <NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else>
        โหลดข้อมูลไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <template v-else-if="data">
      <section class="security-card" aria-labelledby="authenticator-title">
        <h2 id="authenticator-title">Authenticator</h2>
        <p>สถานะ <strong>{{ data.mfaEnabled ? 'เปิดใช้งาน' : 'ยังไม่เปิดใช้งาน' }}</strong></p>
        <p v-if="data.mfaEnabled">Recovery Codes ที่ยังใช้ได้ {{ data.recoveryCodesRemaining }} รหัส</p>
        <button v-if="!data.mfaEnabled && !enrollment" type="button" class="form-submit" :disabled="busy" @click="start">ตั้งค่า Authenticator</button>
        <button v-if="data.mfaEnabled && !disabling" ref="disableOpener" type="button" class="button-secondary" :disabled="busy" @click="openDisable">ปิด MFA</button>
      </section>
      <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
      <p v-if="notice" class="state-panel" role="status">{{ notice }}</p>
      <form v-if="enrollment" class="security-card" @submit.prevent="confirmEnrollment">
        <h2>เชื่อมแอป Authenticator</h2>
        <p>เพิ่มคีย์นี้ในแอปแล้วกรอกรหัสปัจจุบันเพื่อยืนยัน</p>
        <code class="secret-key">{{ enrollment.secret }}</code>
        <label class="form-field">รหัส 6 หลัก
          <input v-model.trim="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" :readonly="busy" required>
        </label>
        <div class="security-actions">
          <button type="submit" class="form-submit" :disabled="busy || !sixDigits">ยืนยันและเปิด MFA</button>
          <button type="button" class="button-secondary" :disabled="busy" @click="cancelEnrollment">ยกเลิกการตั้งค่า</button>
        </div>
      </form>
      <section v-if="recoveryCodes.length" class="security-card" aria-labelledby="recovery-title">
        <h2 id="recovery-title">Recovery Codes</h2>
        <p>รหัสจะแสดงครั้งเดียว เก็บให้ครบก่อนปิดรายการ</p>
        <ul class="recovery-codes"><li v-for="item in recoveryCodes" :key="item"><code>{{ item }}</code></li></ul>
        <div class="security-actions">
          <button type="button" class="button-secondary" @click="copyCodes">คัดลอก Recovery Codes</button>
          <button type="button" class="button-secondary" @click="recoveryCodes = []">ซ่อนรหัส</button>
        </div>
      </section>
      <form v-if="disabling" class="security-card" aria-labelledby="disable-mfa-title" aria-describedby="disable-mfa-description" @submit.prevent="disableMfa">
        <h2 id="disable-mfa-title" ref="disableHeading" tabindex="-1">ยืนยันการปิด MFA</h2>
        <p id="disable-mfa-description">ระบบจะออกจากบัญชีหลังปิด MFA</p>
        <p v-if="disableFailure" ref="disableAlert" class="state-panel error-panel" role="alert" tabindex="-1">{{ disableFailure }}</p>
        <label class="form-field">รหัสผ่านปัจจุบัน
          <input v-model="password" type="password" autocomplete="current-password" maxlength="1024" :readonly="busy" required>
        </label>
        <label class="form-field">รหัส Authenticator หรือ Recovery Code
          <input v-model.trim="disableCode" autocomplete="one-time-code" minlength="6" maxlength="20" :readonly="busy" required>
        </label>
        <div class="security-actions">
          <button type="submit" class="form-submit" :disabled="busy || !password || disableCode.length < 6">ยืนยันปิด MFA</button>
          <button type="button" class="button-secondary" :disabled="busy" @click="cancelDisable">ยกเลิกการปิด MFA</button>
        </div>
      </form>
    </template>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.account-page { width: 100%; }
.account-locked { display: grid; justify-items: center; align-content: center; gap: 9px; min-height: 254px; padding: 24px 16px; text-align: center; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.locked-icon { display: grid; place-items: center; width: 66px; height: 66px; color: var(--primary-text); background: var(--surface-soft); border: 1px solid var(--border); border-radius: 15px; }
.locked-icon svg { width: 35px; height: 35px; }
.account-locked h2, .account-locked p { margin: 0; }
.account-locked h2 { font-size: 20px; font-weight: 700; }
.account-locked p { color: var(--muted); font-size: 14px; }
.locked-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 13px; border-radius: 7px; background: var(--primary); color: white; font-size: 14px; font-weight: 700; text-decoration: none; }
@media (max-width: 700px) { .account-locked { min-height: 220px; } }
.security-card { margin: 16px 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.security-card h2 { margin: 0 0 10px; font-size: 18px; }
.security-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.secret-key { display: block; overflow-wrap: anywhere; padding: 12px; border-radius: 7px; background: var(--surface-soft); user-select: all; }
.recovery-codes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 8px; overflow-wrap: anywhere; }
</style>
