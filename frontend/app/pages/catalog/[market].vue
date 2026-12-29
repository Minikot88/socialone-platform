<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import MarketActivityLink from "~/components/MarketActivityLink.vue"
import StoreIcon from '~/components/StoreIcon.vue'
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork'
import { ApiRequestError } from '@socialone/api-client'
const formatMinorUnits = useCurrencyPrecision()

type Product = ProductArtworkSource & { id: string; slug: string; name: string; description: string | null; product_type: string; fromCatalogProductVariantsProductId: Array<{ id: string; name: string; stock_available?: number | null; fromCatalogPricesVariantId: Array<{ currency_code: string; retail_minor: string }> }> }
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
type CatalogSort = 'name' | 'newest'
const route = useRoute()
const market = computed(() => String(route.params.market))
const config = {
  'game-topup': { title: 'เติมเกม', type: 'game', description: 'เลือกเกมและแพ็กเกจที่เปิดให้บริการ' },
  'social-services': { title: 'บริการโซเชียลมีเดีย', type: 'social_service', description: 'แค็ตตาล็อกบริการสำหรับแพลตฟอร์มโซเชียล' },
  'mobile-topup': { title: 'เติมเงินมือถือ', type: 'mobile', description: 'บริการเติมเงินมือถือที่เปิดให้บริการ' },
  'prepaid-cards': { title: 'บัตรเติมเงิน', type: 'prepaid', description: 'บัตรดิจิทัลที่เปิดให้บริการ' },
  memberships: { title: 'สมาชิกดิจิทัล', type: 'membership', description: 'เลือกแพ็กเกจสมาชิกที่เหมาะกับคุณ' },
} as const
const pageConfig = computed(() => {
  if (!Object.hasOwn(config, market.value)) {
    throw createError({ statusCode: 404, statusMessage: 'Catalog not found' })
  }
  return config[market.value as keyof typeof config]
})
const { $api } = useNuxtApp()
const gameCatalog = computed(() => pageConfig.value.type === 'game')
type GameCategory = { id: string; name: string; code?: string; slug?: string }
const platforms = [
  { key: 'mobile', label: 'มือถือ', aliases: ['mobile', 'มือถือ'] },
  { key: 'pc', label: 'PC', aliases: ['pc', 'คอมพิวเตอร์'] },
  { key: 'console', label: 'คอนโซล', aliases: ['console', 'คอนโซล'] },
] as const
const normalized = (value?: string) => (value ?? '').trim().toLocaleLowerCase()
const platformCategories = computed(() => platforms.map(platform => ({
  ...platform,
  category: (gameCategories.value ?? []).find(category =>
    [category.code, category.slug, category.name].some(value =>
      (platform.aliases as readonly string[]).includes(normalized(value)))),
})))
const otherCategories = computed(() => (gameCategories.value ?? []).filter(category =>
  !platformCategories.value.some(platform => platform.category?.id === category.id)))
const icons: Record<string, string> = {
  all: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  featured: 'M13 2 4 14h7l-1 8 10-13h-8z',
  mobile: 'M7 7h10c2 0 3 2 4 4l1 5c.5 3-2 4-4 2l-2-2H8l-2 2c-2 2-5 1-4-2l1-5c1-2 2-4 4-4z M7 10v5m-2.5-2.5h5 M16 11h.1 M19 14h.1',
  pc: 'M3 4h18v13H3z M8 21h8m-4-4v4',
  console: 'M7 7h10c2 0 3 2 4 4l1 5c.5 3-2 4-4 2l-2-2H8l-2 2c-2 2-5 1-4-2l1-5c1-2 2-4 4-4z M7 10v5m-2.5-2.5h5 M16 11h.1 M19 14h.1',
}
const hasUnavailablePlatforms = computed(() => platformCategories.value.some(platform => !platform.category))
const filterExpanded = ref(false)
const featured = ref(false)
const categoryId = ref('')
const {data:gameCategories,error:categoryError,refresh:refreshCategories}=await useAsyncData<GameCategory[]>(
  ()=>'catalog-game-categories:'+gameCatalog.value,()=>gameCatalog.value?$api.getJson<GameCategory[]>('v1/games/categories'):Promise.resolve([]),
)
const routeSearch = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 120) : '')
const draft = ref(routeSearch.value)
const selection = ref<{ q: string; page: number; sort: CatalogSort }>({ q: routeSearch.value, page: 1, sort: 'name' })
const sort = computed({
  get: () => selection.value.sort,
  set: (value: CatalogSort) => { selection.value = { ...selection.value, page: 1, sort: value } },
})
watch([market, routeSearch], () => {
  draft.value = routeSearch.value
  categoryId.value = ''
  featured.value = false
  selection.value = { q: routeSearch.value, page: 1, sort: 'name' }
})

const productsQuery = computed(() => {
  const { q, page, sort: order } = selection.value
  const query = new URLSearchParams({ productType: pageConfig.value.type, page: String(page), pageSize: '24', sort: order })
  if (q) query.set('q', q)
  if (gameCatalog.value && categoryId.value) query.set('category', categoryId.value)
  return query.toString()
})
const { data, status, error, refresh } = await useAsyncData(
  () => `catalog:${market.value}:${featured.value}:${productsQuery.value}`,
  async () => {
    if (!gameCatalog.value || !featured.value) return $api.getJson<Page<Product>>(`v1/catalog/products?${productsQuery.value}`)
    const query = new URLSearchParams(productsQuery.value)
    query.delete('productType')
    const result = await $api.getJson<Page<Omit<Product, 'product_type'>>>(`v1/games/featured?${query}`)
    return { ...result, data: result.data.map(product => ({ ...product, product_type: 'game' })) }
  },
)
const ready = ref(false)
const favoriteIds = ref<string[] | null>(null)
const favoriteLogin = ref(false)
const favoriteBusy = ref('')
const favoriteError = ref('')
async function loadFavorites() {
  try {
    const rows = await $api.getJson<Array<{product_id:string}>>('v1/commerce/favorites')
    favoriteIds.value = rows.map(row => row.product_id)
    favoriteLogin.value = false
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      favoriteLogin.value = true
      favoriteIds.value = []
    } else favoriteError.value = 'โหลดรายการโปรดไม่สำเร็จ'
  }
}
async function toggleFavorite(id: string) {
  if (favoriteBusy.value || !ready.value) return
  if (favoriteLogin.value) {
    await navigateTo({path:'/auth/login',query:{returnTo:route.fullPath}})
    return
  }
  favoriteBusy.value = id
  favoriteError.value = ''
  try {
    if (!favoriteIds.value) await loadFavorites()
    if (!favoriteIds.value) return
    if (favoriteLogin.value) {
      await navigateTo({path:'/auth/login',query:{returnTo:route.fullPath}})
    } else if (favoriteIds.value.includes(id)) {
      await $api.deleteJson('v1/commerce/favorites/' + encodeURIComponent(id))
      favoriteIds.value = favoriteIds.value.filter(item => item !== id)
    } else {
      await $api.postJson('v1/commerce/favorites', {productId:id})
      favoriteIds.value = [...favoriteIds.value,id]
    }
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      favoriteLogin.value = true
      await navigateTo({path:'/auth/login',query:{returnTo:route.fullPath}})
    } else favoriteError.value = 'แก้ไขรายการโปรดไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally { favoriteBusy.value = '' }
}
onMounted(() => { ready.value = true; if (gameCatalog.value) void loadFavorites() })
watch(gameCatalog, value => { if (ready.value && value && !favoriteIds.value) void loadFavorites() })

function applySearch() {
  selection.value = { ...selection.value, q: draft.value.trim().slice(0, 120), page: 1 }
}
function selectCategory(id: string) {
  categoryId.value = id
  featured.value = false
  selection.value = { ...selection.value, page: 1 }
}
function selectFeatured() {
  categoryId.value = ''
  featured.value = true
  selection.value = { ...selection.value, page: 1 }
}
function selectPlatform(key: string) {
  const category = platformCategories.value.find(platform => platform.key === key)?.category
  if (category) selectCategory(category.id)
}
function clearFilters() {
  featured.value = false
  categoryId.value = ''
  draft.value = ''
  selection.value = { q: '', page: 1, sort: 'name' }
}
function movePage(increment: number) {
  selection.value = { ...selection.value, page: selection.value.page + increment }
}
function productPrice(product: Product) {
  const variants = product.fromCatalogProductVariantsProductId ?? []
  // A starting price is meaningful only when every displayed variant has a price.
  if (!variants.length || variants.some(variant => variant.fromCatalogPricesVariantId?.length !== 1)) return null
  const prices = variants.flatMap(variant => variant.fromCatalogPricesVariantId)
  const first = prices[0]
  if (!first || !/^[A-Z]{3}$/u.test(first.currency_code)
      || prices.some(price => price.currency_code !== first.currency_code || !/^\d{1,30}$/u.test(price.retail_minor))) return null
  const minimum = prices.reduce((lowest, price) =>
    BigInt(price.retail_minor) < BigInt(lowest.retail_minor) ? price : lowest, first)
  return formatMinorUnits(minimum.retail_minor, minimum.currency_code)
}
function stockLabel(product: Product): string | undefined {
  const variants = product.fromCatalogProductVariantsProductId
  if (!variants?.length) return 'ยังไม่ทราบสถานะสินค้า'
  const known = variants.every(variant => Number.isSafeInteger(variant.stock_available) && (variant.stock_available ?? -1) >= 0)
  const available = variants.some(variant => Number.isSafeInteger(variant.stock_available) && (variant.stock_available ?? 0) > 0)
  if (!known) return available ? 'มีบางแพ็กเกจพร้อมให้บริการ' : 'ยังไม่ทราบสถานะสินค้า'
  if (variants.length === 1) {
    const stock = Math.max(0, variants[0]?.stock_available ?? 0)
    return stock > 0 ? `คงเหลือ ${stock.toLocaleString('th-TH')}` : 'สินค้าหมด'
  }
  return available ? 'มีแพ็กเกจพร้อมให้บริการ' : 'สินค้าหมด'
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
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / {{ pageConfig.title }} / {{ gameCatalog ? "แค็ตตาล็อกเกมทั้งหมด" : pageConfig.title }}</p>
    <MarketActivityLink v-if="gameCatalog" code="GAME_TOPUP" />
    <section class="page-banner" :class="{ 'game-banner': gameCatalog }"><span class="banner-icon-box"><svg class="banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10c2 0 3 2 4 4l1 5c.5 3-2 4-4 2l-2-2H8l-2 2c-2 2-5 1-4-2l1-5c1-2 2-4 4-4Z"/><path d="M7 10v5m-2.5-2.5h5M16 11h.1M19 14h.1"/></svg></span><div><h1 class="page-title">{{ pageConfig.title }}</h1><p class="page-intro">{{ gameCatalog ? 'เลือกเกมที่ต้องการเติม และแพ็กเกจที่เปิดให้บริการ' : pageConfig.description }}</p></div>
      <svg v-if="gameCatalog" class="game-banner-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 13h20c4 0 6 3 8 9l2 9c1 5-3 8-7 4l-4-4H14l-4 4c-4 4-8 1-7-4l2-9c1-6 3-9 5-9Z"/>
        <path d="M12 19v9m-4.5-4.5h9M28 23h.1m5 5h.1m8-23 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
      </svg>
    </section>
    <nav v-if="gameCatalog" class="game-navigation" aria-label="หมวดเกม">
      <button type="button" :aria-pressed="!categoryId && !featured" @click="selectCategory('')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="icons.all"/></svg> ทั้งหมด <span v-if="data && !categoryId && !featured">({{ data.total }})</span>
      </button>
      <button type="button" :aria-pressed="featured" @click="selectFeatured"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="icons.featured"/></svg> เกมแนะนำ</button>
      <button v-for="platform in platformCategories" :key="platform.key" type="button"
        :aria-pressed="!!platform.category && categoryId === platform.category.id"
        :disabled="!platform.category" :title="!platform.category ? 'ยังไม่มีหมวดหมู่นี้ในแค็ตตาล็อก' : undefined"
        @click="selectPlatform(platform.key)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="icons[platform.key]"/></svg> {{ platform.label }}
      </button>
      <NuxtLink to="/favorites"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.5c0 4.5-8.8 11-8.8 11s-8.8-6.5-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg> รายการโปรด</NuxtLink>
    </nav>
    <section class="catalog-layout" :class="{ 'game-catalog-layout': gameCatalog }">
      <aside class="filter-card" :class="{ 'filter-expanded': filterExpanded }">
        <h2><svg v-if="gameCatalog" class="filter-heading-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M6 12h12m-9 6h6"/></svg>ตัวกรอง</h2>
        <button class="filter-toggle" type="button" :aria-expanded="filterExpanded" aria-controls="catalog-filter-content" :disabled="!ready" @click="filterExpanded = !filterExpanded">
          <span class="filter-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M6 12h12m-9 6h6"/></svg>ตัวกรอง</span> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div id="catalog-filter-content" class="filter-content">
        <template v-if="gameCatalog">
          <fieldset>
            <legend>ประเภทแพลตฟอร์ม</legend>
            <label v-for="platform in platformCategories" :key="platform.key" :class="{ unavailable: !platform.category }">
              <input type="checkbox" :checked="!!platform.category && categoryId === platform.category.id"
                :disabled="!platform.category" @change="categoryId === platform.category?.id ? selectCategory('') : selectPlatform(platform.key)">
              {{ platform.label }}
            </label>
            <p v-if="hasUnavailablePlatforms">ตัวเลือกจะพร้อมใช้เมื่อมีหมวดหมู่ในแค็ตตาล็อก</p>
          </fieldset>
          <fieldset>
            <legend>ผู้ให้บริการ</legend>
            <p>ยังไม่มีข้อมูลสำหรับตัวกรองผู้ให้บริการ</p>
          </fieldset>
          <fieldset v-if="otherCategories.length">
            <legend>หมวดหมู่เกม</legend>
            <label v-for="item in otherCategories" :key="item.id">
              <input type="checkbox" :checked="categoryId === item.id"
                @change="selectCategory(categoryId === item.id ? '' : item.id)"> {{ item.name }}
            </label>
          </fieldset>
        </template>
        <p v-else>กำลังแสดงสินค้าที่เปิดเผยและพร้อมให้เลือกชม</p>
        <p v-if="gameCatalog && categoryError" role="alert">โหลดหมวดหมู่ไม่สำเร็จ <button type="button" @click="refreshCategories()">ลองอีกครั้ง</button></p><button class="button-secondary filter-clear" type="button" :disabled="!ready" @click="clearFilters">ล้างตัวกรอง</button></div></aside>
      <div class="catalog-results">
        <form class="catalog-toolbar" role="search" @submit.prevent="applySearch">
          <div v-if="gameCatalog" class="game-search-field">
            <svg class="game-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
            <input v-model="draft" aria-label="ค้นหาเกม" placeholder="ค้นหาเกม..." maxlength="120" :disabled="!ready">
            <button class="game-search-submit" type="submit" :disabled="!ready" aria-label="ค้นหาเกม">ค้นหา</button>
          </div>
          <template v-else>
            <input v-model="draft" aria-label="ค้นหาในแค็ตตาล็อก" placeholder="ค้นหาในแค็ตตาล็อก" maxlength="120" :disabled="!ready">
            <button class="button-primary" type="submit" :disabled="!ready">ค้นหา</button>
          </template>
          <select v-if="gameCatalog" v-model="sort" aria-label="เรียงรายการในแค็ตตาล็อก" :disabled="!ready">
            <option value="name">เรียงตาม: ชื่อ</option>
            <option value="newest">เรียงตาม: ใหม่ล่าสุด</option>
          </select>
        </form>
        <p v-if="favoriteError && gameCatalog" class="favorite-error" role="alert">{{ favoriteError }}
          <button type="button" class="button-secondary" @click="favoriteError=''; loadFavorites()">ลองอีกครั้ง</button>
        </p>
        <div v-if="gameCatalog" class="catalog-summary">
          <h2>{{ selection.q ? 'ผลการค้นหาเกม' : featured ? 'เกมแนะนำ' : categoryId ? 'เกมในหมวดหมู่' : 'เกมทั้งหมด' }}</h2>
          <span v-if="data && status !== 'pending' && !error" role="status">{{ data.total }} รายการ</span>
        </div>
        <div v-if="status === 'pending'" class="product-grid"><div v-for="n in 8" :key="n" class="product-skeleton" /></div>
        <div v-else-if="error" class="state-panel error-panel" role="alert"><div><strong>ไม่สามารถโหลดแค็ตตาล็อกได้</strong><p>กรุณาลองใหม่อีกครั้ง</p></div><button class="button-secondary" type="button" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button></div>
        <template v-else-if="!data?.data.length">
          <div class="state-panel empty-state" role="status"><span class="empty-mark" aria-hidden="true">✦</span><strong>{{ selection.q ? 'ไม่พบสินค้าตามคำค้นหา' : 'ยังไม่มีสินค้าเปิดให้บริการในหมวดนี้' }}</strong><p>จะแสดงเฉพาะสินค้าที่ผ่านการตรวจสอบ มีราคาขาย และเปิดเผยได้</p></div>
        </template>
        <template v-else>
          <div class="catalog-summary">
            <span v-if="!gameCatalog" role="status">{{ data.total }} รายการ</span>
          </div>
          <div class="product-grid">
            <article v-for="product in data.data" :key="product.id" class="product-card catalog-card">
              <NuxtLink :to="detailRoute(product)" class="catalog-card-link">
              <div class="product-art" :class="[gameCatalog ? 'game-art' : 'product-art-icon', { 'has-artwork': productArtwork(product) }]">
                <img v-if="productArtwork(product)" :src="productArtwork(product)" alt="" loading="lazy">
                <span v-else-if="gameCatalog" class="artwork-unavailable"><StoreIcon name="game" aria-hidden="true" />ไม่มีภาพเกม</span>
                <span v-else aria-hidden="true">✦</span>
              </div>
              <div class="product-copy">
                <h2>{{ product.name }}</h2>
                <p v-if="product.description" class="product-description">{{ product.description }}</p>
                <p v-if="stockLabel(product)" class="muted">{{ stockLabel(product) }}</p>
                <div class="product-price"><span>{{ gameCatalog && productPrice(product) ? 'เริ่มต้น' : 'ราคา' }}</span><strong>{{ productPrice(product) ?? (gameCatalog ? 'ดูราคาแพ็กเกจ' : 'ดูรายละเอียด') }}</strong></div>
              </div>
              </NuxtLink>
              <button v-if="gameCatalog" class="catalog-heart" type="button"
                :aria-label="(favoriteIds?.includes(product.id) ? 'นำออกจากรายการโปรด ' : 'เพิ่มรายการโปรด ') + product.name"
                :aria-pressed="favoriteIds?.includes(product.id) ?? false" :disabled="!ready || !!favoriteBusy"
                @click="toggleFavorite(product.id)">
                <svg viewBox="0 0 24 24" :fill="favoriteIds?.includes(product.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.5c0 4.5-8.8 11-8.8 11s-8.8-6.5-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg>
              </button>
            </article>
          </div>
          <nav class="pagination" aria-label="แบ่งหน้า">
            <button type="button" :disabled="!ready || selection.page <= 1" @click="movePage(-1)">ก่อนหน้า</button>
            <span>หน้า {{ selection.page }}</span>
            <button type="button" :disabled="!ready || selection.page * data.pageSize >= data.total" @click="movePage(1)">ถัดไป</button>
          </nav>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-banner { display:flex; align-items:center; gap:12px; min-height:82px; padding:14px 18px; margin:12px 0 10px; border:1px solid var(--border); border-radius:12px; background:linear-gradient(105deg,var(--surface),var(--surface-soft) 62%,#c3d7ed); }
.page-banner > span { font-size:30px; color:var(--primary); }
.page-title { margin:0 0 4px; }
.catalog-layout { display:grid; grid-template-columns:215px minmax(0,1fr); gap:18px; }
.filter-card { align-self:start; padding:18px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.filter-card h2 { margin:0 0 9px; font-size:16px; }
.filter-card p { color:var(--muted); font-size:12px; line-height:1.55; }
.filter-clear { min-height:38px; font-size:12px; cursor:pointer; }
.catalog-toolbar { margin:0 0 14px; }
.catalog-toolbar input { min-width:0; }
.catalog-toolbar select { min-width:0; min-height:42px; padding:0 10px; border:1px solid var(--border); border-radius:8px; color:var(--text); background:var(--surface); }
.catalog-toolbar .button-primary { cursor:pointer; background:var(--primary); color:#fff; }
.catalog-summary { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 10px; color:var(--muted); font-size:12px; margin:8px 0; }
.catalog-summary h2 { margin:0; color:var(--text); font-size:18px; font-weight:700; }
.product-copy h2, .product-price { overflow-wrap:anywhere; }
.product-copy { display:flex; flex-direction:column; min-height:76px; }
.product-copy h2 { margin:0 0 8px; font-size:15px; font-weight:650; }
.product-price { flex-wrap:wrap; margin-top:auto; }
.game-art { height:auto; aspect-ratio:16 / 10; padding:10px; color:#fff; font-size:clamp(14px, 1.65vw, 24px); font-weight:700; text-align:center; }
.game-art span { display:-webkit-box; overflow:hidden; overflow-wrap:anywhere; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
.pagination { display:flex; justify-content:center; align-items:center; gap:14px; padding:22px; font-size:13px; }
.pagination button { min-height:36px; border:1px solid var(--border); border-radius:7px; padding:0 13px; color:var(--text); background:var(--surface); cursor:pointer; }
.pagination button:disabled { opacity:.5; cursor:not-allowed; }
@media(max-width:720px){.catalog-layout{grid-template-columns:minmax(0,1fr);gap:12px}.filter-card{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px}.filter-card h2{margin:0}.filter-card p{display:none}.page-banner{padding:17px}.page-title{font-size:23px}.catalog-toolbar{gap:8px}.catalog-toolbar .button-primary{padding:0 12px}}
@media(max-width:480px){.catalog-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto}.catalog-toolbar select{grid-column:1 / -1}}

.banner-icon { width: 22px; height: 22px; flex: none; }

.banner-icon-box { display:grid; place-items:center; width:36px; height:36px; flex:none; border:1px solid var(--border); border-radius:10px; color:var(--primary-text); background:var(--surface); }
.game-art { background:var(--primary) url('/v49/signature-background.webp') center / cover no-repeat; aspect-ratio: 16 / 10; }
.game-art span { font-family:"SocialOne Hand", cursive; font-weight:700; text-shadow:0 1px 2px rgb(0 0 0 / 25%); }
.catalog-layout { gap:12px; grid-template-columns:230px minmax(0,1fr); }
.filter-card { padding:12px; }
.catalog-toolbar { gap:6px; padding:4px; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.catalog-summary h2::before { content:"◆"; color:var(--primary); font-size:10px; margin-right:8px; vertical-align:middle; }
.product-copy { min-height:90px; }
@media(max-width:720px) { .catalog-layout { grid-template-columns:minmax(0,1fr); } .page-banner { min-height:68px; padding:12px; } }

.game-navigation { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:8px 0 12px; }
.game-navigation button, .game-navigation a { display:flex; align-items:center; justify-content:center; gap:7px; min-height:37px; border:1px solid var(--border); border-radius:7px; color:var(--text); background:var(--surface); font-weight:700; text-decoration:none; }
.game-navigation button { background:var(--primary); color:white; }
.game-navigation svg, .catalog-heart svg { width:19px; height:19px; }
.catalog-card { position:relative; }
.catalog-card-link { display:block; height:100%; color:var(--text); text-decoration:none; }
.catalog-card .product-copy { padding-bottom:13px; }
.catalog-card:has(.catalog-heart) .product-copy { padding-right:36px; }
.catalog-heart { position:absolute; bottom:8px; right:7px; display:grid; place-items:center; width:29px; height:29px; border:0; border-radius:6px; background:var(--surface); color:var(--primary-text); cursor:pointer; }
.catalog-heart[aria-pressed=true] { color:var(--primary); }
.favorite-error { color:var(--text); padding:8px; border:1px solid var(--border); border-radius:8px; background:var(--surface); }
@media(max-width:480px) { .catalog-heart { width:34px; height:34px; } }

.game-navigation { grid-template-columns:repeat(auto-fit,minmax(min(110px,100%),1fr)); }
.game-navigation button[aria-pressed=false] { background:var(--surface); color:var(--text); }
.filter-card fieldset {border:0;border-top:1px solid var(--border);margin:10px 0;padding:8px 0;min-width:0}
.filter-card legend {font-weight:700;font-size:14px;padding:3px 0}
.filter-card label {display:flex;align-items:center;gap:8px;min-height:32px;color:var(--muted);font-size:14px}
.filter-clear {width:100%;margin-top:6px}
.catalog-toolbar .button-primary {background:var(--primary);border-color:var(--primary);color:white}
@media(min-width:1200px) { .catalog-results .product-grid {grid-template-columns:repeat(5,minmax(0,1fr));} }
@media(max-width:720px) { .filter-card {display:block;} .game-navigation {grid-template-columns:repeat(2,minmax(0,1fr));} }

.game-navigation { grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px; margin:10px 0; }
.game-navigation button, .game-navigation a { min-height:36px; font-size:14px; border-radius:6px; }
.game-navigation button:disabled { opacity:1; color:var(--muted); cursor:not-allowed; }
.game-navigation button span[aria-hidden] { font-size:19px; line-height:1; }
.game-catalog-layout .filter-card { padding:12px; }
.game-catalog-layout .filter-card h2 { padding-bottom:8px; margin-bottom:4px; border-bottom:1px solid var(--border); }
.game-catalog-layout .filter-card fieldset { margin:8px 0; padding:6px 0; }
.game-catalog-layout .filter-card label { min-height:30px; cursor:pointer; }
.game-catalog-layout .filter-card label.unavailable { color:var(--muted); cursor:not-allowed; }
.game-catalog-layout .filter-card input { width:16px; height:16px; margin:0; accent-color:var(--primary); }
.game-catalog-layout .filter-card p { display:block; margin:3px 0; }
.game-catalog-layout .catalog-summary { margin:16px 0 10px; }
.game-catalog-layout .catalog-summary h2 { font-size:21px; }
.game-catalog-layout .catalog-toolbar input { flex:1; }
.game-catalog-layout .empty-state { min-height:120px; }
@media(max-width:900px) { .game-navigation { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(max-width:720px) { .game-navigation { grid-template-columns:repeat(2,minmax(0,1fr)); } }

.game-activity-link { display:flex; justify-content:flex-end; margin:8px 0; }
.game-activity-link a { padding:7px 12px; border:1px solid var(--border); border-radius:6px; background:var(--surface); color:var(--text); font-size:14px; font-weight:700; text-decoration:none; }
.game-banner { position:relative; overflow:hidden; min-height:82px; padding:12px 18px; margin:8px 0 10px; background:repeating-linear-gradient(130deg,transparent 0 85px,rgba(255,255,255,.12) 85px 107px,transparent 107px 175px),linear-gradient(105deg,var(--surface-soft),#c3d7ed); }
.game-banner .page-title { font-size:24px; font-weight:700; }
.game-banner .page-intro { font-size:14px; }
.game-catalog-layout .catalog-toolbar { position:relative; }
.game-catalog-layout .game-search-icon { position:absolute; left:14px; top:50%; transform:translateY(-50%); width:18px; height:18px; color:var(--primary-text); pointer-events:none; }
.game-catalog-layout .catalog-toolbar input { padding-left:37px; }
.game-catalog-layout .filter-card h2 { font-size:15px; font-weight:700; }
.game-navigation svg { width:19px; height:19px; flex:none; }
.game-navigation button:disabled { color:var(--text); }
.empty-game-grid { margin-top:12px; }
.empty-game-card .game-art { opacity:.75; }
.empty-card-copy { display:grid; align-content:space-between; gap:16px; min-height:78px; padding:12px; }
.empty-card-copy span { display:block; height:9px; width:58%; border-radius:4px; background:var(--surface-soft); }
.empty-card-copy span:last-child { width:35%; }
</style>

<style scoped>
.product-art.has-artwork { padding:0; overflow:hidden; }
.product-art.has-artwork img { display:block; width:100%; height:100%; object-fit:cover; }
</style>

<style scoped>
.filter-toggle { display:none; }
.filter-toggle svg { width:19px; height:19px; transition:transform .15s; }
.filter-expanded .filter-toggle svg { transform:rotate(180deg); }
@media(max-width:720px) {
  .game-navigation { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .game-navigation button, .game-navigation a { min-width:0; gap:4px; padding:4px; font-size:13px; }
  .game-activity-link { justify-content:flex-start; }
  .game-banner { min-height:64px; padding:10px 12px; }
  .game-banner .page-title { font-size:20px; }
  .game-catalog-layout .catalog-toolbar { display:grid; grid-template-columns:22px minmax(0,1fr) auto; align-items:center; }
  .game-catalog-layout .catalog-toolbar .game-search-icon { position:static; transform:none; grid-column:1; grid-row:1; margin-left:5px; }
  .game-catalog-layout .catalog-toolbar input { grid-column:2; grid-row:1; min-width:0; padding-left:4px; }
  .game-catalog-layout .catalog-toolbar .button-primary { grid-column:3; grid-row:1; }
  .game-catalog-layout .catalog-toolbar select { grid-column:1 / -1; }
  .game-catalog-layout .filter-card > h2 { display:none; }
  .game-catalog-layout .filter-toggle { display:flex; align-items:center; justify-content:space-between; width:100%; min-height:38px; border:0; background:transparent; color:var(--text); font-weight:700; text-align:start; }
  .game-catalog-layout .filter-content { display:none; }
  .game-catalog-layout .filter-expanded .filter-content { display:block; }
  .game-catalog-layout .filter-card { padding:8px 12px; }
}
@media(max-width:360px) {
  .game-navigation button, .game-navigation a { font-size:12px; }
  .game-navigation svg { width:16px; height:16px; flex:none; }
}
.filter-label { display:inline-flex; align-items:center; gap:8px; }
.filter-label svg { width:19px; height:19px; color:var(--primary-text); }
.game-search-submit { border:0; border-radius:6px; background:var(--primary); color:white; padding:6px 12px; cursor:pointer; }
.game-catalog-layout .empty-state { min-height:150px; }
@media(max-width:720px) {
  .game-catalog-layout .catalog-toolbar { grid-template-columns:22px minmax(0,1fr) auto; }
  .game-catalog-layout .game-search-submit { grid-column:3; grid-row:1; }
  .game-catalog-layout .catalog-toolbar select { grid-column:1 / -1; }
}
</style>
<style scoped>
.game-banner-art { position:absolute; right:28px; top:50%; transform:translateY(-50%); width:48px; height:48px; color:var(--primary-text); opacity:.38; pointer-events:none; }
.filter-heading-icon { width:19px; height:19px; color:var(--primary-text); }
.game-catalog-layout .filter-card h2 { display:flex; align-items:center; gap:8px; }
.game-search-field { position:relative; flex:1; min-width:0; }
.game-catalog-layout .game-search-field .game-search-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); margin:0; }
.game-catalog-layout .game-search-field input { width:100%; padding:0 10px 0 37px; }
.game-catalog-layout .game-search-field:focus-within input,
.game-catalog-layout .game-search-field input:not(:placeholder-shown) { padding-right:62px; }
.game-search-submit { position:absolute; right:4px; top:50%; transform:translateY(-50%); opacity:0; pointer-events:none; }
.game-search-field:focus-within .game-search-submit,
.game-search-field input:not(:placeholder-shown) + .game-search-submit { opacity:1; pointer-events:auto; }
.game-art:not(.has-artwork) { background:var(--surface-soft); color:var(--muted); }
.game-art .artwork-unavailable { display:flex; align-items:center; justify-content:center; gap:6px; font-family:inherit; font-size:13px; font-weight:500; text-shadow:none; }
.artwork-unavailable .store-icon { width:20px; height:20px; }
.product-description { display:-webkit-box; overflow:hidden; -webkit-box-orient:vertical; -webkit-line-clamp:2; margin:0 0 6px; color:var(--muted); font-size:13px; }
@media(max-width:720px) {
  .game-catalog-layout .filter-card > h2 { display:none; }
  .game-banner-art { right:16px; width:32px; height:32px; }
  .game-catalog-layout .catalog-toolbar { display:grid; grid-template-columns:minmax(0,1fr); }
  .game-catalog-layout .catalog-toolbar select { grid-column:1; width:100%; }
}
</style>
