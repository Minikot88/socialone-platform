<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import MarketActivityLink from '~/components/MarketActivityLink.vue'
const formatMinorUnits = useCurrencyPrecision()
const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const nestedAction = computed(() => /\/(?:contact|report)\/?$/u.test(route.path))
type Listing = {
  id: string
  title: string
  description: string
  published_at: string | null
  game: { name: string } | null
  rank?: string
  level?: number
  region_code?: string
  asking_price_minor?: string
  currency_code?: string
  status?: string
  features?: Record<string, string | number | boolean>
}
const ready = ref(false)
const title = ref<HTMLHeadingElement>()
const retryButton = ref<HTMLButtonElement>()
const notFound = ref<HTMLParagraphElement>()
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  () => 'classified:' + id.value,
  async () => {
    if (nestedAction.value) return { listing: null }
    try {
      const listing = await $api.getJson<Listing>('v1/marketplace/listings/' + encodeURIComponent(id.value))
      return { listing }
    } catch (cause) { return asNuxtApiError(cause) }
  },
  { watch: [nestedAction] },
)
const listing = computed(() => data.value?.listing)
const listingPath = computed(() => `/marketplace/accounts/${encodeURIComponent(id.value)}`)

async function retryListing() {
  await refresh()
  await nextTick()
  const focusTarget = retryButton.value ?? notFound.value ?? title.value
  focusTarget?.focus()
}
</script>

<template>
  <NuxtPage v-if="nestedAction" />
  <section v-else class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/marketplace/accounts">ตลาดไอดีเกม</NuxtLink> / รายละเอียดประกาศ</p><header class="market-title-banner"><span aria-hidden="true" class="market-title-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></span><div><h1 ref="title" tabindex="-1">รายละเอียดประกาศ</h1><p>Listing Detail</p></div></header>
    <MarketActivityLink code="GAME_ACCOUNTS" />
    <NuxtLink class="button-secondary listing-back" to="/marketplace/accounts">‹ กลับตลาดไอดีเกม</NuxtLink>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดประกาศ…</p>
    <div v-else-if="error?.statusCode === 404" class="listing-detail unavailable-detail">
      <section class="listing-card" aria-labelledby="empty-gallery">
        <div class="gallery-heading"><h2 id="empty-gallery">ภาพประกาศ</h2><span>ยังไม่มีภาพบัญชีจริง</span></div>
        <div class="listing-art empty-art"><StoreIcon name="game" /><span>ไม่มีภาพประกาศ</span></div>
        <p class="listing-art-note">ภาพประกอบ</p>
      </section>
      <section class="listing-card listing-summary" aria-labelledby="empty-offer">
        <div class="summary-top"><p class="listing-game">ตลาดไอดีเกม</p></div>
        <h2 id="empty-offer" ref="notFound" tabindex="-1">ไม่พบประกาศที่เผยแพร่</h2>
        <p class="listing-price"><span>ราคาเสนอขาย</span><strong>—</strong></p>
        <dl class="summary-stats"><div v-for="label in ['เลเวล', 'แรงก์', 'เซิร์ฟเวอร์', 'เกม']" :key="label"><dt>{{ label }}</dt><dd>—</dd></div></dl>
        <div class="listing-actions"><button type="button" class="button-primary" disabled>ติดต่อผู้ลงประกาศ</button><button type="button" class="button-secondary" disabled>รายงานประกาศ</button></div>
        <h3>ข้อควรทราบ</h3><p>ประกาศนี้ไม่พร้อมให้ดู กรุณากลับไปเลือกประกาศอื่น</p>
      </section>
    </div>
    <div v-else-if="error" class="state-panel error-panel listing-error" role="alert">
      <span>โหลดประกาศไม่สำเร็จ</span>
      <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryListing">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="listing" class="listing-detail">
      <section class="listing-card" aria-labelledby="listing-account-details">
        <div class="gallery-heading"><h2 id="listing-account-details">ภาพประกาศ</h2><span>ภาพประกอบ</span></div>
        <div class="listing-art"><span>{{ listing.game?.name ?? 'เกม' }}</span></div>
        <p class="listing-art-note">ภาพประกอบตัวอย่าง</p><h3>{{ listing.title }}</h3>
        <p v-if="listing.game">{{ listing.game.name }}</p>
        <p v-if="listing.published_at" class="listing-date">เผยแพร่ <time :datetime="listing.published_at">{{ new Date(listing.published_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' }) }}</time></p>
        <p class="listing-description">{{ listing.description }}</p>
        <dl v-if="listing.rank || listing.level || listing.region_code">
          <template v-if="listing.rank"><dt>แรงก์</dt><dd>{{ listing.rank }}</dd></template>
          <template v-if="listing.level"><dt>เลเวล</dt><dd>{{ listing.level }}</dd></template>
          <template v-if="listing.region_code"><dt>เซิร์ฟเวอร์</dt><dd>{{ listing.region_code }}</dd></template>
        </dl>
      </section>
      <section class="listing-card listing-summary" aria-labelledby="listing-offer">
        <div class="summary-top"><p class="listing-game">{{ listing.game?.name }}</p><span v-if="listing.status === 'published'" class="published-badge">เผยแพร่แล้ว</span></div><h2 id="listing-offer">{{ listing.title }}</h2>
        <p v-if="listing.asking_price_minor && listing.currency_code" class="listing-price"><span>ราคาเสนอขาย</span><strong>{{ formatMinorUnits(listing.asking_price_minor, listing.currency_code) }}</strong></p>
        <p v-else>ไม่ระบุราคา</p>
        <dl v-if="listing.rank || listing.level || listing.region_code" class="summary-stats">
          <div v-if="listing.level"><dt>เลเวล</dt><dd>{{ listing.level }}</dd></div>
          <div v-if="listing.rank"><dt>แรงก์</dt><dd>{{ listing.rank }}</dd></div>
          <div v-if="listing.region_code"><dt>เซิร์ฟเวอร์</dt><dd>{{ listing.region_code }}</dd></div>
          <div v-if="listing.game"><dt>เกม</dt><dd>{{ listing.game.name }}</dd></div>
        </dl>
        <div class="listing-actions">
          <NuxtLink :to="`${listingPath}/contact`" class="button-primary">ติดต่อผู้ลงประกาศ</NuxtLink>
          <NuxtLink :to="`${listingPath}/report`" class="button-secondary">รายงานประกาศ</NuxtLink>
        </div>
        <h3>ข้อควรทราบ</h3>
        <p>SocialOne เป็นพื้นที่ลงประกาศและไม่รับชำระเงินแทนผู้ลงประกาศ</p>
      </section>
    </article>
  </section>
</template>

<style scoped>
.listing-title, .listing-card { overflow-wrap: anywhere; }
.listing-error { flex-wrap: wrap; }
.listing-detail { display: grid; gap: 12px; align-items: start; }
.listing-card { min-width: 0; padding: 16px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); }
.listing-card h2, .listing-card h3 { margin: 0; }
.listing-card h2 { font-size: 18px; }
.listing-card h3 { margin-top: 16px; font-size: 15px; }
.listing-card p { margin: 8px 0; }
.listing-date { color: var(--muted); font-size: 14px; }
.listing-description { white-space: pre-wrap; }
.listing-summary .listing-price { margin: 8px 0 14px; font-size: clamp(23px, 3vw, 32px); font-weight: 750; font-variant-numeric: tabular-nums; }
dl { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px 12px; }
dd { margin: 0; }
.listing-actions { display: flex; flex-wrap: wrap; gap: 8px; }
@media (min-width: 821px) {
  .listing-detail { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); }
}

.market-title-banner { display:flex; align-items:center; gap:14px; min-height:84px; padding:14px; margin:10px auto; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.market-title-icon { display:grid; place-items:center; width:38px; height:38px; border:1px solid var(--border); border-radius:9px; color:var(--primary-text); background:var(--surface); font-size:23px; }
.market-title-icon svg { width:22px; height:22px; }
.market-title-banner h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.market-title-banner p { margin:3px 0 0; color:var(--muted); font-size:14px; }

.listing-back { margin:6px 0; }
.listing-detail { margin-top:10px; }
.listing-art { display:grid; place-items:center; aspect-ratio:16 / 9; background:var(--primary) url('/v49/signature-background.webp') center / cover; color:white; font-family:"SocialOne Hand",cursive; font-size:36px; border-radius:8px; margin-top:10px; }
.listing-art-note, .listing-game { color:var(--muted); font-size:13px; }
.listing-summary .listing-price { background:var(--surface-soft); color:var(--primary-text); padding:14px; border-radius:8px; }
.listing-actions .button-primary { color:white; background:var(--primary); border-color:var(--primary); flex:1; }

.market-title-banner, .listing-detail, .listing-back { max-width:1160px; }
.listing-detail { margin:14px auto; }
.listing-back { display:table; margin:10px 0 14px max(0px,calc((100% - 1160px) / 2)); }
.gallery-heading, .summary-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.gallery-heading span, .listing-game { color:var(--muted); font-size:13px; }
.listing-art { margin-top:14px; }
.listing-card h3 { margin-top:4px; }
.listing-summary h2 { margin:10px 0; font-size:28px; }
.published-badge { border-radius:6px; padding:4px 8px; background:var(--surface-soft); color:var(--primary-text); font-size:12px; }
.listing-summary .listing-price { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; }
.listing-price span { font-size:14px; font-weight:500; }
.listing-price strong { font-size:clamp(23px,3vw,32px); }
.summary-stats { grid-template-columns:repeat(2,minmax(0,1fr)); margin:12px 0; }
.summary-stats div { border:1px solid var(--border); border-radius:7px; padding:10px; }
.summary-stats dt { font-size:12px; color:var(--muted); }
.summary-stats dd { margin:3px 0 0; font-weight:700; }
.empty-art { font:500 14px system-ui,sans-serif; background:var(--surface-soft); color:var(--muted); border:1px dashed var(--border); }
.unavailable-detail .listing-actions button:disabled { opacity:.6; cursor:not-allowed; }
</style>

<style scoped>
.market-title-banner h1 { font-size:22px; font-weight:750; }
.market-title-banner { min-height:68px; padding:10px 14px; gap:12px; }
.market-title-icon { flex:none; width:34px; height:34px; }
.empty-art { align-content:center; gap:8px; background:var(--primary) url("/v49/signature-background.webp") center / cover; color:white; border:0; font:600 14px system-ui,sans-serif; }
.empty-art .store-icon { width:32px; height:32px; }
@media(max-width:700px) { .listing-detail { margin-top:10px; } }
</style>

<style scoped>
.market-title-banner h1, .gear-heading .page-title { font-size:22px; line-height:1.3; font-weight:750; }
@media(max-width:700px) { .market-title-banner h1, .gear-heading .page-title { font-size:18px; } }
</style>
