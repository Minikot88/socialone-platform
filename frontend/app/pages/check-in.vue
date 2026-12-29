<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { checkInAllowed } from '~/utils/membership-view'

type CheckInEntry = { id: string; program_id?: string; checkin_date: string; points_awarded: string; replayed?: boolean }
type CheckInState = { available: boolean; today?: CheckInEntry | null; history?: CheckInEntry[]; program?: { id?: string; reward_enabled: boolean; timezone?: string } }

const { $api } = useNuxtApp()
const busy = ref(false)
const receipt = ref<CheckInEntry>()
const failure = ref('')
const sessionExpired = ref(false)
const sessionNotice = ref<HTMLElement>()
const signIn = { path: '/auth/login', query: { returnTo: '/check-in' } }
const { data, status, error, refresh } = await useAsyncData(
  'membership-check-in',
  async () => {
    try { return await $api.getJson<CheckInState>('v1/memberships/check-ins/me') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const today = computed(() => data.value?.today ?? receipt.value)
const canCheckIn = computed(() => !receipt.value && checkInAllowed(data.value))

// Use the program's calendar, matching the server's business date.
const week = computed(() => {
  const timezone = data.value?.program?.timezone ?? 'UTC'
  let parts: Intl.DateTimeFormatPart[]
  try { parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()) }
  catch { parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()) }
  const part = (name: string) => Number(parts.find(p => p.type === name)?.value)
  const current = new Date(Date.UTC(part('year'), part('month') - 1, part('day')))
  const todayKey = current.toISOString().slice(0, 10)
  const monday = new Date(current); monday.setUTCDate(current.getUTCDate() - ((current.getUTCDay() + 6) % 7))
  const programId = data.value?.program?.id
  const entries = [...(data.value?.history ?? []), ...(today.value ? [today.value] : [])]
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday); date.setUTCDate(monday.getUTCDate() + i)
    const key = date.toISOString().slice(0, 10)
    const recorded = entries.some(entry => (!entry.program_id || !programId || entry.program_id === programId) && entry.checkin_date.slice(0, 10) === key)
    return { key, recorded, current: key === todayKey, label: date.toLocaleDateString('th-TH', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }) }
  })
})

async function submit() {
  if (!canCheckIn.value || busy.value || sessionExpired.value) return
  busy.value = true
  failure.value = ''
  try {
    receipt.value = await $api.postJson<Record<string, never>, CheckInEntry>('v1/memberships/check-ins', {})
    await refresh()
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      sessionExpired.value = true
      await nextTick()
      sessionNotice.value?.querySelector('a')?.focus()
    } else failure.value = 'เช็กอินไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally {
    busy.value = false
  }
}
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="เช็กอินรายวัน" subtitle="Daily Check-in" icon="user">
    <template #heading><h1 class="page-title">เช็กอินรายวัน</h1></template>
  <section class="page-wrap" data-v49-screen="44">


    <section v-if="!sessionExpired && !receipt && (status === 'pending' || status === 'idle' || (error && error.statusCode !== 401))" class="checkin-card">
      <h2>เช็กอินประจำวัน</h2>
      <div class="checkin-week" aria-label="รอบเช็กอิน 7 วัน">
        <div v-for="day in 7" :key="day"><span>วันที่ {{ day }}</span><span aria-hidden="true">☆</span></div>
      </div>
      <p v-if="status === 'pending' || status === 'idle'" role="status">กำลังโหลดสถานะ…</p>
      <div v-else role="alert">โหลดสถานะเช็กอินไม่สำเร็จ
        <button type="button" class="button-secondary" @click="refresh()">ลองโหลดสถานะอีกครั้ง</button>
      </div>
      <button type="button" class="button-primary checkin-submit" disabled>เช็กอินวันนี้</button>
    </section>
    <section v-if="error?.statusCode === 401 || sessionExpired" ref="sessionNotice" :role="sessionExpired ? 'alert' : undefined" class="checkin-card">
      <h2>เช็กอินประจำวัน</h2>
      <div class="checkin-week" aria-label="รอบเช็กอิน 7 วัน">
        <div v-for="day in 7" :key="day"><span>วันที่ {{ day }}</span><span aria-hidden="true">☆</span></div>
      </div>
      <p>{{ sessionExpired ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'เข้าสู่ระบบเพื่อดูสถานะและเช็กอิน' }}</p>
      <NuxtLink class="button-primary checkin-submit" :to="signIn">เข้าสู่ระบบ</NuxtLink>
    </section>
    <section v-if="!sessionExpired && error?.statusCode !== 401 && ((status === 'success' && !error && data) || receipt)" class="checkin-card">
      <h2>เช็กอินประจำวัน</h2>
      <div v-if="data?.available" class="checkin-week" aria-label="ปฏิทินเช็กอินสัปดาห์นี้">
        <div v-for="(day, index) in week" :key="day.key" :class="{ 'is-today': day.current, 'is-recorded': day.recorded }" :title="day.label">
          <time :datetime="day.key" :aria-label="day.label">วันที่ {{ index + 1 }}</time>
          <span :aria-label="day.recorded ? 'เช็กอินแล้ว' : 'ยังไม่เช็กอิน'">{{ day.recorded ? '★' : '☆' }}</span>
        </div>
      </div>
      <div v-else class="checkin-week" aria-label="รอบเช็กอิน 7 วัน">
        <div v-for="day in 7" :key="day"><span>วันที่ {{ day }}</span><span aria-hidden="true">☆</span></div>
      </div>
      <p v-if="today" role="status">เช็กอินวันนี้แล้ว <template v-if="today.points_awarded !== '0'">· ได้รับ {{ today.points_awarded }} คะแนน</template></p>
      <p v-else-if="data?.available === false">โปรแกรมเช็กอินยังไม่เปิดใช้งาน</p>
      <p v-else-if="data?.program?.reward_enabled === false">โปรแกรมนี้บันทึกการเช็กอิน</p>
      <p v-if="failure" class="error-panel" role="alert">{{ failure }}</p>
      <p v-if="receipt && error" class="error-panel" role="alert">โหลดสถานะเช็กอินไม่สำเร็จ</p>
      <button type="button" class="button-primary checkin-submit" :disabled="busy || !canCheckIn || status === 'pending' || !!error" @click="submit">เช็กอินวันนี้</button>
      <section v-if="data?.history?.length">
        <h2>ประวัติเช็กอิน</h2>
        <ul><li v-for="entry in data.history" :key="entry.id"><time :datetime="entry.checkin_date">{{ new Date(entry.checkin_date).toLocaleDateString('th-TH', { timeZone: 'UTC' }) }}</time> · {{ entry.points_awarded }} คะแนน</li></ul>
      </section>
    </section>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.checkin-card { padding: 15px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.checkin-card h2 { font-size: 20px; font-weight: 800; margin: 0 0 12px; }
.checkin-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }
.checkin-week > div { display: grid; justify-items: center; align-content: center; min-height: 62px; border: 1px solid var(--border); border-radius: 8px; color: var(--muted); font-size: 14px; }
.checkin-week .is-today { border-color: var(--primary); }
.checkin-week .is-recorded { color: var(--primary-text); background: var(--surface-soft); }
.checkin-submit { min-height: 36px; padding: 0 12px; background: #205b9c; border: 1px solid #296db1; color: #fff; }
.checkin-submit:hover:not(:disabled) { background: #296db1; }
.checkin-submit:disabled { opacity: .6; cursor: not-allowed; }
.checkin-card > [role="alert"] { margin: 0 0 12px; color: var(--muted); }
@media (max-width: 700px) { .checkin-card { padding: 12px; } .checkin-week { gap: 4px; } .checkin-week > div { min-height: 50px; font-size: 11px; } }
</style>
