<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { formatMinorUnits } from '../../../utils/money'

type Price = { currency_code: string; retail_minor: string }
type Variant = { id: string; name: string; fromCatalogPricesVariantId: Price[] }
type Product = { id: string; name: string; fromCatalogProductVariantsProductId: Variant[] }

const route = useRoute()
const { $api } = useNuxtApp()
const productId = computed(() => String(route.params.id ?? ''))
const requestedVariantId = computed(() => typeof route.query.variant === 'string' ? route.query.variant : '')
const { data, status, error, refresh } = await useAsyncData<Product>(
  () => `game-review:${productId.value}`,
  () => $api.getJson<Product>(`v1/catalog/products/${encodeURIComponent(productId.value)}`),
  { watch: [productId] },
)
const variant = computed(() => data.value?.fromCatalogProductVariantsProductId.find((item) => item.id === requestedVariantId.value))
const price = computed(() => variant.value?.fromCatalogPricesVariantId[0])
</script>

<template>
  <section class="page-wrap" data-v49-screen="9">
    <p class="breadcrumb"><NuxtLink :to="`/games/${productId}`">รายละเอียดเกม</NuxtLink> / ตรวจสอบรายการ</p>
    <span class="eyebrow">V49 #9 · TOP-UP REVIEW</span>
    <h1 class="page-title">ตรวจสอบรายการเติมเกม</h1>
    <div v-if="status === 'pending'" class="state-panel" aria-live="polite">กำลังตรวจสอบข้อมูลสินค้า…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{ error instanceof ApiRequestError ? 'ไม่พบเกมที่เผยแพร่' : 'โหลดข้อมูลไม่สำเร็จ' }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data && variant" class="review-card">
      <dl><dt>เกม</dt><dd>{{ data.name }}</dd><dt>แพ็กเกจ</dt><dd>{{ variant.name }}</dd><dt>ราคา</dt><dd>{{ price ? formatMinorUnits(price.retail_minor, price.currency_code) : 'ยังไม่มีราคาที่เผยแพร่' }}</dd></dl>
      <p class="disabled-note">หน้านี้ตรวจสอบข้อมูลที่ Backend เผยแพร่เท่านั้น การสร้างคำสั่งซื้อและชำระเงินจริงยังปิดอยู่</p>
      <NuxtLink class="button-secondary" :to="`/games/${productId}`">กลับไปแก้ไขข้อมูล</NuxtLink>
    </article>
    <div v-else class="state-panel empty-state"><strong>ยังเลือกแพ็กเกจไม่ครบ</strong><p>กลับไปเลือกแพ็กเกจที่เปิดเผยก่อนตรวจสอบรายการ ระบบจะไม่สร้างข้อมูลตัวอย่างแทน</p><NuxtLink class="button-secondary" :to="`/games/${productId}`">เลือกแพ็กเกจ</NuxtLink></div>
  </section>
</template>

<style scoped>
.review-card{max-width:680px;padding:20px;border:1px solid var(--border);border-radius:11px;background:var(--surface)}.review-card dl{display:grid;grid-template-columns:110px 1fr;gap:10px 14px}.review-card dt{color:var(--muted)}.review-card dd{margin:0}.disabled-note{margin:18px 0;color:var(--muted)}
</style>
