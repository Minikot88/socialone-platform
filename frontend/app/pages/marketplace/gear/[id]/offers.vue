<script setup lang="ts">
import { asNuxtApiError } from "~/utils/nuxt-api-error"
type Offer = {
  id: string
  valid_from: string
  valid_until?: string
  relatedProgramId?: { code?: string; name?: string; network?: string }
}

const route = useRoute()
const config = useRuntimeConfig()
const { $api } = useNuxtApp()
const localePath = useLocalePath()
const id = computed(() => String(route.params.id))
const heading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
const apiBase = String(config.public.apiBaseUrl || 'http://127.0.0.1:8000').replace(/\/$/u, '')
const dateFormat = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok' })

const { data: offerResult, status, error, refresh } = await useAsyncData(
  () => 'gear-offers-page:' + id.value,
  async () => {
    const productId = id.value
    const offers = await $api.getJson<Offer[]>(`v1/marketplace/gear/${encodeURIComponent(productId)}/offers`).catch(asNuxtApiError)
    return { productId, offers }
  },
)
const { data: productResult } = await useAsyncData(
  () => 'gear-offers-product:' + id.value,
  async () => {
    const productId = id.value
    try {
      const product = await $api.getJson<{ name: string }>(`v1/marketplace/gear/${encodeURIComponent(productId)}`)
      return { productId, name: product.name }
    } catch {
      return { productId, name: null }
    }
  },
  { server: false },
)
const offers = computed(() => offerResult.value?.productId === id.value ? offerResult.value.offers : [])
const productName = computed(() => productResult.value?.productId === id.value ? productResult.value.name : null)

function offerLink(offerId: string) {
  return `${apiBase}/v1/marketplace/gear/${encodeURIComponent(id.value)}/offers/${encodeURIComponent(offerId)}/redirect`
}

function dateLabel(value: string) {
  return dateFormat.format(new Date(value))
}

async function retryOffers() {
  const productId = id.value
  await refresh()
  await nextTick()
  if (productId !== id.value || document.activeElement !== document.body) return
  if (error.value) retryButton.value?.focus()
  else heading.value?.focus()
}

const ready = ref(false)
onMounted(() => { ready.value = true })
const gearPositions: Record<string,string> = { 'คีย์บอร์ด mechanical':'0% 12.5%', 'เมาส์ไร้สาย':'50% 12.5%', 'หูฟัง gaming':'100% 12.5%', 'จอ gaming':'0% 87.5%', 'game controller':'50% 87.5%', 'mouse pad':'100% 87.5%' };
function gearPosition(name:string) { return gearPositions[name.trim().toLowerCase()]; }
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink :to="localePath('/marketplace/gear/' + encodeURIComponent(id))">รายละเอียดสินค้า</NuxtLink>
      / ข้อเสนอร้านค้า
    </p>
    <header class="v49-heading"><span class="v49-heading-icon" aria-hidden="true"><StoreIcon name="monitor" /></span><div><h1 ref="heading" class="page-title" tabindex="-1">เปรียบเทียบข้อเสนอจากร้านค้า</h1><p>Store Offers</p></div></header>
    <p v-if="productName" class="page-intro offer-product">{{ productName }}</p>

    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดข้อเสนอ…</div>
    <div v-else-if="error?.statusCode === 404" class="offer-empty" role="status">
      <StoreIcon name="orders" /><p>ไม่พบสินค้าที่เปิดเผย</p>
      <NuxtLink class="button-primary" :to="localePath('/marketplace/gear')">กลับไปเลือกสินค้า</NuxtLink>
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      โหลดข้อเสนอไม่สำเร็จ
      <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryOffers">ลองอีกครั้ง</button>
    </div>
    <div v-else-if="!offers.length" class="offer-empty" role="status">
      <StoreIcon name="orders" /><p>ไม่มีข้อเสนอพันธมิตรที่เผยแพร่</p>
      <NuxtLink class="button-secondary" :to="localePath('/marketplace/gear/' + encodeURIComponent(id))">กลับรายละเอียดสินค้า</NuxtLink>
    </div>
    <div v-else class="offer-list">
      <article v-for="offer in offers" :key="offer.id">
        <span class="eyebrow">ร้านค้า · {{ offer.relatedProgramId?.network ?? 'ร้านค้า' }}</span>
        <h2>{{ offer.relatedProgramId?.name ?? offer.relatedProgramId?.code ?? 'ข้อเสนอที่เผยแพร่' }}</h2>
        <p>
          เริ่ม {{ dateLabel(offer.valid_from) }}
          <span v-if="offer.valid_until"> · สิ้นสุด {{ dateLabel(offer.valid_until) }}</span>
        </p>
        <a :href="offerLink(offer.id)" rel="sponsored noreferrer">
          ไปยังร้านค้า {{ offer.relatedProgramId?.name ?? offer.relatedProgramId?.code ?? 'พันธมิตร' }}
        </a>
      </article>
    </div>
  </section>
</template>

<style scoped>
.offer-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 12px;
}
.offer-list article {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.offer-list article, .offer-product { overflow-wrap: anywhere; }
.offer-list h2 { font-size: 16px; }
.offer-list p { color: var(--muted); }

.v49-heading { display:flex; align-items:center; gap:12px; min-height:78px; margin:10px 0; padding:14px 16px; border:1px solid var(--border); border-radius:9px; background:var(--surface-soft); }
.v49-heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; color:var(--primary-text); background:var(--surface); flex:none; }
.v49-heading-icon svg { width:20px; height:20px; }
.v49-heading .page-title { margin:0; font-size:clamp(20px,2vw,27px); line-height:1.25; }
.v49-heading p { margin:3px 0 0; font-size:13px; color:var(--muted); }
.offer-list { grid-template-columns:minmax(0,1fr); }
.offer-list article { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
.offer-list h2, .offer-list p { margin:0; }
.offer-list a { padding:8px 12px; border:1px solid var(--border); border-radius:7px; }
</style>

<style scoped>
.offer-empty { display:grid; justify-items:center; align-content:center; gap:8px; min-height:170px; padding:16px; border:1px solid var(--border); border-radius:10px; background:var(--surface); color:var(--muted); text-align:center; }
.offer-empty p { margin:0; }
.offer-empty .store-icon { width:30px; height:30px; color:var(--primary-text); }
.v49-heading-icon .store-icon { width:21px; height:21px; }
@media(max-width:700px) { .v49-heading { min-height:68px; padding:10px 12px; } .v49-heading .page-title { font-size:18px; } }
</style>
