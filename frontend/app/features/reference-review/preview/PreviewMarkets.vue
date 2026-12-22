<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, Clock3, Compass, ExternalLink, Flag, Gamepad2, Headphones, Heart, Keyboard, Layers, ListFilter, MessageCircle, Mouse, Search, ShieldCheck, ShoppingBag, Sparkles, Star, Tag, XCircle, ZoomIn } from 'lucide-vue-next'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import GameCatalogBrowser from '../../game-topup/components/GameCatalogBrowser.vue'
import { useDuplicateGameNames } from '../../game-topup/services/game-name-index'
import type { GameCatalogCard } from '../../game-topup/services/game-catalog-display'
import { localeCode, localizedPath } from '../../../i18n'
import { syncedPackagesLabel, unavailableLabel } from '../../../services/sample-label'
import PreviewGameDetail from './PreviewGameDetail.vue'
import { previewGear, previewListings, previewPlans, usePreviewAffiliateCopy } from './preview-affiliate-data'
import type { PreviewGamePublicDetail } from './preview-game-data'
import { getPreviewArtwork } from './preview-game-visuals'
import { usePreviewCopy } from './preview-i18n'
import { usePreviewPortalCopy } from './preview-portal-copy'
import { usePreviewModuleCopy } from './preview-module-copy'
import { usePreviewMarketLanguage } from './preview-market-language'
import { usePreviewMarketSamples } from './preview-market-sample-copy'
import { marketSections, previewMarketItems, type PreviewCatalogState, type PreviewLiveGame, type PreviewMarketItem } from './market-data'

const props = defineProps<{ section: string; page: string; games?: readonly PreviewLiveGame[]; catalogState: PreviewCatalogState }>()
const emit = defineEmits<{ retryCatalog: [] }>()
const route = useRoute()
const router = useRouter()
const { copy, sectionLabel, pageLabel } = usePreviewCopy()
const { t } = usePreviewPortalCopy()
const { marketIntro, marketText } = usePreviewModuleCopy()
const marketLanguage = usePreviewMarketLanguage()
const affiliateCopy = usePreviewAffiliateCopy()
const { localizeSample } = usePreviewMarketSamples()
const search = ref('')
const category = ref('ทั้งหมด')
const priceLimit = ref<number | string>('')
const mobileFiltersOpen = ref(false)
const selected = ref('')
const quantity = ref(1)
const contactMessage = ref('')
const contactSaved = ref(false)
const catalogView = ref<'all' | 'featured' | 'latest' | 'saved'>('all')
const listingTitle = ref('')
const listingRank = ref('')
const minLevel = ref<number | string>('')
const minSkins = ref<number | string>('')
const brand = ref('')
const dialog = ref<HTMLDialogElement>()
const dialogMode = ref<'gallery' | 'report' | 'offer'>('gallery')
const offerDestination = ref('')
const reportText = ref('')
const reported = ref<string[]>([])
const saved = ref<string[]>([])
const gameFavorites = ref<string[]>([])
const compared = ref<string[]>([])
const gameDetail = ref<PreviewGamePublicDetail | null>(null)
const packages = computed(() => gameDetail.value?.packages ?? [])
const packageId = ref<number | null>(null)
const packagesState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const detailRetry = ref(0)
const testUid = ref('')
const payment = ref('test-wallet')
const outcome = ref<'success' | 'pending' | 'failed'>('success')
const sampleReceipt = ref<{ state: typeof outcome.value; title: string; description: string; total: number } | null>(null)
const money = computed(() => new Intl.NumberFormat(String(route.params.locale || 'th'), { style: 'currency', currency: 'THB' }))
const number = computed(() => new Intl.NumberFormat(String(route.params.locale || 'th')))
const ratingNumber = computed(() => new Intl.NumberFormat(String(route.params.locale || 'th'), { minimumFractionDigits: 1 }))
const date = computed(() => new Intl.DateTimeFormat(String(route.params.locale || 'th'), { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }))
const sampleQuantityValid = computed(() => Number.isInteger(quantity.value) && quantity.value >= 1 && quantity.value <= 10000)

const market = computed(() => marketSections.find(item => item.id === props.section) ?? marketSections[0])
const currentPage = computed(() => market.value.pages.find(item => item.id === props.page) ?? market.value.pages[0])
const isGames = computed(() => market.value.id === 'games')
const isGameDetail = computed(() => isGames.value && ['details', 'checkout'].includes(currentPage.value.id))
const isClassified = computed(() => market.value.id === 'accounts')
const isGear = computed(() => market.value.id === 'gear')
const isMembership = computed(() => market.value.id === 'memberships')
const isAffiliate = computed(() => isGear.value || isMembership.value)
const featuredSamples = ['account-sample-2', 'gear-sample-1', 'member-sample-2']
const marketArt = { games: 'orbital-port', social: 'studio', accounts: 'jade-valley', gear: 'keyboard', memberships: 'membership-plus', mobile: 'studio', prepaid: 'planner' }
const marketIcons = { games: Gamepad2, social: BarChart3, accounts: Compass, gear: Headphones, memberships: ShoppingBag, mobile: ShoppingBag, prepaid: Tag }
const itemIcons = {
  'social-sample-1': CalendarDays, 'social-sample-2': MessageCircle, 'social-sample-3': BarChart3,
  'account-sample-1': Compass, 'account-sample-2': ShieldCheck, 'account-sample-3': Layers,
  'gear-sample-1': Keyboard, 'gear-sample-2': Mouse, 'gear-sample-3': Headphones,
  'member-sample-1': Gamepad2, 'member-sample-2': Layers, 'member-sample-3': Sparkles,
} as const
const sampleArt: Record<string, string> = {
  'social-sample-1': 'planner', 'social-sample-2': 'studio', 'social-sample-3': 'analytics',
  'account-sample-1': 'jade-valley', 'account-sample-2': 'forest-arena', 'account-sample-3': 'moonlit-manor',
  'gear-sample-1': 'keyboard', 'gear-sample-2': 'mouse', 'gear-sample-3': 'headphones',
  'member-sample-1': 'membership-starter', 'member-sample-2': 'membership-plus', 'member-sample-3': 'membership-family',
}
const games = computed(() => props.games ?? [])
const selectedGame = computed(() => games.value.find(game => String(game.id) === selected.value))
const featuredGames = computed(() => ['magic chess: go go', 'blood strike', 'valorant', 'garena free fire', 'genshin impact', 'mobile legends: bang bang', 'pubg mobile (global)', 'garena rov'].flatMap(name => games.value.find(game => game.name.toLowerCase() === name) || []))
const isDuplicateGame = useDuplicateGameNames(games)
const nonGameItems = computed<readonly PreviewMarketItem[]>(() => isGames.value ? [] : previewMarketItems[market.value.id as keyof typeof previewMarketItems].map(localizeSample))
const categories = computed(() => ['ทั้งหมด', ...new Set(nonGameItems.value.map(item => item.category))])
const gameCards = computed<GameCatalogCard[]>(() =>
  games.value.map((game: PreviewLiveGame & Pick<GameCatalogCard, 'popular'>) => ({
    id: String(game.id),
    name: game.name,
    note: isDuplicateGame(game.name) ? `#${game.id}` : undefined,
    availability: game.price !== null ? `${copy('fromPrice')} ${money.value.format(game.price / 100)}`
      : game.synced_packages ? syncedPackagesLabel(localeCode(route.params.locale), game.synced_packages) : unavailableLabel(localeCode(route.params.locale)),
    price: game.price,
    popular: game.popular,
    to: gameLink('details', String(game.id)),
  })))
const items = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('th')
  const results = nonGameItems.value.filter(item => {
    const listing = findListing(item.id)
    const gear = findGear(item.id)
    const searchable = [item.title, item.description, listing?.game, gear?.brand, findPlan(item.id)?.provider]
    return (!query || searchable.join(' ').toLocaleLowerCase('th').includes(query)) &&
      (category.value === 'ทั้งหมด' || item.category === category.value) &&
      (!Number(priceLimit.value) || item.price <= Number(priceLimit.value)) &&
      (catalogView.value !== 'saved' || isSaved(item.id)) &&
      (catalogView.value !== 'featured' || featuredSamples.includes(item.id)) &&
      (!brand.value || gear?.brand === brand.value) &&
      (!listing || matchesListing(listing))
  })
  if (isClassified.value && catalogView.value === 'latest') {
    results.sort((first, second) => Date.parse(findListing(second.id)!.updated) - Date.parse(findListing(first.id)!.updated))
  }
  return results
})
const picked = computed(() => nonGameItems.value.find(item => item.id === selected.value))
const listingDetails = computed(() => findListing(selected.value))
const gearDetails = computed(() => findGear(selected.value))
const planDetails = computed(() => findPlan(selected.value))
const relatedItems = computed(() => nonGameItems.value.filter(item => item.id !== selected.value))
const selectedArt = computed(() => getPreviewArtwork(sampleArt[selected.value] || marketArt[market.value.id]))
const savedItems = computed(() => nonGameItems.value.filter(item => saved.value.includes(item.id)))
const comparisonItems = computed(() => isGear.value ? nonGameItems.value.filter(item => compared.value.includes(item.id)) : nonGameItems.value)
const sampleOffers = computed(() => gearDetails.value && picked.value ? [
  { name: 'Arcadia Market', domain: 'arcadia-market.example', price: picked.value.price },
  { name: 'Pulse Shop', domain: 'pulse-shop.example', price: gearDetails.value.alternatePrice },
] : [])
const receiptTitle = computed(() => copy(({ success: 'sampleSuccess', pending: 'samplePending', failed: 'sampleFailed' } as const)[sampleReceipt.value?.state || 'pending']))
const receiptIcon = computed(() => ({ success: CheckCircle2, pending: Clock3, failed: XCircle })[sampleReceipt.value?.state || 'pending'])
const catalogPage = computed(() => market.value.id === 'accounts' ? 'listings' : 'catalog')
const detailAction = computed(() => market.value.id === 'social' ? 'order' : market.value.id === 'accounts' ? 'contact' : 'compare')
function itemIcon(id: string) { return itemIcons[id as keyof typeof itemIcons] || marketIcons[market.value.id] }
function findListing(id: string) { return previewListings.find(item => item.id === id) }
function findGear(id: string) { return previewGear.find(item => item.id === id) }
function findPlan(id: string) { return previewPlans.find(item => item.id === id) }
function matchesListing(listing: (typeof previewListings)[number]) {
  return (!listingTitle.value || listing.game === listingTitle.value) &&
    (!listingRank.value || listing.rank === listingRank.value) &&
    listing.level >= Number(minLevel.value) &&
    listing.skins >= Number(minSkins.value)
}
function sampleLink(page: string, id: string) { return { path: `/preview/${market.value.id}/${page}`, query: { item: id } } }
const isSaved = (id: string) => saved.value.includes(id)
function setGameFavorite(id: string, favorite: boolean) {
  if (favorite === gameFavorites.value.includes(id)) return
  gameFavorites.value = favorite ? [...gameFavorites.value, id] : gameFavorites.value.filter(item => item !== id)
}
const isCompared = (id: string) => compared.value.includes(id)
function toggleSaved(key: string) { saved.value = isSaved(key) ? saved.value.filter(value => value !== key) : [...saved.value, key] }
function toggleCompared(key: string) { compared.value = isCompared(key) ? compared.value.filter(value => value !== key) : [...compared.value, key] }
function keepForComparison(key: string) {
  if (market.value.id === 'gear' && !isCompared(key)) toggleCompared(key)
}
function clearMarketFilters() {
  search.value = ''; category.value = 'ทั้งหมด'; priceLimit.value = ''
  listingTitle.value = ''; listingRank.value = ''; minLevel.value = ''; minSkins.value = ''; brand.value = ''
}
function openDialog(mode: typeof dialogMode.value, destination = '') {
  dialogMode.value = mode
  reportText.value = ''
  offerDestination.value = destination
  dialog.value?.showModal()
}
function submitListingReport() {
  if (!reportText.value.trim() || !listingDetails.value || reported.value.includes(selected.value)) return
  reported.value.push(selected.value)
  reportText.value = ''
  dialog.value?.close()
}
function choose(id: string) {
  if (id === selected.value) return
  selected.value = id
  contactMessage.value = ''
  contactSaved.value = false
  dialog.value?.close()
  if (isGames.value) {
    gameDetail.value = null
    packageId.value = null
    testUid.value = ''
    payment.value = 'test-wallet'
  }
}
function gameLink(page: 'details' | 'checkout', gameId = selected.value) {
  return { path: `/preview/games/${page}`, query: gameId ? { game: gameId } : {} }
}
function proceedGame() {
  if (currentPage.value.id === 'checkout') submitPreview()
  else void router.push({ ...gameLink('checkout'), path: localizedPath('/preview/games/checkout', String(route.params.locale || 'th')) })
}
function submitPreview() {
  const pkg = packages.value.find(item => item.id === packageId.value)
  if (selectedGame.value && pkg && isGames.value) {
    sampleReceipt.value = { state: outcome.value, title: selectedGame.value.name, description: pkg.name, total: pkg.retail / 100 }
  } else if (!isGames.value && picked.value && sampleQuantityValid.value) {
    sampleReceipt.value = { state: outcome.value, title: picked.value.title, description: `${number.value.format(quantity.value)} ${marketText.value.results}`, total: picked.value.price * quantity.value }
  } else return
  const page = isGames.value ? 'status' : 'history'
  const path = localizedPath(`/preview/${market.value.id}/${page}`, String(route.params.locale || 'th'))
  void router.push(path)
}
watch(() => props.section, () => {
  choose(''); clearMarketFilters(); quantity.value = 1; catalogView.value = 'all'
  mobileFiltersOpen.value = false
  testUid.value = ''; sampleReceipt.value = null
})
watch(() => route.params.locale, () => { category.value = 'ทั้งหมด' })
watch(() => [props.section, route.query.q] as const, ([section, query]) => {
  if (section === 'games') search.value = typeof query === 'string' ? query.slice(0, 120) : ''
}, { immediate: true })
watch(() => [route.query.game, route.query.item, currentPage.value.id, games.value] as const, ([gameId, sampleId, page]) => {
  if (isGameDetail.value) {
    const id = typeof gameId === 'string' ? gameId : selected.value || String(featuredGames.value[0]?.id ?? '')
    if (games.value.some(game => String(game.id) === id)) choose(id)
    else if (props.catalogState === 'ready') choose('')
  } else if (!isGames.value && ['details', 'order', 'contact'].includes(page)) {
    const entry = nonGameItems.value.find(item => item.id === (sampleId ?? selected.value)) ?? nonGameItems.value[0]
    if (entry) choose(entry.id)
  }
}, { immediate: true })
watch(() => [isGameDetail.value, selectedGame.value?.id, detailRetry.value] as const, ([detailPage, id], _previous, cleanup) => {
  if (!detailPage || id == null) return
  const controller = new AbortController()
  cleanup(() => controller.abort())
  packagesState.value = 'loading'
  void fetch(`/api/v1/market/games/${id}`, { credentials: 'omit', signal: controller.signal }).then(async response => {
    if (!response.ok) throw new Error('Catalog detail unavailable')
    const detail: PreviewGamePublicDetail = await response.json()
    if (controller.signal.aborted) return
    if (String(detail.id) !== String(id) || !Array.isArray(detail.packages)) throw new Error('Invalid catalog detail')
    gameDetail.value = detail
    if (!detail.packages.some(item => item.id === packageId.value)) packageId.value = detail.packages[0]?.id ?? null
    packagesState.value = 'ready'
  }).catch(() => { if (!controller.signal.aborted) packagesState.value = 'error' })
}, { immediate: true })
</script>

<template>
  <section class="preview-market" :class="{ 'preview-market--details': isGameDetail }" :aria-labelledby="isGameDetail && selectedGame ? undefined : 'preview-market-title'">
    <PreviewGameDetail
      v-if="isGameDetail && selectedGame"
      :game="selectedGame"
      :detail="gameDetail"
      :packages-state="packagesState"
      :games="games"
      :stage="currentPage.id === 'checkout' ? 'checkout' : 'details'"
      :favorite="gameFavorites.includes(String(selectedGame.id))"
      v-model:package-id="packageId"
      v-model:uid="testUid"
      v-model:payment="payment"
      v-model:outcome="outcome"
      @retry="detailRetry++"
      @proceed="proceedGame"
      @update:favorite="setGameFavorite(String(selectedGame.id), $event)"
    />

    <template v-else>
      <header v-if="isGames && currentPage.id !== catalogPage" class="catalog-game-heading">
        <h1 id="preview-market-title">{{ sectionLabel(market.id, market.label) }}</h1>
      </header>
      <header v-else-if="!isGames" class="preview-market-head">
        <div class="preview-market-intro">
          <component :is="marketIcons[market.id]" v-if="!isGames" :size="21" aria-hidden="true" />
          <h1 id="preview-market-title">{{ sectionLabel(market.id, market.label) }}</h1>
          <p>{{ marketIntro[market.id] }}</p>
        </div>
        <div v-if="!isGames" class="preview-market-art">
          <img :src="getPreviewArtwork(marketArt[market.id])" alt="" />
          <span>{{ copy('previewAsset') }}</span>
        </div>
      </header>

      <section v-if="isGameDetail" class="preview-market-panel">
        <p v-if="catalogState === 'loading'" role="status">{{ copy('loadingGames') }}</p>
        <p v-else>{{ catalogState === 'error' ? copy('packageLoadError') : marketText.chooseForPackages }}</p>
        <button v-if="catalogState === 'error'" type="button" class="preview-primary" @click="emit('retryCatalog')">{{ copy('retry') }}</button>
        <LocaleLink v-else class="preview-primary" to="/preview/games/catalog">{{ pageLabel('games', 'catalog', 'เลือกเกม') }}</LocaleLink>
      </section>

      <GameCatalogBrowser v-else-if="currentPage.id === catalogPage && isGames" v-model:query="search"
        title-id="preview-market-title" :title="sectionLabel(market.id, market.label)" :items="gameCards"
        :favorite-ids="gameFavorites" :favorites-only="route.query.view === 'favorites'"
        :busy="catalogState === 'loading'" :error="catalogState === 'error'">
        <template #status>
          <p v-if="catalogState === 'loading'" role="status">{{ copy('loadingGames') }}</p>
          <template v-else>
            <p role="alert">{{ copy('packageLoadError') }}</p>
            <button type="button" class="preview-primary" @click="emit('retryCatalog')">{{ copy('retry') }}</button>
          </template>
        </template>
        <template #action="{ game }">
          <button type="button" :aria-pressed="gameFavorites.includes(String(game.id))" :aria-label="`${marketLanguage.saveItem} · ${game.name}`"
            @click="setGameFavorite(String(game.id), !gameFavorites.includes(String(game.id)))"><Heart :size="17" aria-hidden="true" /></button>
        </template>
      </GameCatalogBrowser>
      <template v-else-if="currentPage.id === catalogPage">
        <nav class="preview-market-category-rail" :aria-label="copy('category')">
          <button v-for="item in categories" :key="item" type="button" :aria-pressed="category === item" @click="category = item">
            <component :is="item === 'ทั้งหมด' ? marketIcons[market.id] : itemIcon(nonGameItems.find(entry => entry.category === item)?.id || '')" :size="18" aria-hidden="true" />
            {{ item === 'ทั้งหมด' ? copy('all') : item }}
          </button>
        </nav>

        <div v-if="isClassified || isAffiliate" class="preview-market-list-toolbar">
          <div class="preview-actions">
            <button type="button" :aria-pressed="catalogView === 'all'" @click="catalogView = 'all'">{{ copy('all') }}</button>
            <button type="button" :aria-pressed="catalogView === 'featured'" @click="catalogView = 'featured'">{{ affiliateCopy.featured }}</button>
            <button v-if="isClassified" type="button" :aria-pressed="catalogView === 'latest'" @click="catalogView = 'latest'">{{ t('affiliateMarketplace.filters.latest') }}</button>
            <button type="button" :aria-pressed="catalogView === 'saved'" @click="catalogView = 'saved'"><Heart :size="16" aria-hidden="true" />{{ pageLabel('accounts', 'favorites', 'รายการโปรด') }} <span>{{ number.format(savedItems.length) }}</span></button>
          </div>
          <LocaleLink v-if="isAffiliate" class="preview-primary" :to="`/preview/${market.id}/compare`">
            {{ t('affiliateMarketplace.comparison.heading') }} <span v-if="isGear && comparisonItems.length">· {{ number.format(comparisonItems.length) }}</span>
          </LocaleLink>
        </div>

        <div class="preview-market-workspace">
          <aside class="preview-market-aside">
            <button class="preview-market-filter-toggle" type="button" aria-controls="preview-market-filters" :aria-expanded="mobileFiltersOpen" @click="mobileFiltersOpen = !mobileFiltersOpen">
              <ListFilter :size="16" aria-hidden="true" /> {{ copy('filter') }}
            </button>
            <div id="preview-market-filters" class="preview-market-filters" :class="{ 'preview-market-filters--open': mobileFiltersOpen }">
              <label class="preview-fields"><span><Search :size="14" aria-hidden="true" /> {{ copy('search') }}</span><input v-model="search" type="search" :placeholder="sectionLabel(market.id, market.label)" /></label>
              <label v-if="!isGames" class="preview-fields"><span>{{ copy('category') }}</span><select v-model="category"><option v-for="item in categories" :key="item" :value="item">{{ item === 'ทั้งหมด' ? copy('all') : item }}</option></select></label>
              <label v-if="!isGames" class="preview-fields"><span>{{ marketText.maxPrice }}</span><input v-model.number="priceLimit" type="number" min="0" :placeholder="marketText.unlimited" /></label>
              <template v-if="isClassified">
                <label class="preview-fields"><span>{{ affiliateCopy.gameTitle }}</span><select v-model="listingTitle"><option value="">{{ copy('all') }}</option><option v-for="listing in previewListings" :key="listing.game" :value="listing.game">{{ listing.game }}</option></select></label>
                <label class="preview-fields"><span>{{ affiliateCopy.rank }}</span><select v-model="listingRank"><option value="">{{ copy('all') }}</option><option v-for="listing in previewListings" :key="listing.rank" :value="listing.rank">{{ listing.rank }}</option></select></label>
                <label class="preview-fields"><span>{{ affiliateCopy.level }}</span><input v-model.number="minLevel" min="0" type="number" :placeholder="marketText.unlimited" /></label>
                <label class="preview-fields"><span>{{ affiliateCopy.skins }}</span><input v-model.number="minSkins" min="0" type="number" :placeholder="marketText.unlimited" /></label>
              </template>
              <label v-if="isGear" class="preview-fields"><span>{{ t('affiliateMarketplace.filters.brand') }}</span><select v-model="brand"><option value="">{{ copy('all') }}</option><option v-for="entry in new Set(previewGear.map(gear => gear.brand))" :key="entry" :value="entry">{{ entry }}</option></select></label>
              <button v-if="!isGames" type="button" class="preview-market-reset" @click="clearMarketFilters">{{ copy('resetFilters') }}</button>
            </div>
            <p class="preview-count">{{ number.format(items.length) }} {{ marketText.results }}</p>
          </aside>

          <div class="preview-market-main">
            <div v-if="items.length" class="preview-market-grid">
              <article v-for="item in items" :key="item.id" class="preview-card preview-market-card">
                <LocaleLink :to="sampleLink('details', item.id)" class="preview-market-card-main" @click="choose(item.id)">
                  <div class="preview-market-photo-frame">
                    <img class="preview-market-photo" :src="getPreviewArtwork(sampleArt[item.id] || marketArt[market.id])" alt="" loading="lazy" />
                    <span>{{ copy('previewAsset') }}</span>
                  </div>
                  <div class="preview-market-card-text">
                    <p v-if="'category' in item" class="preview-market-kicker">{{ item.category }} · {{ copy('sample') }}</p>
                    <h3>{{ item.title }}</h3>
                    <p v-if="isClassified">{{ findListing(item.id)?.game }} · {{ findListing(item.id)?.rank }}</p>
                    <p v-if="isGear">{{ findGear(item.id)?.brand }} · <Star :size="13" aria-hidden="true" /> {{ ratingNumber.format(findGear(item.id)?.rating || 0) }} <span class="sr-only">{{ affiliateCopy.ratings }} · {{ copy('sample') }}</span></p>
                    <p v-if="isMembership">{{ findPlan(item.id)?.provider }} · {{ findPlan(item.id)?.platform }}</p>
                    <p v-if="'description' in item">{{ item.description }}</p>
                    <strong v-if="item.price !== null">{{ money.format(item.price) }} <small>{{ copy('sample') }}</small></strong>
                    <strong v-else>{{ copy('details') }}</strong>
                  </div>
                  <ArrowRight :size="17" class="preview-market-card-arrow" aria-hidden="true" />
                </LocaleLink>
                <div v-if="isClassified || isAffiliate" class="preview-market-card-actions preview-actions">
                  <button type="button" @click="toggleSaved(item.id)" :aria-pressed="isSaved(item.id)"><Heart :size="15" aria-hidden="true" /> {{ isSaved(item.id) ? marketLanguage.saved : marketLanguage.saveItem }}</button>
                  <button v-if="market.id === 'gear'" type="button" @click="toggleCompared(item.id)" :aria-pressed="isCompared(item.id)">{{ isCompared(item.id) ? marketLanguage.added : marketLanguage.compare }}</button>
                </div>
              </article>
            </div>
            <div v-else class="preview-empty"><Search :size="26" aria-hidden="true" /><h3>{{ copy('noResults') }}</h3><p>{{ !isGames && catalogView === 'saved' ? marketLanguage.savedHint : marketLanguage.tryFilters }}</p></div>
          </div>
        </div>
      </template>

      <section v-else-if="currentPage.id === 'details' && picked" class="preview-market-panel preview-market-panel--detail">
        <button type="button" class="preview-market-photo-frame preview-market-detail-photo" :aria-label="affiliateCopy.gallery" @click="openDialog('gallery')">
          <img class="preview-market-photo" :src="selectedArt" alt="" /><ZoomIn class="preview-market-zoom" :size="34" aria-hidden="true" /><span>{{ copy('previewAsset') }}</span>
        </button>
        <div class="preview-market-detail-copy">
        <p class="preview-market-kicker">{{ picked.category }} · {{ copy('sample') }}</p>
        <h2>{{ picked.title }}</h2><p>{{ picked.description }}</p>
        <strong v-if="picked.price !== null">{{ money.format(picked.price) }} · {{ copy('sample') }}</strong>
        <dl v-if="listingDetails" class="preview-market-specs">
          <div><dt>{{ affiliateCopy.gameTitle }}</dt><dd>{{ listingDetails.game }}</dd></div>
          <div><dt>{{ affiliateCopy.rank }}</dt><dd>{{ listingDetails.rank }}</dd></div>
          <div><dt>{{ affiliateCopy.seller }}</dt><dd>{{ listingDetails.seller }}</dd></div>
          <div><dt>{{ t('adminCenter.field.updated') }}</dt><dd>{{ date.format(new Date(listingDetails.updated)) }}</dd></div>
        </dl>
        <dl v-else-if="gearDetails" class="preview-market-specs">
          <div><dt>{{ t('affiliateMarketplace.filters.brand') }}</dt><dd>{{ gearDetails.brand }}</dd></div>
          <div><dt>{{ t('affiliateMarketplace.comparison.platforms') }}</dt><dd>{{ gearDetails.platform }}</dd></div>
          <div><dt>{{ affiliateCopy.ratings }} · {{ copy('sample') }}</dt><dd><Star :size="14" aria-hidden="true" /> {{ ratingNumber.format(gearDetails.rating) }} ({{ number.format(gearDetails.reviewCount) }})</dd></div>
        </dl>
        <dl v-else-if="planDetails" class="preview-market-specs">
          <div><dt>{{ t('affiliateMarketplace.provider') }}</dt><dd>{{ planDetails.provider }} · {{ copy('sample') }}</dd></div>
          <div><dt>{{ t('affiliateMarketplace.comparison.platforms') }}</dt><dd>{{ planDetails.platform }}</dd></div>
          <div><dt>{{ t('affiliateMarketplace.period') }}</dt><dd>{{ picked.category }}</dd></div>
          <div><dt>{{ affiliateCopy.profiles }}</dt><dd>{{ number.format(planDetails.profiles) }}</dd></div>
        </dl>
        <div class="preview-actions">
          <LocaleLink class="primary" :to="sampleLink(detailAction, picked.id)" @click="keepForComparison(picked.id)">{{ pageLabel(market.id, detailAction, market.pages.find(page => page.id === detailAction)?.label || copy('continue')) }}</LocaleLink>
          <button v-if="isClassified || isAffiliate" type="button" :aria-pressed="isSaved(picked.id)" @click="toggleSaved(picked.id)"><Heart :size="15" aria-hidden="true" />{{ isSaved(picked.id) ? marketLanguage.saved : marketLanguage.saveItem }}</button>
        </div>
        <div v-if="listingDetails" class="preview-market-note">
          <p><ShieldCheck :size="16" aria-hidden="true" /> {{ marketLanguage.verifySeller }}</p>
          <div class="preview-actions">
            <button v-if="!reported.includes(picked.id)" type="button" @click="openDialog('report')"><Flag :size="15" aria-hidden="true" />{{ affiliateCopy.report }}</button>
            <span v-else role="status">{{ affiliateCopy.reported }}</span>
          </div>
        </div>
        <div v-else-if="gearDetails" class="preview-market-offers">
          <h3>{{ t('affiliateMarketplace.filters.merchant') }} · {{ copy('sample') }}</h3>
          <div v-for="offer in sampleOffers" :key="offer.domain" class="preview-market-offer">
            <span>{{ offer.name }} <strong>{{ money.format(offer.price) }}</strong></span>
            <button type="button" :aria-label="`${t('affiliateMarketplace.viewMerchant')} · ${offer.name}`" @click="openDialog('offer', offer.domain)"><ExternalLink :size="15" aria-hidden="true" />{{ t('affiliateMarketplace.viewMerchant') }}</button>
          </div>
        </div>
        <div v-else-if="planDetails" class="preview-market-note">
          <p><strong>{{ t('affiliateMarketplace.renewal') }}</strong> · {{ picked.category }}. {{ affiliateCopy.cancelRenewal }}</p>
          <button class="preview-primary" type="button" @click="openDialog('offer', 'arcadia-play.example')"><ExternalLink :size="15" aria-hidden="true" />{{ t('affiliateMarketplace.viewProvider') }}</button>
        </div>
        </div>
      </section>

      <section v-else-if="currentPage.id === 'order' && picked" class="preview-market-panel">
        <p class="preview-market-kicker">{{ marketLanguage.sampleOrder }}</p><h2>{{ picked.title }}</h2>
        <form class="preview-market-form" @submit.prevent="submitPreview">
          <label class="preview-fields"><span>{{ copy('quantity') }} ({{ copy('sample') }})</span><input v-model.number="quantity" type="number" min="1" max="10000" aria-describedby="preview-quantity-limits" required /><small id="preview-quantity-limits" :role="sampleQuantityValid ? undefined : 'status'">{{ copy('quantity') }} {{ number.format(1) }}–{{ number.format(10000) }}</small></label>
          <label class="preview-fields"><span>{{ marketLanguage.sampleOutcome }}</span><select v-model="outcome"><option value="success">{{ copy('sampleSuccess') }}</option><option value="pending">{{ copy('samplePending') }}</option><option value="failed">{{ copy('sampleFailed') }}</option></select></label>
          <p v-if="sampleQuantityValid" class="preview-market-total">{{ marketLanguage.sampleTotal }} <strong>{{ money.format(picked.price * quantity) }}</strong></p>
          <button class="preview-primary" type="submit" :disabled="!sampleQuantityValid">{{ marketLanguage.sampleOrder }}</button>
        </form>
      </section>

      <section v-else-if="currentPage.id === 'status' || currentPage.id === 'history'" class="preview-market-panel">
        <component :is="receiptIcon" class="preview-market-icon preview-market-receipt-icon" :size="32" aria-hidden="true" />
        <p class="preview-market-kicker">{{ pageLabel(market.id, currentPage.id, currentPage.label) }} · {{ copy('sample') }}</p>
        <h2>{{ sampleReceipt ? receiptTitle : marketLanguage.noOrders }}</h2>
        <dl v-if="sampleReceipt" class="preview-market-receipt" role="status">
          <dt>{{ copy('order') }}</dt><dd>{{ sampleReceipt.title }}</dd>
          <dt>{{ copy('details') }}</dt><dd>{{ sampleReceipt.description }}</dd>
          <dt>{{ marketLanguage.sampleTotal }}</dt><dd>{{ money.format(sampleReceipt.total) }}</dd>
        </dl>
        <div class="preview-actions"><LocaleLink :to="'/preview/' + market.id + '/' + catalogPage">{{ copy('viewAll') }}</LocaleLink></div>
      </section>

      <section v-else-if="currentPage.id === 'favorites' || currentPage.id === 'wishlist'" class="preview-market-panel" :class="{ 'preview-market-no-saves': !savedItems.length }">
        <Heart v-if="!savedItems.length" :size="28" aria-hidden="true" />
        <h2>{{ pageLabel(market.id, currentPage.id, currentPage.label) }}</h2>
        <p>{{ savedItems.length ? `${marketLanguage.saved} · ${savedItems.length} ${marketText.results}` : marketLanguage.savedHint }}</p>
        <div class="preview-market-grid">
          <LocaleLink v-for="item in savedItems" :key="item.id" class="preview-card preview-market-saved" :to="sampleLink('details', item.id)"><Heart :size="16" aria-hidden="true" /> {{ item.title }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
        </div>
        <div class="preview-actions"><LocaleLink :to="'/preview/' + market.id + '/' + catalogPage">{{ copy('viewAll') }}</LocaleLink></div>
      </section>

      <section v-else-if="currentPage.id === 'compare'" class="preview-market-panel preview-market-panel--wide">
        <h2 id="preview-market-comparison">{{ t('affiliateMarketplace.comparison.heading') }} · {{ copy('sample') }}</h2>
        <p v-if="isGear && comparisonItems.length < 2">{{ marketLanguage.chooseTwo }}</p>
        <div v-if="comparisonItems.length" class="preview-market-table" role="region" aria-labelledby="preview-market-comparison" tabindex="0">
          <table>
            <thead><tr><th scope="col">{{ t('affiliateMarketplace.comparison.offer') }}</th><th v-for="item in comparisonItems" :key="item.id" scope="col"><LocaleLink :to="sampleLink('details', item.id)">{{ item.title }}</LocaleLink></th></tr></thead>
            <tbody>
              <tr><th scope="row">{{ t('affiliateMarketplace.comparison.price') }}</th><td v-for="item in comparisonItems" :key="item.id">{{ money.format(item.price) }} <small>{{ copy('sample') }}</small></td></tr>
              <tr><th scope="row">{{ t('affiliateMarketplace.comparison.platforms') }}</th><td v-for="item in comparisonItems" :key="item.id">{{ findGear(item.id)?.platform || findPlan(item.id)?.platform }}</td></tr>
              <tr><th scope="row">{{ t('affiliateMarketplace.comparison.features') }}</th><td v-for="item in comparisonItems" :key="item.id">{{ item.description }}</td></tr>
              <tr v-if="isMembership"><th scope="row">{{ t('affiliateMarketplace.period') }}</th><td v-for="item in comparisonItems" :key="item.id">{{ item.category }} · {{ affiliateCopy.cancelRenewal }}</td></tr>
              <tr v-if="isGear"><th scope="row">{{ t('affiliateMarketplace.comparison.brand') }}</th><td v-for="item in comparisonItems" :key="item.id">{{ findGear(item.id)?.brand }}</td></tr>
              <tr><th scope="row">{{ copy('actions') }}</th><td v-for="item in comparisonItems" :key="item.id">
                <button v-if="isGear" type="button" :aria-label="`${t('affiliateMarketplace.comparison.remove')} · ${item.title}`" @click="toggleCompared(item.id)">{{ t('ui.remove') }}</button>
                <LocaleLink v-else :to="sampleLink('details', item.id)">{{ copy('details') }}</LocaleLink>
              </td></tr>
            </tbody>
          </table>
        </div>
        <div class="preview-actions"><LocaleLink :to="'/preview/' + market.id + '/' + catalogPage">{{ copy('viewAll') }}</LocaleLink></div>
      </section>

      <section v-else-if="currentPage.id === 'contact'" class="preview-market-panel">
        <p class="preview-market-kicker">{{ pageLabel('accounts', 'contact', 'ติดต่อผู้ขาย') }} · {{ copy('sample') }}</p>
        <h2 v-if="picked">{{ picked.title }}</h2><h2 v-else>{{ pageLabel('accounts', 'contact', 'ติดต่อผู้ขาย') }}</h2>
        <dl v-if="listingDetails" class="preview-market-specs">
          <div><dt>{{ affiliateCopy.seller }}</dt><dd>{{ listingDetails.seller }}</dd></div>
          <div><dt>{{ affiliateCopy.contact }} · {{ copy('sample') }}</dt><dd><bdi>{{ listingDetails.seller.toLowerCase() }}@seller.example</bdi></dd></div>
        </dl>
        <p>{{ marketLanguage.verifySeller }}</p>
        <label class="preview-fields"><span>{{ marketLanguage.enquiry }}</span><textarea v-model="contactMessage" rows="4" maxlength="400" @input="contactSaved = false"></textarea></label>
        <button class="preview-primary" type="button" :disabled="!contactMessage.trim()" @click="contactSaved = true">{{ marketLanguage.previewMessage }}</button>
        <div v-if="contactSaved" class="preview-market-note" role="status"><p>{{ marketLanguage.storedLocally }}</p><blockquote>{{ contactMessage.trim() }}</blockquote></div>
      </section>

      <section v-if="currentPage.id === 'details' && (isClassified || isAffiliate) && relatedItems.length" class="preview-market-panel preview-market-panel--wide">
        <h2>{{ affiliateCopy.related }}</h2>
        <div class="preview-market-grid">
          <LocaleLink v-for="item in relatedItems" :key="item.id" class="preview-card preview-market-saved" :to="sampleLink('details', item.id)">
            <component :is="itemIcon(item.id)" :size="17" aria-hidden="true" /> {{ item.title }} <ArrowRight :size="16" aria-hidden="true" />
          </LocaleLink>
        </div>
      </section>

      <aside v-if="isAffiliate" class="preview-market-panel preview-market-panel--wide preview-market-affiliate">
        <div><h2><ShieldCheck :size="18" aria-hidden="true" /> {{ t('affiliateMarketplace.disclosureTitle') }}</h2>
          <p>{{ t('affiliateMarketplace.disclosure') }}</p><p>{{ copy('sample') }} · {{ t('affiliateMarketplace.destinationUnavailable') }}</p>
        </div>
        <div><h2>{{ copy('faq') }}</h2>
          <details><summary>{{ t('affiliateMarketplace.faq.price.question') }}</summary><p>{{ t('affiliateMarketplace.priceDisclaimer') }}</p></details>
          <details><summary>{{ t(isGear ? 'affiliateMarketplace.faq.gear.question' : 'affiliateMarketplace.faq.membership.question') }}</summary><p>{{ t(isGear ? 'affiliateMarketplace.faq.gear.answer' : 'affiliateMarketplace.faq.membership.answer') }}</p></details>
        </div>
      </aside>

      <dialog v-if="isClassified || isAffiliate" ref="dialog" class="preview-market-dialog" aria-labelledby="preview-market-dialog-title">
        <h2 id="preview-market-dialog-title">{{ dialogMode === 'report' ? affiliateCopy.report : dialogMode === 'gallery' ? affiliateCopy.gallery : affiliateCopy.contact }}</h2>
        <form v-if="dialogMode === 'report'" class="preview-market-form" @submit.prevent="submitListingReport">
          <p>{{ picked?.title }} · {{ copy('sample') }}</p>
          <label class="preview-fields">{{ copy('details') }}<textarea v-model="reportText" rows="3" maxlength="400" required /></label>
          <button class="preview-primary" type="submit" :disabled="!reportText.trim()">{{ copy('send') }}</button>
        </form>
        <div v-else-if="dialogMode === 'gallery'">
          <img :src="selectedArt" :alt="`${picked?.title || ''} · ${copy('previewAsset')}`" />
          <p>{{ copy('previewAsset') }}</p>
        </div>
        <div v-else class="preview-market-note">
          <p><bdi>{{ offerDestination }}</bdi> · {{ copy('sample') }}</p>
          <p>{{ t('affiliateMarketplace.destinationUnavailable') }}</p>
        </div>
        <form method="dialog" class="preview-actions"><button type="submit">{{ copy('close') }}</button></form>
      </dialog>
    </template>
  </section>
</template>

<style scoped>
.preview-market { display: grid; grid-template-columns: minmax(0, 1fr); min-inline-size: 0; gap: 1rem; }
.preview-market-head { min-inline-size: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 40%); align-items: stretch; overflow: hidden; min-block-size: 132px; border-radius: 13px; color: #fff; background: #132c52; }
.preview-market-head.preview-market-head--games { min-block-size: auto; grid-template-columns: minmax(0, 1fr); }
.preview-market-intro { padding: 1rem clamp(1rem, 3vw, 1.8rem); display: grid; align-content: center; justify-items: start; gap: .25rem; }
.preview-market-intro > svg { color: #90d6ff; }
.preview-market-head h1 { color: #fff; margin: 0; line-height: 1.2; font-size: clamp(1.25rem, 3vw, 2.05rem); }
.preview-market-head p { color: #e1ecff; margin: 0; }
.preview-market-art, .preview-market-photo-frame { position: relative; min-width: 0; overflow: hidden; }
.preview-market-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.preview-market-art span, .preview-market-photo-frame span { position: absolute; inset-inline-end: 7px; inset-block-end: 7px; border-radius: 4px; padding: 2px 5px; color: #fff; background: #14233b; font-size: .67rem; }
.preview-featured-panel { display: grid; gap: .45rem; min-inline-size: 0; }
.preview-featured-panel h2 { margin: 0; font-size: 1.02rem; }
.preview-featured-games { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(105px,1fr); gap: .55rem; overflow-x: auto; padding: 2px 2px .3rem; }
.preview-featured-game { display: flex; flex-direction: column; align-items: center; text-align: center; gap: .3rem; min-block-size: 95px; padding: .42rem .58rem; border: 1px solid var(--pv-line); border-radius: 8px; background: var(--pv-paper); }
.preview-featured-game--text { min-block-size: 2.75rem; align-self: start; justify-content: center; }
.preview-featured-game > img { flex: none; width: 52px; height: 52px; object-fit: contain; border-radius: 7px; }
.preview-featured-game strong { font-size: .81rem; overflow-wrap: anywhere; }
.preview-featured-game small { color: var(--pv-muted); font-size: .68rem; overflow-wrap: anywhere; }
.preview-market-art-note { color: var(--pv-muted); font-size: .7rem; }
.preview-market-category-rail { display: flex; gap: .52rem; align-items: stretch; overflow-x: auto; padding: 3px 3px 5px; }
.preview-market-category-rail button { display: inline-flex; align-items: center; gap: .38rem; flex: 0 0 auto; border: 1px solid var(--pv-line); border-radius: 8px; padding: .54rem .72rem; color: var(--pv-ink); background: var(--pv-paper); }
.preview-market-category-rail button[aria-pressed=true] { color: var(--pv-blue); border-color: currentColor; }
.preview-market-workspace { display: grid; grid-template-columns: minmax(150px, 185px) minmax(0, 1fr); gap: .8rem; }
.preview-market-aside, .preview-market-panel, .preview-empty { border: 1px solid var(--pv-line); border-radius: 11px; background: var(--pv-paper); padding: .9rem; }
.preview-market-aside { align-self: start; }
.preview-market-workspace .preview-fields, .preview-market-panel .preview-fields { display: grid; grid-template-columns: minmax(0,1fr); margin-block: .25rem .7rem; gap: .2rem; }
.preview-market-workspace .preview-fields span { display: flex; align-items: center; gap: .35rem; }
.preview-market-workspace .preview-fields input, .preview-market-workspace .preview-fields select { font-size: .84rem; min-inline-size: 0; width: 100%; }
.preview-market-main, .preview-market-card, .preview-market-card-text { min-inline-size: 0; }
.preview-market-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: .7rem; }
.preview-market-grid--games { grid-template-columns: repeat(auto-fill, minmax(min(100%, 146px), 1fr)); }
.preview-market-card--game { position: relative; }
.preview-market-game-favorite { position: absolute; inset-block-start: .45rem; inset-inline-start: .45rem; display: grid; place-items: center; inline-size: 36px; block-size: 36px; padding: 0; color: white; background: #101f39; border: 1px solid #829bbd; border-radius: 9px; }
.preview-market-game-favorite[aria-pressed=true] { color: #fff; background: #1757dd; border-color: #9ac7ff; }
.preview-market-game-favorite[aria-pressed=true] svg { fill: currentColor; }
.preview-market-card { padding: 0; overflow: hidden; display: grid; align-content: start; background: var(--pv-paper); }
.preview-market-card-main { position: relative; min-inline-size: 0; padding: .8rem; display: grid; grid-template-columns: minmax(0,1fr) auto; gap: .45rem; align-items: start; }
.preview-market-grid--games .preview-market-card-main { grid-template-columns: minmax(0,1fr) auto; align-items: center; height: 100%; padding: 0 0 .64rem; gap: .44rem; }
.preview-market-grid--games .preview-market-card-text { padding-inline-start: .63rem; }
.preview-market-grid--games .preview-market-card-arrow { margin-inline-end: .55rem; }
.preview-market-game-art { border-radius: 0 !important; }
.preview-market-game-art .preview-market-photo { aspect-ratio: 16 / 10; object-fit: contain; background: var(--pv-soft); }
.preview-market :is(.preview-market-photo, .preview-featured-game img)[data-art-background="dark"] { background: #121b2a; }
.preview-market :is(.preview-market-photo, .preview-featured-game img)[data-art-background="light"] { background: #fff; }
.preview-market-game-art > span { max-inline-size: calc(100% - 14px); overflow-wrap: anywhere; }
.preview-market-card--text { align-self: start; }
.preview-market-card--text .preview-market-card-main { padding-block: .52rem; }
.preview-market-card-arrow { color: var(--pv-blue); align-self: center; }
.preview-market-card-main:hover, .preview-featured-game:hover { background: var(--pv-soft); }
.preview-market-icon { width: 32px; height: 32px; padding: 5px; display: inline-grid; place-items: center; border-radius: 8px; color: var(--pv-blue); background: var(--pv-soft); }
.preview-market-card-text h3, .preview-market-compare h3 { font-size: .92rem; line-height: 1.4; margin: 0 0 .25rem; overflow-wrap: anywhere; }
.preview-market-card-text p, .preview-count, .preview-market-kicker, .preview-market-panel p { margin: .3rem 0; color: var(--pv-muted); }
.preview-market-card-text p, .preview-market-card-text small, .preview-market-kicker, .preview-count { font-size: .8rem; }
.preview-market-card-text strong { color: var(--pv-ink); }
.preview-market-kicker { font-weight: 700; }
.preview-market-photo, .preview-market-photo-frame { grid-column: 1 / -1; display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 7px; object-fit: cover; }
.preview-market-photo-frame .preview-market-photo { height: 100%; }
.preview-market-card-actions { margin: 0 .8rem .8rem; padding-block-start: .55rem; border-block-start: 1px solid var(--pv-line); }
.preview-market-card-actions button { display: inline-flex; align-items: center; gap: .3rem; }
.preview-market-card-actions button[aria-pressed=true] { outline: 1px solid var(--pv-blue); }
.preview-market-detail-photo { max-block-size: 190px; margin-block-end: .75rem; }
.preview-market-panel { width: 100%; max-inline-size: 730px; }
.preview-market-panel--detail { max-inline-size: none; display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); align-items: center; gap: clamp(.7rem,2.5vw,1.5rem); }
.preview-market-panel--detail .preview-market-detail-photo { max-block-size: none; margin: 0; grid-column: auto; }
.preview-market-detail-copy { min-inline-size: 0; }
.preview-market-no-saves { justify-self: center; text-align: center; padding: 1.5rem; }
.preview-market-no-saves > svg { margin-inline: auto; color: var(--pv-blue); }
.preview-market-no-saves .preview-actions { justify-content: center; }
.preview-market-panel--wide { max-inline-size: none; }
.preview-market-panel h2 { margin: .2rem 0 .4rem; }
.preview-market-panel > p svg { display: inline; vertical-align: text-bottom; }
.preview-market-panel .preview-actions { margin-block: .65rem; }
.preview-market-form { max-inline-size: 440px; }
.preview-market-total, .preview-market-receipt { background: var(--pv-soft); border-radius: 7px; padding: .7rem .9rem; }
.preview-market-total { display: flex; justify-content: space-between; gap: .5rem; }
.preview-market-receipt { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: .5rem; }
.preview-market-receipt dd { margin: 0; overflow-wrap: anywhere; font-weight: 700; }
.preview-market-receipt-icon { width: 44px; height: 44px; }
.preview-market-saved { display: flex; gap: .6rem; align-items: center; }
.preview-market-saved > svg:last-child { margin-inline-start: auto; flex: none; }
.preview-primary { display: inline-flex; align-items: center; min-height: 42px; padding: .55rem .85rem; border-radius: 7px; border: 1px solid #225fcb; background: #225fcb; color: #fff !important; font-weight: 750; cursor: pointer; }
.preview-primary:disabled { opacity: .55; cursor: not-allowed; }
.preview-empty { text-align: center; }
.preview-empty svg { margin-inline: auto; color: var(--pv-blue); }
.preview-market-filter-toggle { display: none; }
.preview-market-list-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .55rem; }
.preview-market-list-toolbar .preview-actions, .preview-market-affiliate p:first-of-type { margin-block-start: 0; }
.preview-market-list-toolbar button, .preview-market-detail-copy button, .preview-market-affiliate h2, .preview-market-offer button { display: inline-flex; align-items: center; gap: .4rem; }
.preview-market-list-toolbar button[aria-pressed=true], .preview-market-detail-copy button[aria-pressed=true] { border-color: var(--pv-blue); color: var(--pv-blue); background: var(--pv-soft); }
.preview-market-reset { inline-size: 100%; }
.preview-market-card-text svg, .preview-market-specs svg, .preview-market-note svg { display: inline-block; color: var(--pv-blue); vertical-align: middle; }
.preview-market-photo-frame.preview-market-detail-photo { display: block; border: 0; padding: 0; background: var(--pv-soft); cursor: zoom-in; }
.preview-market-zoom { position: absolute; inset-block-start: .6rem; inset-inline-end: .6rem; border-radius: 7px; padding: 6px; color: white; background: #14233b; }
.preview-market-specs, .preview-market-affiliate { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,145px),1fr)); gap: .5rem; }
.preview-market-specs { margin-block: .8rem; }
.preview-market-specs div { min-inline-size: 0; padding: .55rem .65rem; border-radius: 8px; background: var(--pv-soft); }
.preview-market-specs dt { font-size: .75rem; color: var(--pv-muted); }
.preview-market-specs dd { margin: .16rem 0 0; font-weight: 650; overflow-wrap: anywhere; }
.preview-market-note, .preview-market-affiliate details { min-inline-size: 0; background: var(--pv-soft); border-radius: 8px; padding: .65rem .75rem; }
.preview-market-note blockquote { margin: .4rem 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.preview-market-offers h3, .preview-market-affiliate h2 { font-size: .95rem; margin: 0 0 .4rem; }
.preview-market-offer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .45rem; border-block-start: 1px solid var(--pv-line); padding-block: .45rem; }
.preview-market-offer strong { display: block; }
.preview-market-affiliate { grid-template-columns: repeat(auto-fit,minmax(min(100%,280px),1fr)); gap: 1rem; }
.preview-market-affiliate details + details { margin-block-start: .4rem; }
.preview-market-affiliate summary { cursor: pointer; font-weight: 600; }
.preview-market-table { max-inline-size: 100%; overflow-x: auto; border: 1px solid var(--pv-line); border-radius: 9px; }
.preview-market-table table { text-align: start; border-collapse: collapse; inline-size: 100%; }
.preview-market-table th, .preview-market-table td { text-align: start; vertical-align: top; min-inline-size: 9rem; padding: .65rem; border-block-end: 1px solid var(--pv-line); overflow-wrap: anywhere; }
.preview-market-table thead, .preview-market-table tr:nth-child(even) { background: var(--pv-soft); }
.preview-market-table tbody tr:last-child > * { border-block: 0; }
.preview-market-dialog { inline-size: min(36rem,calc(100% - 1.5rem)); max-block-size: calc(100% - 2rem); color: var(--pv-ink); background: var(--pv-paper); border: 1px solid var(--pv-line); border-radius: 12px; padding: 1rem; }
.preview-market-dialog::backdrop { background: #101c37ae; }
.preview-market-dialog h2 { margin: 0 0 .5rem; font-size: 1.15rem; }
.preview-market-dialog img { display: block; inline-size: 100%; max-block-size: 58dvh; object-fit: contain; border-radius: 7px; }
.preview-market-dialog label { display: grid; gap: .35rem; margin-block: .6rem; }
.preview-market-dialog .preview-actions { justify-content: flex-end; }
@media (max-width: 760px) {
  .preview-market { gap: .7rem; }
  .preview-market-head { min-block-size: 110px; grid-template-columns: minmax(0, 1fr) minmax(0, 30%); }
  .preview-market-head p { font-size: .79rem; }
  .preview-featured-games { grid-auto-columns: minmax(93px,27%); }
  .preview-market-workspace { grid-template-columns: minmax(0, 1fr); }
  .preview-market-aside { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .35rem; padding: .35rem .5rem; }
  .preview-market-filter-toggle { display: inline-flex; gap: .4rem; align-items: center; justify-self: start; min-block-size: 38px; }
  .preview-market-filters { display: none; }
  .preview-market-filters--open { display: block; grid-row: 2; grid-column: 1 / -1; }
  .preview-count { grid-row: 1; grid-column: 2; }
  .preview-market-grid--games { grid-template-columns: repeat(auto-fill, minmax(min(100%, 130px), 1fr)); }
  .preview-market-grid--games .preview-market-card-main { grid-template-columns: minmax(0, 1fr); }
  .preview-market-grid--games .preview-market-card-arrow { display: none; }
  .preview-market-panel--detail { grid-template-columns: minmax(0,1fr); }
}
</style>

