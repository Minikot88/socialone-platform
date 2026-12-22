<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

type Provider = {
  id: string; name: string; mode: string; configured: boolean; enabled: boolean
  schedule_enabled: boolean | null; health: string; last_sync: string | null; last_sync_outcome: string | null
  live_dispatch: false; local_allowed?: boolean; interval_minutes: number | null
  next_run_at: string | null; last_attempt_at: string | null; last_outcome: string | null
}
type History = { provider: string; action: string; outcome: string; created: string; item?: number; previous?: number | null; current?: number | null }
type Snapshot = { providers: Provider[]; sync: Record<string, History[]>; price_changes: History[]; errors: History[]; mode: string; live_calls: false }
const session = useSession()
const snapshot = ref<Snapshot>()
const error = ref('')
const status = ref('')
const busy = ref(false)
const intervals = ref<Record<string, number>>({ '24term': 60, '24social': 60 })
const schedules = ref<Record<string, boolean>>({ '24term': false, '24social': false })

async function load() {
  error.value = ''
  try {
    snapshot.value = await api<Snapshot>('admin-center/provider-operations')
    for (const provider of snapshot.value.providers) {
      intervals.value[provider.id] = provider.interval_minutes ?? 60
      schedules.value[provider.id] = provider.schedule_enabled === true
    }
  } catch (failure) { error.value = (failure as Error).message }
}

async function saveSchedule(provider: Provider) {
  if (busy.value || !['24social','24term'].includes(provider.id)) return
  if (schedules.value[provider.id] && (!provider.configured || !provider.enabled)) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api('admin-center/providers/schedule', {
      body: { provider: provider.id, enabled: schedules.value[provider.id], interval_minutes: intervals.value[provider.id] },
      csrf: session.account?.csrf,
    })
    status.value = 'บันทึกตารางซิงก์แล้ว'
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}

onMounted(() => load())
</script>

<template>
  <section class="surface space-y-5" aria-labelledby="provider-operations-title">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div><h2 id="provider-operations-title">ระบบผู้ให้บริการ</h2><p>สถานะจากการตั้งค่าในเครื่องและประวัติฐานข้อมูล · {{ snapshot?.mode ?? 'กำลังโหลด' }}</p></div>
      <button type="button" :disabled="busy" @click="load">โหลดสถานะ</button>
    </header>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
    <p v-if="snapshot" class="text-sm">ข้อมูลนี้อ่านจากระบบในเครื่อง ไม่มีการเรียก Provider สด</p>
    <div v-if="snapshot" class="grid gap-4 lg:grid-cols-2">
      <article v-for="provider in snapshot.providers" :key="provider.id" class="surface space-y-3">
        <h3>{{ provider.name }} · {{ provider.id }}</h3>
        <dl class="grid grid-cols-2 gap-2"><dt>Credential</dt><dd>{{ provider.configured ? 'ตั้งค่าแล้ว' : 'ยังไม่ตั้งค่า' }}</dd>
          <dt>สิทธิ์อ่าน</dt><dd>{{ provider.enabled ? 'เปิด' : 'ปิด' }}</dd><dt>การส่งคำขอ</dt><dd>ปิดในหน้านี้</dd>
          <dt>สถานะการเชื่อมต่อจากประวัติ</dt><dd>{{ provider.health }}</dd>
          <dt>ซิงก์ล่าสุด</dt><dd>{{ provider.last_sync ?? 'ยังไม่มีข้อมูล' }} · {{ provider.last_sync_outcome ?? '—' }}</dd>
          <dt>รอบตามตารางล่าสุด</dt><dd>{{ provider.last_attempt_at ?? 'ยังไม่มีข้อมูล' }}</dd>
          <dt>ผลล่าสุด</dt><dd>{{ provider.last_outcome ?? 'ยังไม่มีข้อมูล' }}</dd>
          <dt>รอบถัดไป</dt><dd>{{ provider.next_run_at ?? 'ยังไม่กำหนด' }}</dd></dl>
        <form v-if="['24term','24social'].includes(provider.id)" class="flex flex-wrap items-end gap-3"  @submit.prevent="saveSchedule(provider)">
          <label class="inline-choice"><input v-model="schedules[provider.id]" type="checkbox" :disabled="busy || (!provider.schedule_enabled && (!provider.configured || !provider.enabled))"> เปิดตารางซิงก์</label>
          <label>ช่วงเวลา (นาที)<input v-model.number="intervals[provider.id]" type="number" min="5" max="1440" step="1" required :disabled="busy || (schedules[provider.id] && (!provider.configured || !provider.enabled))"></label>
          <button type="submit" :disabled="busy || (schedules[provider.id] && (!provider.configured || !provider.enabled))">บันทึกตาราง</button>
        </form>
        <h4>ประวัติซิงก์</h4><ul><li v-for="(entry, index) in snapshot.sync[provider.id] ?? []" :key="index">{{ entry.created }} · {{ entry.action }} · {{ entry.outcome }}</li><li v-if="!snapshot.sync[provider.id]?.length">ยังไม่มีประวัติ</li></ul>
      </article>
    </div>
    <div v-if="snapshot" class="grid gap-4 lg:grid-cols-2">
      <section><h3>การเปลี่ยนแปลงราคา</h3><ul><li v-for="(entry, index) in snapshot.price_changes" :key="index">{{ entry.created }} · {{ entry.provider }} · #{{ entry.item }} · {{ entry.previous ?? '—' }} → {{ entry.current ?? '—' }}</li><li v-if="!snapshot.price_changes.length">ยังไม่มีประวัติราคา</li></ul></section>
      <section><h3>ประวัติข้อผิดพลาด</h3><ul><li v-for="(entry, index) in snapshot.errors" :key="index">{{ entry.created }} · {{ entry.provider }} · {{ entry.action }} · {{ entry.outcome }}</li><li v-if="!snapshot.errors.length">ไม่พบข้อผิดพลาด</li></ul></section>
    </div>
  </section>
</template>
