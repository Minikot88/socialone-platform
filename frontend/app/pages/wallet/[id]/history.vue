<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../../components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

type Entry = {
  id: string
  entry_side: string
  amount_minor: string
  currency_code: string
  created_at: string
  relatedTransactionId?: { transaction_type?: string; description?: string }
}
type Page = { data: Entry[]; total: number }

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const pageSize = 25
const page = ref(1)
const ready = ref(false)
const historyHeading = ref<HTMLHeadingElement>()
const errorPanel = ref<HTMLDivElement>()
watch(id, () => { page.value = 1 }, { flush: 'sync' })
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `wallet-history:${id.value}:${page.value}`,
  () => $api.listMyFinanceWalletEntries<Page>(id.value, `page=${page.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
)
const errorStatus = computed(() => error.value?.statusCode)
const hasNext = computed(() => data.value !== undefined && page.value * pageSize < (data.value?.total ?? 0))

const search = ref('')
const sort = ref<'newest' | 'oldest'>('newest')
const visibleEntries = computed(() => {
  const query = search.value.trim().toLowerCase()
  return [...(data.value?.data ?? [])].filter(entry => !query || [entry.id, entry.entry_side, entry.relatedTransactionId?.transaction_type, entry.relatedTransactionId?.description, entry.currency_code].some(value => value?.toLowerCase().includes(query)))
    .sort((a, b) => sort.value === 'newest' ? b.created_at.localeCompare(a.created_at) : a.created_at.localeCompare(b.created_at))
})
watch([id, page], () => { search.value = '' })
watch(status, (state) => {
  if (ready.value && state === 'error' && document.activeElement === historyHeading.value) {
    errorPanel.value?.focus()
  }
}, { flush: 'post' })

function changePage(next: number) {
  historyHeading.value?.focus()
  page.value = next
}

function retryHistory() {
  historyHeading.value?.focus()
  return refresh()
}
</script>

<template>
  <CustomerSurface wide group="การเงินและคำสั่งซื้อ" title="ประวัติธุรกรรม" subtitle="Transaction History" icon="wallet">
    <template #heading><h1 ref="historyHeading" class="page-title" tabindex="-1">ประวัติธุรกรรม</h1></template>
  <section class="page-wrap" :aria-busy="status === 'pending'">


    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายการ…</div>
    <section v-else-if="errorStatus === 401" class="history-panel" aria-label="รายการธุรกรรม">
      <div class="history-tools">
        <input type="search" placeholder="ค้นหาในรายการ" aria-label="ค้นหาธุรกรรม" disabled>
        <select aria-label="เรียงรายการ" disabled><option>ล่าสุด</option></select>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr><th scope="col">รหัสธุรกรรม</th><th scope="col">ประเภท</th><th scope="col">ยอดเครดิต</th><th scope="col">วันที่</th><th scope="col">ด้านบัญชี</th></tr></thead>
          <tbody><tr><td colspan="5" class="empty-row">
            <div class="history-gate" role="status"><p>เข้าสู่ระบบเพื่อดูประวัติ</p>
              <NuxtLink class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
            </div>
          </td></tr></tbody>
        </table>
      </div>
    </section>
    <div v-else-if="error" ref="errorPanel" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="errorStatus === 401">เข้าสู่ระบบเพื่อดูประวัติ <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink></template>
      <template v-else-if="errorStatus === 404">ไม่พบ Wallet สำหรับบัญชีนี้</template>
      <template v-else>อ่านประวัติไม่สำเร็จ <button type="button" class="button-secondary" :disabled="!ready" @click="retryHistory">ลองอีกครั้ง</button></template>
    </div>
    <section v-else class="history-panel" aria-label="รายการธุรกรรม">
      <div class="history-tools">
        <input v-model="search" type="search" placeholder="ค้นหาในหน้านี้" aria-label="ค้นหาธุรกรรมในหน้านี้">
        <select v-model="sort" aria-label="เรียงรายการในหน้านี้"><option value="newest">ล่าสุด</option><option value="oldest">เก่าสุด</option></select>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr><th scope="col">รหัสธุรกรรม</th><th scope="col">ประเภท</th><th scope="col">ยอดเครดิต</th><th scope="col" :aria-sort="sort === 'newest' ? 'descending' : 'ascending'">วันที่</th><th scope="col">ด้านบัญชี</th></tr></thead>
          <tbody>
            <tr v-for="entry in visibleEntries" :key="entry.id">
              <td>{{ entry.id }}</td><td>{{ entry.relatedTransactionId?.description ?? entry.relatedTransactionId?.transaction_type ?? 'รายการ Wallet' }}</td>
              <td>{{ formatMinorUnits(entry.amount_minor, entry.currency_code) }}</td>
              <td><time :datetime="entry.created_at">{{ new Date(entry.created_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) }}</time></td><td>{{ entry.entry_side }}</td>
            </tr>
            <tr v-if="!visibleEntries.length"><td colspan="5" class="empty-row">{{ search ? 'ไม่พบรายการที่ตรงกับคำค้นในหน้านี้' : 'ยังไม่มีรายการ · เริ่มใช้งานจากเมนูที่เกี่ยวข้อง' }}</td></tr>
          </tbody>
        </table>
      </div>
      <p class="history-count">ทั้งหมด {{ data?.total ?? 0 }} รายการ</p>
    </section>
    <nav v-if="data?.total || page > 1" class="pager" aria-label="หน้าประวัติ Wallet">
      <button type="button" class="button-secondary" :disabled="!ready || page <= 1 || status === 'pending'" @click="changePage(page - 1)">ก่อนหน้า</button>
      <span aria-live="polite">หน้า {{ page }}</span>
      <button type="button" class="button-secondary" :disabled="!ready || !hasNext || status !== 'success'" @click="changePage(page + 1)">ถัดไป</button>
    </nav>
    <NuxtLink v-if="status === 'success'" class="button-primary funding-link" :to="'/wallet/deposit'">สถานะการเติมเครดิต</NuxtLink>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.history-panel { padding: 15px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.history-tools { display: flex; gap: 10px; margin-bottom: 12px; }
.history-tools input, .history-tools select { min-height: 36px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); color: var(--text); }
.history-tools input { flex: 1; min-width: 0; }
.table-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: start; font-size: 14px; }
th, td { text-align: start; padding: 10px 12px; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
th { background: var(--surface-soft); font-weight: 700; }
.empty-row { text-align: center; height: 75px; color: var(--muted); border: 0; }
.history-count { margin: 10px 0 0; font-size: 13px; color: var(--muted); }
.pager { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 14px; margin-top: 18px; }
.funding-link { margin-top: 10px; background: #205b9c; color: white; padding: 6px 12px; min-height: 36px; }
@media (max-width: 700px) { .history-panel { padding: 10px; } table { min-width: 570px; } }
</style>

<style scoped>
.history-gate { display:grid; justify-items:center; gap:8px; padding:12px 8px; color:var(--muted); text-align:center; }
.history-gate p { margin:0; }
@media(max-width:700px) { .history-tools { flex-direction:column; gap:8px; } }
</style>
