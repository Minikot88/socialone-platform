<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

type Refund = { id: string; order_id: string | null; amount_minor: string; currency_code: string; status: string; reason: string; created_at: string }
const refundStatuses: Record<string, string> = {
  requested: 'ส่งคำขอแล้ว',
  approved: 'อนุมัติแล้ว',
  processing: 'กำลังดำเนินการ',
  unknown: 'รอตรวจสอบสถานะ',
  succeeded: 'คืนเงินสำเร็จ',
  failed: 'คืนเงินไม่สำเร็จ',
  rejected: 'ปฏิเสธคำขอ',
}

const { $api } = useNuxtApp()
const page = ref(1)
const pageSize = 25
const search = ref('')
const sort = ref<'newest' | 'oldest'>('newest')
const heading = ref<HTMLHeadingElement>()
const errorPanel = ref<HTMLDivElement>()
const retryButton = ref<HTMLButtonElement>()
const { data, status, error, refresh } = await useAsyncData(
  () => 'refunds:' + page.value,
  async () => {
    try { return await $api.listMyFinanceRefunds<{ data: Refund[]; total: number }>('page=' + page.value + '&pageSize=' + pageSize) }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const ready = computed(() => status.value === 'success' && !error.value && !!data.value)
const accessDenied = computed(() => error.value?.statusCode === 401 || error.value?.statusCode === 403)
watch(accessDenied, denied => {
  if (denied) {
    search.value = ''
    sort.value = 'newest'
  }
})
const pages = computed(() => status.value === 'success' ? Math.ceil((data.value?.total ?? 0) / pageSize) : 0)
const showPager = computed(() => !accessDenied.value && (page.value > 1 || pages.value > 1))

// The customer endpoint returns newest first and does not filter refunds by query.
// Search and ordering apply to the loaded page only.
const visibleRefunds = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  const rows = (data.value?.data ?? []).filter(item => !query || [
    item.id, item.order_id ?? '', item.reason, item.status, refundStatuses[item.status] ?? '',
    item.amount_minor, item.currency_code,
  ].some(value => value.toLocaleLowerCase().includes(query)))
  return rows.sort((a, b) => (sort.value === 'newest' ? -1 : 1)
    * (a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)))
})

function changePage(nextPage: number) {
  if (nextPage < 1 || nextPage > pages.value) return
  search.value = ''
  heading.value?.focus()
  page.value = nextPage
}

async function retryHistory() {
  const currentPage = page.value
  await refresh()
  await nextTick()
  if (page.value !== currentPage || !heading.value?.isConnected) return
  const active = document.activeElement
  if (active !== document.body && active !== retryButton.value) return
  if (error.value) (retryButton.value ?? errorPanel.value)?.focus()
  else heading.value.focus()
}
</script>

<template>
  <CustomerSurface wide group="การเงินและคำสั่งซื้อ" title="ประวัติการคืนเงิน" subtitle="Refund History" icon="wallet">
    <template #heading><h1 ref="heading" class="page-title" tabindex="-1">ประวัติการคืนเงิน</h1></template>
    <section class="refund-history" aria-label="รายการคืนเงิน">
      <div class="refund-panel">
        <div class="refund-toolbar">
          <input v-model.trim="search" type="search" maxlength="120" placeholder="ค้นหาในรายการ" aria-label="ค้นหารายการคืนเงินในหน้านี้" :disabled="!ready">
          <select v-model="sort" aria-label="เรียงรายการคืนเงินในหน้านี้" :disabled="!ready">
            <option value="newest">ล่าสุด</option>
            <option value="oldest">เก่าสุด</option>
          </select>
        </div>
        <p v-if="ready && (pages > 1 || search || sort !== 'newest')" class="filter-help">ค้นหาและเรียงลำดับเฉพาะรายการในหน้านี้</p>
        <div class="refund-table-wrap">
          <table :class="{ 'is-empty': !ready || !visibleRefunds.length }">
            <thead><tr>
              <th scope="col">รหัสคืนเงิน</th><th scope="col">คำสั่งซื้อ</th><th scope="col">จำนวนเงินคืน</th>
              <th scope="col">สถานะ</th><th scope="col">จัดการ</th>
            </tr></thead>
            <tbody>
              <tr v-if="!ready || !visibleRefunds.length"><td colspan="5" class="empty-cell">
                <p v-if="status === 'pending' || status === 'idle'" role="status">กำลังโหลดประวัติ…</p>
                <div v-else-if="error" ref="errorPanel" role="alert" tabindex="-1">
                  <template v-if="error.statusCode === 401">
                    <p>เข้าสู่ระบบเพื่อดูคำขอคืนเงิน</p>
                    <NuxtLink class="access-link" :to="{ path: '/auth/login', query: { returnTo: '/refunds' } }">เข้าสู่ระบบ</NuxtLink>
                  </template>
                  <p v-else-if="error.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูประวัติการคืนเงิน</p>
                  <template v-else>
                    <p>โหลดประวัติไม่สำเร็จ</p>
                    <button ref="retryButton" type="button" class="button-secondary" @click="retryHistory">ลองอีกครั้ง</button>
                  </template>
                </div>
                <p v-else role="status">{{ search ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : data?.total ? 'ไม่พบคำขอคืนเงินในหน้านี้' : 'ยังไม่มีคำขอคืนเงิน' }}</p>
              </td></tr>
              <template v-if="ready">
                <tr v-for="item in visibleRefunds" :key="item.id" class="refund-row">
                  <td data-label="รหัสคืนเงิน">
                    <span>{{ item.id }}</span>
                    <small>{{ item.reason }} · <time :datetime="item.created_at">{{ new Date(item.created_at).toLocaleString('th-TH') }}</time></small>
                  </td>
                  <td data-label="คำสั่งซื้อ">
                    <NuxtLink v-if="item.order_id" :to="'/orders/status/' + item.order_id">{{ item.order_id }}</NuxtLink><span v-else>—</span>
                  </td>
                  <td data-label="จำนวนเงินคืน"><strong>{{ formatMinorUnits(item.amount_minor, item.currency_code) }}</strong></td>
                  <td data-label="สถานะ">{{ refundStatuses[item.status] ?? item.status }}</td>
                  <td data-label="จัดการ"><NuxtLink :to="'/refunds/' + item.id" class="button-secondary" :aria-label="'ดูรายละเอียดการคืนเงิน ' + item.id">ดูรายละเอียด</NuxtLink></td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p v-if="ready" class="refund-total">ทั้งหมด {{ data?.total }} รายการ</p>
      </div>
      <nav v-if="showPager && !accessDenied" class="pager" aria-label="หน้าประวัติการคืนเงิน">
        <button type="button" class="button-secondary" :disabled="page <= 1 || status === 'pending'" @click="changePage(page - 1)">ก่อนหน้า</button>
        <span>หน้า {{ page }}<template v-if="pages >= page"> / {{ pages }}</template></span>
        <button type="button" class="button-secondary" :disabled="page >= pages" @click="changePage(page + 1)">ถัดไป</button>
      </nav>
    </section>
  </CustomerSurface>
</template>
<style scoped>
.refund-history.refund-history { margin-bottom: 70px; }
.refund-panel { min-height: 224px; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.refund-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.refund-toolbar input, .refund-toolbar select { min-height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); }
.refund-toolbar input { flex: 1; min-width: 0; }
.refund-toolbar select { width: 90px; }
.filter-help, .refund-total { color: var(--muted); font-size: 13px; }
.filter-help { margin: 0 0 10px; }
.refund-table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: separate; border-spacing: 0; text-align: left; font-size: 14px; }
th { padding: 10px 12px; background: var(--surface-soft); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); font-weight: 700; }
th:first-child { border-left: 1px solid var(--border); border-radius: 8px 0 0 8px; }
th:last-child { border-right: 1px solid var(--border); border-radius: 0 8px 8px 0; }
td { padding: 12px; vertical-align: top; overflow-wrap: anywhere; }
.refund-row td { border-bottom: 1px solid var(--border); }
td small { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; }
td a:not(.button-secondary) { color: var(--primary-text); text-decoration: underline; text-underline-offset: 2px; }
.empty-cell { padding: 25px 10px; text-align: center; color: var(--muted); font-size: 15px; }
.refund-total { margin: 12px 0 0; }
.empty-cell p { margin: 0; }
.empty-cell .button-secondary, .access-link { margin-top: 8px; }
.access-link { display: inline-flex; align-items: center; min-height: 36px; padding: 0 12px; border: 1px solid var(--border); border-radius: 7px; color: var(--primary-text); font-weight: 700; }
.refund-toolbar :disabled { opacity: 1; color: var(--muted); background: var(--surface); cursor: not-allowed; }
.pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; margin-top: 16px; }
@media (max-width: 700px) {
  .refund-history.refund-history { margin-bottom: -62px; }
  .refund-panel { padding: 11px; }
  .refund-toolbar { flex-direction: column; align-items: stretch; gap: 10px; margin-bottom: 12px; }
  .refund-toolbar input, .refund-toolbar select { width: 100%; min-height: 40px; }
  .refund-table-wrap { border-top: 1px solid var(--border); }
  table, tbody, .refund-row, .refund-row td { display: block; width: 100%; }
  thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .is-empty thead { display: none; }
  .is-empty tbody tr, .empty-cell { display: block; width: 100%; }
  .empty-cell { display: block; padding: 25px 4px; }
  .refund-row { padding: 8px 0; border-bottom: 1px solid var(--border); }
  .refund-row td { display: grid; grid-template-columns: minmax(80px, 30%) minmax(0, 1fr); gap: 4px 8px; border: 0; padding: 5px 0; }
  .refund-row td::before { content: attr(data-label); color: var(--muted); }
  .refund-row td small { grid-column: 2; }
}
</style>
