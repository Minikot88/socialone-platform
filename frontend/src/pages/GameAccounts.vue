<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { createReusableTemplate, useResizeObserver } from '@vueuse/core'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  ArrowRight, ChevronLeft, ChevronRight, CircleAlert, Crown, Flame, Gamepad2, Gem, Headphones,
  MessageCircle, MessagesSquare, Rocket, RotateCcw, Search, ShieldCheck, Shirt, SlidersHorizontal, Star,
} from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { api } from '../services/api'
import type { Game } from '../services/api'
import { sampleLabel } from '../services/sample-label'
import GameAccountFilterFields from '../components/GameAccountFilterFields.vue'
import MarketHero from '../components/MarketHero.vue'
import MediaCover from '../components/MediaCover.vue'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog'
import {
  buildGameAccountListingsQuery,
  formatGameAccountPrice,
  LatestRequestGate,
  normalizeAvailableCurrencies,
  snapshotGameAccountFilters,
  validateGameAccountImageUrl,
  validateSellerContactUrl,
} from '../services/game-accounts'

interface GameAccountListing {
  id: number
  game_id: number
  game_code: string
  game_name: string
  title: string
  description: string
  price_minor: number
  currency: string
  rank: string
  level: number
  skin_count: number
  seller_contact_kind: 'line' | 'facebook' | null
  seller_contact_url: string | null
  image_url: string | null
  image_alt: string | null
  published_at: string | null
  is_sample?: boolean
}

interface GameAccountResult {
  items: GameAccountListing[]
  total: number
  page: number
  page_size: number
  available_currencies: string[]
  available_games?: { id: number; code: string; name: string }[]
}

type GameOption = Pick<Game, 'id' | 'name'> & { code?: string }
type GameCover = Pick<Game, 'image_alt' | 'image_credit'> & { image: string }
type CatalogGame = Game & { image_preview?: boolean }

// Sample codes come from the classifieds fixtures. The exact catalog title binds
// each sample to its game brand without relying on database-generated IDs.
const sampleCatalogTitles = new Map([
  ['VALORANT', 'Valorant'],
  ['ROV', 'Garena RoV'],
  ['PUBGM', 'PUBG Mobile (Global)'],
  ['GENSHIN', 'Genshin Impact'],
  ['FREEFIRE', 'Garena Free Fire'],
  ['MLBB', 'Mobile Legends: Bang Bang'],
])
const localGameImage = /^\/v4\/assets\/game-media\/[a-f0-9]{64}-[1-9][0-9]{0,2}\.webp$/

const { t, locale } = useI18n()
const heroFeatures = computed(() => [
  { icon: Search, label: t('common.gameAccountSearch') },
  { icon: MessagesSquare, label: t('common.gameAccountContactSeller') },
])
const gameSymbols = [Gamepad2, Gem, Rocket, Headphones]
const route = useRoute()
const router = useRouter()
const [DefineListing, ListingContent] = createReusableTemplate<{ item: GameAccountListing; expanded: boolean; cover?: GameCover }>()
const selectedId = computed(() => {
  const id = route.query.listing
  return typeof id === 'string' && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : undefined
})
const detail = ref<GameAccountListing>()
const detailFailed = ref(false)
const detailGate = new LatestRequestGate()
const publishedDate = computed(() => {
  if (!detail.value?.published_at) return ''
  const date = new Date(detail.value.published_at)
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString(locale.value, { dateStyle: 'medium' }) : ''
})
const games = ref<GameOption[]>([])
const catalogGames = ref<CatalogGame[]>([])
const catalogGate = new LatestRequestGate()
const listingsSupplyGames = ref(false)
const sampleCovers = computed(() => {
  const covers = new Map<string, GameCover>()
  for (const [code, title] of sampleCatalogTitles) {
    const matches = catalogGames.value.filter(game => game.name === title)
    const first = matches[0]
    if (!first?.image || !localGameImage.test(first.image)) continue
    if (matches.some(game => game.image_preview !== true || game.image !== first.image)) continue
    covers.set(code, { image: first.image, image_alt: first.image_alt, image_credit: first.image_credit })
  }
  return covers
})
const railGames = computed(() => {
  const catalogCovers = new Map(catalogGames.value.map(game => [game.id, game]))
  return games.value.map(game => {
    const catalog = catalogCovers.get(game.id)
    const cover = game.code && sampleCovers.value.get(game.code)
    const approved = catalog?.image && (localGameImage.test(catalog.image)
      || validateGameAccountImageUrl(catalog.image, catalog.image_alt ?? null))
    return { ...game, cover: cover || (approved ? catalog : undefined) }
  }).sort((a, b) => Number(Boolean(b.cover)) - Number(Boolean(a.cover)))
})
const gameRail = ref<HTMLUListElement | null>(null)
const railFocusId = ref('')
const railCanGoBack = ref(false)
const railCanGoForward = ref(false)
const listings = ref<GameAccountListing[]>([])
const brokenImages = ref(new Set<string>())
const availableCurrencies = ref<string[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(24)
const requestGate = new LatestRequestGate()
const search = ref('')
const gameId = ref('')
const currency = ref('')
const minPrice = ref('')
const maxPrice = ref('')
const rank = ref('')
const minLevel = ref('')
const maxLevel = ref('')
const minSkinCount = ref('')
const maxSkinCount = ref('')
const loading = ref(true)
const error = ref('')
const submittedFilters = ref(defaultGameAccountFilters())
const retryFilters = ref(defaultGameAccountFilters())
const smallViewport = ref<boolean>()
const mobileFiltersOpen = ref(false)
let viewportQuery: MediaQueryList | undefined

function defaultGameAccountFilters() {
  return {
    query: '', currency: '', page: 1, pageSize: 24, gameId: '', minPrice: '', maxPrice: '', rank: '',
    minLevel: '', maxLevel: '', minSkinCount: '', maxSkinCount: '',
  }
}

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const filtersActive = computed(() => Boolean(
  submittedFilters.value.query || submittedFilters.value.gameId || submittedFilters.value.currency
  || submittedFilters.value.minPrice || submittedFilters.value.maxPrice || submittedFilters.value.rank
  || submittedFilters.value.minLevel || submittedFilters.value.maxLevel
  || submittedFilters.value.minSkinCount || submittedFilters.value.maxSkinCount,
))

function price(item: GameAccountListing): string {
  return formatGameAccountPrice(item.price_minor, item.currency, locale.value)
}

function validContactUrl(item: GameAccountListing): string | undefined {
  if (item.is_sample || !item.seller_contact_url) return
  if (item.seller_contact_kind !== 'line' && item.seller_contact_kind !== 'facebook') return
  return validateSellerContactUrl(item.seller_contact_url, item.seller_contact_kind)
}

function safeImageUrl(item: GameAccountListing): string | undefined {
  if (item.is_sample) return
  const url = validateGameAccountImageUrl(item.image_url, item.image_alt)
  return url && !brokenImages.value.has(url) ? url : undefined
}

function hideBrokenImage(item: GameAccountListing) {
  const url = safeImageUrl(item)
  if (url) brokenImages.value.add(url)
}

async function loadDetail() {
  const id = selectedId.value
  const request = detailGate.begin()
  detail.value = undefined
  detailFailed.value = false
  if (!id) return
  try {
    const { listing } = await api<{ listing: GameAccountListing }>(`market/game-accounts/listings/${id}`)
    if (!detailGate.isLatest(request)) return
    if (listing.id !== id) {
      detailFailed.value = true
      return
    }
    detail.value = listing
  } catch {
    if (detailGate.isLatest(request)) detailFailed.value = true
  }
}

function closeDetail(open: boolean) {
  if (!open && selectedId.value) void router.replace({ query: { ...route.query, listing: undefined } })
}

watch(selectedId, loadDetail)

function currentFormFilters() {
  return snapshotGameAccountFilters({
    query: search.value, currency: currency.value, page: 1, pageSize: pageSize.value,
    gameId: gameId.value, minPrice: minPrice.value, maxPrice: maxPrice.value, rank: rank.value,
    minLevel: minLevel.value, maxLevel: maxLevel.value,
    minSkinCount: minSkinCount.value, maxSkinCount: maxSkinCount.value,
  })
}

function loadCatalogGames() {
  const request = catalogGate.begin()
  return api<{ games: CatalogGame[] }>('market/catalog')
    .then(catalog => {
      const available = catalog.games.filter(game => game.source === 'live')
      if (catalogGate.isLatest(request)) catalogGames.value = available
      return available
    })
    .catch(() => games.value)
}

async function loadListings(requestFilters = snapshotGameAccountFilters(submittedFilters.value)) {
  const querySnapshot = snapshotGameAccountFilters(requestFilters)
  retryFilters.value = snapshotGameAccountFilters(querySnapshot)
  const requestId = requestGate.begin()
  loading.value = true
  error.value = ''
  try {
    const suffix = buildGameAccountListingsQuery(querySnapshot)
    const catalog = listingsSupplyGames.value ? undefined : loadCatalogGames()
    const result = await api<GameAccountResult>(`market/game-accounts/listings${suffix}`)
    const filterGames = result.available_games ?? await catalog
    if (!requestGate.isLatest(requestId)) return
    listingsSupplyGames.value = result.available_games !== undefined
    if (filterGames) games.value = filterGames
    listings.value = result.items.filter(item => item.is_sample || item.seller_contact_kind === 'line' || item.seller_contact_kind === 'facebook')
    total.value = result.total
    page.value = result.page
    pageSize.value = result.page_size
    availableCurrencies.value = normalizeAvailableCurrencies(result.available_currencies)
  } catch {
    if (!requestGate.isLatest(requestId)) return
    error.value = t('common.loadError')
    listings.value = []
    total.value = 0
  } finally {
    if (requestGate.isLatest(requestId)) loading.value = false
  }
}

function retryLastRequest() {
  void loadListings(snapshotGameAccountFilters(retryFilters.value))
}

function applyFilters() {
  const snapshot = currentFormFilters()
  submittedFilters.value = snapshotGameAccountFilters(snapshot)
  void loadListings(snapshot)
}

function chooseGame(id: string) {
  gameId.value = id
  const snapshot = snapshotGameAccountFilters({ ...submittedFilters.value, gameId: id, page: 1 })
  submittedFilters.value = snapshot
  void loadListings(snapshot)
}

function updateGameRailControls() {
  const rail = gameRail.value
  const position = Math.abs(rail?.scrollLeft ?? 0)
  railCanGoBack.value = position > 1
  railCanGoForward.value = !!rail && position < rail.scrollWidth - rail.clientWidth - 1
}

function scrollGameRail(forward: boolean) {
  const rail = gameRail.value
  if (!rail || (forward ? !railCanGoForward.value : !railCanGoBack.value)) return
  const rtl = getComputedStyle(rail).direction === 'rtl'
  rail.scrollBy({ left: rail.clientWidth * .8 * (forward !== rtl ? 1 : -1) })
}

function onGameRailKeydown(event: KeyboardEvent) {
  const rail = gameRail.value
  if (!rail || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const buttons = Array.from(rail.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  const currentIndex = buttons.findIndex(button => button === event.target)
  if (currentIndex < 0) return
  const rtl = getComputedStyle(rail).direction === 'rtl'
  let nextIndex: number
  switch (event.key) {
    case 'Home': nextIndex = 0; break
    case 'End': nextIndex = buttons.length - 1; break
    case 'ArrowLeft': nextIndex = currentIndex + (rtl ? 1 : -1); break
    case 'ArrowRight': nextIndex = currentIndex + (rtl ? -1 : 1); break
    default: return
  }
  event.preventDefault()
  buttons[nextIndex]?.focus()
}

useResizeObserver(gameRail, updateGameRailControls)
watch(railGames, games => {
  if (!games.some(game => String(game.id) === railFocusId.value)) railFocusId.value = ''
  updateGameRailControls()
}, { flush: 'post' })
watch(() => submittedFilters.value.gameId, id => {
  if (!gameRail.value?.contains(document.activeElement)) {
    railFocusId.value = games.value.some(game => String(game.id) === id) ? id : ''
  }
})

function applyQuickSearch() {
  const snapshot = snapshotGameAccountFilters({ ...submittedFilters.value, query: search.value, page: 1 })
  submittedFilters.value = snapshot
  void loadListings(snapshot)
}

function resetFilters() {
  search.value = ''
  gameId.value = ''
  currency.value = ''
  minPrice.value = ''
  maxPrice.value = ''
  rank.value = ''
  minLevel.value = ''
  maxLevel.value = ''
  minSkinCount.value = ''
  maxSkinCount.value = ''
  const defaults = defaultGameAccountFilters()
  submittedFilters.value = snapshotGameAccountFilters(defaults)
  void loadListings(defaults)
}

function applyMobileFilters() {
  applyFilters()
  mobileFiltersOpen.value = false
}

function updateViewport() {
  smallViewport.value = viewportQuery?.matches ?? false
  if (!smallViewport.value) mobileFiltersOpen.value = false
}

function previousPage() {
  if (page.value <= 1 || loading.value) return
  void loadListings(snapshotGameAccountFilters({ ...submittedFilters.value, page: page.value - 1 }))
}

function nextPage() {
  if (page.value >= pageCount.value || loading.value) return
  void loadListings(snapshotGameAccountFilters({ ...submittedFilters.value, page: page.value + 1 }))
}

onMounted(() => {
  viewportQuery = window.matchMedia('(max-width: 620px)')
  updateViewport()
  viewportQuery.addEventListener('change', updateViewport)
  void loadListings(submittedFilters.value)
  if (selectedId.value) void loadDetail()
})

onUnmounted(() => viewportQuery?.removeEventListener('change', updateViewport))
</script>

<template>
  <section class="game-accounts-page" aria-labelledby="game-accounts-title">
    <MarketHero class="game-accounts-hero" market="accounts" heading-id="game-accounts-title"
      :title="t('common.gameAccountsTitle')" :trust="heroFeatures" />

    <section v-if="games.length || loading" class="game-accounts-gallery" aria-labelledby="game-accounts-gallery-title" :aria-busy="loading && !games.length">
      <div class="game-accounts-gallery-heading">
        <h2 id="game-accounts-gallery-title"><Gamepad2 :size="24" aria-hidden="true" /> {{ t('common.cta') }}</h2>
        <div v-if="railCanGoBack || railCanGoForward" class="game-accounts-gallery-actions">
          <button type="button" :aria-label="t('customer.previous')" :aria-disabled="!railCanGoBack" aria-controls="game-accounts-game-options" @click="scrollGameRail(false)"><ChevronLeft :size="19" aria-hidden="true" /></button>
          <button type="button" :aria-label="t('customer.next')" :aria-disabled="!railCanGoForward" aria-controls="game-accounts-game-options" @click="scrollGameRail(true)"><ChevronRight :size="19" aria-hidden="true" /></button>
        </div>
      </div>
      <ul id="game-accounts-game-options" ref="gameRail" class="game-accounts-game-options" role="toolbar" aria-labelledby="game-accounts-gallery-title"
        @keydown="onGameRailKeydown" @scroll.passive="updateGameRailControls">
        <li role="none">
          <button class="game-accounts-game-option" type="button" :disabled="!games.length" :tabindex="railFocusId === '' ? 0 : -1"
            :aria-pressed="submittedFilters.gameId === ''" aria-controls="game-accounts-listings" @focus="railFocusId = ''" @click="chooseGame('')">
            <span class="game-accounts-game-icon" aria-hidden="true"><SlidersHorizontal :size="26" /></span>
            <span>{{ t('common.all') }}</span>
          </button>
        </li>
        <li v-for="game in railGames" :key="game.id" role="none">
          <button class="game-accounts-game-option" type="button" :data-tone="game.id % 4" :tabindex="railFocusId === String(game.id) ? 0 : -1"
            :aria-pressed="submittedFilters.gameId === String(game.id)" :title="game.name" aria-controls="game-accounts-listings"
            @focus="railFocusId = String(game.id)" @click="chooseGame(String(game.id))">
            <MediaCover v-if="game.cover" class="account-filter-art" :src="game.cover.image" :title="game.name" variant="game"
              sizes="auto, (max-width: 620px) 14vw, 8rem" aria-hidden="true" />
            <span v-else class="game-accounts-game-icon" aria-hidden="true">
              <component :is="gameSymbols[game.id % gameSymbols.length]" :size="34" />
            </span>
            <bdi>{{ game.name }}</bdi>
          </button>
        </li>
        <template v-if="loading && !games.length">
          <li v-for="placeholder in sampleCatalogTitles.size" :key="placeholder" class="game-accounts-option-placeholder" aria-hidden="true" />
        </template>
      </ul>
    </section>

    <div class="game-accounts-market">
      <aside v-if="!smallViewport" class="game-accounts-filter-sidebar" :aria-label="t('common.gameAccountSearch')">
        <GameAccountFilterFields
          v-model:search="search" v-model:game-id="gameId" v-model:rank="rank" v-model:currency="currency"
          v-model:min-price="minPrice" v-model:max-price="maxPrice" v-model:min-level="minLevel" v-model:max-level="maxLevel"
          v-model:min-skin-count="minSkinCount" v-model:max-skin-count="maxSkinCount"
          :games="games" :currencies="availableCurrencies" @apply="applyFilters" @reset="resetFilters"
        />
      </aside>
      <div v-if="smallViewport !== false" class="game-accounts-mobile-controls">
        <div class="game-accounts-search-row">
        <form class="game-accounts-quick-search" :aria-label="t('common.gameAccountSearch')" @submit.prevent="applyQuickSearch">
          <input v-model="search" type="search" maxlength="120" :aria-label="t('common.gameAccountSearch')" :placeholder="t('common.gameAccountSearch')" autocomplete="off">
          <button type="submit" :aria-label="t('common.search')"><Search :size="20" aria-hidden="true" /></button>
        </form>
        <Dialog v-model:open="mobileFiltersOpen" :modal="true">
          <DialogTrigger as-child>
            <button class="game-accounts-mobile-filter-trigger" type="button" aria-haspopup="dialog" aria-controls="mobile-game-account-filters" :aria-expanded="mobileFiltersOpen">
              <SlidersHorizontal :size="18" aria-hidden="true" /><span>{{ t('common.gameAccountApplyFilters') }}</span>
            </button>
          </DialogTrigger>
          <DialogContent id="mobile-game-account-filters" class="game-accounts-mobile-sheet" aria-modal="true">
            <DialogHeader><DialogTitle>{{ t('common.gameAccountApplyFilters') }}</DialogTitle><DialogDescription>{{ t('common.gameAccountSearch') }}</DialogDescription></DialogHeader>
            <GameAccountFilterFields
              v-model:search="search" v-model:game-id="gameId" v-model:rank="rank" v-model:currency="currency"
              v-model:min-price="minPrice" v-model:max-price="maxPrice" v-model:min-level="minLevel" v-model:max-level="maxLevel"
              v-model:min-skin-count="minSkinCount" v-model:max-skin-count="maxSkinCount"
              :games="games" :currencies="availableCurrencies" @apply="applyMobileFilters" @reset="resetFilters"
            />
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <DefineListing v-slot="{ item, expanded, cover }">
        <div v-if="item.is_sample" class="game-account-art game-account-art--sample" :data-tone="item.game_id % 4">
          <span v-if="!expanded" class="game-account-sample-label">{{ locale === 'th' ? 'ประกาศตัวอย่าง · ภาพประกอบ' : sampleLabel(locale) }}</span>
          <MediaCover v-if="cover" class="game-account-sample-cover" :src="cover.image" :alt="cover.image_alt" :title="item.game_name"
            :credit="cover.image_credit" variant="game" sizes="auto, 12rem" />
          <span v-else class="game-account-motif" aria-hidden="true"><Gamepad2 :stroke-width="1.3" /></span>
        </div>
        <div v-else-if="safeImageUrl(item)" class="game-account-art">
          <img :src="safeImageUrl(item)" :alt="item.image_alt || ''" loading="lazy" referrerpolicy="no-referrer" @error="hideBrokenImage(item)">
        </div>
        <div v-else-if="!expanded" class="game-account-art game-account-art--fallback" :data-tone="item.game_id % 4" aria-hidden="true">
          <span class="game-account-motif"><Gamepad2 :stroke-width="1.5" /></span>
          <bdi>{{ item.game_name }}</bdi>
        </div>
        <div class="game-account-body">
          <h3 v-if="!expanded">{{ item.title }}</h3>
          <p class="game-account-game"><Gamepad2 :size="16" aria-hidden="true" /><bdi>{{ item.game_name }}</bdi><span v-if="!item.is_sample">· #{{ item.id }}</span></p>
          <time v-if="expanded && !item.is_sample && publishedDate" :datetime="item.published_at || undefined">{{ publishedDate }}</time>
          <p v-if="expanded" class="game-account-full-description">{{ item.description }}</p>
          <dl class="game-account-stats">
            <div><Crown :size="14" aria-hidden="true" /><dt>{{ t('common.gameAccountRankFilter') }}</dt><dd>{{ item.rank }}</dd></div>
            <div><Star :size="14" aria-hidden="true" /><dt>{{ t('common.gameAccountLevel') }}</dt><dd>{{ item.level }}</dd></div>
            <div><Shirt :size="14" aria-hidden="true" /><dt>{{ t('common.gameAccountSkinCount') }}</dt><dd>{{ item.skin_count }}</dd></div>
          </dl>
          <div class="game-account-footer">
            <strong>{{ price(item) }}</strong>
            <RouterLink v-if="!expanded" class="game-account-details" :to="{ query: { listing: String(item.id) } }" aria-haspopup="dialog">
              {{ t('common.details') }}<span class="sr-only"> {{ item.title }}</span><ArrowRight :size="16" aria-hidden="true" />
            </RouterLink>
            <a v-if="validContactUrl(item)" class="game-account-contact" :href="validContactUrl(item)" :data-channel="item.seller_contact_kind" target="_blank" rel="noopener noreferrer">
              <MessageCircle :size="18" aria-hidden="true" />
              <span>{{ t('common.gameAccountContactSeller') }} · <bdi>{{ item.seller_contact_kind === 'line' ? 'LINE' : 'Facebook' }}</bdi></span>
            </a>
            <span v-else-if="!item.is_sample" class="game-account-contact-unavailable">{{ t('common.gameAccountContactUnavailable') }}</span>
          </div>
        </div>
      </DefineListing>
      <Dialog :open="selectedId !== undefined" @update:open="closeDetail">
        <DialogContent class="game-account-detail">
          <DialogHeader>
            <DialogTitle>{{ detail?.title || t('common.details') }}</DialogTitle>
            <DialogDescription :class="{ 'game-account-sample-description': detail?.is_sample }">
              {{ detail?.is_sample ? sampleLabel(locale) : t('common.gameAccountContactOnlyNotice') }}
              <span v-if="detail?.is_sample && locale === 'th'"> · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย</span>
              <span v-if="detail?.is_sample && locale === 'en'"> · Sample listing. Game artwork does not verify the account.</span>
            </DialogDescription>
          </DialogHeader>
          <ListingContent v-if="detail" :item="detail" :expanded="true" :cover="detail.is_sample ? sampleCovers.get(detail.game_code) : undefined" />
          <p v-else-if="detailFailed" class="game-accounts-error" role="alert">
            {{ t('common.loadError') }} <button type="button" @click="loadDetail">{{ t('ui.retry') }}</button>
          </p>
          <p v-else role="status">{{ t('ui.loadingGames') }}</p>
        </DialogContent>
      </Dialog>

      <section id="game-accounts-listings" class="game-accounts-listings" aria-labelledby="game-accounts-listings-title" :aria-busy="loading">
        <div class="game-accounts-safety">
          <span aria-hidden="true"><ShieldCheck :size="25" /></span>
          <p>{{ t('common.gameAccountContactOnlyNotice') }}</p>
        </div>
        <div class="game-accounts-results-heading">
          <h2 id="game-accounts-listings-title" class="game-accounts-listings-title">
            <Search v-if="filtersActive" :size="20" aria-hidden="true" />
            <Flame v-else class="game-accounts-latest" :size="22" aria-hidden="true" />
            {{ filtersActive ? t('ui.searchResults') : locale === 'th' ? 'ประกาศล่าสุด' : t('affiliateMarketplace.filters.latest') }}
          </h2>
          <button v-if="filtersActive && smallViewport" class="game-accounts-clear" type="button" @click="resetFilters">
            <RotateCcw :size="15" aria-hidden="true" />{{ t('common.gameAccountResetFilters') }}
          </button>
        </div>
        <p v-if="error" class="game-accounts-error" role="alert">{{ error }} <button type="button" @click="retryLastRequest">{{ t('ui.retry') }}</button></p>
        <div v-else-if="loading && !listings.length" class="game-accounts-results" role="status">
          <span class="sr-only">{{ t('ui.loadingGames') }}</span>
          <div v-for="placeholder in 6" :key="placeholder" class="game-account-card game-account-card--placeholder" aria-hidden="true">
            <div class="game-account-art" /><div class="game-account-body" />
          </div>
        </div>
        <div v-else-if="listings.length" class="game-accounts-results" aria-live="polite">
          <article v-for="item in listings" :key="item.id" class="game-account-card">
            <ListingContent :item="item" :expanded="false" :cover="item.is_sample ? sampleCovers.get(item.game_code) : undefined" />
          </article>
        </div>
        <div v-else class="game-accounts-empty" role="status">
          <span class="game-accounts-icon"><CircleAlert :size="23" aria-hidden="true" /></span>
          <p v-if="filtersActive">{{ t('ui.noResults') }}</p>
          <p v-else>{{ t('common.gameAccountsUnavailable') }}</p>
          <LocaleLink class="game-accounts-home" to="/">{{ t('common.backHome') }} <ArrowRight :size="16" /></LocaleLink>
        </div>
        <nav v-if="total > pageSize" class="game-accounts-pagination" :aria-label="t('common.gameAccountPagination')">
          <button type="button" :disabled="loading || page <= 1" :aria-label="t('common.gameAccountPreviousPage')" @click="previousPage"><ArrowRight class="previous-page-icon" :size="18" aria-hidden="true" /></button>
          <span aria-live="polite">{{ page }} / {{ pageCount }}</span>
          <button type="button" :disabled="loading || page >= pageCount" :aria-label="t('common.gameAccountNextPage')" @click="nextPage"><ArrowRight :size="18" aria-hidden="true" /></button>
        </nav>
      </section>
    </div>
  </section>
</template>

<style scoped>
.game-accounts-page {
  display: grid;
  min-width: 0;
  gap: var(--space-grid);
  color: var(--ink);
}
.game-accounts-hero :deep(.market-hero__trust li) { border-radius: 2rem; background: #08193cc9; }
.game-accounts-hero :deep(.market-hero__trust li svg) { color: #7ceaff; }
.game-accounts-hero :deep(.market-hero__trust li:last-child svg) { color: #d3baff; }

.game-accounts-gallery { display: grid; min-width: 0; gap: .25rem; }
.game-accounts-gallery-heading { display: flex; align-items: center; justify-content: space-between; gap: .55rem; }
.game-accounts-gallery h2, .game-accounts-listings-title {
  display: flex;
  align-items: center;
  gap: .45rem;
  margin: 0;
  font-size: clamp(1.05rem, 2.4vw, 1.45rem);
  font-weight: 800;
}
.game-accounts-gallery h2 svg, .game-accounts-listings-title svg { flex: none; color: var(--electric-strong); }
.game-accounts-listings-title .game-accounts-latest { color: #ff5538; fill: #ffbd3d; }
.game-accounts-results-heading { display: flex; align-items: center; justify-content: space-between; gap: .45rem; }
.game-accounts-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-block-size: var(--touch-control);
  gap: .35rem;
  border: none;
  background: transparent;
  color: var(--link);
  font-size: .8rem;
  font-weight: 700;
}
.game-accounts-clear svg { flex: none; }
.game-accounts-gallery-actions { display: flex; flex: none; gap: .3rem; }
.game-accounts-gallery-actions button {
  display: grid;
  inline-size: var(--touch-control);
  block-size: var(--touch-control);
  place-items: center;
  border: 1px solid var(--control-border);
  border-radius: 50%;
  padding: 0;
  color: var(--electric-strong);
  background: var(--surface-raised);
}
.game-accounts-gallery-actions button[aria-disabled="true"] { opacity: .45; cursor: default; }
.game-accounts-gallery-actions:dir(rtl) svg { scale: -1 1; }
.game-accounts-game-options {
  display: grid;
  min-width: 0;
  grid-auto-flow: column;
  grid-auto-columns: clamp(4.5rem, 10.7vw, 8.25rem);
  justify-content: start;
  gap: .6rem;
  margin: 0;
  padding: .3rem .3rem .45rem;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-padding-inline: .3rem;
  scroll-snap-type: inline proximity;
  scrollbar-width: thin;
  list-style: none;
}
.game-accounts-game-options > li { min-inline-size: 0; scroll-snap-align: start; }
.game-accounts-game-option {
  display: grid;
  width: 100%;
  height: 100%;
  min-block-size: var(--touch-control);
  align-content: start;
  gap: .28rem;
  border: 0;
  border-radius: var(--radius-control);
  padding: 0;
  color: var(--ink);
  background: transparent;
  font-size: .79rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  overflow-wrap: anywhere;
}
.game-accounts-option-placeholder { aspect-ratio: 1.2; border-radius: var(--radius-control); background: var(--soft); }
.game-accounts-game-option[aria-pressed="true"] { color: var(--electric-strong); }
.game-accounts-game-option[aria-pressed="true"] > :is(.account-filter-art, .game-accounts-game-icon) {
  outline: 2px solid var(--electric-strong);
  outline-offset: 1px;
}
.game-accounts-game-option:hover:not(:disabled) { color: var(--electric-strong); }
.game-accounts-game-option,
.game-account-art {
  --art-light: #397ce7;
  --art-glow: #1e88ff;
  --art-deep: #142c50;
}
[data-tone="1"] { --art-light: #7c3aed; --art-glow: #a78bfa; --art-deep: #291858; }
[data-tone="2"] { --art-light: #04668c; --art-glow: #22d3ee; --art-deep: #073351; }
[data-tone="3"] { --art-light: #b12672; --art-glow: #ff986b; --art-deep: #441845; }
.game-accounts-game-option > :is(.account-filter-art, .game-accounts-game-icon) {
  aspect-ratio: 1.2;
  border-radius: var(--radius-control);
}
.account-filter-art :deep(.media-cover-frame) { aspect-ratio: auto; flex: 1; }
.game-accounts-game-icon {
  display: grid;
  place-items: center;
  border: 1px solid #9edaff68;
  color: #eafaff;
  background:
    linear-gradient(130deg, transparent 19%, #fff5 20%, transparent 22%, transparent 78%, #fff4 79%, transparent 81%),
    radial-gradient(circle at 80% 100%, var(--art-glow), transparent 60%),
    radial-gradient(circle at 18% 10%, var(--art-light), transparent 65%),
    var(--art-deep);
  box-shadow: inset 0 1px 2px #def5ff80, 0 .25rem .55rem #1225611f;
}
.game-accounts-game-icon > svg { filter: drop-shadow(0 2px 4px #0007); }
.game-accounts-game-option[data-tone] .game-accounts-game-icon > svg { transform: rotate(-10deg); }

.game-accounts-market {
  display: grid;
  grid-template-columns: minmax(15rem, 20rem) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.game-accounts-filter-sidebar { min-width: 0; }
.game-accounts-filter-sidebar :deep(.game-accounts-filters) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .65rem;
  padding: .9rem;
}
.game-accounts-filter-sidebar :deep(.game-accounts-search),
.game-accounts-filter-sidebar :deep(.game-accounts-filter-actions),
.game-accounts-filter-sidebar :deep(.game-accounts-filters > label:nth-child(2)) { grid-column: 1 / -1; }
.game-accounts-filter-sidebar :deep(.game-accounts-filters label) { align-content: end; overflow-wrap: anywhere; }
.game-accounts-filter-sidebar :deep(input),
.game-accounts-filter-sidebar :deep(select) { border-color: var(--control-border); }
.game-accounts-listings { display: grid; min-width: 0; gap: .65rem; }
.game-accounts-safety {
  display: flex;
  align-items: center;
  gap: .75rem;
  border: 1px solid color-mix(in srgb, var(--electric), var(--border) 42%);
  border-radius: var(--radius-card);
  padding: .75rem 1rem;
  color: var(--ink);
  background:
    radial-gradient(ellipse at 96% 100%, #14b8ff24, transparent 70%),
    linear-gradient(115deg, color-mix(in srgb, var(--surface-raised), #51bdff 24%), var(--soft));
}
.game-accounts-safety > span {
  display: grid;
  width: 2.6rem;
  aspect-ratio: 1;
  flex: none;
  place-items: center;
  border-radius: 40% 40% 54% 54%;
  color: #fff;
  background: linear-gradient(145deg, #14bbff, #174cec 85%);
  box-shadow: 0 0 0 .2rem #449dff22, 0 .2rem .55rem #146ee42e;
}
.game-accounts-safety p { margin: 0; font-size: .85rem; line-height: 1.55; }

.game-accounts-mobile-controls,
.game-accounts-quick-search {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: stretch;
}
.game-accounts-mobile-controls { display: none; gap: .5rem; }
.game-accounts-search-row { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr) fit-content(45%); gap: .45rem; }
.game-accounts-quick-search {
  overflow: hidden;
  border: 1px solid var(--control-border);
  border-radius: 1.5rem;
  background: var(--soft);
}
.game-accounts-quick-search:focus-within { outline: 3px solid var(--electric); outline-offset: 2px; }
.game-accounts-quick-search input {
  min-inline-size: 0;
  min-block-size: var(--touch-control);
  border: 0;
  background: transparent;
  outline-offset: -3px;
}
.game-accounts-quick-search button {
  display: grid;
  inline-size: var(--touch-control);
  place-items: center;
  border: 0;
  padding: 0;
  color: var(--electric-strong);
  background: transparent;
}
.game-accounts-mobile-filter-trigger {
  display: inline-flex;
  min-inline-size: var(--touch-control);
  min-block-size: var(--touch-control);
  align-items: center;
  justify-content: center;
  gap: .4rem;
  border: 1px solid var(--electric);
  border-radius: 1.5rem;
  padding: .5rem .7rem;
  color: #fff;
  background: var(--primary);
  font-weight: 700;
}

.game-accounts-results {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(.65rem, 2vw, 1rem);
}
.game-account-card, .game-accounts-empty {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface-raised);
  box-shadow: var(--shadow-card);
}
.game-account-card { display: flex; min-width: 0; flex-direction: column; }
.game-account-card--placeholder .game-account-body { min-block-size: 7rem; }
.game-account-art {
  position: relative;
  display: grid;
  aspect-ratio: 2.3;
  overflow: hidden;
  place-items: center;
  background: var(--soft);
}
.game-account-art > img { display: block; width: 100%; height: 100%; object-fit: cover; }
.game-account-art--sample, .game-account-art--fallback {
  background:
    linear-gradient(141deg, transparent 65%, #9cd9ff73 65.5%, transparent 67%),
    linear-gradient(155deg, transparent 81%, #d2ebffb3 81.5%, transparent 83%),
    radial-gradient(ellipse at 82% 43%, var(--art-glow), transparent 62%),
    linear-gradient(135deg, #081836, var(--art-deep) 54%, var(--art-light));
}
.game-account-art--fallback {
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  padding-inline: 5%;
  color: #fff;
}
.game-account-art--fallback bdi {
  display: -webkit-box;
  overflow: hidden;
  font-size: clamp(.84rem, 2vw, 1.4rem);
  font-weight: 850;
  line-height: 1.2;
  overflow-wrap: anywhere;
  text-shadow: 0 2px .45rem #051235bd;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.game-account-art--fallback .game-account-motif { max-inline-size: 70%; }
.game-account-art > .game-account-sample-cover {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 45%, var(--art-light), var(--art-deep) 55%, #081836);
}
.game-account-sample-cover :deep(.media-cover-frame) { aspect-ratio: auto; flex: 1; }
.game-account-sample-cover :deep(.media-cover-credit) {
  position: absolute;
  inset-block-end: .24rem;
  inset-inline-end: .3rem;
  max-inline-size: 55%;
  border-radius: .3rem;
  padding: .06rem .32rem;
  color: #fff;
  background: #081836e5;
  font-size: .65rem;
}
.game-account-motif {
  display: grid;
  width: clamp(2.75rem, 7vw, 4.75rem);
  aspect-ratio: 1.16;
  place-items: center;
  border: 1px solid #a5f3fcd8;
  border-radius: 30%;
  color: #e9faff;
  background: #071d46b3;
  box-shadow: 0 0 0 .45rem #d3eaff20, 0 0 1.4rem var(--art-glow);
  transform: rotate(-12deg);
}
.game-account-motif svg { width: 75%; height: 75%; }
.game-account-sample-label,
.game-account-sample-description {
  width: fit-content;
  max-width: 100%;
  border: 1px solid #c9a9ff7a;
  border-radius: .65rem;
  padding: .27rem .5rem;
  color: #fff;
  background: #241b4c;
  font-size: .73rem;
  font-weight: 750;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.game-account-sample-label {
  position: absolute;
  z-index: 1;
  inset-block-start: .3rem;
  inset-inline-start: .3rem;
  max-width: calc(100% - .6rem);
  padding: .14rem .4rem;
  font-size: .65rem;
}

.game-account-body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: .34rem;
  padding: clamp(.57rem, 1.35vw, .9rem);
  overflow-wrap: anywhere;
}
.game-account-game {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .3rem;
  margin: 0;
  color: var(--electric-strong);
  font-size: .75rem;
  font-weight: 750;
}
.game-account-game svg { flex: none; }
.game-account-body h3 {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  font-size: clamp(.88rem, 1.5vw, 1.1rem);
  font-weight: 800;
  line-height: 1.32;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.game-account-full-description { margin: 0; white-space: pre-wrap; }
.game-account-detail { max-height: 88dvh; overflow-y: auto; overflow-wrap: anywhere; }
.game-account-detail .game-account-body { padding: 0; }
.game-account-detail .game-account-art { border-radius: var(--radius-control); }
.game-account-detail .game-account-art--sample { aspect-ratio: 1.65; }
.game-account-detail .game-account-art:not(.game-account-art--sample) { aspect-ratio: auto; }
.game-account-detail .game-account-art > img { height: auto; object-fit: contain; }
.game-account-detail time, .game-account-contact-unavailable { color: var(--secondary); font-size: .82rem; }
.game-account-stats { display: flex; flex-wrap: wrap; gap: .35rem; margin: 0; }
.game-account-stats > div {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: .25rem;
  border-radius: .6rem;
  padding: .13rem .39rem;
  color: var(--ink);
  background: var(--soft);
  font-size: .7rem;
}
.game-account-stats svg { flex: none; color: var(--electric-strong); }
.game-account-stats > div:first-child svg { color: #a855f7; }
.game-account-stats > div:nth-child(2) svg { color: #d38d00; fill: #ffc837; }
.game-account-stats dt { color: var(--secondary); }
.game-account-stats dd { margin: 0; font-weight: 750; }
.game-account-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .4rem .6rem;
  margin-block-start: auto;
  padding-block-start: .2rem;
}
.game-account-footer strong {
  color: var(--electric-strong);
  font-size: clamp(1.15rem, 2.3vw, 1.55rem);
  font-variant-numeric: tabular-nums;
}
.game-account-details {
  display: inline-flex;
  min-block-size: var(--touch-control);
  align-items: center;
  justify-content: center;
  gap: .3rem;
  border: 1px solid var(--control-border);
  border-radius: var(--radius-control);
  padding-inline: .7rem;
  color: var(--link);
  background: var(--soft);
  font-weight: 700;
  text-decoration: none;
  transition: border-color 140ms ease, background-color 140ms ease;
}
.game-account-details:hover { border-color: var(--electric); background: var(--surface-raised); }
.game-account-details svg, .game-accounts-mobile-filter-trigger svg { flex: none; }
.game-account-contact {
  display: inline-flex;
  width: 100%;
  min-block-size: var(--touch-control);
  align-items: center;
  justify-content: center;
  gap: .4rem;
  border-radius: var(--radius-control);
  padding: .5rem .6rem;
  color: #fff;
  background: linear-gradient(115deg, #1652ce, #0865db);
  box-shadow: 0 .18rem .45rem #1169e529;
  font-size: .83rem;
  font-weight: 750;
  text-align: center;
  text-decoration: none;
}
.game-account-contact svg { flex: none; }
.game-account-contact[data-channel="line"] {
  background: linear-gradient(115deg, #00833d, #007245);
  box-shadow: 0 .18rem .45rem #00803830;
}
.game-account-contact:hover { filter: brightness(.93); }

.game-accounts-empty {
  display: grid;
  width: 100%;
  min-height: 13rem;
  max-width: 42rem;
  align-content: center;
  justify-items: center;
  gap: .8rem;
  margin-inline: auto;
  padding: clamp(1.5rem, 4vw, 3rem);
  text-align: center;
}
.game-accounts-icon {
  display: grid;
  width: 3.5rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid var(--border);
  border-radius: 1.1rem;
  color: var(--electric-strong);
  background: var(--soft);
}
.game-accounts-empty p { margin: 0; color: var(--secondary); }
.game-accounts-error {
  border: 1px solid #f8717180;
  border-radius: var(--radius-control);
  padding: 1rem;
  color: var(--ink);
  background: var(--surface-raised);
}
.game-accounts-error button { min-block-size: var(--touch-control); margin-inline-start: .5rem; color: var(--link); text-decoration: underline; }
.game-accounts-pagination { display: flex; align-items: center; justify-content: center; gap: .75rem; }
.game-accounts-pagination button {
  display: grid;
  inline-size: var(--touch-control);
  block-size: var(--touch-control);
  place-items: center;
  border: 1px solid var(--control-border);
  border-radius: 50%;
  padding: 0;
  color: var(--electric-strong);
  background: var(--surface-raised);
}
.game-accounts-pagination button:disabled { opacity: .45; cursor: not-allowed; }
.previous-page-icon { transform: rotate(180deg); }
.game-accounts-pagination:dir(rtl) svg,
.game-account-details:dir(rtl) svg,
.game-accounts-home:dir(rtl) svg { scale: -1 1; }
.game-accounts-home {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: .5rem;
  padding: .55rem 1rem;
  border-radius: var(--radius-control);
  color: #fff;
  background: var(--primary);
  font-weight: 700;
  text-decoration: none;
}
.game-accounts-page :is(button, a):focus-visible,
.game-account-detail :is(button, a):focus-visible {
  outline: 3px solid var(--electric);
  outline-offset: 2px;
}

@media (min-width: 1150px) {
  .game-accounts-results { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1100px) {
  .game-accounts-market { grid-template-columns: minmax(0, 1fr); }
}
@media (621px <= width <= 1100px) {
  .game-accounts-filter-sidebar :deep(.game-accounts-filters) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .game-accounts-filter-sidebar :deep(.game-accounts-filters > label:nth-child(2)) { grid-column: span 2; }
}
@media (max-width: 620px) {
  .game-accounts-page, .game-accounts-market { gap: .65rem; }
  .game-accounts-hero :deep(.market-hero__copy) { inline-size: 100%; gap: .2rem; }
  .game-accounts-hero :deep(h1) { max-inline-size: 75%; }
  .game-accounts-hero :deep(.market-hero__trust) { gap: .3rem; }
  .game-accounts-hero :deep(.market-hero__trust li) { gap: .3rem; padding: .26rem .46rem; font-size: .7rem; }
  .game-accounts-game-options { grid-auto-columns: clamp(4.125rem, 15vw, 4.5rem); gap: .5rem; }
  .game-accounts-game-option { font-size: .73rem; }
  .game-accounts-game-option > :is(.account-filter-art, .game-accounts-game-icon), .game-accounts-option-placeholder { aspect-ratio: 1; }
  .game-accounts-game-icon > svg { width: 1.85rem; height: 1.85rem; }
  .game-accounts-filter-sidebar { display: none; }
  .game-accounts-mobile-controls { display: grid; grid-template-columns: minmax(0, 1fr); }
  .game-accounts-search-row {
    padding: .45rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--surface-raised);
    box-shadow: var(--shadow-card);
  }
  .game-accounts-mobile-filter-trigger { font-size: .82rem; overflow-wrap: anywhere; }
  .game-accounts-safety { padding: .54rem .7rem; gap: .6rem; }
  .game-accounts-safety p { font-size: .78rem; line-height: 1.45; }
  .game-accounts-safety > span { width: 2rem; }
  .game-account-art { aspect-ratio: 2.02; }
  .game-account-card:only-child { grid-column: 1 / -1; }
  .game-account-card:only-child .game-account-art { aspect-ratio: 3.05; }
  .game-account-card:only-child .game-account-art--fallback bdi { font-size: 1.3rem; }
  .game-account-card:only-child .game-account-motif { width: 4.5rem; }
  .game-account-card:only-child .game-account-body { padding: .8rem; gap: .5rem; }
  .game-account-card:only-child h3 { font-size: 1.03rem; }
}
@media (max-width: 430px) {
  .game-accounts-mobile-filter-trigger { min-width: 6.25rem; padding-inline: .55rem; }
  .game-accounts-mobile-filter-trigger span { white-space: normal; line-height: 1.2; }
  .game-account-footer { align-items: start; flex-direction: column; }
  .game-account-details, .game-account-contact { width: 100%; }
  .game-account-card:only-child .game-account-footer { align-items: stretch; flex-direction: row; }
  .game-account-card:only-child .game-account-footer strong { width: 100%; font-size: 1.4rem; }
  .game-account-card:only-child .game-account-details { width: auto; flex: 1 1 30%; }
  .game-account-card:only-child .game-account-contact { width: auto; flex: 2 1 47%; }
}
@media (max-width: 340px) {
  .game-accounts-results { grid-template-columns: minmax(0, 1fr); }
}
</style>
