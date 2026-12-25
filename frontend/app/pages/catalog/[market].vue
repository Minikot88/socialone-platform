<script setup lang="ts">
type Product = { id: string; slug: string; name: string; description: string | null; product_type: string; fromCatalogProductVariantsProductId: Array<{ id: string; name: string; fromCatalogPricesVariantId: Array<{ currency_code: string; retail_minor: string }> }> }
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
const route = useRoute()
const market = computed(() => String(route.params.market))
const config = {
  'game-topup': { title: 'เติมเกม', type: 'game', description: 'เลือกเกมและแพ็กเกจที่เปิดให้บริการ' },
  'social-services': { title: 'บริการโซเชียลมีเดีย', type: 'social_service', description: 'แค็ตตาล็อกบริการสำหรับแพลตฟอร์มโซเชียล' },
  'mobile-topup': { title: 'เติมเงินมือถือ', type: 'mobile', description: 'บริการเติมเงินมือถือที่เปิดให้บริการ' },
  'prepaid-cards': { title: 'บัตรเติมเงิน', type: 'prepaid', description: 'บัตรดิจิทัลที่เปิดให้บริการ' },
  memberships: { title: 'สมาชิกดิจิทัล', type: 'membership', description: 'เลือกแพ็กเกจสมาชิกที่เหมาะกับคุณ' },
} as const
const pageConfig = computed(() => config[market.value as keyof typeof config] ?? config['game-topup'])
const q = ref(String(route.query.q ?? ''))
const page = ref(1)
const { $api } = useNuxtApp()
const key = computed(() => `catalog:${market.value}:${q.value}:${page.value}`)
const { data, status, error, refresh } = await useAsyncData(key, () => {
  const query = new URLSearchParams({ productType: pageConfig.value.type, page: String(page.value), pageSize: '24', sort: 'name' })
  if (q.value.trim()) query.set('q', q.value.trim())
  return $api.getJson<Page<Product>>(`v1/catalog/products?${query}`)
}, { watch: [key] })
function productPrice(product: Product) {
  const price = product.fromCatalogProductVariantsProductId.flatMap((variant) => variant.fromCatalogPricesVariantId)[0]
  if (!price) return null
  const minor = BigInt(price.retail_minor)
  return price.currency_code + ' ' + new Intl.NumberFormat('th-TH').format(minor / 100n) + '.' + String(minor % 100n).padStart(2, '0')
}
function detailRoute(product: Product) {
  if (product.product_type === 'game') return `/games/${product.id}`
  if (product.product_type === 'social_service') return `/social/${product.id}`
  if (product.product_type === 'mobile') return `/utility/mobile/${product.id}`
  if (product.product_type === 'prepaid') return `/utility/prepaid/${product.id}`
  if (product.product_type === 'membership') return `/digital/memberships/${product.id}`
  return `/product/${product.id}`
}
</script>

<template>
  <div>
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / {{ pageConfig.title }}</p>
    <section class="page-banner"><span aria-hidden="true">✦</span><div><h1 class="page-title">{{ pageConfig.title }}</h1><p class="page-intro">{{ pageConfig.description }}</p></div></section>
    <section class="catalog-layout">
      <aside class="filter-card"><h2>ตัวกรอง</h2><p>กำลังแสดงสินค้าที่เปิดเผยและพร้อมให้เลือกชม</p><button class="filter-clear" type="button" @click="q = ''; page = 1">ล้างตัวกรอง</button></aside>
      <div class="catalog-results">
        <form class="catalog-toolbar" role="search" @submit.prevent="page = 1; refresh()"><input v-model="q" aria-label="ค้นหาในแค็ตตาล็อก" placeholder="ค้นหาในแค็ตตาล็อก" ><button class="button-primary" type="submit">ค้นหา</button></form>
        <div v-if="status === 'pending'" class="product-grid"><div v-for="n in 8" :key="n" class="product-skeleton" /></div>
        <div v-else-if="error" class="state-panel error-panel" role="alert"><div><strong>ไม่สามารถโหลดแค็ตตาล็อกได้</strong><p>กรุณาลองใหม่อีกครั้ง</p></div><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
        <div v-else-if="!data?.data.length" class="state-panel empty-state"><span class="empty-mark">✦</span><strong>ยังไม่มีสินค้าเปิดให้บริการในหมวดนี้</strong><p>จะแสดงเฉพาะสินค้าที่ผ่านการตรวจสอบ มีราคาขาย และเปิดเผยได้</p></div>
        <template v-else><div class="catalog-summary">แสดง {{ data.data.length }} จาก {{ data.total }} รายการ</div><div class="product-grid"><NuxtLink v-for="product in data.data" :key="product.id" :to="detailRoute(product)" class="product-card"><div class="product-art product-art-icon" aria-hidden="true">✦</div><div class="product-copy"><h2>{{ product.name }}</h2><p>{{ product.description || 'รายละเอียดสินค้า' }}</p><div class="product-price"><span>ราคา</span><strong>{{ productPrice(product) ?? 'ดูรายละเอียด' }}</strong></div></div></NuxtLink></div><nav class="pagination" aria-label="แบ่งหน้า"><button :disabled="page <= 1" @click="page--; refresh()">ก่อนหน้า</button><span>หน้า {{ page }}</span><button :disabled="page * data.pageSize >= data.total" @click="page++; refresh()">ถัดไป</button></nav></template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-banner { display:flex; align-items:center; gap:18px; padding:23px 28px; margin:16px 0 20px; border-radius:12px; color:#113e70; background:linear-gradient(105deg,#dbeafb,#b9d9f8); }
.page-banner > span { font-size:35px; color:#1763a7; }
.page-title { margin:0 0 4px; }
.page-intro { color:#315577; }
.catalog-layout { display:grid; grid-template-columns:215px minmax(0,1fr); gap:18px; }
.filter-card { align-self:start; padding:18px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.filter-card h2 { margin:0 0 9px; font-size:16px; }
.filter-card p { color:var(--muted); font-size:12px; line-height:1.55; }
.filter-clear { border:0; padding:0; background:transparent; color:var(--primary); font-size:12px; cursor:pointer; }
.catalog-toolbar { margin:0 0 14px; }
.catalog-toolbar .button-primary { cursor:pointer; }
.catalog-summary { color:var(--muted); font-size:12px; margin:8px 0; }
.pagination { display:flex; justify-content:center; align-items:center; gap:14px; padding:22px; font-size:13px; }
.pagination button { min-height:36px; border:1px solid var(--border); border-radius:7px; padding:0 13px; color:var(--text); background:var(--surface); cursor:pointer; }
.pagination button:disabled { opacity:.5; cursor:not-allowed; }
@media(max-width:720px){.catalog-layout{grid-template-columns:1fr}.filter-card{display:none}.page-banner{padding:17px}.page-title{font-size:23px}.catalog-toolbar{gap:8px}.catalog-toolbar .button-primary{padding:0 12px}}
</style>
