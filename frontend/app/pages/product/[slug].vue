<script setup lang="ts">
type Product = { id: string; canonical_id: string; name: string; description: string | null; product_type: string; fromCatalogProductVariantsProductId: Array<{ id: string; name: string; fromCatalogPricesVariantId: Array<{ currency_code: string; retail_minor: string }> }> }
const route = useRoute()
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData(`product:${route.params.slug}`, () => $api.getJson<Product>(`v1/catalog/products/${encodeURIComponent(String(route.params.slug))}`))
onMounted(() => {
  const product = data.value
  if (!product?.id) return
  try {
    const key = 'socialone.recent-products'
    const previous: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    const ids = Array.isArray(previous) ? previous.filter((value): value is string => typeof value === 'string') : []
    localStorage.setItem(key, JSON.stringify([product.id, ...ids.filter((id) => id !== product.id)].slice(0, 12)))
  } catch { /* Local history is optional; product view still works. */ }
})
function money(currency: string, value: string) {
  const minor = BigInt(value)
  return currency + ' ' + new Intl.NumberFormat('th-TH').format(minor / 100n) + '.' + String(minor % 100n).padStart(2, '0')
}
</script>
<template>
  <main>
  <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / รายละเอียดสินค้า</p>
  <div v-if="status === 'pending'" class="state-panel">กำลังโหลดรายละเอียดสินค้า…</div>
  <div v-else-if="error" class="state-panel error-panel" role="alert"><div><strong>ไม่พบสินค้าหรือไม่สามารถโหลดได้</strong><p>ระบบแสดงเฉพาะรายการที่เผยแพร่และเปิดให้บริการ</p></div><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
  <article v-else-if="data" class="product-detail"><div class="detail-art detail-art-icon" aria-hidden="true">✦</div><div><span class="eyebrow">{{ data.product_type }}</span><h1 class="page-title">{{ data.name }}</h1><p class="page-intro">{{ data.description || 'ยังไม่มีรายละเอียดเพิ่มเติม' }}</p><h2 class="detail-subhead">แพ็กเกจที่พร้อมให้บริการ</h2><div v-if="!data.fromCatalogProductVariantsProductId.length" class="disabled-note">ยังไม่มีแพ็กเกจที่พร้อมขาย</div><div v-for="variant in data.fromCatalogProductVariantsProductId" :key="variant.id" class="variant-row"><span>{{ variant.name }}</span><strong v-if="variant.fromCatalogPricesVariantId[0]">{{ money(variant.fromCatalogPricesVariantId[0].currency_code, variant.fromCatalogPricesVariantId[0].retail_minor) }}</strong><span v-else class="muted">ยังไม่มีราคาขาย</span></div><p class="data-note">การซื้อขายออนไลน์ยังปิดอยู่</p></div></article>
  </main>
</template>
<style scoped>
.product-detail{display:grid;grid-template-columns:minmax(250px,.9fr) 1.1fr;gap:28px;margin-top:20px;padding:24px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
.detail-art{min-height:270px;overflow:hidden;border-radius:10px;background:var(--surface-soft)}.detail-art img{width:100%;height:100%;min-height:270px;object-fit:cover}.detail-subhead{font-size:16px;margin:28px 0 10px}.variant-row{display:flex;justify-content:space-between;padding:12px 0;border-top:1px solid var(--border)}.muted{color:var(--muted)}
@media(max-width:680px){.product-detail{grid-template-columns:1fr;padding:15px}.detail-art,.detail-art img{min-height:180px}}
</style>
