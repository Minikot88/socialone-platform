<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
import { formatOrderStatus, type CustomerOrder } from '~/utils/order-history'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const { $api } = useNuxtApp()
const draft = ref('')
const criteria = ref({ page: 1, query: '', orderStatus: '' })
const orderStatuses = ['pending', 'awaiting_payment', 'processing', 'unknown', 'completed', 'failed', 'cancelled', 'partially_refunded', 'refunded']
const pageSize = 20
const { data, status, error, refresh } = await useAsyncData(
  () => `my-orders:${JSON.stringify(criteria.value)}`,
  async () => {
    try {
      const { page, query, orderStatus } = criteria.value
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (query) params.set('q', query)
      if (orderStatus) params.set('status', orderStatus)
      return await $api.listMyOrders<{ data: CustomerOrder[]; total: number }>(params.toString())
    } catch (cause) {
      return asNuxtApiError(cause)
    }
  },
  { server: false },
)
const accessError = computed(() => {
  const code = error.value?.statusCode
  return code === 401 || code === 403 ? code : null
})
const accessNotice = ref<HTMLElement>()
watch(accessError, async (code) => {
  if (code !== 401 || !import.meta.client || (!criteria.value.query && !criteria.value.orderStatus)) return
  await nextTick()
  if (document.activeElement === document.body || document.activeElement?.closest('.catalog-toolbar')) {
    accessNotice.value?.querySelector('a')?.focus()
  }
})
const noOrderHistory = computed(() => status.value === 'success' && data.value?.total === 0
  && !criteria.value.query && !criteria.value.orderStatus)
const page = computed(() => criteria.value.page)
const pages = computed(() => Math.max(page.value, Math.ceil((data.value?.total ?? 0) / pageSize)))
const orderStatus = computed({
  get: () => criteria.value.orderStatus,
  set: (value) => { criteria.value = { ...criteria.value, page: 1, orderStatus: value } },
})

function search() {
  criteria.value = { ...criteria.value, page: 1, query: draft.value }
}
function changePage(next: number) {
  if (next >= 1 && next <= pages.value) criteria.value = { ...criteria.value, page: next }
}
</script>

<template>
  <div class="order-surface">
    <CustomerSurface wide group="การเงินและคำสั่งซื้อ" title="ประวัติคำสั่งซื้อ" subtitle="Order History" icon="orders">
      <template #heading><h1 class="page-title">ประวัติคำสั่งซื้อ</h1></template>
      <section class="order-history">
        <form v-if="!accessError && !noOrderHistory && (status === 'success' || criteria.query || criteria.orderStatus)" class="catalog-toolbar" @submit.prevent="search">
          <label class="form-field">ค้นหาเลขคำสั่งซื้อ <input v-model.trim="draft" maxlength="120"></label>
          <label class="form-field">สถานะคำสั่งซื้อ
            <select v-model="orderStatus">
              <option value="">ทุกสถานะ</option>
              <option v-for="option in orderStatuses" :key="option" :value="option">{{ formatOrderStatus(option) }}</option>
            </select>
          </label>
          <button type="submit" class="button-secondary">ค้นหาคำสั่งซื้อ</button>
        </form>
        <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดคำสั่งซื้อ…</p>
        <div v-else-if="accessError" ref="accessNotice" class="order-history-empty" :role="accessError === 401 ? 'alert' : 'status'">
          <span class="order-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></svg>
          </span>
          <h2>{{ accessError === 401 ? 'เข้าสู่ระบบเพื่อดูคำสั่งซื้อ' : 'บัญชีนี้ไม่มีสิทธิ์ดูคำสั่งซื้อ' }}</h2>
          <p>{{ accessError === 401 ? 'ประวัติคำสั่งซื้อจะแสดงหลังเข้าสู่ระบบ' : 'บัญชีปัจจุบันไม่สามารถเข้าถึงประวัติคำสั่งซื้อได้' }}</p>
          <NuxtLink v-if="accessError === 401" :to="{ path: '/auth/login', query: { returnTo: route.path } }" class="order-primary">เข้าสู่ระบบ</NuxtLink>
        </div>
        <div v-else-if="error" class="state-panel error-panel" role="alert">
          โหลดคำสั่งซื้อไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
        </div>
        <div v-else-if="noOrderHistory" class="order-history-empty">
          <span class="order-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></svg>
          </span>
          <h2>ยังไม่มีคำสั่งซื้อ</h2>
          <p>รายการที่สั่งซื้อจะแสดงที่นี่หลังชำระเงิน</p>
          <NuxtLink to="/catalog/game-topup" class="order-primary" no-prefetch>เลือกเกม</NuxtLink>
        </div>
        <p v-else-if="!data?.data.length" class="state-panel empty-state">ไม่พบคำสั่งซื้อที่ตรงกับตัวกรอง</p>
        <div v-else class="order-list">
          <article v-for="order in data.data" :key="order.id">
            <div>
              <h2>{{ order.order_number }}</h2>
              <p>{{ formatOrderStatus(order.status) }}</p>
              <p v-if="order.fromCommerceOrderItemsOrderId?.length">{{ order.fromCommerceOrderItemsOrderId[0]?.product_name_snapshot }}</p>
            </div>
            <strong>{{ formatMinorUnits(order.total_minor, order.currency_code) }}</strong>
            <NuxtLink :to="'/orders/' + encodeURIComponent(order.id)" class="button-secondary">ดูรายละเอียด</NuxtLink>
            <NuxtLink :to="'/orders/status/' + encodeURIComponent(order.id)" :aria-label="'ติดตามคำสั่งซื้อ ' + order.order_number">ติดตามสถานะ</NuxtLink>
          </article>
        </div>
        <nav v-if="!error && pages > 1" class="pager" aria-label="หน้าประวัติคำสั่งซื้อ">
          <button type="button" class="button-secondary" :disabled="page <= 1" @click="changePage(page - 1)">ก่อนหน้า</button>
          <span>หน้า {{ page }} / {{ pages }}</span>
          <button type="button" class="button-secondary" :disabled="page >= pages" @click="changePage(page + 1)">ถัดไป</button>
        </nav>
      </section>
      <section v-if="accessError || status === 'success' && !error" class="reorder-panel" aria-labelledby="reorder-heading">
        <h2 id="reorder-heading">สั่งซื้ออีกครั้ง</h2>
        <p v-if="accessError === 401">เข้าสู่ระบบเพื่อดูรายการสำหรับสั่งซื้ออีกครั้ง</p>
        <p v-else-if="accessError === 403">บัญชีนี้ไม่มีสิทธิ์ดูรายการสำหรับสั่งซื้ออีกครั้ง</p>
        <p v-else-if="noOrderHistory">ยังไม่มีคำสั่งซื้อสำหรับเลือกสินค้าและแพ็กเกจอีกครั้ง</p>
        <p v-else>เปิดรายละเอียดคำสั่งซื้อเดิมเพื่อดูรายการที่เคยสั่งและเลือกซื้ออีกครั้ง</p>
      </section>
    </CustomerSurface>
  </div>
</template>

<style scoped>
.order-surface :deep(.customer-heading), .order-surface :deep(.order-history) { width: min(1160px, 100%); margin-inline: auto; }
.order-history { display: grid; gap: 12px; }
.order-history-empty, .reorder-panel, .order-card, .order-list article { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.order-history-empty { display: grid; justify-items: center; align-content: center; gap: 9px; min-height: 254px; padding: 25px 16px; text-align: center; }
.order-history-empty h2, .order-history-empty p, .reorder-panel h2, .reorder-panel p { margin: 0; }
.order-history-empty h2 { font-size: 20px; font-weight: 700; }
.order-history-empty p, .reorder-panel p { color: var(--muted); font-size: 14px; }
.order-empty-icon { width: 66px; height: 66px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 15px; background: var(--surface-soft); color: var(--primary-text); }
.order-empty-icon svg { width: 35px; height: 35px; }
.order-primary { display: inline-flex; justify-content: center; align-items: center; min-height: 36px; padding: 0 13px; border-radius: 7px; background: var(--primary); color: white; font-size: 14px; font-weight: 700; text-decoration: none; }
.order-actions, .pager, .catalog-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.order-actions { justify-content: center; }
.order-actions .button-secondary { min-height: 36px; font-size: 14px; padding: 0 12px; text-decoration: none; }
.order-surface :deep(.reorder-panel) { margin-top: 14px; padding: 16px; }
.reorder-panel h2 { margin-bottom: 6px; font-size: 17px; font-weight: 700; }
.catalog-toolbar { align-items: end; }
.catalog-toolbar .form-field { margin: 0; }
.pager { justify-content: center; }
.order-list { display: grid; gap: 10px; }
.order-list article, .order-card { padding: 16px; overflow-wrap: anywhere; }
.order-list article { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.order-list article > div { flex: 1 1 125px; }
.order-list h2, .order-card h2 { margin: 0; font-size: 18px; font-weight: 700; }
.order-list p, .order-card p { margin: 4px 0; color: var(--muted); }
.order-card .order-actions { justify-content: flex-start; margin-top: 12px; }
.order-items { list-style: none; padding: 0; margin: 8px 0 0; }
.order-items li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px solid var(--border); }
@media (max-width: 700px) {
  .order-history-empty { min-height: 220px; }
  .order-surface :deep(.reorder-panel) { padding: 12px; }
}
</style>
