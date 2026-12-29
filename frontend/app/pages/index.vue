<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork'
import StoreIcon from "../components/StoreIcon.vue"
const formatMinorUnits = useCurrencyPrecision()
type Product = ProductArtworkSource & { id: string; slug: string; name: string; description: string | null; product_type: string; fromCatalogProductVariantsProductId?: Array<{ id: string; name: string; fromCatalogPricesVariantId?: Array<{ currency_code: string; retail_minor: string }> }> }
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
type Activity = { fromContentActivityAssetsActivityId?: Array<{ usage: string; relatedAssetId: { id: string; mime_type: string; artwork_url: string | null } }>; id: string; slug?: string; body?: { title?: string; summary?: string | null }; starts_at?: string | null }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const displayLocale = computed(() => english.value ? 'en-GB' : 'th-TH')
const copy = computed(() => english.value ? {
  hero: 'The world of gaming and', heroAccent: 'digital lifestyles',
  heroDescription: 'Top up games and discover products and digital services in one place.',
  play: 'Start a game top-up', help: 'Help Center',
  search: 'Search', searchLabel: 'Search games, services or activities', searchLandmark: 'Storefront search',
  chooseCategory: 'Choose a category', markets: 'Explore SocialOne marketplaces', all: 'View all',
  marketsLoading: 'Loading categories…', marketsFailed: 'Could not load marketplaces',
  connection: 'Check your connection and try again.', retry: 'Try again',
  marketsEmpty: 'No marketplaces are open yet', marketsEmptyDetail: 'Categories appear when marketplaces are ready to open.',
  activityLabel: 'News and activities', activities: 'Game activities and events', readMore: 'Read more',
  confidence: 'Choose with confidence', confidenceDetail: 'Details, prices and availability appear when the system can verify them.',
  guide: 'How to use SocialOne',
  selectedGames: 'From the published catalog', games: 'Featured games', allGames: 'View all games',
  scrollGames: 'Browse games', previousGame: 'Previous games', nextGame: 'Next games', gameRail: 'Featured game list',
  gamesLoading: 'Loading the game catalog…', productError: 'Could not load the catalog',
  productErrorDetail: 'Catalog records appear when the connection recovers.',
  gamesEmpty: 'No games are available yet', gamesEmptyDetail: 'Games appear after approval and publication.',
  details: 'Product details', price: 'Price', viewDetails: 'View details',
} : {
  hero: 'โลกแห่งเกมและ', heroAccent: 'ไลฟ์สไตล์ดิจิทัล',
  heroDescription: 'เติมเกม ค้นหาสินค้า และบริการดิจิทัลในที่เดียว',
  play: 'เริ่มเติมเกม', help: 'ศูนย์ช่วยเหลือ',
  search: 'ค้นหา', searchLabel: 'ค้นหาเกม บริการ หรือกิจกรรม', searchLandmark: 'ค้นหาหน้าร้าน',
  chooseCategory: 'เลือกหมวดที่สนใจ', markets: 'สำรวจตลาด SocialOne', all: 'ดูทั้งหมด',
  marketsLoading: 'กำลังโหลดหมวดหมู่…', marketsFailed: 'โหลดหมวดหมู่ไม่สำเร็จ',
  connection: 'ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง', retry: 'ลองอีกครั้ง',
  marketsEmpty: 'ยังไม่มีตลาดที่เปิดให้บริการ', marketsEmptyDetail: 'หมวดหมู่จะแสดงเมื่อมีตลาดที่ผ่านการตั้งค่าและพร้อมเปิดใช้งาน',
  activityLabel: 'ข่าวสารและกิจกรรม', activities: 'กิจกรรมเกมและอีเวนต์', readMore: 'อ่านรายละเอียด',
  confidence: 'เลือกซื้อได้อย่างมั่นใจ', confidenceDetail: 'รายละเอียด ราคา และสถานะจะแสดงตามข้อมูลที่ระบบยืนยันได้เท่านั้น',
  guide: 'วิธีใช้งาน',
  selectedGames: 'คัดสรรจากแค็ตตาล็อกที่เปิดขาย', games: 'เกมแนะนำ', allGames: 'ดูเกมทั้งหมด',
  scrollGames: 'เลื่อนรายการเกม', previousGame: 'เกมก่อนหน้า', nextGame: 'เกมถัดไป', gameRail: 'รายการเกมแนะนำ',
  gamesLoading: 'กำลังโหลดแค็ตตาล็อกเกม…', productError: 'โหลดแค็ตตาล็อกไม่สำเร็จ',
  productErrorDetail: 'ไม่มีการแสดงข้อมูลตัวอย่างแทนข้อมูลจริง',
  gamesEmpty: 'ยังไม่มีเกมที่เปิดให้บริการ', gamesEmptyDetail: 'รายการเกมจะแสดงเมื่อสินค้าผ่านการตรวจสอบและเปิดเผยสู่หน้าร้าน',
  details: 'รายละเอียดสินค้า', price: 'ราคา', viewDetails: 'ดูรายละเอียด',
})

// Platform marks are the storefront navigation symbols from the V49 reference.
const platformPaths: Record<string, string[]> = {"TikTok":["M15.2 4.4c.1 4.8-.7 10.1-.6 14.1.1 5-6.4 6.5-8.6 2.9-2.1-3.3 1.4-6.8 4.6-5.6","M15 4.6c1.4 3.9 3.4 5.8 7.7 6.2M18 9.1c1 1.4 2.7 2.4 4.9 2.7"],"YouTube":["M4.5 7.5C7 5.6 21 5.8 23.3 7.6c2.6 2.4 2.1 11.5.3 13.3-3 2.1-16.5 1.7-19.2-.1-2.1-2.5-2-10.6.1-13.3Z","m11.5 10 7 4.3-7.1 4.1z"],"Facebook":["M12 24.4V15H8.1l.1-3.6H12V8.6c0-4.5 2.1-6.3 6.2-6.1l2.7.2-.1 3.5-2.5.1c-1.7.2-2.3.8-2.4 2.5l.1 2.6h4.4l-.5 3.6H16v9.5","M8.4 11.4h3.4m4.7 3.6h3.3"],"Instagram":["M4.5 8.6c.2-3.6 2.1-4.8 5.7-4.8h8.5c4.4.2 5.7 2.4 5.5 6.6l-.2 8.3c-.3 4-2.2 5.5-6.1 5.5l-8.9-.3c-3.9-.1-5.3-2.3-5.1-6.3Z","M14 9.1c3.1-.1 5.4 2 5.3 5.1-.1 3.3-2.3 5-5.2 4.9-2.9 0-5.1-2-5-4.8.1-3 2.2-5 4.9-5.2Z","m20.5 7.4.1 1.2"],"LINE":["M24.1 12.2c.4 4.7-4.5 9.4-10.4 9.6l-5.6 3.3.8-4.3c-4.5-1.3-6.7-4.7-6.4-8.8.3-5.4 5.7-9.5 11.2-9.1 6.3.2 10.4 3.8 10.4 9.3Z","m8 12 2 .1m3.1-.2 2.1.1m3.2.1 1.6-.1"],"X":["m4.8 4.2 5.7.2 12.9 19.2-5.2-.4Z","M23 4.3 5.1 23.7"],"Twitch":["m4 4.6 20-.3-.3 13-6 5.7h-5l-4.3 3 .2-5H4Z","m12.8 9.1.1 6.1m6.2-6.4-.1 6.1"],"Discord":["M6.5 7.5c2.3-1.4 4.1-2.1 6-2.1l.9 2 1.3.1 1.3-2.2c2.4.3 4 .8 5.5 2.1 3.1 4.6 4.6 9 3.9 13-2 1.6-4 2.7-6.1 2.8l-1.9-3m-6.5.1-1.8 3.1c-2.4-.4-4.9-1.8-6.1-3.3C2.5 15.6 3.8 11 6.5 7.5Z","M9.3 13.7h.1m9.1.2h.1","M7.9 17.8q6.3 4 12.4.1"]}
type HomeListing = { id: string; title: string; details: { game: { name: string } | null; asking_price_minor: string | null; currency_code: string | null } | null }
type HomeGear = { id: string; name: string; prices?: Array<{ currency_code: string; retail_minor: string }> }
type Market = { id: string; code: string; name: string }
type Platform = { id: string; name: string }
// Each rail has its own loading, error and retry state. Start all reads before waiting for SSR.
const [
  { data: listings, status: listingStatus, error: listingError, refresh: refreshListings },
  { data: gear, status: gearStatus, error: gearError, refresh: refreshGear },
  { data: games, status: productStatus, error: productError, refresh: refreshProducts },
  { data: activities, status: activityStatus, error: activityError, refresh: refreshActivities },
  { data: markets, status: marketStatus, error: marketError, refresh: refreshMarkets },
  { data: socialPlatforms, status: platformStatus, error: platformError, refresh: refreshPlatforms },
] = await Promise.all([
  useAsyncData('home-listings', () => $api.getJson<{ data: HomeListing[] }>('v1/marketplace/listings/homepage')),
  useAsyncData('home-gear', () => $api.getJson<{ data: HomeGear[] }>('v1/marketplace/gear?page=1&pageSize=10&sort=name')),
  useAsyncData('store-featured-games', () => $api.getJson<Page<Product>>('v1/games/featured?page=1&pageSize=10&sort=newest')),
  useAsyncData('home-activities', () => $api.getJson<{ data: Activity[] }>('v1/content/activities/homepage/slider?page=1&pageSize=6')),
  useAsyncData<Market[]>('home-public-markets', () => $api.getJson<Market[]>('v1/catalog/markets')),
  useAsyncData<Platform[]>('home-public-social-platforms', () => $api.getJson<Platform[]>('v1/social/platforms')),
])
const railState = ref<Record<string, { previous: boolean; next: boolean }>>({})
function revealHomeCard(event: FocusEvent) {
  const rail = event.currentTarget
  const target = event.target
  if (!(rail instanceof HTMLElement) || !(target instanceof HTMLElement) || rail.scrollWidth <= rail.clientWidth) return
  const card = target.closest('a')
  if (!card || !rail.contains(card)) return
  const bounds = rail.getBoundingClientRect()
  const item = card.getBoundingClientRect()
  if (item.left < bounds.left) rail.scrollLeft += item.left - bounds.left
  else if (item.right > bounds.right) rail.scrollLeft += item.right - bounds.right
}
function updateRail(id: string) {
  if (!import.meta.client) return
  const rail = document.getElementById(id)
  if (rail) railState.value[id] = { previous: rail.scrollLeft > 1, next: rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1 }
}
function moveRail(id: string, direction: number) {
  document.getElementById(id)?.scrollBy({ left: direction * (document.getElementById(id)?.clientWidth ?? 0) })
}
const refreshHomeRails = () => { updateRail('home-listings-rail'); updateRail('home-gear-rail') }
onMounted(() => { refreshHomeRails(); window.addEventListener('resize', refreshHomeRails) })
onBeforeUnmount(() => window.removeEventListener('resize', refreshHomeRails))
watch([listings, gear], async () => { await nextTick(); updateRail('home-listings-rail'); updateRail('home-gear-rail') })
function homeMoney(amount?: string | null, currency?: string | null) {
  return amount && /^\d+$/u.test(amount) && currency ? formatMinorUnits(amount, currency, displayLocale.value) : ''
}

const ready = ref(false)
onMounted(() => { ready.value = true })
useSeoMeta({ title: () => english.value ? 'SocialOne Marketplace' : 'หน้าร้าน SocialOne' })
function submitHomeSearch(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const query = new FormData(event.currentTarget).get('q')
  const value = typeof query === 'string' ? query.trim() : ''
  if (ready.value && value) return navigateTo(localePath({ path: '/search', query: { q: value } }))
}
const marketCards: Record<string, { english: string; desc: string; descEn: string; to: string; image?: string; icon: string }> = {
  GAME_TOPUP: { english: 'GAME TOP-UP', desc: 'เลือกเกมและแพ็กเกจ', descEn: 'Choose an available game and pack.', to: '/catalog/game-topup', image: '/v49/socialone-market-games.webp', icon: '✦' },
  SOCIAL_SERVICES: { english: 'SOCIAL SERVICES', desc: 'บริการคอนเทนต์', descEn: 'Services for supported platforms.', to: '/social', image: '/v49/socialone-market-social.webp', icon: '◎' },
  GAME_ACCOUNTS: { english: 'GAME ACCOUNTS', desc: 'ค้นหาประกาศ', descEn: 'Member listings and their verification status.', to: '/marketplace/accounts', icon: '◈' },
  GAMING_GEAR: { english: 'GAMING GEAR', desc: 'ค้นหาและเปรียบเทียบ', descEn: 'Equipment and offers from partner stores.', to: '/marketplace/gear', icon: '⌘' },
  DIGITAL_SERVICES: { english: 'DIGITAL MEMBERSHIP', desc: 'ค้นหาแพ็กเกจ', descEn: 'Membership plans and digital services.', to: '/digital/memberships', icon: '◇' },
  MOBILE_TOPUP: { english: 'MOBILE TOP-UP', desc: 'เติมเงินและโปรเสริม', descEn: 'Mobile credit top-ups.', to: '/utility/mobile', icon: '▣' },
  PREPAID_CARDS: { english: 'PREPAID CARDS', desc: 'เลือกบัตรและมูลค่า', descEn: 'Prepaid cards that are available now.', to: '/utility/prepaid', icon: '▤' },
}
const categoryIcons = {
  GAME_TOPUP: 'game', SOCIAL_SERVICES: 'layers', GAME_ACCOUNTS: 'user', GAMING_GEAR: 'monitor',
  DIGITAL_SERVICES: 'crown', MOBILE_TOPUP: 'phone', PREPAID_CARDS: 'card',
} as const
const categoryOrder = Object.keys(categoryIcons)
const categoryNames: Record<string, string> = { GAME_TOPUP: 'เติมเกม', SOCIAL_SERVICES: 'โซเชียลมีเดีย', GAME_ACCOUNTS: 'ตลาดไอดีเกม', GAMING_GEAR: 'อุปกรณ์เกมมิ่ง', DIGITAL_SERVICES: 'สมาชิกดิจิทัล', MOBILE_TOPUP: 'เติมเงินมือถือ', PREPAID_CARDS: 'บัตรเติมเงิน' }
const categoryNamesEn: Record<string, string> = { GAME_TOPUP: 'Game top-up', SOCIAL_SERVICES: 'Social media', GAME_ACCOUNTS: 'Game accounts', GAMING_GEAR: 'Gaming gear', DIGITAL_SERVICES: 'Digital membership', MOBILE_TOPUP: 'Mobile top-up', PREPAID_CARDS: 'Prepaid cards' }
// The V49 service links remain available as navigation even before a market opens.
const categories = computed(() => categoryOrder.flatMap(code => {
  const market = markets.value?.find(item => item.code === code)
  const card = marketCards[code]
  return card ? [{ ...card, code: code as keyof typeof categoryIcons, title: (english.value ? categoryNamesEn : categoryNames)[code], description: english.value ? card.descEn : card.desc, open: !!market }] : []
}))
const approvedArtwork = new Set(['/v49/activity-rov-skin.webp', '/v49/activity-esports-arena.webp', '/v49/socialone-market-games.webp', '/v49/socialone-market-social.webp', '/v49/socialone-hero-controller.webp', '/v49/socialone-service-game-codes.webp'])
function approvedArtworkUrl(value: unknown): string | undefined {
  return typeof value === 'string' && approvedArtwork.has(value) ? value : undefined
}
function activityArtwork(item: Activity) {
  const assets = item.fromContentActivityAssetsActivityId ?? []
  const asset = assets.find(a => a.usage === 'poster') ?? assets.find(a => a.usage === 'thumbnail') ?? assets[0]
  return approvedArtworkUrl(asset?.relatedAssetId?.artwork_url)
}
const activityRail = ref<HTMLElement | null>(null)
const activityPrevious = ref(false)
const activityNext = ref(false)
function updateActivityEdges() {
  const rail = activityRail.value
  if (!rail) return
  activityPrevious.value = rail.scrollLeft > 1
  activityNext.value = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1
}
watch(activityRail, (rail, _, cleanup) => {
  if (!rail || !import.meta.client) return
  const observer = new ResizeObserver(updateActivityEdges)
  observer.observe(rail)
  updateActivityEdges()
  cleanup(() => observer.disconnect())
}, { flush: 'post' })
function moveActivities(direction: number) {
  const rail = activityRail.value
  if (rail) rail.scrollBy({ left: direction * rail.clientWidth })
}
function sourceLanguage(value?: string | null) {
  return english.value && value && /\p{Script=Thai}/u.test(value) ? 'th' : undefined
}
function price(product: Product) {
  const value = product.fromCatalogProductVariantsProductId?.flatMap(variant => variant.fromCatalogPricesVariantId ?? [])[0]
  return value && /^\d+$/u.test(value.retail_minor) && /^[A-Z]{3}$/u.test(value.currency_code)
    ? formatMinorUnits(value.retail_minor, value.currency_code, displayLocale.value) : null
}

const featuredGamesRail = ref<HTMLDivElement | null>(null)
const canSeePreviousGames = ref(false)
const canSeeNextGames = ref(false)
const featuredGamesOverflow = computed(() => canSeePreviousGames.value || canSeeNextGames.value)

function updateFeaturedGamesEdges() {
  const rail = featuredGamesRail.value
  const left = rail?.scrollLeft ?? 0
  const end = rail ? rail.scrollWidth - rail.clientWidth : 0
  canSeePreviousGames.value = left > 1
  canSeeNextGames.value = left < end - 1
}

watch(featuredGamesRail, (rail, _previous, onCleanup) => {
  updateFeaturedGamesEdges()
  if (!rail) return
  const observer = new ResizeObserver(updateFeaturedGamesEdges)
  observer.observe(rail)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })
watch(() => games.value?.data.length, updateFeaturedGamesEdges, { flush: 'post' })

function moveFeaturedGames(direction: -1 | 1) {
  const rail = featuredGamesRail.value
  if (!rail || !(direction === -1 ? canSeePreviousGames.value : canSeeNextGames.value)) return
  rail.scrollBy({ left: direction * rail.clientWidth })
}

function jumpFeaturedGames(direction: -1 | 1) {
  const rail = featuredGamesRail.value
  rail?.scrollTo({ left: direction === -1 ? 0 : rail.scrollWidth })
}
</script>

<template>
  <div class="home-page" :lang="locale" data-v49-screen="1">
  <section class="home-hero">
    <div class="hero-frame" aria-hidden="true"><span /><span /><span /><span /></div>
    <div class="hero-copy"><span class="eyebrow" lang="en"><StoreIcon name="game" /> SocialOne Marketplace</span><h1>{{ copy.hero }}<br ><span>{{ copy.heroAccent }}</span></h1><p>{{ copy.heroDescription }}</p><div class="hero-actions"><NuxtLink class="button-primary" :to="localePath('/catalog/game-topup')">{{ copy.play }}</NuxtLink></div><div class="hero-help"><span><StoreIcon name="shield" /> {{ english ? 'Trial mode' : 'โหมดทดลอง' }}</span><NuxtLink :to="localePath('/help')"><StoreIcon name="help" /> {{ copy.help }}</NuxtLink></div></div>
  </section>
  <form class="home-search" role="search" :aria-label="copy.searchLandmark" @submit.prevent="submitHomeSearch">
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.8" cy="10.8" r="7.5" /><path d="m16 16 5 5" /></svg>
    <input name="q" required :aria-label="copy.searchLabel" :placeholder="copy.searchLabel + '...'" :disabled="!ready">
    <button class="button-primary" type="submit" :disabled="!ready">{{ copy.search }}</button>
  </form>

  <section class="section-block market-section" aria-labelledby="markets-title">
    <div class="section-heading"><h2 id="markets-title">{{ english ? 'Choose a service' : 'เลือกบริการที่ต้องการ' }}</h2></div>
    <div v-if="marketError" class="home-empty" role="alert">{{ copy.marketsFailed }} <button class="button-secondary" type="button" @click="refreshMarkets()">{{ copy.retry }}</button></div>
    <p v-else-if="marketStatus === 'pending'" class="empty-home-note" role="status">{{ copy.marketsLoading }}</p>
    <div class="market-grid" @focusin="revealHomeCard">
      <NuxtLink v-for="category in categories" :key="category.to" :to="localePath(category.to)" class="market-card">
        <span class="category-icon"><StoreIcon :name="categoryIcons[category.code]" /></span>
        <div class="market-card-copy"><h3 :lang="sourceLanguage(category.title)">{{ category.title }}</h3><p>{{ category.description }}</p></div>
      </NuxtLink>
    </div>
  </section>

  <section class="section-block home-activities" aria-labelledby="activity-title">
    <div class="section-heading">
      <h2 id="activity-title">{{ copy.activities }}</h2>
      <div class="featured-game-actions">
        <NuxtLink class="text-link" :to="localePath('/activities')">{{ copy.all }}</NuxtLink>
        <button class="button-secondary" type="button" :aria-label="copy.previousGame" :disabled="!activityPrevious" @click="moveActivities(-1)">‹</button>
        <button class="button-secondary" type="button" :aria-label="copy.nextGame" :disabled="!activityNext" @click="moveActivities(1)">›</button>
      </div>
    </div>
    <div v-if="activities?.data?.length" ref="activityRail" class="activity-rail" @scroll.passive="updateActivityEdges">
      <NuxtLink v-for="item in activities.data" :key="item.id" class="activity-tile" :to="localePath('/activities/' + encodeURIComponent(item.slug ?? item.id))">
        <div class="activity-art">
          <img v-if="activityArtwork(item)" :src="activityArtwork(item)" alt="">
          <div v-else class="activity-art-empty" aria-hidden="true"><StoreIcon name="game" /></div>
          <strong>{{ item.body?.title ?? item.slug }}</strong>
        </div>
        <div class="activity-tile-copy"><span>{{ item.body?.summary ?? copy.readMore }}</span></div>
      </NuxtLink>
    </div>
    <div v-if="activityError" class="home-empty" role="alert">{{ copy.productError }} <button type="button" class="button-secondary" @click="refreshActivities()">{{ copy.retry }}</button></div>
        <div v-else-if="!activities?.data?.length" class="empty-activity-section">
      <div class="empty-activity-art" aria-hidden="true">
        <div v-for="art in ['/v49/activity-rov-skin.webp', '/v49/activity-esports-arena.webp', '/v49/socialone-hero-controller.webp', '/v49/socialone-market-games.webp', '/v49/socialone-market-social.webp']" :key="art" class="empty-activity-card">
          <span :style="{ backgroundImage: 'url(' + art + ')' }"></span><div class="empty-home-copy"><i></i></div>
        </div>
      </div>
      <p class="empty-activity-label" role="status">{{ activityStatus === 'pending' ? copy.marketsLoading : (english ? 'Illustrations · No published activities yet' : 'ภาพประกอบ · ยังไม่มีกิจกรรมที่เผยแพร่') }}</p>
    </div>
</section>



  <section class="section-block product-section" aria-labelledby="games-title">
    <div class="section-heading">
      <h2 id="games-title">{{ english ? "Featured game top-ups" : "เติมเกมแนะนำ" }}</h2>
      <div class="featured-game-actions">
        <NuxtLink class="text-link" :to="localePath('/catalog/game-topup')">{{ copy.allGames }} <span aria-hidden="true">→</span></NuxtLink>
        <div v-if="featuredGamesOverflow" role="group" :aria-label="copy.scrollGames">
          <button class="button-secondary" type="button" :aria-label="copy.previousGame" aria-controls="featured-games-rail" :aria-disabled="!canSeePreviousGames" @click="moveFeaturedGames(-1)"><span aria-hidden="true">←</span></button>
          <button class="button-secondary" type="button" :aria-label="copy.nextGame" aria-controls="featured-games-rail" :aria-disabled="!canSeeNextGames" @click="moveFeaturedGames(1)"><span aria-hidden="true">→</span></button>
        </div>
      </div>
    </div>
    <div v-if="productStatus === 'pending'" class="product-grid" role="status">
      <span class="sr-only">{{ copy.gamesLoading }}</span>
      <div v-for="n in 5" :key="n" class="product-skeleton" aria-hidden="true" />
    </div>
    <div v-else-if="productError" class="state-panel error-panel" role="alert"><div><strong>{{ copy.productError }}</strong><p>{{ copy.productErrorDetail }}</p></div><button class="button-secondary" type="button" :disabled="!ready" @click="refreshProducts()">{{ copy.retry }}</button></div>
    <template v-else-if="!games?.data.length">
      <div class="featured-game-rail empty-home-rail" aria-hidden="true">
        <div v-for="frame in 10" :key="frame" class="product-card">
          <div class="product-art home-signature"></div>
          <div class="empty-home-copy"><span></span><span></span></div>
        </div>
      </div>
      <p class="empty-home-note" role="status">{{ copy.gamesEmpty }} · {{ copy.gamesEmptyDetail }}</p>
    </template>
    <div
      v-else
      id="featured-games-rail"
      ref="featuredGamesRail"
      class="featured-game-rail"
      role="region"
      :aria-label="copy.gameRail"
      :tabindex="featuredGamesOverflow ? 0 : undefined"
      @scroll.passive="updateFeaturedGamesEdges"
      @keydown.left.self.prevent="moveFeaturedGames(-1)"
      @keydown.right.self.prevent="moveFeaturedGames(1)"
      @keydown.home.self.prevent="jumpFeaturedGames(-1)"
      @keydown.end.self.prevent="jumpFeaturedGames(1)"
    >
      <NuxtLink v-for="product in games.data" :key="product.id" :to="localePath('/games/' + encodeURIComponent(product.id))" class="product-card">
        <div class="product-art home-signature" :class="{ 'has-artwork': productArtwork(product) }" aria-hidden="true"><img v-if="productArtwork(product)" :src="productArtwork(product)" alt="" loading="lazy"><span v-else>{{ product.name }}</span></div>
        <div class="product-copy">
          <h3 :lang="sourceLanguage(product.name)">{{ product.name }}</h3>
          <p :lang="sourceLanguage(product.description)">{{ product.description || copy.details }}</p>
          <div class="product-price"><span>{{ copy.price }}</span><strong>{{ price(product) || copy.viewDetails }}</strong></div>
        </div>
      </NuxtLink>
    </div>
  </section>

  <section class="section-block home-extra" aria-labelledby="home-social-title">
    <div class="section-heading"><h2 id="home-social-title">{{ english ? 'Social media services' : 'บริการโซเชียลมีเดีย' }}</h2>
      <NuxtLink class="text-link" :to="localePath('/social')">{{ copy.all }}</NuxtLink></div>
    <div v-if="platformError" class="home-empty" role="alert">{{ copy.marketsFailed }} <button class="button-secondary" type="button" @click="refreshPlatforms()">{{ copy.retry }}</button></div>
    <template v-else-if="!socialPlatforms?.length">
      <div v-if="platformStatus === 'success'" class="home-platform-strip" aria-hidden="true">
        <div v-for="frame in 8" :key="frame" class="home-platform empty-home-platform"><span></span><i></i></div>
      </div>
      <p class="empty-home-note" role="status">{{ platformStatus === 'pending' ? copy.marketsLoading : (english ? 'No published social services yet' : 'ยังไม่มีบริการโซเชียลที่เผยแพร่') }}</p>
    </template>
    <div v-else class="home-platform-strip">
      <NuxtLink v-for="platform in socialPlatforms" :key="platform.id" :to="localePath({ path: '/social', query: { platform: platform.id } })" class="home-platform">
        <svg v-if="platformPaths[platform.name]" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
          <path v-for="mark in platformPaths[platform.name]" :key="mark" :d="mark" />
        </svg><StoreIcon v-else name="layers" /><strong>{{ platform.name }}</strong>
      </NuxtLink>
    </div>
  </section>
  <section v-for="kind in (['listings', 'gear'] as const)" :key="kind" class="section-block home-extra" :aria-labelledby="'home-' + kind + '-title'">
    <div class="section-heading">
      <h2 :id="'home-' + kind + '-title'">{{ kind === 'listings' ? (english ? 'Game account marketplace' : 'ตลาดไอดีเกม') : (english ? 'Gaming gear' : 'อุปกรณ์เกมมิ่ง') }}</h2>
      <div class="featured-game-actions">
        <NuxtLink class="text-link" :to="localePath(kind === 'listings' ? '/marketplace/accounts' : '/marketplace/gear')">{{ copy.all }}</NuxtLink>
        <button type="button" class="button-secondary" :disabled="!railState['home-' + kind + '-rail']?.previous" :aria-label="copy.previousGame" @click="moveRail('home-' + kind + '-rail', -1)">‹</button>
        <button type="button" class="button-secondary" :disabled="!railState['home-' + kind + '-rail']?.next" :aria-label="copy.nextGame" @click="moveRail('home-' + kind + '-rail', 1)">›</button>
      </div>
    </div>
    <template v-if="kind === 'listings'">
      <div v-if="listingError" class="home-empty" role="alert">{{ copy.productError }} <button class="button-secondary" @click="refreshListings()">{{ copy.retry }}</button></div>
      <template v-else-if="!listings?.data?.length">
        <div v-if="listingStatus === 'success'" class="home-card-rail" aria-hidden="true">
          <div v-for="frame in 5" :key="frame" class="home-data-card">
            <div class="home-signature empty-home-signature"></div><div class="empty-home-copy"><span></span><span></span></div>
          </div>
        </div>
        <p class="empty-home-note" role="status">{{ listingStatus === 'pending' ? copy.marketsLoading : (english ? 'No published listings yet' : 'ยังไม่มีประกาศที่เผยแพร่') }}</p>
      </template>
      <div v-else id="home-listings-rail" class="home-card-rail" @scroll.passive="updateRail('home-listings-rail')">
        <NuxtLink v-for="item in listings.data" :key="item.id" class="home-data-card" :to="localePath('/marketplace/accounts/' + encodeURIComponent(item.id))">
          <div class="home-signature"><span>{{ item.details?.game?.name || item.title }}</span></div>
          <div><h3>{{ item.title }}</h3><strong v-if="homeMoney(item.details?.asking_price_minor, item.details?.currency_code)">{{ homeMoney(item.details?.asking_price_minor, item.details?.currency_code) }}</strong></div>
        </NuxtLink>
      </div>
    </template>
    <template v-else>
      <div v-if="gearError" class="home-empty" role="alert">{{ copy.productError }} <button class="button-secondary" @click="refreshGear()">{{ copy.retry }}</button></div>
      <template v-else-if="!gear?.data?.length">
        <div v-if="gearStatus === 'success'" class="home-card-rail" aria-hidden="true">
          <div v-for="frame in 5" :key="frame" class="home-data-card">
            <div class="home-signature empty-home-signature"></div><div class="empty-home-copy"><span></span><span></span></div>
          </div>
        </div>
        <p class="empty-home-note" role="status">{{ gearStatus === 'pending' ? copy.marketsLoading : (english ? 'No published equipment yet' : 'ยังไม่มีอุปกรณ์ที่เผยแพร่') }}</p>
      </template>
      <div v-else id="home-gear-rail" class="home-card-rail" @scroll.passive="updateRail('home-gear-rail')">
        <NuxtLink v-for="item in gear.data" :key="item.id" class="home-data-card" :to="localePath('/marketplace/gear/' + encodeURIComponent(item.id))">
          <div class="home-signature"><span>{{ item.name }}</span></div>
          <div><h3>{{ item.name }}</h3><strong v-if="item.prices?.[0]">{{ homeMoney(item.prices[0].retail_minor, item.prices[0].currency_code) }}</strong></div>
        </NuxtLink>
      </div>
    </template>
  </section>
  <section class="section-block home-extra" aria-labelledby="home-updates-title">
    <div class="section-heading"><h2 id="home-updates-title">{{ english ? 'Updates and recommendations' : 'อัปเดตและสินค้าแนะนำ' }}</h2>
      <NuxtLink class="text-link" :to="localePath('/news')">{{ copy.all }}</NuxtLink></div>
    <div class="home-feature-grid">
      <NuxtLink v-for="item in [{ title: english ? 'Game news' : 'ข่าวสารเกม', to: '/news', icon: 'orders' }, { title: english ? 'Gaming gear' : 'อุปกรณ์เกมมิ่ง', to: '/marketplace/gear', icon: 'monitor' }, { title: english ? 'Digital membership' : 'สมาชิกดิจิทัล', to: '/digital/memberships', icon: 'crown' }] as const"
        :key="item.to" :to="localePath(item.to)" class="home-feature">
        <span><StoreIcon :name="item.icon" /></span><div><h3>{{ item.title }}</h3><p>{{ english ? 'View all' : 'ดูรายการทั้งหมด' }}</p></div>
      </NuxtLink>
    </div>
  </section>
  </div>
</template>

<style scoped>
.home-page .home-hero::after { content:none; }
.hero-frame { position:absolute; inset:11px; z-index:1; pointer-events:none; color:rgb(169 210 249 / 30%); }
.hero-frame span { position:absolute; width:48px; height:48px; border:0 solid currentColor; }
.hero-frame span:nth-child(1) { top:0; left:0; border-top-width:1px; border-left-width:1px; border-top-left-radius:12px; }
.hero-frame span:nth-child(2) { top:0; right:0; border-top-width:1px; border-right-width:1px; border-top-right-radius:12px; }
.hero-frame span:nth-child(3) { bottom:0; left:0; border-bottom-width:1px; border-left-width:1px; border-bottom-left-radius:12px; }
.hero-frame span:nth-child(4) { bottom:0; right:0; border-bottom-width:1px; border-right-width:1px; border-bottom-right-radius:12px; }
@media (max-width:700px) { .hero-frame { inset:7px; } .hero-frame span { width:30px; height:30px; } }
.empty-activity-label { margin: 7px 0 0; font-size: 13px; color: var(--muted); }
.empty-activity-art { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 30px) / 4.75); gap: 10px; overflow: hidden; }
.empty-activity-card { overflow:hidden; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.empty-activity-art span { display:block; aspect-ratio:16 / 9; background-position:center; background-size:cover; }
.empty-home-copy { display:grid; align-content:space-between; gap:12px; min-height:66px; padding:10px; }
.empty-home-copy span, .empty-home-copy i, .empty-home-platform i { display:block; height:9px; width:58%; border-radius:4px; background:var(--surface-soft); }
.empty-home-copy span:last-child { width:32%; }
.empty-home-note { margin:7px 0 0; color:var(--muted); font-size:13px; }
.empty-home-signature { background:var(--surface-soft); }
.empty-home-platform span { width:30px; height:30px; border-radius:6px; background:var(--surface-soft); }
.empty-home-platform i { width:45px; }
@media (max-width: 700px) { .empty-activity-art { grid-auto-columns: 56%; gap: 8px; } }
.home-hero .button-primary:hover { background: #194b83; border-color: #194b83; }
.home-search .button-primary:not(:disabled):hover { background: var(--primary-bright); }
.home-search input:focus-visible { outline: 2px solid var(--primary); outline-offset: 0; border-radius: 5px; }
:global(.dark .home-page .home-search input:focus-visible) { outline-color: var(--dark-link); }
.featured-game-actions,
.featured-game-actions [role='group'] {
  display: flex;
  align-items: center;
  gap: 8px;
}
.featured-game-actions {
  justify-content: flex-end;
  flex-wrap: wrap;
}
.featured-game-actions button {
  justify-content: center;
  width: 40px;
  min-height: 40px;
  padding: 0;
}
.featured-game-actions button[aria-disabled='true'] { opacity: .55; cursor: default; }
.featured-game-rail {
  --game-columns: 5;
  --game-gap: 12px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: calc((100% - (var(--game-columns) - 1) * var(--game-gap)) / var(--game-columns));
  gap: var(--game-gap);
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-behavior: smooth;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 3px;
  scrollbar-width: none;
  padding: 3px;
}
.featured-game-rail::-webkit-scrollbar { display: none; }
.featured-game-rail .product-card { display: flex; flex-direction: column; scroll-snap-align: start; }
.featured-game-rail .product-art { flex: none; height: auto; aspect-ratio: 16 / 9; }
.featured-game-rail .product-copy { display: flex; flex: 1; flex-direction: column; overflow-wrap: anywhere; }
.featured-game-rail .product-price { flex-wrap: wrap; column-gap: 6px; margin-top: auto; }
.featured-game-rail .product-card:focus-visible { outline-offset: -3px; }
:global(.dark .home-page .section-heading .eyebrow),
:global(.dark .home-page .market-card .eyebrow),
:global(.dark .home-page .feature-band .eyebrow),
:global(.dark .home-page .featured-game-rail .product-price strong) { color: var(--dark-link); }
@media (max-width: 980px) { .featured-game-rail { --game-columns: 4; } }
@media (max-width: 700px) {
  .home-hero { background-position: right center; }
  .featured-game-rail { --game-columns: 2; --game-gap: 9px; }
  .featured-game-actions button { width: 44px; min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) { .featured-game-rail { scroll-behavior: auto; } }

.home-empty { min-height: 100px; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 18px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--muted); font-size: 14px; }
.home-platform-strip, .home-card-rail { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px; overflow-x: auto; scrollbar-width: none; }
.home-platform-strip::-webkit-scrollbar, .home-card-rail::-webkit-scrollbar { display: none; }
.home-platform { min-height: 86px; display: grid; justify-items: center; align-content: center; gap: 6px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); font-size: 14px; }
.home-platform svg { width: 30px; height: 30px; color: var(--primary-text); }
.home-card-rail { grid-auto-columns: calc((100% - 30px) / 4.75); }
.home-data-card, .home-feature { overflow: hidden; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); }
.home-data-card > div:last-child { padding: 10px; }
.home-data-card h3, .home-feature h3 { margin: 0; font-size: 15px; font-weight: 700; }
.home-data-card strong { color: var(--primary-text); }
.home-signature { display: grid; place-items: center; aspect-ratio: 16 / 9; overflow: hidden; padding: 12px; color: white; background: radial-gradient(ellipse at center, #0875d6, #064188 75%); }
.home-signature span { font-family: 'SocialOne Hand', cursive; font-size: clamp(20px, 2.3vw, 38px); font-weight: 700; text-align: center; text-shadow: 0 2px 5px #163c76; }
.home-empty-rail { min-height: clamp(150px, 14vw, 200px); }
.home-feature-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.home-feature { min-height: 80px; display: flex; align-items: center; gap: 12px; padding: 12px; }
.home-feature > span { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 9px; background: var(--surface-soft); color: var(--primary-text); }
.home-feature .store-icon { width: 27px; height: 27px; }
.home-feature p { margin: 0; color: var(--muted); font-size: 13px; }
@media (max-width: 700px) {
  .home-platform-strip { grid-auto-columns: 88px; }
  .home-card-rail { grid-auto-columns: 56%; }
  .home-feature-grid { grid-template-columns: 1fr; }
}

</style>

<style scoped>
.home-signature.has-artwork { padding:0; }
.home-signature.has-artwork img { display:block; width:100%; height:100%; object-fit:cover; }
</style>
