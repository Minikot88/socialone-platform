<script setup lang="ts">
type Product = { id: string; slug: string; name: string; description: string | null; product_type: string; fromCatalogProductVariantsProductId?: Array<{ id: string; name: string; fromCatalogPricesVariantId?: Array<{ currency_code: string; retail_minor: string }> }> }
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
type Market = { id: string; code: string; name: string; currency_code: string }
type Activity = { id: string; slug?: string; body?: { title?: string; summary?: string | null }; starts_at?: string | null }
const { $api } = useNuxtApp()
const homeSearch = ref('')
function submitHomeSearch() { const value = homeSearch.value.trim(); if (value) navigateTo({ path: '/search', query: { q: value } }) }
const { data: markets, status: marketStatus, error: marketError, refresh: refreshMarkets } = await useAsyncData('store-markets', () => $api.getJson<Market[]>('v1/catalog/markets'))
const { data: games, status: productStatus, error: productError, refresh: refreshProducts } = await useAsyncData('store-featured-games', () => $api.getJson<Page<Product>>('v1/catalog/products?productType=game&page=1&pageSize=10&sort=newest'))
const { data: activities } = await useAsyncData<{data: Activity[]}>('home-activities', () => $api.getJson<{data: Activity[]}>('v1/content/activities/homepage/slider?page=1&pageSize=6'))
const marketCards: Record<string, { english: string; desc: string; to: string; image?: string; icon: string }> = {
  GAME_TOPUP: { english: 'GAME TOP-UP', desc: 'เลือกเกมและแพ็กเกจที่เปิดให้บริการ', to: '/catalog/game-topup', image: '/v49/socialone-market-games.webp', icon: '✦' },
  SOCIAL_SERVICES: { english: 'SOCIAL SERVICES', desc: 'บริการสำหรับแพลตฟอร์มที่รองรับ', to: '/catalog/social-services', image: '/v49/socialone-market-social.webp', icon: '◎' },
  GAME_ACCOUNTS: { english: 'GAME ACCOUNTS', desc: 'ประกาศจากสมาชิกและการตรวจสอบ', to: '/marketplace/accounts', icon: '◈' },
  GAMING_GEAR: { english: 'GAMING GEAR', desc: 'อุปกรณ์และข้อเสนอจากร้านค้าพันธมิตร', to: '/marketplace/gear', icon: '⌘' },
  DIGITAL_SERVICES: { english: 'DIGITAL MEMBERSHIP', desc: 'แพ็กเกจสมาชิกและบริการดิจิทัล', to: '/catalog/memberships', icon: '◇' },
  MOBILE_TOPUP: { english: 'MOBILE TOP-UP', desc: 'บริการเติมเงินมือถือ', to: '/catalog/mobile-topup', icon: '▣' },
  PREPAID_CARDS: { english: 'PREPAID CARDS', desc: 'บัตรเติมเงินที่เปิดให้บริการ', to: '/catalog/prepaid-cards', icon: '▤' },
}
const categories = computed(() => (markets.value ?? []).flatMap((market) => {
  const card = marketCards[market.code]
  return card ? [{ ...card, title: market.name }] : []
}))
function price(product: Product) {
  const value = product.fromCatalogProductVariantsProductId?.flatMap((variant) => variant.fromCatalogPricesVariantId ?? [])[0]
  if (!value) return null
  const minor = BigInt(value.retail_minor)
  const whole = minor / 100n
  const fraction = String(minor % 100n).padStart(2, '0')
  return value.currency_code + ' ' + new Intl.NumberFormat('th-TH').format(whole) + '.' + fraction
}
</script>

<template>
  <main class="home-page">
  <section class="home-hero">
    <div class="hero-copy"><span class="eyebrow">SOCIALONE MARKETPLACE</span><h1>โลกแห่งเกมและ<br ><span>ไลฟ์สไตล์ดิจิทัล</span></h1><p>เติมเกม ค้นหาสินค้า และบริการดิจิทัลในที่เดียว</p><div class="hero-actions"><NuxtLink class="button-primary" to="/catalog/game-topup">เริ่มเติมเกม</NuxtLink><NuxtLink class="button-secondary" to="/help">ศูนย์ช่วยเหลือ</NuxtLink></div></div>
  </section>
  <form class="home-search" role="search" @submit.prevent="submitHomeSearch"><span class="search-icon" aria-hidden="true"/><input v-model="homeSearch" aria-label="ค้นหาเกม บริการ หรือกิจกรรม" placeholder="ค้นหาเกม บริการ หรือกิจกรรม…"><button class="button-primary" type="submit" :disabled="!homeSearch.trim()">ค้นหา</button></form>

  <section class="section-block market-section" aria-labelledby="markets-title">
    <div class="section-heading"><div><span class="eyebrow">เลือกหมวดที่สนใจ</span><h2 id="markets-title">สำรวจตลาด SocialOne</h2></div><NuxtLink class="text-link" to="/catalog">ดูทั้งหมด <span aria-hidden="true">→</span></NuxtLink></div>
    <div v-if="marketStatus === 'pending'" class="state-panel" aria-live="polite">กำลังโหลดหมวดหมู่…</div>
    <div v-else-if="marketError" class="state-panel error-panel" role="alert"><div><strong>โหลดหมวดหมู่ไม่สำเร็จ</strong><p>ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง</p></div><button class="button-secondary" @click="refreshMarkets()">ลองอีกครั้ง</button></div>
    <div v-else-if="!categories.length" class="state-panel empty-state"><strong>ยังไม่มีตลาดที่เปิดให้บริการ</strong><p>หมวดหมู่จะแสดงเมื่อมีตลาดที่ผ่านการตั้งค่าและพร้อมเปิดใช้งาน</p></div>
    <div v-else class="market-grid">
      <NuxtLink v-for="category in categories" :key="category.to" :to="category.to" class="market-card">
        <div class="market-image" :class="{ 'market-image-art': category.image }"><img v-if="category.image" :src="category.image" alt="" ><span class="market-icon">{{ category.icon }}</span></div>
        <div class="market-card-copy"><span class="eyebrow">{{ category.english }}</span><h3>{{ category.title }}</h3><p>{{ category.desc }}</p><span class="card-arrow" aria-hidden="true">↗</span></div>
      </NuxtLink>
    </div>
  </section>

  <section v-if="activities?.data?.length" class="section-block" aria-labelledby="activity-title"><div class="section-heading"><div><span class="eyebrow">ข่าวสารและกิจกรรม</span><h2 id="activity-title">กิจกรรมเกมและอีเวนต์</h2></div><NuxtLink class="text-link" to="/activities">ดูทั้งหมด →</NuxtLink></div><div class="activity-rail"><NuxtLink v-for="item in activities.data" :key="item.id" class="activity-tile" :to="`/activities/${encodeURIComponent(item.slug ?? item.id)}`"><div class="activity-tile-copy"><strong>{{ item.body?.title ?? item.slug }}</strong><span>{{ item.body?.summary ?? (item.starts_at ? new Date(item.starts_at).toLocaleDateString('th-TH') : 'อ่านรายละเอียด') }}</span></div></NuxtLink></div></section>

  <section class="feature-band"><div class="feature-icon">✓</div><div><span class="eyebrow">SHOP WITH CONFIDENCE</span><h2>เลือกซื้อได้อย่างมั่นใจ</h2><p>รายละเอียด ราคา และสถานะจะแสดงตามข้อมูลที่ระบบยืนยันได้เท่านั้น</p></div><NuxtLink to="/help" class="text-link">วิธีใช้งาน <span aria-hidden="true">→</span></NuxtLink></section>

  <section class="section-block product-section" aria-labelledby="games-title">
    <div class="section-heading"><div><span class="eyebrow">คัดสรรจากแค็ตตาล็อกที่เปิดขาย</span><h2 id="games-title">เกมยอดนิยม</h2></div><NuxtLink class="text-link" to="/catalog/game-topup">ดูเกมทั้งหมด <span aria-hidden="true">→</span></NuxtLink></div>
    <div v-if="productStatus === 'pending'" class="product-grid"><div v-for="n in 5" :key="n" class="product-skeleton" /></div>
    <div v-else-if="productError" class="state-panel error-panel" role="alert"><div><strong>โหลดแค็ตตาล็อกไม่สำเร็จ</strong><p>ไม่มีการแสดงข้อมูลตัวอย่างแทนข้อมูลจริง</p></div><button class="button-secondary" @click="refreshProducts()">ลองอีกครั้ง</button></div>
    <div v-else-if="!games?.data.length" class="state-panel empty-state"><span class="empty-mark">✦</span><strong>ยังไม่มีเกมที่เปิดให้บริการ</strong><p>รายการเกมจะแสดงเมื่อสินค้าผ่านการตรวจสอบและเปิดเผยสู่หน้าร้าน</p></div>
    <div v-else class="product-grid"><NuxtLink v-for="product in games.data" :key="product.id" :to="`/product/${product.id}`" class="product-card"><div class="product-art product-art-icon" aria-hidden="true">✦</div><div class="product-copy"><h3>{{ product.name }}</h3><p>{{ product.description || 'รายละเอียดสินค้า' }}</p><div class="product-price"><span>ราคา</span><strong>{{ price(product) || 'ดูรายละเอียด' }}</strong></div></div></NuxtLink></div>
  </section>
  </main>
</template>
