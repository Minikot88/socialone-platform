<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import StoreIcon from "~/components/StoreIcon.vue"
import { asNuxtApiError } from '~/utils/nuxt-api-error'

type Market = { id: string; code: string; name?: string }
type Game = { id: string; name: string }
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
type Activity = {
  id: string; slug?: string
  body?: { title?: string; summary?: string | null; content?: string | null; category?: string }
  starts_at?: string | null
  fromContentActivityPlacementsActivityId?: Array<{ market_id: string }>
  fromContentActivityAssetsActivityId?: Array<{ usage: string; relatedAssetId: { artwork_url: string | null } }>
}
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  home: 'Home', title: 'Activities', intro: 'News and activities from each marketplace.',
  filter: 'Activity marketplaces', all: 'All', search: 'Search activities', submit: 'Search',
  game: 'Game / platform / product', allGames: 'All', searchHint: 'e.g. RoV, new skin',
  loading: 'Loading activities…', denied: 'You cannot view these activities.', failed: 'Could not load activities.',
  retry: 'Try again', noMatches: 'No activities match these filters.', empty: 'No published activities yet.',
  article: 'Read about this activity', starts: 'Starts', pagination: 'Activity pages', previous: 'Previous', next: 'Next', page: 'Page',
  results: 'Activities', read: 'View details', gameError: 'Could not load games.',
} : {
  home: 'หน้าร้านหลัก', title: 'กิจกรรม', intro: 'ข่าวอัปเดตและกิจกรรมของแต่ละตลาด',
  filter: 'ตลาดสำหรับกิจกรรม', all: 'ทั้งหมด', search: 'ค้นหากิจกรรม', submit: 'ค้นหา',
  game: 'เกม / แพลตฟอร์ม / สินค้า', allGames: 'ทั้งหมด', searchHint: 'เช่น RoV, สกินใหม่',
  loading: 'กำลังโหลดกิจกรรม…', denied: 'คุณไม่มีสิทธิ์ดูรายการนี้', failed: 'โหลดกิจกรรมไม่สำเร็จ',
  retry: 'ลองอีกครั้ง', noMatches: 'ไม่พบกิจกรรมที่ตรงกับคำค้นหรือตัวกรอง', empty: 'ยังไม่มีกิจกรรมที่เผยแพร่',
  article: 'อ่านรายละเอียดกิจกรรม', starts: 'เริ่ม', pagination: 'แบ่งหน้ากิจกรรม', previous: 'ก่อนหน้า', next: 'ถัดไป', page: 'หน้า',
  results: 'กิจกรรมทั้งหมด', read: 'ดูรายละเอียด', gameError: 'โหลดรายการเกมไม่สำเร็จ',
})
const { data: marketData, error: marketError, refresh: refreshMarkets } = await useAsyncData('activity-market-options',
  () => $api.getJson<Market[] | { data?: Market[] }>('v1/catalog/markets'),
)
const markets = computed(() => Array.isArray(marketData.value) ? marketData.value : marketData.value?.data ?? [])
const { data: gameData, error: gameError, refresh: refreshGames } = await useAsyncData<Game[]>('activity-game-options', async () => {
  const games: Game[] = []
  for (let page = 1; ; page++) {
    const result = await $api.getJson<Page<Game>>('v1/games?' + new URLSearchParams({ page: String(page), pageSize: '100', sort: 'name' }))
    games.push(...result.data)
    if (!result.data.length || games.length >= result.total) return games
  }
})
const games = computed(() => gameData.value ?? [])
const activeMarket = computed(() => markets.value.find(market => market.id === route.query.market)?.id ?? '')
const activeGame = computed(() => games.value.find(game => game.id === route.query.game)?.id ?? '')
const q = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 100) : '')
const enteredQuery = ref(q.value)
watch(q, value => { enteredQuery.value = value })
const ready = ref(false)
onMounted(() => { ready.value = true })
useSeoMeta({ title: () => copy.value.title })

function navigateList(search: string, market: string, game: string, page = 1) {
  return navigateTo(localePath({ path: '/activities', query: {
    q: search || undefined, market: market || undefined, game: game || undefined, page: page > 1 ? String(page) : undefined,
  } }))
}
function changeGame(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return
  return navigateList(q.value, activeMarket.value, event.target.value)
}
const page = computed(() => {
  const requested = Number(route.query.page)
  return Number.isSafeInteger(requested) && requested > 0 ? requested : 1
})
const query = computed(() => new URLSearchParams({
  page: String(page.value), pageSize: '12',
  ...(q.value ? { q: q.value } : {}),
  ...(activeMarket.value ? { market_id: activeMarket.value } : {}),
  ...(activeGame.value ? { target_type: 'game', target_id: activeGame.value } : {}),
}).toString())
const { data, status, error, refresh } = await useAsyncData(
  () => 'activities-list:' + query.value,
  () => $api.getJson<Page<Activity>>('v1/content/activities?' + query.value).catch(asNuxtApiError),
)
const errorMessage = computed(() => error.value && [401, 403].includes(error.value.statusCode ?? 0) ? copy.value.denied : copy.value.failed)
const groups = computed(() => {
  const grouped = new Map<string, Activity[]>()
  for (const item of data.value?.data ?? []) {
    const placements = item.fromContentActivityPlacementsActivityId ?? []
    const market = markets.value.find(option => placements.some(placement => placement.market_id === option.id) && (!activeMarket.value || option.id === activeMarket.value))
    const key = market?.id ?? ''
    grouped.set(key, [...(grouped.get(key) ?? []), item])
  }
  return [...grouped].map(([id, items]) => ({ id, title: markets.value.find(market => market.id === id)?.name, items }))
})
const displayLocale = computed(() => english.value ? 'en-GB' : 'th-TH')
type MarketIcon = "game" | "layers" | "user" | "monitor" | "crown" | "phone" | "card" | "calendar"
const marketIcons: Record<string, MarketIcon> = { GAME_TOPUP:"game", SOCIAL_SERVICES:"layers", GAME_ACCOUNTS:"user", GAMING_GEAR:"monitor", DIGITAL_SERVICES:"crown", MOBILE_TOPUP:"phone", PREPAID_CARDS:"card" }
function marketIcon(code: string): MarketIcon { return marketIcons[code.toUpperCase()] ?? "calendar" }
const marketLabels: Record<string, [string, string]> = {
  GAME_TOPUP: ['เติมเกม', 'Game top-up'], SOCIAL_SERVICES: ['บริการโซเชียล', 'Social services'],
  GAME_ACCOUNTS: ['ตลาดไอดีเกม', 'Game accounts'], GAMING_GEAR: ['อุปกรณ์เกมมิ่ง', 'Gaming gear'],
  DIGITAL_SERVICES: ['สมาชิกดิจิทัล', 'Digital membership'], MOBILE_TOPUP: ['เติมเงินมือถือ', 'Mobile top-up'],
  PREPAID_CARDS: ['บัตรเติมเงิน', 'Prepaid cards'],
}
const marketTabs = computed(() => {
  const known = Object.entries(marketLabels).map(([code, labels]) => ({
    code, label: labels[english.value ? 1 : 0],
    market: markets.value.find(item => item.code.toUpperCase() === code),
  }))
  return [...known, ...markets.value.filter(item => !marketLabels[item.code.toUpperCase()])
    .map(market => ({ code: market.code, label: market.name ?? market.code, market }))]
})
const approvedArtwork = new Set(['/v49/activity-rov-skin.webp', '/v49/activity-esports-arena.webp', '/v49/socialone-market-games.webp', '/v49/socialone-market-social.webp', '/v49/socialone-hero-controller.webp', '/v49/socialone-service-game-codes.webp'])
function artwork(item: Activity) {
  const assets = item.fromContentActivityAssetsActivityId ?? []
  const url = (assets.find(asset => asset.usage === 'poster') ?? assets.find(asset => asset.usage === 'thumbnail') ?? assets[0])?.relatedAssetId.artwork_url
  return url && approvedArtwork.has(url) ? url : undefined
}
</script>

<template>
  <section class="activity-page" :lang="locale" data-v49-screen="3">
    <p class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / {{ copy.home }} / {{ copy.title }}</p>
    <div class="activity-heading-wrap">
      <V49SectionHeading :title="copy.title" :subtitle="copy.intro" icon="activity" />
      <svg class="activity-heading-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="4" y="7" width="32" height="34" rx="4"/><rect x="10" y="14" width="10" height="10" rx="1"/>
        <path d="M24 15h6m-6 6h6m-20 9h20m-20 5h14m16-30 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
      </svg>
    </div>
    <div class="activity-filters">
      <div class="market-filter" role="group" :aria-label="copy.filter">
        <button class="button-secondary" type="button" :aria-pressed="!activeMarket" :disabled="!ready" @click="navigateList(q, '', activeGame)"><svg class="all-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>{{ copy.all }}</button>
        <button v-for="tab in marketTabs" :key="tab.code" class="button-secondary" type="button"
          :aria-pressed="!!tab.market && activeMarket === tab.market.id" :disabled="!ready || !tab.market"
          :title="!tab.market ? (english ? 'Market is unavailable' : 'ยังไม่มีตลาดที่เปิดเผย') : undefined"
          @click="tab.market && navigateList(q, tab.market.id, activeGame)">
          <StoreIcon :name="marketIcon(tab.code)" />{{ tab.label }}
        </button>
      </div>
      <p v-if="marketError" class="filter-error" role="alert">{{ copy.failed }} <button type="button" class="button-secondary" @click="refreshMarkets()">{{ copy.retry }}</button></p>
      <form class="activity-search" role="search" :aria-label="copy.search" @submit.prevent="navigateList(enteredQuery.trim().slice(0, 100), activeMarket, activeGame)">
        <label class="game-filter">{{ copy.game }}
          <select :value="activeGame" :disabled="!ready || !!gameError" @change="changeGame">
            <option value="">{{ copy.allGames }}</option>
            <option v-for="game in games" :key="game.id" :value="game.id">{{ game.name }}</option>
          </select>
        </label>
        <div class="query-filter">
          <label for="activity-query">{{ copy.search }}</label>
          <div class="query-input">
            <StoreIcon class="query-icon" name="search" aria-hidden="true" />
            <input id="activity-query" v-model="enteredQuery" type="search" maxlength="100" :disabled="!ready" :placeholder="copy.searchHint">
            <button class="search-button" type="submit" :disabled="!ready" :aria-label="copy.submit"><StoreIcon name="search" /></button>
          </div>
        </div>
      </form>
      <p v-if="gameError" class="filter-error" role="alert">{{ copy.gameError }} <button type="button" class="button-secondary" @click="refreshGames()">{{ copy.retry }}</button></p>
    </div>
    <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <strong>{{ errorMessage }}</strong>
      <button class="button-secondary" type="button" :disabled="!ready" @click="refresh()">{{ copy.retry }}</button>
    </div>
    <template v-else-if="!data?.data?.length">
      <div class="results-heading"><h2>{{ copy.results }}</h2><span>0 {{ english ? 'activities' : 'รายการ' }}</span></div>
      <p v-if="q || activeMarket || activeGame" class="empty-activity-note" role="status">{{ q || activeMarket || activeGame ? copy.noMatches : copy.empty }}</p>
      <div v-if="!q && !activeMarket && !activeGame" class="empty-activity-panel" role="status">
        <StoreIcon name="calendar" aria-hidden="true" />
        <span>{{ copy.empty }}</span>
      </div>
    </template>
    <template v-else>
      <div class="results-heading"><h2>{{ copy.results }}</h2><span role="status">{{ data.total }} {{ english ? 'activities' : 'รายการ' }}</span></div>
      <section v-for="group in groups" :key="group.id" class="activity-group">
        <h3 v-if="group.title" class="group-heading">{{ group.title }}</h3>
      <div class="activity-grid">
        <NuxtLink v-for="item in group.items" :key="item.id" class="activity-card" :to="localePath('/activities/' + encodeURIComponent(item.slug ?? item.id))">
          <div class="activity-art" :class="{ 'activity-art-default': !artwork(item) }" aria-hidden="true">
            <img v-if="artwork(item)" :src="artwork(item)" alt="">
            <div><span v-if="item.body?.category">{{ item.body.category }}</span><strong>{{ item.body?.title ?? item.slug }}</strong></div>
          </div>
          <div class="activity-copy">
            <span v-if="item.body?.category" class="eyebrow">{{ item.body.category }}</span>
            <h2>{{ item.body?.title ?? item.slug }}</h2>
            <p>{{ item.body?.summary ?? item.body?.content ?? copy.article }}</p>
            <time v-if="item.starts_at" :datetime="item.starts_at">{{ copy.starts }} {{ new Date(item.starts_at).toLocaleDateString(displayLocale, { timeZone: 'Asia/Bangkok' }) }}</time>
            <span class="read-link">{{ copy.read }}</span>
          </div>
        </NuxtLink>
      </div>
      </section>
      <nav class="pagination" :aria-label="copy.pagination">
        <button class="button-secondary" type="button" :disabled="!ready || data.page <= 1" @click="navigateList(q, activeMarket, activeGame, data.page - 1)">{{ copy.previous }}</button>
        <span>{{ copy.page }} {{ data.page }}</span>
        <button class="button-secondary" type="button" :disabled="!ready || data.page * data.pageSize >= data.total" @click="navigateList(q, activeMarket, activeGame, data.page + 1)">{{ copy.next }}</button>
      </nav>
    </template>
  </section>
</template>

<style scoped>
.activity-heading-wrap { position:relative; }
.activity-heading-wrap :deep(.v49-section-heading) { min-height:83px; margin:12px 0 14px; }
.activity-heading-art { position:absolute; z-index:1; right:28px; top:50%; transform:translateY(-50%); width:48px; height:48px; color:var(--primary-text); opacity:.38; pointer-events:none; }
@media(max-width:700px) { .activity-heading-art { right:16px; width:32px; height:32px; } }
.breadcrumb a { color:var(--primary-text); font-weight:700; }
.activity-page { min-width:0; }
.activity-filters { border:1px solid var(--border); border-radius:11px; padding:12px; background:var(--surface); }
.market-filter { display:flex; gap:6px; overflow-x:auto; padding:0; }
.market-filter button { flex:1 0 115px; min-height:39px; padding-inline:10px; font-size:14px; font-weight:500; }
.market-filter [aria-pressed=true] { background:var(--primary-bright); border-color:var(--primary-bright); color:white; font-weight:600; }
.market-filter button:disabled { opacity:.8; cursor:default; }
.empty-activity-note { margin:0 0 10px; font-size:14px; color:var(--muted); }
.empty-activity-panel { min-height: 180px; display: grid; place-content: center; justify-items: center; gap: 8px; padding: 18px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--muted); font-size: 14px; text-align: center; }
.empty-activity-panel .store-icon { width: 34px; height: 34px; color: var(--primary-text); }
.activity-page :deep(.v49-section-heading h1) { font-weight: 750; }
.activity-page :deep(.v49-section-heading) { position: relative; overflow: hidden; }
.activity-page :deep(.v49-section-heading)::after { content: ""; position: absolute; inset: 0 0 0 auto; width: 17%; pointer-events: none; background: repeating-linear-gradient(130deg, transparent 0 36px, #ffffff18 36px 52px, transparent 52px 84px); }
.empty-activity-card { min-width:0; overflow:hidden; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.empty-activity-art { aspect-ratio:3 / 4; background:var(--primary) url('/v49/signature-background.webp') center / cover; opacity:.7; }
.empty-activity-copy { display:grid; gap:12px; padding:12px; }
.empty-activity-copy i { height:9px; width:65%; background:var(--surface-soft); border-radius:4px; }
.empty-activity-copy i:last-child { width:40%; }
.activity-search { display:grid; grid-template-columns:minmax(160px,1fr) minmax(180px,2fr); align-items:end; gap:10px; margin-top:12px; }
.activity-search label { min-width:0; display:grid; gap:5px; font-size:14px; font-weight:400; }
.activity-search input,.activity-search select { width:100%; min-width:0; min-height:40px; border:1px solid var(--border); border-radius:7px; padding:0 10px; color:var(--text); background:var(--surface); font:inherit; }
.market-filter button { display:flex; align-items:center; justify-content:center; gap:6px; }
.market-filter .store-icon, .all-icon { width:17px; height:17px; flex:none; }
.query-filter { min-width:0; display:grid; gap:5px; font-size:14px; font-weight:400; }
.query-input { position:relative; min-width:0; }
.query-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); width:18px; height:18px; color:var(--muted); pointer-events:none; }
.query-input input { padding-left:36px; padding-right:10px; }
.query-input:focus-within input, .query-input input:not(:placeholder-shown) { padding-right:42px; }
.search-button { position:absolute; right:3px; top:3px; bottom:3px; width:34px; display:grid; place-items:center; border:0; border-radius:5px; color:var(--primary-text); background:var(--surface-soft); cursor:pointer; opacity:0; pointer-events:none; }
.query-input:focus-within .search-button, .query-input input:not(:placeholder-shown) + .search-button { opacity:1; pointer-events:auto; }
.search-button .store-icon { width:17px; height:17px; }
.filter-error { color:var(--muted); font-size:14px; }
.results-heading { display:flex; justify-content:space-between; align-items:center; gap:8px; margin:18px 0 10px; }
.results-heading h2 { margin:0; font-size:18px; line-height:1.4; font-weight:700; }
.results-heading span { color:var(--muted); font-size:14px; }
.group-heading { margin:12px 0 8px; font-size:16px; font-weight:700; display:flex; align-items:center; gap:8px; }
.group-heading::after { content:""; height:1px; flex:1; background:var(--border); }
.activity-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; }
.activity-card { min-width:0; display:flex; flex-direction:column; border:1px solid var(--border); border-radius:10px; background:var(--surface); overflow:hidden; color:var(--text); text-decoration:none; overflow-wrap:anywhere; }
.activity-art { position:relative; aspect-ratio:3 / 4; overflow:hidden; color:white; background:var(--surface-soft); }
.activity-art img { width:100%; height:100%; object-fit:cover; display:block; }
.activity-art > div { position:absolute; inset:35% 0 0; display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-end; gap:5px; padding:12px; background:linear-gradient(0deg,rgba(12,27,48,.94),transparent); }
.activity-art span { border:1px solid #8db3d6; border-radius:5px; padding:2px 6px; background:#214c78; font-size:12px; }
.activity-art strong { font-size:18px; }
.activity-copy { display:flex; flex:1; flex-direction:column; align-items:flex-start; gap:5px; padding:12px; }
.activity-copy h2 { margin:0; font-size:17px; font-weight:700; }
.activity-copy p,.activity-copy time,.activity-copy .eyebrow { margin:0; color:var(--muted); font-size:14px; }
.read-link { margin-top:auto; padding-top:5px; color:var(--primary-text); font-weight:700; font-size:14px; }
.pagination { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:8px; margin:16px 0 24px; }
@media(max-width:960px) { .activity-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:700px) {
  .market-filter button { flex:0 0 auto; min-height:36px; padding-inline:10px; }
  .activity-search { grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; }
  .activity-grid { gap:8px; }
  .activity-copy { padding:9px; }
  .activity-art > div { padding:8px; }
  .activity-art strong { font-size:15px; }
}
@media(max-width:360px) { .activity-search { grid-template-columns:minmax(0,1fr); } }
.activity-art-default { background:var(--primary) url('/v49/signature-background.webp') center / cover; }
@media(max-width:700px) { .activity-filters { padding:8px; } .activity-search { margin-top:6px; } .results-heading { margin:14px 0 8px; } .activity-heading-wrap :deep(.v49-section-heading) { min-height:68px; margin:10px 0; } }
</style>
