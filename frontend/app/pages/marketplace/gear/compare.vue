<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
const formatMinorUnits = useCurrencyPrecision()

type Gear = {
  id: string
  name: string
  description?: string
  fromMarketplaceGearDetailsProductId?: {
    warranty_months?: number | null
    relatedManufacturerBrandId?: { name?: string }
    specifications?: Record<string, string | number | boolean>
  }
  prices?: Array<{ variant?: string; currency_code: string; retail_minor: string }>
}
const route = useRoute()
const { $api } = useNuxtApp()
const ids = computed(() => [...new Set(String(route.query.ids ?? '').split(',')
  .map(id => id.trim().toLowerCase())
  .filter(id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(id)))].slice(0, 4))
const ready = ref(false)
const heading = ref<HTMLHeadingElement>()
const retryButton = ref<HTMLButtonElement>()
onMounted(() => { ready.value = true })
const { data, status, refresh } = await useAsyncData(
  () => `gear-comparison:${ids.value.join(',')}`,
  async () => {
    const result = await Promise.allSettled(ids.value.map(id => $api.getJson<Gear>(`v1/marketplace/gear/${encodeURIComponent(id)}`)))
    const products = result.flatMap(item => item.status === 'fulfilled' ? [item.value] : [])
    const loadFailed = result.some(item => item.status === 'rejected' &&
      !(item.reason instanceof ApiRequestError && item.reason.status === 404))
    return { products, loadFailed }
  },
)
const products = computed(() => data.value?.products ?? [])
const money = (price: {currency_code: string; retail_minor: string}) => formatMinorUnits(price.retail_minor, price.currency_code)
const comparisonFields = [
  { key: 'type', label: 'ประเภท' },
  { key: 'connection', label: 'การเชื่อมต่อ' },
] as const
const additionalSpecLabels: Record<string, string> = { wireless: 'ไร้สาย', switch_type: 'ชนิดสวิตช์', material: 'วัสดุ' }

function displaySpec(value: string | number | boolean | undefined) {
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่'
  return value === undefined || value === '' ? 'ไม่ระบุ' : value
}

const cards = computed(() => products.value.map(product => {
  const details = product.fromMarketplaceGearDetailsProductId
  const specs = details?.specifications ?? {}
  const warranty = details?.warranty_months
  return {
    ...product,
    warranty: warranty == null ? 'ไม่ระบุ' : warranty === 0 ? 'ไม่มีการรับประกัน' : `${warranty} เดือน`,
    fields: [...comparisonFields.map(({ key, label }) => ({ key, label, value: displaySpec(specs[key]) })),
      ...Object.entries(specs)
        .filter(([key]) => key !== 'featured' && !comparisonFields.some(field => field.key === key))
        .map(([key, value]) => ({ key, label: Object.hasOwn(additionalSpecLabels, key) ? additionalSpecLabels[key] : key, value: displaySpec(value) })),
    ],
  }
}))

async function retry() {
  heading.value?.focus()
  await refresh()
  await nextTick()
  if (document.activeElement === heading.value && data.value?.loadFailed) retryButton.value?.focus()
}
const gearPositions: Record<string,string> = { 'คีย์บอร์ด mechanical':'0% 12.5%', 'เมาส์ไร้สาย':'50% 12.5%', 'หูฟัง gaming':'100% 12.5%', 'จอ gaming':'0% 87.5%', 'game controller':'50% 87.5%', 'mouse pad':'100% 87.5%' };
function gearPosition(name:string) { return gearPositions[name.trim().toLowerCase()]; }
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/marketplace/gear">อุปกรณ์เกมมิ่ง</NuxtLink> / เปรียบเทียบ</p>
    <div class="compare-content">
      <header class="compare-heading">
        <span class="heading-icon" aria-hidden="true"><StoreIcon name="monitor" /></span><div><h1 ref="heading" class="page-title" tabindex="-1">เปรียบเทียบสินค้า</h1><p>Product Comparison</p></div>
      </header>
      <div class="compare-toolbar">
        <div class="compare-context">
          <span class="context-icon" aria-hidden="true"><StoreIcon name="monitor" /></span>
          <div><strong>อุปกรณ์เกมมิ่ง</strong><small>{{ ids.length }} ตัวเลือกเปรียบเทียบ</small></div>
        </div>
        <NuxtLink to="/marketplace/gear" class="button-secondary">กลับไปเลือก</NuxtLink>
      </div>
      <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดข้อมูลสินค้าที่เผยแพร่…</div>
      <template v-else>
        <div v-if="data?.loadFailed" class="state-panel error-panel" role="alert">
          {{ products.length ? 'โหลดสินค้าได้บางรายการ' : 'โหลดข้อมูลเปรียบเทียบไม่สำเร็จ' }}
          <button ref="retryButton" class="button-secondary" type="button" :disabled="!ready" @click="retry">ลองอีกครั้ง</button>
        </div>
        <div v-else-if="!ids.length" class="compare-grid empty-slots" aria-label="ช่องเปรียบเทียบสินค้า">
          <article v-for="slot in 3" :key="slot" class="compare-card compare-slot">
            <div class="gear-picture" aria-hidden="true"><StoreIcon name="monitor" /></div>
            <h2>ยังไม่ได้เลือกสินค้า</h2>
            <p class="compare-description">ช่องเปรียบเทียบ {{ slot }}</p>
            <div class="compare-prices"><h3>ราคาที่เผยแพร่</h3><strong>—</strong></div>
            <dl class="compare-specs">
              <div v-for="field in comparisonFields" :key="field.key"><dt>{{ field.label }}</dt><dd>—</dd></div>
              <div><dt>การรับประกัน</dt><dd>—</dd></div>
            </dl>
            <NuxtLink to="/marketplace/gear" class="button-secondary compare-details" :aria-label="'เลือกสินค้าสำหรับช่องเปรียบเทียบ ' + slot">เลือกสินค้า</NuxtLink>
          </article>
        </div>
        <div v-else-if="!products.length" class="state-panel empty-state" role="status">
          {{ ids.length ? 'ไม่พบสินค้าที่เผยแพร่สำหรับเปรียบเทียบ' : 'เลือกสินค้าจากแค็ตตาล็อกเพื่อเปรียบเทียบ' }}
        </div>
        <div v-else-if="products.length < ids.length" class="state-panel" role="status">บางรายการยังไม่เผยแพร่</div>
        <div v-if="cards.length" class="compare-grid">
          <article v-for="product in cards" :key="product.id" class="compare-card">
            <div class="gear-picture" :class="{ illustrated: gearPosition(product.name) }" :style="gearPosition(product.name) ? { backgroundPosition: gearPosition(product.name) } : undefined" aria-hidden="true"><span v-if="!gearPosition(product.name)">{{ product.name }}</span></div>
            <h2>{{ product.name }}</h2>
            <p v-if="product.fromMarketplaceGearDetailsProductId?.relatedManufacturerBrandId?.name" class="compare-description">{{ product.fromMarketplaceGearDetailsProductId.relatedManufacturerBrandId.name }}</p>
            <p v-if="product.description" class="compare-description">{{ product.description }}</p>
            <div class="compare-prices">
              <h3>ราคาที่เผยแพร่</h3>
              <p v-for="(price, index) in product.prices ?? []" :key="index">
                <strong>{{ money(price) }}</strong>
                <span v-if="price.variant">{{ price.variant }}</span>
              </p>
              <p v-if="!product.prices?.length">ไม่มีราคาที่เผยแพร่</p>
            </div>
            <dl class="compare-specs">
              <div v-for="field in product.fields" :key="field.key">
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
              <div>
                <dt>การรับประกัน</dt>
                <dd>{{ product.warranty }}</dd>
              </div>
            </dl>
            <NuxtLink
              class="button-secondary compare-details"
              :aria-label="`ดูรายละเอียด ${product.name}`"
              :to="`/marketplace/gear/${encodeURIComponent(product.id)}`"
            >ดูรายละเอียด</NuxtLink>
          </article>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.compare-content { max-width: 1160px; margin: 12px auto; }
.compare-heading, .compare-toolbar, .compare-card { border: 1px solid var(--border); border-radius: 10px; }
.compare-heading { padding: 14px 16px; background: var(--surface-soft); }
.compare-heading .page-title { margin: 0; }
.compare-toolbar { display: flex; align-items: center; gap: 12px; margin: 12px 0; padding: 8px 12px; background: var(--surface); }
.compare-toolbar a { margin-inline-start: auto; flex-shrink: 0; }
.compare-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 12px; }
.compare-card { display: flex; flex-direction: column; min-width: 0; padding: 14px; background: var(--surface); overflow-wrap: anywhere; }
.compare-card h2 { margin: 0 0 4px; font-size: 17px; }
.compare-description, .compare-prices p { margin: 0 0 4px; }
.compare-description, .compare-specs dt { color: var(--muted); font-size: 13px; }
.compare-prices { margin: 12px 0 8px; }
.compare-prices h3 { margin: 0 0 4px; font-size: 13px; }
.compare-prices strong, .compare-prices span { display: block; }
.compare-prices strong { color: var(--primary-text); font-size: 20px; }
.compare-specs { margin: 0 0 12px; border-bottom: 1px solid var(--border); }
.compare-specs div { padding: 8px 0; border-top: 1px solid var(--border); }
.compare-specs dd { margin: 2px 0 0; font-weight: 600; }
.compare-details { margin-top: auto; padding-inline: 6px; text-align: center; }
@media (360px <= width <= 640px) {
  .compare-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .compare-card { padding: 10px; }
  .compare-card:only-child { grid-column: 1 / -1; }
}

.gear-picture { display:grid; place-items:center; height:clamp(94px, 8vw, 116px); width:100%; overflow:hidden; background:#10263f url('/v49/signature-background.webp') center / cover; color:white; text-align:center; }
.compare-slot .gear-picture { background:var(--surface-soft); color:var(--primary-text); }
.compare-slot .gear-picture .store-icon { width:32px; height:32px; }
.compare-slot .compare-prices strong { color:var(--muted); }
.gear-picture.illustrated { background-image:url('/v49/gear-atlas.png'); background-size:300% auto; background-repeat:no-repeat; }
.gear-picture span { font:700 22px 'SocialOne Hand',cursive; padding:12px; overflow-wrap:anywhere; }
.compare-card { padding:0; overflow:hidden; }
.compare-card > :not(.gear-picture) { margin-inline:12px; }
.compare-card h2 { margin-top:12px; }
.compare-details { margin-bottom:12px; }
.compare-heading { display:flex; align-items:center; gap:12px; min-height:78px; }
.heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; background:var(--surface); color:var(--primary-text); }
.compare-heading p { margin:3px 0 0; color:var(--muted); font-size:13px; }
@media(min-width:721px) { .compare-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
</style>

<style scoped>
.compare-heading { min-height:84px; padding:10px 14px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.compare-heading .page-title { font-size:25.92px; line-height:1.38; font-weight:800; }
.heading-icon .store-icon, .context-icon .store-icon { width:22px; height:22px; }
.compare-heading .heading-icon { width:40px; height:40px; }
.compare-toolbar { min-height:72px; }
.compare-context { display:flex; align-items:center; gap:10px; min-width:0; }
.context-icon { display:grid; place-items:center; width:38px; height:38px; flex:none; color:var(--primary-text); background:var(--surface-soft); border:1px solid var(--border); border-radius:8px; }
.compare-context strong, .compare-context small { display:block; }
.compare-context small { color:var(--muted); font-size:13px; }
.empty-state { padding:18px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
@media(max-width:700px) {
  .compare-heading { min-height:68px; }
  .compare-heading .heading-icon { width:34px; height:34px; }
  .compare-heading .page-title { font-size:20px; }
  .compare-toolbar { gap:6px; padding:8px; }
  .compare-toolbar a { padding:6px 8px; font-size:13px; }
  .context-icon { width:32px; height:32px; }
}
</style>
