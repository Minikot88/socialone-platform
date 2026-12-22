<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import { thaiDate } from '../../../services/market'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'

type Entry = { provider: string; action: string; outcome: string; created: string }
type Snapshot = { providers: { id: string; name: string }[]; sync: Record<string, Entry[]>; errors: Entry[] }
const session = useSession()
const { locale } = useI18n()
const text = (th: string, en: string) => locale.value === 'th' ? th : en
const allowed = computed(() => session.account?.permissions.includes('provider') === true)
const data = ref<Snapshot>()
const provider = ref('')
const outcome = ref('')
const busy = ref(false)
const error = ref('')
const allEntries = computed(() => Object.entries(data.value?.sync ?? {}).flatMap(([provider, rows]) => rows.map(row => ({ ...row, provider }))))
const entries = computed(() => allEntries.value
  .filter(item => (!provider.value || item.provider === provider.value) && (!outcome.value || item.outcome === outcome.value))
  .sort((a, b) => b.created.localeCompare(a.created)))
const outcomes = computed(() => [...new Set(allEntries.value.map(item => item.outcome))])
async function load() {
  if (!allowed.value || busy.value) return
  busy.value = true; error.value = ''
  try { data.value = await api<Snapshot>('admin-center/provider-operations') }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
onMounted(load)
</script>

<template>
  <header class="page-heading"><h1>{{ text('ประวัติการซิงก์','Sync history') }}</h1><LocaleLink to="/admin">{{ text('กลับศูนย์จัดการ','Back to admin') }}</LocaleLink></header>
  <p v-if="!allowed" role="alert">{{ text('ไม่มีสิทธิ์เข้าถึง','Access denied') }}</p>
  <section v-else class="surface sync-history" :aria-busy="busy">
    <form class="button-row" @submit.prevent="load">
      <label>Provider<select v-model="provider"><option value="">All</option><option v-for="item in data?.providers" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
      <label>{{ text('ผลลัพธ์','Outcome') }}<select v-model="outcome"><option value="">All</option><option v-for="item in outcomes" :key="item">{{ item }}</option></select></label>
      <button :disabled="busy">{{ text('โหลดใหม่','Refresh') }}</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="busy" role="status">{{ text('กำลังโหลด','Loading') }}</p>
    <p v-else-if="!entries.length" role="status">{{ text('ไม่มีประวัติการซิงก์','No synchronization history') }}</p>
    <div v-else class="sync-table"><table><thead><tr><th>Provider</th><th>Action</th><th>Outcome</th><th>Time</th></tr></thead>
      <tbody><tr v-for="(item, index) in entries" :key="index"><td>{{ item.provider }}</td><td>{{ item.action }}</td><td>{{ item.outcome }}</td><td>{{ thaiDate(item.created) }}</td></tr></tbody></table></div>
  </section>
</template>

<style scoped>
.sync-history { display: grid; gap: 1rem; }
.sync-table { max-inline-size: 100%; overflow: auto; }
.sync-table table { inline-size: 100%; border-collapse: collapse; }
.sync-table :is(th,td) { padding: .5rem; border-block-end: 1px solid var(--border); text-align: start; }
</style>
