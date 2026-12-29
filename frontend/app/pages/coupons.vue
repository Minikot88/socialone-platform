<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()
type Promotion = { id: string; code: string; name: string; discount_type: 'percent' | 'fixed'; discount_value: string; currency_code: string | null; ends_at: string }

const { $api } = useNuxtApp()
const ready = ref(false)
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  'public-promotions',
  () => $api.getJson<Promotion[]>('v1/content/promotions'),
)
function discount(item: Promotion) {
  if (item.discount_type === 'percent') return `${item.discount_value}%`
  return item.currency_code ? formatMinorUnits(item.discount_value, item.currency_code) : 'ตามเงื่อนไข'
}
</script>

<template>
  <section class="page-wrap" data-v49-screen="42">
    <p class="breadcrumb"><NuxtLink to="/account">บัญชี</NuxtLink> / โปรโมชัน</p>
    <h1 class="page-title">โปรโมชันที่เปิดใช้งาน</h1>
    <p><NuxtLink to="/account/coupons">คูปองของฉัน</NuxtLink></p>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดโปรโมชัน…</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      โหลดโปรโมชันไม่สำเร็จ <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <p v-else-if="!data?.length" class="state-panel empty-state">ยังไม่มีโปรโมชันที่เปิดใช้งาน</p>
    <div v-else class="promotion-grid">
      <article v-for="item in data" :key="item.id" class="promotion-card">
        <h2>{{ item.name }}</h2>
        <p>รหัส <strong>{{ item.code }}</strong></p>
        <p>ส่วนลด {{ discount(item) }}</p>
        <p>ใช้ได้ถึง <time :datetime="item.ends_at">{{ new Date(item.ends_at).toLocaleString('th-TH') }}</time></p>
        <NuxtLink class="text-link" to="/cart">ตรวจสิทธิ์ที่ตะกร้า</NuxtLink>
      </article>
    </div>
  </section>
</template>

<style scoped>
.page-wrap { max-width: 1080px; margin: auto; }
.promotion-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(230px, 100%), 1fr)); gap: 12px; margin-top: 16px; }
.promotion-card { padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); overflow-wrap: anywhere; }
.promotion-card h2 { font-size: 17px; }
</style>
