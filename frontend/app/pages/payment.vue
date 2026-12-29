<script setup lang="ts">
type Readiness = { available: boolean; reason?: string; enabledMethodCount?: number }
type Method = { code: string; name: string; status?: string }

const localePath = useLocalePath()
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData('payment-readiness', async () => {
  try {
    const [readiness, methods] = await Promise.all([
      $api.getJson<Readiness>('v1/finance/payment-readiness'),
      $api.getJson<Method[] | { data?: Method[] }>('v1/finance/payment-methods'),
    ])
    return { readiness, methods: Array.isArray(methods) ? methods : methods.data ?? [] }
  } catch (cause) {
    return asNuxtApiError(cause)
  }
}, { server: false })
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface group="การเงินและคำสั่งซื้อ" title="ชำระเงิน" subtitle="Payment" icon="wallet">
    <template #heading><h1 class="page-title">ชำระเงิน</h1></template>
  <section class="page-wrap" data-v49-screen="47">
    <nav class="payment-steps" aria-label="ขั้นตอนการชำระเงิน">
      <NuxtLink to="/cart"><StoreIcon name="cart" /> ตะกร้าสินค้า</NuxtLink><span aria-hidden="true"></span>
      <strong aria-current="step"><StoreIcon name="card" /> ชำระเงิน</strong><span aria-hidden="true"></span>
      <span class="next-step"><StoreIcon name="orders" /> เสร็จสิ้น</span>
    </nav>


    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังตรวจช่องทาง…</p>
    <div v-else-if="error" class="state-panel" :class="error.statusCode === 401 ? 'payment-gate-panel' : 'error-panel'" :role="error.statusCode === 401 ? 'status' : 'alert'">
      <template v-if="error.statusCode === 401">
        <div class="payment-gate">
          <span class="gate-icon" aria-hidden="true"><StoreIcon name="cart" /></span>
          <h2>เข้าสู่ระบบเพื่อดูสถานะชำระเงิน</h2>
          <p>เข้าสู่ระบบเพื่อดูสถานะ หรือเลือกสินค้าเพื่อเริ่มต้น</p>
          <div class="gate-actions">
            <NuxtLink class="button-primary" :to="{ path: '/auth/login', query: { returnTo: '/payment' } }">เข้าสู่ระบบ</NuxtLink>
            <NuxtLink class="button-secondary" :to="localePath('/catalog/game-topup')" no-prefetch><StoreIcon name="game" /> เลือกเกม</NuxtLink>
            <NuxtLink class="button-secondary" :to="localePath('/digital/memberships')" no-prefetch><StoreIcon name="crown" /> เลือกสมาชิกดิจิทัล</NuxtLink>
            <NuxtLink class="button-secondary" to="/cart">กลับตะกร้า</NuxtLink>
          </div>
        </div>
      </template>
      <template v-else>
        ตรวจสถานะไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <section v-else-if="data" class="payment-card">
      <strong class="status-pill">{{ data.readiness.available ? 'ช่องทางพร้อมใช้งาน' : 'ยังไม่เปิดรับชำระเงิน' }}</strong>
      <p v-if="data.readiness.reason">{{ data.readiness.reason }}</p>
      <p v-if="data.readiness.enabledMethodCount !== undefined">ช่องทางที่เปิดใช้: {{ data.readiness.enabledMethodCount }}</p>
      <ul v-if="data.methods.length">
        <li v-for="method in data.methods" :key="method.code">{{ method.name }}<template v-if="method.status"> · {{ method.status }}</template></li>
      </ul>
      <p>ระบบยังปิดการชำระเงินจริง</p>
      <NuxtLink class="button-secondary" to="/wallet">กลับไปยัง Wallet</NuxtLink>
    </section>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.page-wrap { max-width: 760px; margin: auto; }
.payment-card { margin-top: 20px; padding: 20px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); }
.status-pill { display: inline-flex; padding: 5px 10px; border-radius: 999px; background: var(--surface-soft); font-size: 12px; }
.payment-card p { color: var(--muted); line-height: 1.7; }
</style>

<style scoped>
.payment-steps { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:10px; margin:10px 0; color:var(--muted); font-size:14px; }
.payment-steps > span[aria-hidden] { width:48px; height:1px; background:var(--border); }
.payment-steps a, .payment-steps strong, .next-step { display:inline-flex; align-items:center; gap:5px; }
.payment-steps strong { color:var(--primary-text); }
.payment-steps .store-icon { width:17px; height:17px; }
.payment-gate-panel { min-height:258px; justify-content:center; padding:24px 16px; }
.payment-gate { width:100%; display:grid; justify-items:center; gap:10px; padding:18px 8px; text-align:center; }
.payment-gate h2 { margin:0; font-size:20px; font-weight:750; color:var(--text); }
.payment-gate p { margin:0; color:var(--muted); }
.gate-icon { display:grid; place-items:center; width:66px; height:66px; border:1px solid var(--border); border-radius:14px; background:var(--surface-soft); color:var(--primary-text); }
.gate-icon .store-icon { width:36px; height:36px; }
.gate-actions { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; }
.gate-actions .button-primary { background:var(--primary); border-color:var(--primary); color:white; }
.gate-actions .store-icon { width:16px; height:16px; }
@media(max-width:600px) { .payment-steps { gap:5px; font-size:12px; } .payment-steps > span[aria-hidden] { width:12px; } }
</style>
