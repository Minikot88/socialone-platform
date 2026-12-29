<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
const formatMinorUnits = useCurrencyPrecision()

type Product = {
  id: string
  name: string
  description: string | null
  product_type: string
  fromCatalogProductVariantsProductId: Array<{
    id: string
    name: string
    fromCatalogPricesVariantId: Array<{ currency_code: string; retail_minor: string }>
  }>
}
const route = useRoute()
const { $api } = useNuxtApp()
const slug = computed(() => String(route.params.slug))
const ready = ref(false)
const busy = ref(false)
const saved = ref(false)
const failure = ref('')
const needsLogin = ref(false)
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  () => 'product:' + slug.value,
  async () => {
    try { return await $api.getJson<Product>('v1/catalog/products/' + encodeURIComponent(slug.value)) }
    catch (cause) { return asNuxtApiError(cause) }
  },
)
const canSave = computed(() => data.value && !['affiliate', 'classified'].includes(data.value.product_type))

watch([ready, () => data.value?.id], ([mounted, id]) => {
  saved.value = false
  failure.value = ''
  needsLogin.value = false
  if (!mounted || !id) return
  try {
    const key = 'socialone.recent-products'
    const previous: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    const ids = Array.isArray(previous) ? previous.filter((value): value is string => typeof value === 'string') : []
    localStorage.setItem(key, JSON.stringify([id, ...ids.filter(value => value !== id)].slice(0, 12)))
  } catch {
    // Product browsing works when device history is unavailable.
  }
})

async function favorite() {
  if (!data.value || !canSave.value || busy.value || saved.value) return
  const id = data.value.id
  busy.value = true
  failure.value = ''
  needsLogin.value = false
  try {
    await $api.postJson('v1/commerce/favorites', { productId: id })
    if (data.value?.id === id) saved.value = true
  } catch (cause) {
    if (data.value?.id !== id) return
    needsLogin.value = cause instanceof ApiRequestError && cause.status === 401
    failure.value = needsLogin.value ? 'เข้าสู่ระบบเพื่อบันทึกรายการโปรด' : 'บันทึกรายการโปรดไม่สำเร็จ'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / รายละเอียดสินค้า</p>
    <h1 class="page-title">{{ data?.name ?? 'รายละเอียดสินค้า' }}</h1>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายละเอียดสินค้า…</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <template v-if="error.statusCode === 404">ไม่พบสินค้าที่เผยแพร่</template>
      <template v-else>
        โหลดรายละเอียดสินค้าไม่สำเร็จ <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <article v-else-if="data" class="product-detail">
      <div class="detail-art detail-art-icon" aria-hidden="true">✦</div>
      <div>
        <p v-if="data.description">{{ data.description }}</p>
        <div v-if="canSave">
          <button type="button" class="button-secondary" :disabled="!ready || busy || saved" @click="favorite">
            {{ saved ? 'บันทึกในรายการโปรดแล้ว' : 'บันทึกรายการโปรด' }}
          </button>
          <p v-if="failure" class="state-panel error-panel" role="alert">
            {{ failure }} <NuxtLink v-if="needsLogin" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
          </p>
        </div>
        <h2 class="detail-subhead">แพ็กเกจที่พร้อมให้บริการ</h2>
        <p v-if="!data.fromCatalogProductVariantsProductId.length" class="disabled-note">ยังไม่มีแพ็กเกจที่พร้อมขาย</p>
        <div v-for="variant in data.fromCatalogProductVariantsProductId" :key="variant.id" class="variant-row">
          <span>{{ variant.name }}</span>
          <strong v-if="variant.fromCatalogPricesVariantId[0]">{{ formatMinorUnits(variant.fromCatalogPricesVariantId[0].retail_minor, variant.fromCatalogPricesVariantId[0].currency_code) }}</strong>
          <span v-else class="muted">ยังไม่มีราคาขาย</span>
        </div>
        <p class="data-note">การซื้อขายออนไลน์ยังปิดอยู่</p>
      </div>
    </article>
  </section>
</template>

<style scoped>
.product-detail { display: grid; grid-template-columns: minmax(230px, .9fr) minmax(0, 1.1fr); gap: 20px; margin-top: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
.detail-art { min-height: 250px; overflow: hidden; border-radius: 10px; background: var(--surface-soft); }
.detail-subhead { font-size: 16px; margin: 22px 0 10px; }
.variant-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; padding: 10px 0; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.muted { color: var(--muted); }
@media(max-width: 680px) { .product-detail { grid-template-columns: 1fr; } .detail-art { min-height: 160px; } }
</style>
