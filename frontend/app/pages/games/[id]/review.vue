<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { gameReviewDraftKey } from '../../../utils/game-review-draft'
import { asNuxtApiError } from '../../../utils/nuxt-api-error'
const formatMinorUnits = useCurrencyPrecision()

type Price = { currency_code: string; retail_minor: string }
type Variant = { id: string; name: string; fromCatalogPricesVariantId: Price[] }
type Product = { id: string; name: string; fromCatalogProductVariantsProductId: Variant[] }

const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  details: 'Game details', review: 'Review', title: 'Review game top-up', loading: 'Checking product details…',
  missing: 'Published game not found', backToGames: 'Back to games', failed: 'Could not load the game',
  retry: 'Try again', game: 'Game', server: 'Server', region: 'Server region', package: 'Package', price: 'Price',
  noPrice: 'No published price', validation: 'Return to game details and verify the account information.',
  availability: 'Review uses published product details. Ordering and payments are unavailable.',
  edit: 'Edit details', packageMissing: 'Select a package to continue', select: 'Select a package',
} : {
  details: 'รายละเอียดเกม', review: 'ตรวจสอบรายการ', title: 'ตรวจสอบรายการเติมเกม', loading: 'กำลังตรวจสอบข้อมูลสินค้า…',
  missing: 'ไม่พบเกมที่เผยแพร่', backToGames: 'กลับไปยังรายการเกม', failed: 'โหลดข้อมูลไม่สำเร็จ',
  retry: 'ลองอีกครั้ง', game: 'เกม', server: 'เซิร์ฟเวอร์', region: 'ภูมิภาคเซิร์ฟเวอร์', package: 'แพ็กเกจ', price: 'ราคา',
  noPrice: 'ยังไม่มีราคาที่เผยแพร่', validation: 'กลับไปกรอกและตรวจสอบข้อมูลบัญชีเกม',
  availability: 'หน้านี้ตรวจสอบข้อมูลที่ Backend เผยแพร่เท่านั้น การสร้างคำสั่งซื้อและชำระเงินจริงยังปิดอยู่',
  edit: 'กลับไปแก้ไขข้อมูล', packageMissing: 'ยังเลือกแพ็กเกจไม่ครบ', select: 'เลือกแพ็กเกจ',
})
const productId = computed(() => String(route.params.id ?? ''))
const detailsPath = computed(() => localePath(`/games/${productId.value}`))
const requestedVariantId = computed(() => typeof route.query.variant === 'string' ? route.query.variant : '')
const draft = inject(gameReviewDraftKey)
const reviewed = computed(() => draft?.value?.gameId === productId.value && draft.value.variantId === requestedVariantId.value ? draft.value.values : null)
const playerId = computed(() => reviewed.value?.player_id ?? reviewed.value?.uid ?? reviewed.value?.user_id ?? reviewed.value?.account_id)
const serverId = computed(() => reviewed.value?.server_id ?? reviewed.value?.server_code)
const region = computed(() => reviewed.value?.region_code ?? reviewed.value?.zone_id)
const heading = ref<HTMLHeadingElement>()
const retryButton = ref<HTMLButtonElement>()
const errorPanel = ref<HTMLDivElement>()
const { data, status, error, refresh } = await useAsyncData<Product>(
  () => `game-review:${productId.value}`,
  () => $api.getJson<Product>(`v1/games/${encodeURIComponent(productId.value)}`).catch(asNuxtApiError),
  { watch: [productId] },
)
const notPublished = computed(() => error.value?.statusCode === 404)
const variant = computed(() => data.value?.fromCatalogProductVariantsProductId.find((item) => item.id === requestedVariantId.value))
const price = computed(() => variant.value?.fromCatalogPricesVariantId[0])
const currentProduct = computed(() => status.value === 'success' && !error.value && data.value?.id === productId.value ? data.value : undefined)
const currentVariant = computed(() => currentProduct.value ? variant.value : undefined)
const currentPrice = computed(() => currentVariant.value ? price.value : undefined)

async function retryReview() {
  const path = route.fullPath
  await refresh()
  await nextTick()
  if (path !== route.fullPath) return
  if (error.value) (retryButton.value ?? errorPanel.value)?.focus()
  else heading.value?.focus()
}
</script>

<template>
  <section class="page-wrap" data-v49-screen="9" :lang="locale">
    <p class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / <NuxtLink :to="localePath('/catalog/game-topup')">เติมเกม</NuxtLink> / {{ copy.review }}</p>
    <header class="review-heading"><span class="review-icon" aria-hidden="true">▤</span><div><h1 ref="heading" class="page-title" tabindex="-1">{{ copy.title }}</h1><p>Top-up Review</p></div></header>
    <nav class="review-steps" :aria-label="copy.review">
      <span>{{ locale === 'en' ? 'Select package' : 'เลือกแพ็กเกจ' }}</span><i aria-hidden="true"></i>
      <strong aria-current="step">{{ locale === 'en' ? 'Review' : 'ตรวจสอบ' }}</strong><i aria-hidden="true"></i>
      <span>{{ locale === 'en' ? 'Pay' : 'ชำระเงิน' }}</span>
    </nav>
    <div v-if="error" ref="errorPanel" class="state-panel error-panel review-error" role="alert" tabindex="-1">
      <template v-if="notPublished">
        {{ copy.missing }}
        <NuxtLink class="button-secondary" :to="localePath('/catalog/game-topup')">{{ copy.backToGames }}</NuxtLink>
      </template>
      <template v-else>
        {{ copy.failed }}
        <button ref="retryButton" type="button" class="button-secondary" @click="retryReview">{{ copy.retry }}</button>
      </template>
    </div>
    <div class="review-layout">
      <div class="review-main">
        <section class="review-card">
          <header><h2>{{ locale === 'en' ? 'Top-up items' : 'รายการเติมเกม' }}</h2>
            <NuxtLink v-if="currentProduct" :to="detailsPath">{{ copy.edit }}</NuxtLink></header>
          <p v-if="status === 'pending' || status === 'idle'" role="status">{{ copy.loading }}</p>
          <div v-else-if="currentProduct && currentVariant" class="review-product">
            <span class="review-art" aria-hidden="true">◇</span>
            <div><strong>{{ currentProduct.name }}</strong><p>{{ currentVariant.name }}</p></div>
            <strong>{{ currentPrice ? formatMinorUnits(currentPrice.retail_minor, currentPrice.currency_code) : copy.noPrice }}</strong>
          </div>
          <p v-else>{{ copy.packageMissing }}</p>
          <dl v-if="currentVariant && reviewed" class="review-inputs">
            <template v-if="playerId !== undefined"><dt>UID</dt><dd>{{ playerId }}</dd></template>
            <template v-if="serverId !== undefined"><dt>{{ copy.server }}</dt><dd>{{ serverId }}</dd></template>
            <template v-if="region !== undefined"><dt>{{ copy.region }}</dt><dd>{{ region }}</dd></template>
          </dl>
          <p v-else-if="currentVariant">{{ copy.validation }}</p>
          <NuxtLink v-if="!currentVariant && !error && status === 'success'" class="button-secondary" :to="detailsPath">{{ copy.select }}</NuxtLink>
        </section>
        <section class="review-card">
          <header><h2>{{ locale === 'en' ? 'Payment method' : 'วิธีชำระเงิน' }}</h2></header>
          <p>{{ locale === 'en' ? 'Payment methods are unavailable for this review.' : 'ยังไม่มีช่องทางชำระเงินที่ใช้งานได้ในหน้านี้' }}</p>
          <div class="payment-placeholder" aria-hidden="true"><span></span><i></i></div>
          <div class="payment-placeholder" aria-hidden="true"><span></span><i></i></div>
        </section>
      </div>
      <aside class="review-card review-summary">
        <header><h2>{{ locale === 'en' ? 'Order summary' : 'สรุปการชำระเงิน' }}</h2></header>
        <dl>
          <dt>{{ locale === 'en' ? 'Product price' : 'ยอดสินค้า' }}</dt><dd>{{ currentPrice ? formatMinorUnits(currentPrice.retail_minor, currentPrice.currency_code) : '—' }}</dd>
          <dt>{{ locale === 'en' ? 'Fees' : 'ค่าธรรมเนียม' }}</dt><dd>—</dd>
          <dt>{{ locale === 'en' ? 'Total' : 'ยอดชำระทั้งหมด' }}</dt><dd>—</dd>
        </dl>
        <button type="button" class="form-submit" disabled>{{ locale === 'en' ? 'Confirm payment' : 'ยืนยันชำระเงิน' }}</button>
        <p class="disabled-note">{{ copy.availability }}</p>
        <NuxtLink v-if="!notPublished" class="button-secondary" :to="currentProduct ? detailsPath : localePath('/catalog/game-topup')">{{ currentProduct ? copy.edit : copy.backToGames }}</NuxtLink>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.page-wrap { width:min(1160px,100%); margin-inline:auto; }
.review-heading { margin:12px auto; padding:14px 18px; min-height:84px; display:flex; align-items:center; gap:12px; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.review-heading .page-title { margin:0; }
.review-heading p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.review-icon { display:grid; place-items:center; width:36px; height:36px; border:1px solid var(--border); border-radius:9px; background:var(--surface); color:var(--primary-text); }
.review-steps { display:flex; align-items:center; justify-content:center; gap:12px; margin:12px 0; color:var(--muted); font-size:13px; }
.review-steps i { width:48px; height:1px; background:var(--border); }
.review-steps strong { color:var(--primary-text); }
.review-layout { display:grid; grid-template-columns:minmax(0, 1.7fr) minmax(0, .85fr); gap:12px; align-items:start; }
.review-main { display:grid; gap:12px; min-width:0; }
.review-card { min-width:0; padding:16px; border:1px solid var(--border); border-radius:10px; background:var(--surface); overflow-wrap:anywhere; }
.review-card header { display:flex; align-items:center; justify-content:space-between; gap:8px; border-bottom:1px solid var(--border); padding-bottom:10px; margin-bottom:12px; }
.review-card h2 { margin:0; font-size:17px; font-weight:700; }
.review-card p { color:var(--muted); font-size:14px; }
.review-product { display:flex; flex-wrap:wrap; align-items:center; gap:12px; }
.review-product > div { flex:1 1 120px; min-width:0; }
.review-product > strong { min-width:0; max-width:100%; overflow-wrap:anywhere; }
.review-product p { margin:4px 0 0; }
.review-art { width:76px; height:60px; display:grid; place-items:center; border-radius:8px; background:var(--primary) url('/v49/signature-background.webp') center / cover; color:white; font-size:24px; flex:none; }
.review-card dl { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px; }
.review-card dt { color:var(--muted); }
.review-card dd { margin:0; text-align:end; font-weight:700; }
.review-inputs { padding:12px; border-radius:8px; background:var(--surface-soft); }
.review-summary .form-submit { width:100%; }
.disabled-note { color:var(--muted); font-size:13px; }
.payment-placeholder { display:flex; align-items:center; gap:10px; padding:10px; margin:8px 0; border:1px solid var(--border); border-radius:8px; }
.payment-placeholder span { width:32px; height:32px; border-radius:6px; background:var(--surface-soft); }
.payment-placeholder i { width:35%; height:8px; border-radius:4px; background:var(--surface-soft); }
.review-error { margin-bottom:12px; }
@media(max-width:760px) { .review-layout { grid-template-columns:minmax(0,1fr); } .review-steps i { width:20px; } }
</style>
