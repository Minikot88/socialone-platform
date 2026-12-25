<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
type ScreenData = { data?: unknown[] } | unknown[] | Record<string, unknown>
const route = useRoute()
const path = computed(() => '/' + (Array.isArray(route.params.slug) ? route.params.slug.join('/') : String(route.params.slug ?? '')))
const query = computed(() => String(route.query.q ?? ''))
const screens: Record<string, { title: string; description: string; endpoint?: string; private?: boolean; disabled?: string }> = {
  '/catalog': { title: 'แค็ตตาล็อกสินค้า', description: 'สินค้าที่เผยแพร่และพร้อมให้บริการ', endpoint: 'v1/catalog/products?page=1&pageSize=24' },
  '/activities': { title: 'กิจกรรมและข่าวสาร', description: 'เนื้อหาที่เผยแพร่ตามเวลาที่กำหนด', endpoint: 'v1/content/activities' },
  '/marketplace/accounts': { title: 'ตลาดไอดีเกม', description: 'ประกาศที่เผยแพร่', endpoint: 'v1/marketplace/listings' },
  '/marketplace/gear': { title: 'อุปกรณ์เกมมิ่ง', description: 'สินค้าและข้อเสนอที่เผยแพร่', endpoint: 'v1/marketplace/gear' },
  '/account': { title: 'บัญชีของฉัน', description: 'บัญชีจากเซสชันปัจจุบัน', endpoint: 'v1/users/me', private: true },
  '/wallet': { title: 'กระเป๋าเงิน', description: 'ข้อมูล wallet ของบัญชีปัจจุบัน', endpoint: 'v1/finance/wallets/me', private: true },
  '/orders': { title: 'คำสั่งซื้อ', description: 'ประวัติของบัญชีปัจจุบัน', endpoint: 'v1/commerce/orders/me', private: true },
  '/notifications': { title: 'การแจ้งเตือน', description: 'รายการของบัญชีปัจจุบัน', endpoint: 'v1/notifications', private: true },
  '/support': { title: 'คำร้องช่วยเหลือ', description: 'รายการของบัญชีปัจจุบัน', endpoint: 'v1/support/tickets/me', private: true },
  '/admin/providers': { title: 'ผู้ให้บริการ', description: 'สถานะ Provider ที่กำหนดไว้', endpoint: 'v1/admin/providers', private: true },
  '/admin/provider-sync': { title: 'ประวัติการซิงก์ Provider', description: 'การซิงก์ข้อมูล Provider ที่บันทึกไว้', endpoint: 'v1/admin/providers/rexzy/sync-runs', private: true },
  '/admin/provider-mappings': { title: 'การจับคู่ Provider', description: 'ตรวจสอบสถานะ mapping ที่ยังไม่เปิดใช้งาน', endpoint: 'v1/admin/providers/rexzy/mappings', private: true },
  '/admin/provider-balances': { title: 'ยอดคงเหลือ Provider', description: 'ข้อมูลยอดคงเหลือที่ผู้ดูแลมีสิทธิ์อ่าน', endpoint: 'v1/admin/providers/rexzy/balances', private: true },
  '/admin/catalog': { title: 'จัดการแค็ตตาล็อก', description: 'รายการและสถานะสินค้า', endpoint: 'v1/catalog/admin/products', private: true },
  '/admin/pricing': { title: 'ราคาและ Markup', description: 'กฎราคาที่ผู้ดูแลมีสิทธิ์อ่าน', endpoint: 'v1/catalog/pricing-rules', private: true },
  '/admin/orders': { title: 'จัดการคำสั่งซื้อ', description: 'ข้อมูลคำสั่งซื้อ', endpoint: 'v1/commerce/admin/orders', private: true },
  '/admin/wallets': { title: 'Wallet และ Ledger', description: 'ข้อมูลการเงินที่มีสิทธิ์อ่าน', endpoint: 'v1/finance/admin/wallets', private: true },
  '/admin/reports': { title: 'รายงาน', description: 'ข้อมูลสรุปจาก API', endpoint: 'v1/reports/admin/orders', private: true },
  '/help': { title: 'ศูนย์ช่วยเหลือ', description: 'ความช่วยเหลือสำหรับสมาชิก', disabled: 'เนื้อหาช่วยเหลือยังไม่มี API สำหรับเผยแพร่' },
  '/terms': { title: 'ข้อกำหนดการใช้งาน', description: 'ข้อกำหนดที่มีผลบังคับใช้', disabled: 'เอกสารฉบับเผยแพร่ยังไม่มีในระบบ' },
  '/privacy': { title: 'นโยบายความเป็นส่วนตัว', description: 'ข้อมูลเกี่ยวกับการประมวลผลข้อมูลส่วนบุคคล', disabled: 'เอกสารฉบับเผยแพร่ยังไม่มีในระบบ' },
}
const screen = computed(() => screens[path.value] ?? { title: 'หน้านี้ยังไม่พร้อมใช้งาน', description: 'จะแสดงข้อมูลเมื่อ API และข้อมูลจริงพร้อม', disabled: 'หน้านี้ยังไม่เชื่อมกับ API ที่ใช้งานได้' })
const endpoint = computed(() => screen.value.endpoint ? screen.value.endpoint + (query.value ? (screen.value.endpoint.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query.value) : '') : undefined)
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData<ScreenData | undefined>('screen:' + path.value + ':' + query.value, () => endpoint.value ? $api.getJson<ScreenData>(endpoint.value) : Promise.resolve(undefined), { watch: [endpoint] })
const rows = computed(() => Array.isArray(data.value) ? data.value : data.value && typeof data.value === 'object' && Array.isArray(data.value.data) ? data.value.data : [])
const safeKeys = ['name', 'title', 'order_number', 'receipt_number', 'code', 'status', 'product_type', 'description', 'created_at']
function label(row: unknown) { if (!row || typeof row !== 'object') return 'รายการ'; const x = row as Record<string, unknown>; return ['name', 'title', 'order_number', 'receipt_number', 'code'].map((key) => x[key]).find((value) => typeof value === 'string') || 'รายการ' }
function details(row: unknown) { if (!row || typeof row !== 'object') return []; const x = row as Record<string, unknown>; return safeKeys.filter((key) => !['name', 'title'].includes(key) && typeof x[key] === 'string').map((key) => ({ key, value: String(x[key]) })) }
const errorMessage = computed(() => error.value instanceof ApiRequestError && error.value.status === 401 ? 'เข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาตเพื่อดูข้อมูลนี้' : 'โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง')
</script>
<template>
  <section class="page-wrap"><p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / {{ screen.title }}</p><div class="section-heading page-heading"><div><span class="eyebrow">SOCIALONE</span><h1 class="page-title">{{ screen.title }}</h1><p class="page-intro">{{ screen.description }}</p></div><NuxtLink v-if="screen.private" class="text-link" to="/auth/login">เข้าสู่ระบบ</NuxtLink></div>
    <div v-if="screen.disabled" class="state-panel empty-state"><strong>{{ screen.disabled }}</strong><p>ระบบไม่ใช้ข้อมูลตัวอย่างแทนข้อมูลจริง</p></div>
    <div v-else-if="status === 'pending'" class="state-panel" aria-live="polite">กำลังโหลดข้อมูล…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert"><div><strong>{{ errorMessage }}</strong><p>ไม่มีการแสดงข้อมูลที่ไม่ได้รับจาก API</p></div><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
    <div v-else-if="rows.length === 0" class="state-panel empty-state"><span class="empty-mark">◇</span><strong>ยังไม่มีข้อมูล</strong><p>จะแสดงรายการจริงเมื่อมีข้อมูลที่อนุญาตให้เผยแพร่</p></div>
    <div v-else class="screen-record-list"><article v-for="(row, index) in rows" :key="index" class="screen-record"><h2>{{ label(row) }}</h2><dl><template v-for="detail in details(row)" :key="detail.key"><dt>{{ detail.key }}</dt><dd>{{ detail.value }}</dd></template></dl></article></div>
  </section>
</template>
<style scoped>
.page-wrap{max-width:1180px;margin:0 auto}.page-heading{align-items:center;margin:20px 0}.page-title{font-size:28px}.screen-record-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.screen-record{padding:16px;border:1px solid var(--border);border-radius:9px;background:var(--surface)}.screen-record h2{margin:0 0 10px;font-size:15px}.screen-record dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0;font-size:12px}.screen-record dt{color:var(--muted)}.screen-record dd{margin:0;overflow-wrap:anywhere}.empty-state{margin-top:16px}@media(max-width:650px){.screen-record-list{grid-template-columns:1fr}.page-title{font-size:24px}}
</style>
