<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
import type { CustomerOrder } from '~/utils/order-history'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const { $api } = useNuxtApp()
const config = useRuntimeConfig()
const id = computed(() => String(route.params.id))
const { data, status, error, refresh } = await useAsyncData(
  () => 'order:' + id.value,
  async () => {
    try { return await $api.getMyOrder<CustomerOrder>(id.value) }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const receiptDownload = computed(() => {
  const receiptId = data.value?.fromCommerceReceiptsOrderId?.id
  if (typeof receiptId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(receiptId)) return
  const apiBase = String(config.public.apiBaseUrl || 'http://127.0.0.1:8000').replace(/\/$/u, '')
  return `${apiBase}/v1/commerce/receipts/me/${encodeURIComponent(receiptId)}/download`
})
</script>

<template>
  <div class="order-surface">
    <CustomerSurface wide group="การเงินและคำสั่งซื้อ" title="รายละเอียดและติดตามคำสั่งซื้อ" subtitle="Order Tracking" icon="orders">
      <template #heading><h1 class="page-title">รายละเอียดและติดตามคำสั่งซื้อ</h1></template>
      <section class="order-history">
        <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดรายละเอียด…</p>
        <div v-else-if="error && error.statusCode !== 404 && error.statusCode !== 401" class="state-panel error-panel" role="alert">
          <template v-if="error.statusCode === 401">
            เข้าสู่ระบบเพื่อดูคำสั่งซื้อ <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
          </template>
          <template v-else-if="error.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูคำสั่งซื้อ</template>
          <template v-else>
            โหลดรายละเอียดไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
          </template>
        </div>
        <div v-else-if="error?.statusCode === 401" class="order-history-empty" role="status">
          <span class="order-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></svg></span>
          <h2>ยังไม่มีคำสั่งซื้อให้แสดง</h2>
          <p><NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink> เพื่อดูรายละเอียดคำสั่งซื้อของคุณ</p>
          <div class="order-actions">
            <NuxtLink to="/catalog/game-topup" class="order-primary">เลือกเกม</NuxtLink>
            <NuxtLink to="/digital/memberships" class="button-secondary">เลือกสมาชิกดิจิทัล</NuxtLink>
            <NuxtLink to="/orders" class="button-secondary">ประวัติคำสั่งซื้อ</NuxtLink>
          </div>
        </div>
        <template v-else-if="error?.statusCode === 404">
          <div class="order-history-empty">
            <span class="order-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></svg>
            </span>
            <h2>ไม่พบคำสั่งซื้อ</h2>
            <p>ตรวจสอบรายการได้จากประวัติคำสั่งซื้อ</p>
            <div class="order-actions">
              <NuxtLink to="/catalog/game-topup" class="order-primary">เลือกเกม</NuxtLink>
              <NuxtLink to="/digital/memberships" class="button-secondary">เลือกสมาชิกดิจิทัล</NuxtLink>
              <NuxtLink to="/orders" class="button-secondary">ประวัติคำสั่งซื้อ</NuxtLink>
            </div>
          </div>
        </template>
        <template v-else-if="data">
          <section class="order-card">
            <h2>คำสั่งซื้อ {{ data.order_number }}</h2>
            <p>สถานะ <strong>{{ formatOrderStatus(data.status) }}</strong></p>
            <p>วันที่ <time :datetime="data.created_at">{{ new Date(data.created_at).toLocaleString('th-TH') }}</time></p>
            <p>ยอดรวม <strong>{{ formatMinorUnits(data.total_minor, data.currency_code) }}</strong></p>
            <div class="order-actions">
              <NuxtLink :to="'/orders/status/' + encodeURIComponent(data.id)" class="button-secondary">ติดตามสถานะ</NuxtLink>
              <a v-if="receiptDownload" :href="receiptDownload" class="button-secondary" target="_blank" rel="noopener">เปิดใบเสร็จของคำสั่งซื้อนี้ (แท็บใหม่)</a>
              <NuxtLink v-if="data.fromCommerceReceiptsOrderId" to="/receipts" class="button-secondary">ดูประวัติใบเสร็จ</NuxtLink>
              <NuxtLink to="/orders" class="button-secondary">ประวัติคำสั่งซื้อ</NuxtLink>
            </div>
          </section>
          <section class="order-card">
            <h2>รายการสินค้า</h2>
            <ul class="order-items">
              <li v-for="item in data.fromCommerceOrderItemsOrderId ?? []" :key="item.id">
                <span>{{ item.product_name_snapshot }} · {{ item.variant_name_snapshot }} × {{ item.quantity }}</span>
                <strong>{{ formatMinorUnits(item.line_total_minor, data.currency_code) }}</strong>
              </li>
            </ul>
          </section>
        </template>
      </section>
      <section v-if="status === 'success' && data && !error || error?.statusCode === 404 || error?.statusCode === 401" class="reorder-panel" aria-labelledby="reorder-heading">
        <h2 id="reorder-heading">สั่งซื้ออีกครั้ง</h2>
        <p>ดูประวัติคำสั่งซื้อเพื่อเลือกสินค้าและแพ็กเกจที่ต้องการอีกครั้ง</p>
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
  .order-history-empty { min-height: 310px; }
  .order-surface :deep(.reorder-panel) { padding: 12px; }
}
</style>
