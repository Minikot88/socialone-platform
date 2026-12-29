<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { referralCodeFrom } from '~/utils/membership-view'

type Referral = { enabled: boolean; rewards_enabled: boolean; code: { code: string } | null; attributed: { status: string } | null }
const { $api } = useNuxtApp()
const input = ref('')
const busy = ref(false)
const message = ref('')
const failure = ref('')
const attributedNow = ref(false)
const sessionExpired = ref(false)
const sessionNotice = ref<HTMLElement>()
const signIn = { path: '/auth/login', query: { returnTo: '/referral' } }
const { data, status, error, refresh } = await useAsyncData(
  'membership-referrals',
  async () => {
    try { return await $api.getJson<Referral>('v1/memberships/referrals/me') }
    catch (cause) { return asNuxtApiError(cause) }
  }, { server: false },
)
const code = computed(() => referralCodeFrom(data.value))
const linked = computed(() => attributedNow.value || Boolean(data.value?.attributed))
const eligible = computed(() => status.value === 'success' && !error.value && data.value?.enabled === true && !busy.value && !sessionExpired.value)
const validCode = computed(() => /^[a-zA-Z0-9_-]{2,64}$/.test(input.value))

async function showSessionExpiry() {
  sessionExpired.value = true
  await nextTick()
  sessionNotice.value?.querySelector('a')?.focus()
}

async function createCode() {
  if (!eligible.value || code.value) return
  busy.value = true
  failure.value = ''
  message.value = ''
  try {
    await $api.postJson('v1/memberships/referrals/code', {})
    await refresh()
    if (code.value) message.value = 'รหัสแนะนำพร้อมใช้งาน'
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) await showSessionExpiry()
    else failure.value = 'สร้างรหัสแนะนำไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally {
    busy.value = false
  }
}

async function attributeCode() {
  if (!eligible.value || linked.value || !validCode.value) return
  busy.value = true
  failure.value = ''
  message.value = ''
  try {
    await $api.postJson('v1/memberships/referrals/attribute', { code: input.value })
    attributedNow.value = true
    input.value = ''
    message.value = 'เชื่อมรหัสแนะนำแล้ว'
    await refresh()
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      await showSessionExpiry()
    } else if (cause instanceof ApiRequestError && cause.status === 409) {
      await refresh()
      failure.value = linked.value ? 'บัญชีนี้เชื่อมรหัสแนะนำแล้ว' : 'เชื่อมรหัสแนะนำไม่สำเร็จ กรุณาตรวจสอบสถานะบัญชี'
    } else {
      failure.value = 'เชื่อมรหัสแนะนำไม่สำเร็จ กรุณาตรวจสอบรหัสแล้วลองอีกครั้ง'
    }
  } finally {
    busy.value = false
  }
}

async function copyCode() {
  if (!code.value) return
  failure.value = ''
  message.value = ''
  try {
    await navigator.clipboard.writeText(code.value)
    message.value = 'คัดลอกรหัสแนะนำแล้ว'
  } catch {
    failure.value = 'คัดลอกไม่สำเร็จ เลือกและคัดลอกจากรหัสแนะนำได้'
  }
}
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="แนะนำเพื่อน" subtitle="Referral" icon="user">
    <template #heading><h1 class="page-title">แนะนำเพื่อน</h1></template>
  <section class="page-wrap" data-v49-screen="43">


    <div class="referral-card referral-overview">
      <h2>แชร์รหัสแนะนำเพื่อน</h2>
      <p v-if="status === 'pending' || status === 'idle'" role="status">กำลังโหลดข้อมูลแนะนำ…</p>
      <template v-else-if="sessionExpired || error?.statusCode === 401">
        <div ref="sessionNotice" :role="sessionExpired ? 'alert' : undefined">
          <p :role="sessionExpired ? undefined : 'status'">{{ sessionExpired ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'เข้าสู่ระบบเพื่อดูหรือสร้างรหัสแนะนำ' }}</p>
          <NuxtLink class="button-secondary" :to="signIn">เข้าสู่ระบบ</NuxtLink>
        </div>
      </template>
      <div v-else-if="error" role="alert">
        โหลดข้อมูลแนะนำไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </div>
      <p v-else-if="!data?.enabled">โปรแกรมแนะนำเพื่อนยังไม่เปิดใช้งาน</p>
      <div v-else class="referral-actions">
        <code v-if="code">{{ code }}</code>
        <button v-if="code" type="button" class="button-secondary" @click="copyCode">คัดลอกรหัส</button>
        <button v-else type="button" class="form-submit" :disabled="!eligible" @click="createCode">สร้างรหัสแนะนำ</button>
      </div>
      <div class="referral-metrics" aria-label="ข้อมูลสรุป">
        <div><span>เพื่อนที่แนะนำ</span><strong>—</strong><small>ยังไม่มีข้อมูลสรุป</small></div>
        <div><span>รางวัล</span><strong>—</strong><small>ยังไม่มีข้อมูลสรุป</small></div>
      </div>
    </div>
    <section v-if="status === 'success' && !error && data?.enabled && !sessionExpired" class="referral-card">
      <h2>รหัสจากเพื่อน</h2>
      <p v-if="!data?.rewards_enabled" role="status">โปรแกรมยังปิดการให้รางวัล</p>
      <p v-if="linked">บัญชีนี้เชื่อมรหัสแนะนำแล้ว</p>
      <form v-else class="referral-actions" @submit.prevent="attributeCode">
        <label class="form-field">รหัสแนะนำ <input v-model.trim="input" autocomplete="off" :readonly="busy" required maxlength="64"></label>
        <button type="submit" class="button-secondary" :disabled="busy || !validCode">เชื่อมรหัส</button>
      </form>
    </section>
    <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
    <p v-if="message" class="state-panel" role="status">{{ message }}</p>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.page-wrap { max-width: 860px; margin: auto; }
.referral-card { margin: 16px 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.referral-card h2 { margin: 0 0 12px; font-size: 17px; }
.referral-actions { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; }
.referral-actions .form-field { flex: 1 0 min(230px, 100%); margin: 0; }
.referral-actions code { padding: 12px; border: 1px solid var(--border); border-radius: 8px; overflow-wrap: anywhere; }
.referral-overview p { color: var(--muted); }
.referral-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; border-top: 1px solid var(--border); margin-top: 14px; padding-top: 14px; }
.referral-metrics > div { display: grid; gap: 4px; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: linear-gradient(110deg, var(--surface), var(--surface-soft)); }
.referral-metrics span { font-size: 14px; font-weight: 700; }
.referral-metrics strong { font-size: 26px; }
.referral-metrics small { color: var(--muted); }
@media (max-width: 600px) { .referral-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
