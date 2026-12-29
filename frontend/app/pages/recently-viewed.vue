<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

type Product = { id: string; slug: string; name: string; fromCatalogProductVariantsProductId?: Array<{ fromCatalogPricesVariantId: Array<{ currency_code: string; retail_minor: string }> }> }
const localePath = useLocalePath()
function price(product: Product) {
  const amount = product.fromCatalogProductVariantsProductId?.flatMap(variant => variant.fromCatalogPricesVariantId)[0]
  return amount ? formatMinorUnits(amount.retail_minor, amount.currency_code) : null
}
const storageKey = 'socialone.recent-products'
const { $api } = useNuxtApp()
const ids = ref<string[]>([])
const rows = ref<Product[]>([])
const checking = ref(true)
const loadFailed = ref(false)
const confirming = ref(false)
const failure = ref('')
const clearOpener = ref<HTMLButtonElement>()
const cancelButton = ref<HTMLButtonElement>()
const emptyNotice = ref<HTMLParagraphElement>()
let request = 0

async function load() {
  const current = ++request
  checking.value = true
  loadFailed.value = false
  const results = await Promise.allSettled(ids.value.map(id => $api.getJson<Product>('v1/catalog/products/' + encodeURIComponent(id))))
  if (request !== current) return
  rows.value = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
  loadFailed.value = results.some(result => result.status === 'rejected' &&
    !(result.reason instanceof ApiRequestError && result.reason.status === 404))
  checking.value = false
}

async function requestClear() {
  confirming.value = true
  await nextTick()
  cancelButton.value?.focus()
}

async function cancelClear() {
  confirming.value = false
  await nextTick()
  clearOpener.value?.focus()
}

async function clear() {
  try {
    localStorage.removeItem(storageKey)
  } catch {
    failure.value = 'ล้างประวัติในอุปกรณ์นี้ไม่สำเร็จ'
    return
  }
  request++
  ids.value = []
  rows.value = []
  checking.value = false
  confirming.value = false
  loadFailed.value = false
  failure.value = ''
  await nextTick()
  emptyNotice.value?.focus()
}

onMounted(() => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    ids.value = Array.isArray(stored) ? [...new Set(stored.filter((item): item is string => typeof item === 'string' && item.length > 0))].slice(0, 12) : []
  } catch {
    checking.value = false
    failure.value = 'อ่านประวัติจากอุปกรณ์นี้ไม่สำเร็จ'
    return
  }
  void load()
})
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="รายการที่ดูล่าสุด" subtitle="Recently Viewed" icon="user">
    <template #heading><h1 class="page-title">รายการที่ดูล่าสุด</h1></template>
    <section class="recent-page">
      <p v-if="checking" class="state-panel" role="status">กำลังตรวจสอบรายการ…</p>
      <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
      <div v-else-if="loadFailed" class="state-panel error-panel" role="alert">
        {{ rows.length ? 'โหลดได้บางรายการ' : 'โหลดรายการที่ดูล่าสุดไม่สำเร็จ' }}
        <button type="button" class="button-secondary" @click="load()">ลองอีกครั้ง</button>
      </div>
      <template v-if="!checking && !failure">
        <div class="recent-intro">
          <p ref="emptyNotice" tabindex="-1">{{ loadFailed ? 'ตรวจสอบรายการที่ดูล่าสุดไม่สำเร็จ' : rows.length ? 'รายการที่เปิดดูบนอุปกรณ์นี้' : 'ยังไม่มีเกมที่ดูล่าสุด' }}</p>
          <div class="recent-actions">
            <NuxtLink :to="localePath('/catalog/game-topup')" class="recent-primary">เลือกเกม</NuxtLink>
            <template v-if="ids.length">
              <template v-if="confirming">
                <span>ล้างประวัติที่บันทึกในอุปกรณ์นี้หรือไม่</span>
                <button type="button" class="button-secondary" @click="clear">ยืนยันล้างประวัติ</button>
                <button ref="cancelButton" type="button" class="button-secondary" @click="cancelClear">ยกเลิก</button>
              </template>
              <button v-else ref="clearOpener" type="button" class="button-secondary" @click="requestClear">ล้างประวัติในอุปกรณ์นี้</button>
            </template>
          </div>
        </div>
      </template>
      <section v-if="!checking && !failure && (!loadFailed || rows.length)" class="recent-panel" aria-labelledby="recent-list-heading">
        <h2 id="recent-list-heading">สินค้าและบริการที่ดูล่าสุด</h2>
        <p v-if="!rows.length" class="recent-muted">ยังไม่มีรายการ</p>
        <ul v-else class="recent-list">
          <li v-for="product in rows" :key="product.id">
            <div>
              <h3>{{ product.name }}</h3>
              <p v-if="price(product)" class="recent-muted">{{ price(product) }}</p>
            </div>
            <NuxtLink :to="localePath('/product/' + encodeURIComponent(product.id))" class="button-secondary" :aria-label="'เปิดรายการ ' + product.name">เปิดรายการ</NuxtLink>
          </li>
        </ul>
      </section>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.recent-page { display: grid; gap: 14px; }
.recent-intro, .recent-panel { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.recent-intro { min-height: 140px; padding: 16px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.recent-intro > p { margin: 0; text-align: center; color: var(--muted); }
.recent-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.recent-primary { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 13px; background: var(--primary); color: white; border-radius: 7px; font-size: 14px; font-weight: 700; text-decoration: none; }
.recent-panel { padding: 16px; }
.recent-panel h2 { margin: 0 0 10px; font-size: 17px; font-weight: 700; }
.recent-muted { margin: 0; font-size: 14px; color: var(--muted); }
.recent-list { margin: 0; padding: 0; list-style: none; }
.recent-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; overflow-wrap: anywhere; }
.recent-list li + li { border-top: 1px solid var(--border); }
.recent-list h3 { margin: 0 0 3px; font-size: 15px; }
.recent-list a { flex: none; font-size: 14px; text-decoration: none; min-height: 36px; padding: 0 12px; }
@media (max-width: 700px) {
  .recent-intro { min-height: 136px; padding: 12px; }
  .recent-panel { padding: 12px; }
}
</style>

<style scoped>
.recent-intro > p { align-self:stretch; margin:auto 0; }
.recent-actions { margin-top:auto; }
.recent-panel h2 { font-size:16px; font-weight:750; }
.recent-list li { padding:12px 0; }
@media(max-width:700px) { .recent-page { gap:12px; } .recent-panel { padding:12px; } }
</style>
