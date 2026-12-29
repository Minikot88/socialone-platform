<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '~/components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

type Coupon = { id: string; code: string; name: string; discount_type: 'percent' | 'fixed'; discount_value: string; currency_code: string | null; ends_at: string }
type Filter = 'all' | 'percent' | 'fixed'
type Sort = 'expiry' | 'name'
const { $api } = useNuxtApp()
const { data, status, error, refresh, clear } = await useAsyncData('my-account-coupons', async () => {
  try { return await $api.getJson<Coupon[]>('v1/content/account/promotions') }
  catch (cause) { return asNuxtApiError(cause) }
}, { server: false })
onBeforeUnmount(clear)
const unauthorized = computed(() => error.value?.statusCode === 401)
const search = ref('')
const filter = ref<Filter>('all')
const sort = ref<Sort>('expiry')
const ready = ref(false)
onMounted(() => { ready.value = true })
const controlsReady = computed(() => ready.value && status.value === 'success' && !error.value)
const query = computed(() => search.value.trim().toLocaleLowerCase())
const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'ทั้งหมด' }, { value: 'percent', label: 'เปอร์เซ็นต์' }, { value: 'fixed', label: 'จำนวนเงิน' },
]
const visibleCoupons = computed(() => (data.value ?? [])
  .filter(item => (filter.value === 'all' || item.discount_type === filter.value)
    && (item.name.toLocaleLowerCase().includes(query.value) || item.code.toLocaleLowerCase().includes(query.value)))
  .sort((a, b) => sort.value === 'name'
    ? a.name.localeCompare(b.name, 'th') || a.code.localeCompare(b.code)
    : Date.parse(a.ends_at) - Date.parse(b.ends_at) || a.code.localeCompare(b.code)))
function discount(item: Coupon) {
  if (item.discount_type === 'percent') return item.discount_value + '%'
  return item.currency_code ? formatMinorUnits(item.discount_value, item.currency_code) : 'ตามเงื่อนไข'
}
function expiry(value: string) {
  return new Date(value).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })
}
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="คูปองของฉัน" subtitle="My Coupons" icon="user">
    <section class="coupon-page">
        <div class="coupon-toolbar">
          <label class="coupon-search"><span class="sr-only">ค้นหาคูปอง</span>
            <input v-model="search" type="search" autocomplete="off" placeholder="ค้นหารายการ" :disabled="!controlsReady">
          </label>
          <label class="coupon-sort"><span class="sr-only">เรียงคูปอง</span>
            <select v-model="sort" :disabled="!controlsReady">
              <option value="expiry">หมดอายุเร็วสุด</option>
              <option value="name">ชื่อคูปอง</option>
            </select>
          </label>
        </div>
        <div class="coupon-filters" role="group" aria-label="ประเภทส่วนลด">
          <button v-for="option in filters" :key="option.value" type="button" class="button-secondary"
            :aria-pressed="filter === option.value" :disabled="!controlsReady" @click="filter = option.value">{{ option.label }}</button>
        </div>
        <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดคูปอง…</p>
        <div v-else-if="error" class="state-panel" :class="unauthorized ? 'access-panel' : 'error-panel'" :role="unauthorized ? 'status' : 'alert'">
          <template v-if="unauthorized">
            <span class="access-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>
            <strong>เข้าสู่ระบบเพื่อดูคูปองของบัญชีนี้</strong>
            <NuxtLink class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: '/account/coupons' } }">เข้าสู่ระบบ</NuxtLink>
          </template>
          <template v-else-if="error?.statusCode === 403">
            <span>ไม่มีสิทธิ์ดูคูปองของบัญชีนี้</span>
          </template>
          <template v-else>
            <span>โหลดคูปองไม่สำเร็จ</span>
            <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
          </template>
        </div>
        <template v-else>
        <p class="sr-only" role="status">{{ 'พบ ' + visibleCoupons.length + ' คูปอง' }}</p>
        <p v-if="!data?.length" class="state-panel empty-state">ยังไม่มีคูปองสำหรับบัญชีนี้</p>
        <p v-else-if="!visibleCoupons.length" class="state-panel empty-state">ไม่พบคูปองที่ตรงกับตัวกรอง</p>
        <template v-else>
          <div class="coupon-grid">
            <article v-for="item in visibleCoupons" :key="item.id" class="coupon-card">
              <div class="coupon-art" aria-hidden="true"><strong>{{ item.code }}</strong><span>SOCIALONE</span></div>
              <div class="coupon-copy">
                <h2>{{ item.name }}</h2>
                <p>ส่วนลด {{ discount(item) }}</p>
                <details class="coupon-details">
                  <summary>ดูรายละเอียด</summary>
                  <p>รหัส {{ item.code }}</p>
                  <p>ใช้ได้ถึง <time :datetime="item.ends_at">{{ expiry(item.ends_at) }}</time></p>
                </details>
              </div>
            </article>
          </div>
          <section class="available-coupons" aria-labelledby="available-title">
            <h2 id="available-title">คูปองที่ใช้งานได้</h2>
            <div v-for="item in visibleCoupons" :key="item.id" class="available-row">
              <div><strong>{{ item.name }}</strong><p>{{ item.code }} · ลด {{ discount(item) }}</p></div>
              <NuxtLink class="button-secondary" to="/cart">ตรวจสิทธิ์ที่ตะกร้า</NuxtLink>
            </div>
          </section>
        </template>
        <p class="coupon-note">ตรวจสอบเงื่อนไขและสิทธิ์ของตะกร้าก่อนชำระเงิน</p>
      </template>
      <section v-if="error || (status === 'success' && !data?.length)" class="available-coupons" aria-labelledby="empty-available-title">
        <h2 id="empty-available-title">คูปองที่ใช้งานได้</h2>
        <p role="status">{{ unauthorized ? 'เข้าสู่ระบบเพื่อตรวจสอบสิทธิ์คูปอง' : error ? 'ยังไม่สามารถตรวจสอบสิทธิ์คูปองได้' : 'ยังไม่มีคูปองที่ใช้งานได้' }}</p>
      </section>
      <NuxtLink class="public-link" to="/coupons">ดูโปรโมชันสาธารณะ</NuxtLink>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.coupon-page { min-width:0; }
.access-panel { min-height:180px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:12px; text-align:center; }
.access-icon { display:grid; place-items:center; width:54px; height:54px; border:1px solid var(--border); border-radius:12px; color:var(--primary); background:var(--surface-muted); }
.coupon-toolbar { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; }
.coupon-search,.coupon-sort { min-width:0; }
.coupon-toolbar input,.coupon-toolbar select { width:100%; min-height:38px; border:1px solid var(--border); border-radius:7px; padding:0 10px; background:var(--surface); color:var(--text); font:inherit; }
.coupon-filters { display:flex; flex-wrap:wrap; gap:6px; margin:10px 0; }
.coupon-filters button[aria-pressed=true] { background:var(--primary); border-color:var(--primary); color:white; }
.coupon-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),338px)); gap:12px; }
.coupon-card { min-width:0; overflow:hidden; border:1px solid var(--border); border-radius:10px; background:var(--surface); overflow-wrap:anywhere; }
.coupon-art { position:relative; aspect-ratio:2.52; display:grid; align-content:center; justify-items:center; gap:8px; padding:16px; color:white; text-align:center; background:linear-gradient(120deg,#173e6b,#3978b3 75%,#214d83); overflow:hidden; }
.coupon-art::before { content:""; position:absolute; width:65%; height:210%; right:-26%; top:-72%; border:2px dashed #ffffff40; border-radius:50%; transform:rotate(-30deg); }
.coupon-art strong,.coupon-art span { position:relative; max-width:100%; }
.coupon-art strong { font-size:clamp(17px,2vw,25px); line-height:1.2; }
.coupon-art span { font-size:12px; font-weight:700; letter-spacing:.1em; color:#c9e3ff; }
.coupon-copy { padding:12px; }
.coupon-copy h2,.available-coupons h2 { margin:0; font-size:17px; }
.coupon-copy p,.available-row p { margin:5px 0; color:var(--muted); font-size:14px; }
.coupon-details summary { display:inline-block; cursor:pointer; padding:7px 12px; margin-top:4px; border-radius:7px; background:var(--primary); color:white; font-weight:700; font-size:14px; }
.available-coupons { margin-top:14px; border:1px solid var(--border); border-radius:10px; background:var(--surface); padding:16px; }
.available-row { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0; overflow-wrap:anywhere; }
.available-row + .available-row { border-top:1px solid var(--border); }
.coupon-note,.public-link { font-size:14px; }
.coupon-note { color:var(--muted); }
@media(max-width:700px) {
  .coupon-toolbar { grid-template-columns:minmax(0,1fr); }
  .coupon-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .coupon-art { aspect-ratio:1.65; padding:8px; }
  .coupon-copy { padding:9px; }
  .available-row { flex-wrap:wrap; }
}

</style>
