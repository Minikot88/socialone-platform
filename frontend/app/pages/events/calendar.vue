<script setup lang="ts">
import PublicContentHeader from '../../components/PublicContentHeader.vue'
import { ApiRequestError } from '@socialone/api-client'

type Entry = {
  id: string
  slug: string
  body?: { title?: string; summary?: string }
  starts_at?: string
  ends_at?: string
}
type CalendarDate = { year: number; month: number; day: number }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const monthKeyPattern = /^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/u
const activeLocale = computed(() => locale.value === 'en' ? 'en-GB' : 'th-TH')
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  title: 'Event Calendar', events: 'Events', previous: 'Previous month', next: 'Next month',
  loading: 'Loading the calendar…', failed: 'Could not load the calendar.', unavailable: 'Could not connect to the calendar.',
  retry: 'Try again', empty: 'No published events are scheduled this month.',
  days: [
    ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'],
    ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday'],
  ],
} : {
  title: 'ปฏิทินกิจกรรม', events: 'อีเวนต์', previous: 'เดือนก่อน', next: 'เดือนถัดไป',
  loading: 'กำลังโหลดปฏิทิน…', failed: 'โหลดปฏิทินไม่สำเร็จ', unavailable: 'เชื่อมต่อระบบไม่ได้',
  retry: 'ลองอีกครั้ง', empty: 'ไม่มีอีเวนต์ที่กำหนดเวลาในเดือนนี้',
  days: [
    ['จ', 'วันจันทร์'], ['อ', 'วันอังคาร'], ['พ', 'วันพุธ'], ['พฤ', 'วันพฤหัสบดี'],
    ['ศ', 'วันศุกร์'], ['ส', 'วันเสาร์'], ['อา', 'วันอาทิตย์'],
  ],
})

const bangkokDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok', year: 'numeric', month: 'numeric', day: 'numeric',
})
function dateInBangkok(value: Date): CalendarDate {
  const parts = bangkokDate.formatToParts(value)
  const part = (type: 'year' | 'month' | 'day') => Number(parts.find(entry => entry.type === type)?.value)
  return { year: part('year'), month: part('month'), day: part('day') }
}
function dateInUtc(year: number, monthIndex: number, day = 1) {
  const date = new Date(0)
  date.setUTCFullYear(year, monthIndex, day)
  return date
}
const today = dateInBangkok(new Date())
const month = computed(() => {
  const selected = route.query.month
  return typeof selected === 'string' && monthKeyPattern.test(selected)
    ? new Date(`${selected}-01T00:00:00.000Z`)
    : dateInUtc(today.year, today.month - 1)
})
const year = computed(() => month.value.getUTCFullYear())
const monthIndex = computed(() => month.value.getUTCMonth())
const firstMonth = computed(() => year.value === 1 && monthIndex.value === 0)
const lastMonth = computed(() => year.value === 9999 && monthIndex.value === 11)
const monthLabel = computed(() => new Intl.DateTimeFormat(activeLocale.value, {
  month: 'long', year: 'numeric', timeZone: 'UTC',
}).format(month.value))
const dayLabel = computed(() => new Intl.DateTimeFormat(activeLocale.value, {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
}))
const weeks = computed(() => {
  const count = dateInUtc(year.value, monthIndex.value + 1, 0).getUTCDate()
  const offset = (month.value.getUTCDay() + 6) % 7
  return Array.from({ length: Math.ceil((offset + count) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - offset + 1
      return day >= 1 && day <= count ? { day, date: dateInUtc(year.value, monthIndex.value, day) } : null
    }),
  )
})
const { data, status, error, refresh } = await useAsyncData<{ data?: Entry[]; total?: number }>(
  'event-calendar',
  () => $api.getJson('v1/content/activities?type=event&page=1&pageSize=100&sort=start_date'),
)
const eventsByDay = computed(() => {
  const index = new Map<number, Entry[]>()
  for (const event of data.value?.data ?? []) {
    if (!event.starts_at) continue
    const starts = new Date(event.starts_at)
    if (!Number.isFinite(starts.getTime())) continue
    const date = dateInBangkok(starts)
    if (date.year !== year.value || date.month - 1 !== monthIndex.value) continue
    const events = index.get(date.day) ?? []
    events.push(event)
    index.set(date.day, events)
  }
  return index
})
const ready = ref(false)
const title = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
onMounted(() => { ready.value = true })
useSeoMeta({ title: () => copy.value.title })
const monthKey = computed(() => String(year.value).padStart(4, '0') + '-' + String(monthIndex.value + 1).padStart(2, '0'))
function selectMonth(event: Event) {
  const selected = (event.target as HTMLInputElement).value
  if (!ready.value || !monthKeyPattern.test(selected)) return
  return router.push({ path: route.path, query: { ...route.query, month: selected }, hash: route.hash })
}
function move(change: -1 | 1) {
  const selected = dateInUtc(year.value, monthIndex.value + change).toISOString().slice(0, 7)
  if (!monthKeyPattern.test(selected)) return
  return router.push({ path: route.path, query: { ...route.query, month: selected }, hash: route.hash })
}
async function retryCalendar() {
  if (!ready.value) return
  await refresh()
  await nextTick()
  if (document.activeElement === document.body) (retryButton.value ?? title.value)?.focus()
}
</script>

<template>
  <section class="calendar-page" :lang="locale" data-v49-screen="60">
    <PublicContentHeader group="ข่าวสารและช่วยเหลือ" :title="copy.title" subtitle="Event Calendar">
      <h1 ref="title" class="page-title" tabindex="-1">{{ copy.title }}</h1>
    </PublicContentHeader>
    <div class="calendar-card">
      <div class="month-nav">
        <h2 id="current-month" aria-live="polite">{{ monthLabel }}</h2>
        <details class="month-picker" @keydown.esc="($event.currentTarget as HTMLDetailsElement).open = false">
          <summary>{{ english ? 'Select month' : 'เลือกเดือน' }}</summary>
          <div class="month-picker-panel">
            <label>{{ english ? 'Month' : 'เดือน' }}
              <input type="month" :value="monthKey" :disabled="!ready" @change="selectMonth">
            </label>
            <div class="month-picker-actions">
              <button type="button" :disabled="!ready || firstMonth" @click="move(-1)">{{ copy.previous }}</button>
              <button type="button" :disabled="!ready || lastMonth" @click="move(1)">{{ copy.next }}</button>
            </div>
          </div>
        </details>
      </div>
      <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
      <div v-else-if="error" class="state-panel error-panel" role="alert">
        {{ error instanceof ApiRequestError ? copy.failed : copy.unavailable }}
        <button ref="retryButton" class="button-secondary" type="button" :disabled="!ready" @click="retryCalendar">{{ copy.retry }}</button>
      </div>
      <template v-else>
        <table aria-labelledby="current-month">
          <thead>
            <tr>
              <th v-for="[short, full] in copy.days" :key="full" scope="col" :abbr="full">
                <span aria-hidden="true">{{ short?.replace(/\./g, '') }}</span><span class="sr-only">{{ full }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(week, index) in weeks" :key="index">
              <td v-for="(cell, dayIndex) in week" :key="dayIndex" :class="{ blank: !cell, 'has-events': cell && eventsByDay.has(cell.day) }">
                <template v-if="cell">
                  <time :datetime="cell.date.toISOString().slice(0, 10)" :aria-label="dayLabel.format(cell.date)">{{ cell.day }}</time>
                  <NuxtLink
                    v-for="event in eventsByDay.get(cell.day) ?? []" :key="event.id"
                    :to="localePath('/events/' + encodeURIComponent(event.slug))">{{ event.body?.title ?? event.slug }}</NuxtLink>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!eventsByDay.size" class="calendar-empty" role="status">{{ copy.empty }}</p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
.calendar-page { width:100%; }
.calendar-card { width:min(1000px, 100%); margin:10px auto 30px; padding:6px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.month-nav { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 8px 0; }
.month-nav h2 { display:flex; align-items:center; gap:8px; margin:0; font-size:22px; line-height:1.3; font-weight:750; }
.month-nav h2::before { content:''; width:9px; height:9px; flex:none; border-radius:2px; background:var(--primary); transform:rotate(45deg); }
.month-picker { position:relative; flex:none; }
.month-picker summary { list-style:none; cursor:pointer; padding:5px 9px; border:1px solid var(--border); border-radius:6px; background:var(--surface-soft); color:var(--primary-text); font-size:13px; font-weight:700; }
.month-picker summary::-webkit-details-marker { display:none; }
.month-picker-panel { position:absolute; z-index:3; right:0; top:calc(100% + 5px); width:220px; padding:12px; border:1px solid var(--border); border-radius:8px; background:var(--surface); box-shadow:0 4px 14px #0002; }
.month-picker-panel label { display:grid; gap:4px; font-size:14px; }
.month-picker-panel input { width:100%; min-width:0; padding:6px; color:var(--text); background:var(--surface); border:1px solid var(--border); border-radius:6px; }
.month-picker-actions { display:flex; gap:6px; margin-top:8px; }
.month-picker-actions button { flex:1; padding:5px; border:1px solid var(--border); border-radius:6px; color:var(--text); background:var(--surface-soft); font-size:13px; cursor:pointer; }
.calendar-card table { width:100%; table-layout:fixed; border-collapse:separate; border-spacing:8px; }
.calendar-card th, .calendar-card td { height:60px; border:1px solid var(--border); border-radius:7px; padding:9px 4px; text-align:center; vertical-align:top; font-size:14px; background:var(--surface); }
.calendar-card th { color:var(--muted); font-weight:500; }
.calendar-card td.blank { border-color:transparent; background:transparent; }
.calendar-card td.has-events { border-color:var(--primary); background:var(--surface-soft); }
.calendar-card time { display:block; font-weight:500; }
.calendar-card td a { display:block; margin-top:4px; color:var(--primary-text); font-size:12px; text-decoration:underline; overflow-wrap:anywhere; }
.calendar-empty { margin:0 8px 8px; color:var(--muted); font-size:13px; }
@media (max-width:600px) {
  .calendar-card { padding:4px; margin-bottom:24px; }
  .month-nav { padding:6px 6px 0; }
  .month-nav h2 { font-size:17px; gap:6px; }
  .calendar-card table { border-spacing:4px; }
  .calendar-card th, .calendar-card td { height:44px; padding:5px 1px; font-size:12px; }
  .calendar-card td a { font-size:11px; }
  .calendar-empty { margin:0 6px 6px; }
}
</style>
