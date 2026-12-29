<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { listingReportReasonLabels } from '../../../../utils/marketplace-listing-status'

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const listingPath = computed(() => `/marketplace/accounts/${encodeURIComponent(id.value)}`)
const reason = ref('')
const details = ref('')
const busy = ref(false)
const sent = ref(false)
const failure = ref<number>()
const blockedStatuses = new Set([401, 403, 404, 409])
const failureMessages = new Map([
  [400, 'ส่งรายงานไม่ได้ กรุณาตรวจเหตุผลและใช้ข้อความธรรมดาในรายละเอียด'],
  [401, 'เข้าสู่ระบบเพื่อรายงานประกาศ'],
  [403, 'บัญชีนี้ไม่มีสิทธิ์ส่งรายงาน'],
  [404, 'ไม่พบประกาศที่เผยแพร่'],
  [409, 'บัญชีนี้รายงานประกาศแล้ว'],
])
const blocked = computed(() => failure.value !== undefined && blockedStatuses.has(failure.value))
const interactive = ref(false)
onMounted(() => { interactive.value = true })
const failureNotice = ref<HTMLParagraphElement>()
const receipt = ref<HTMLParagraphElement>()
const signIn = computed(() => ({ path: '/auth/login', query: { returnTo: `${listingPath.value}/report` } }))

async function submit() {
  if (!interactive.value || busy.value || !reason.value || sent.value || blocked.value) return
  busy.value = true
  failure.value = undefined
  try {
    await $api.postJson(`v1/marketplace/listings/${encodeURIComponent(id.value)}/reports`, {
      reason_code: reason.value, details: details.value || undefined,
    })
    sent.value = true
  } catch (cause) {
    failure.value = cause instanceof ApiRequestError ? cause.status : 0
  } finally {
    busy.value = false
  }
  await nextTick()
  if (sent.value) receipt.value?.focus()
  else if (failure.value === 401) failureNotice.value?.querySelector('a')?.focus()
  else failureNotice.value?.focus()
}
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink :to="listingPath">รายละเอียดประกาศ</NuxtLink> / รายงานประกาศ</p>
    <header class="market-title-banner"><span aria-hidden="true" class="market-title-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></span><div><h1>รายงานประกาศ</h1><p>Report Listing</p></div></header>
    <p v-if="sent" ref="receipt" class="state-panel report-notice" role="status" tabindex="-1">รับรายงานแล้ว <NuxtLink to="/marketplace/accounts">กลับไปตลาด</NuxtLink></p>
    <div v-else class="report-layout"><form class="report-form" :aria-busy="busy" @submit.prevent="submit">
      <label class="form-field">เหตุผล
        <select v-model="reason" :disabled="!interactive || busy" required>
          <option value="">เลือกเหตุผล</option>
          <option v-for="(label, code) in listingReportReasonLabels" :key="code" :value="code">{{ label }}</option>
        </select>
      </label>
      <label class="form-field">รายละเอียด <textarea v-model.trim="details" aria-describedby="report-reference-hint" maxlength="2000" rows="5" :readonly="!interactive || busy" /></label>
      <p id="report-reference-hint" class="reference-hint">ระบุข้อมูลหรือ URL สำหรับอ้างอิงในรายละเอียดได้</p>
      <p v-if="failure !== undefined" ref="failureNotice" class="state-panel error-panel report-notice" role="alert" tabindex="-1">
        {{ failureMessages.get(failure) ?? 'ส่งรายงานไม่สำเร็จ กรุณาลองอีกครั้ง' }} <NuxtLink v-if="failure === 401" :to="signIn">เข้าสู่ระบบ</NuxtLink>
      </p>
      <div class="report-actions">
        <button type="submit" class="button-primary report-submit" :disabled="!interactive || busy || !reason || blocked">{{ busy ? 'กำลังส่งรายงาน…' : 'ส่งรายงาน' }}</button>
        <NuxtLink v-if="!busy" :to="listingPath" class="button-secondary">ยกเลิก</NuxtLink>
      </div>
    </form><aside class="report-help"><h2>ข้อควรทราบ</h2><p>ใช้แบบฟอร์มนี้เพื่อแจ้งปัญหาเกี่ยวกับประกาศ</p><NuxtLink class="button-secondary" to="/help">ศูนย์ช่วยเหลือ</NuxtLink></aside></div>
  </section>
</template>

<style scoped>
.report-form { max-width: 620px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.form-field select, .form-field textarea { width: 100%; min-width: 0; padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-soft); color: var(--text); }
.form-field textarea { resize: vertical; }
.reference-hint { margin: -6px 0 14px; color: var(--muted); font-size: 13px; }
.report-notice { flex-wrap: wrap; }
.report-actions { display: flex; flex-wrap: wrap; gap: 8px; }

.market-title-banner { display:flex; align-items:center; gap:14px; min-height:84px; padding:14px; margin:10px auto; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.market-title-icon { display:grid; place-items:center; width:38px; height:38px; border:1px solid var(--border); border-radius:9px; color:var(--primary-text); background:var(--surface); font-size:23px; }
.market-title-icon svg { width:22px; height:22px; }
.market-title-banner h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.market-title-banner p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.report-form, .contact-list li { border-radius:10px; padding:14px; } .report-form { max-width:731px; }
.market-title-banner { max-width:1160px; }
.report-layout { display:grid; grid-template-columns:minmax(0,1.75fr) minmax(0,1fr); gap:12px; max-width:1160px; margin:10px auto; align-items:start; }
.report-form { max-width:none; min-width:0; }
.report-help { padding:15px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.report-help h2 { margin:0; font-size:16px; }
@media(max-width:760px) { .report-layout { grid-template-columns:minmax(0,1fr); } }
</style>

<style scoped>
.report-actions { display:flex; flex-direction:column; gap:8px; }
.report-submit { width:100%; min-height:40px; border:1px solid var(--primary); background:var(--primary); color:white; }
.report-actions a { align-self:flex-start; }
.reference-hint { border:1px solid var(--border); border-left:3px solid var(--primary); border-radius:6px; padding:8px 10px; background:var(--surface-soft); }
.report-help { background:linear-gradient(110deg,var(--surface-soft),var(--surface)); }
.report-help p { margin:8px 0; color:var(--muted); }
.form-field textarea { min-height:76px; }
@media(max-width:760px) { .report-form, .report-help { padding:12px; } }
</style>
