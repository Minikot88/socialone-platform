<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Flag, Flame, Gamepad2, Heart, RotateCcw, Search, ShieldCheck, Shirt, SlidersHorizontal, Sparkles, Star, Trophy, X, ZoomIn } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import GameTypographyCover from '../../game-topup/components/GameTypographyCover.vue'
import { gameClassifiedsCopy } from './game-account-classifieds-copy'
import { formatGameAccountPrice } from '../services/game-accounts'
import { sampleLabel } from '../../../services/sample-label'
import marketplaceHero from '../../../assets/classifieds/m03-hero.jpg'
import {
  classifiedCurrencies, classifiedGames, classifiedListings, defaultClassifiedFilters,
  queryClassifiedListings, relatedClassifiedListings,
  type ClassifiedFilters, type ClassifiedListing, type ClassifiedSort,
} from '../services/game-account-classifieds'

const props = defineProps<{ previewPage?: string }>()
const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const labels = computed(() => gameClassifiedsCopy(locale.value))
const number = computed(() => new Intl.NumberFormat(locale.value))
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }))
const headingId = useId()
const resultsId = useId()
const dialogTitleId = useId()
const [DefineFilters, FilterFields] = createReusableTemplate()
const [DefineCard, ListingCard] = createReusableTemplate<{ item: ClassifiedListing }>()
const localizedSample = computed(() => locale.value === 'th' ? 'ประกาศตัวอย่าง' : sampleLabel(locale.value))
const historyKey = 'socialone-classifieds-favorites'
const draft = ref<ClassifiedFilters>({ ...defaultClassifiedFilters })
const filters = ref<ClassifiedFilters>({ ...defaultClassifiedFilters })
const favorites = ref<string[]>([])
const reported = ref<string[]>([])
const savedOnly = computed(() => props.previewPage === 'favorites' || route.query.tab === 'saved')
const selectedId = computed(() => typeof route.query.listing === 'string' ? route.query.listing : '')
const requestedAction = computed(() => route.query.action === 'contact' || route.query.action === 'report' ? route.query.action : '')
const detailRequested = computed(() => ['details', 'contact'].includes(props.previewPage ?? '') || !!selectedId.value)
const detail = computed(() => selectedId.value ? classifiedListings.find(item => item.id === selectedId.value) : classifiedListings[0])
const result = computed(() => queryClassifiedListings(filters.value, savedOnly.value
  ? classifiedListings.filter(item => favorites.value.includes(item.id))
  : classifiedListings))
const related = computed(() => detail.value ? relatedClassifiedListings(detail.value) : [])
const currentPageNumbers = computed(() => Array.from({ length: result.value.totalPages }, (_, index) => index + 1))
const gameOptions = new Map(classifiedGames.map(game => [game.id, game] as const))
const filterGames = computed(() => draft.value.gameId
  ? classifiedGames.filter(game => game.id === draft.value.gameId)
  : classifiedGames)
const ranks = computed(() => [...new Set(filterGames.value.flatMap(game => [...game.ranks]))])
const regions = computed(() => [...new Set(filterGames.value.flatMap(game => [...game.regions]))])
const statusText = ref('')
const rangeError = ref(false)
const dialog = ref<HTMLDialogElement>()
const modal = ref<'filters' | 'gallery' | 'contact' | 'report' | 'safety'>('safety')
const message = ref('')
const contactChannel = ref('')
const reportReason = ref('')
const brandName = 'SocialOne'
const sortOptions = computed(() => [
  { id: 'latest', label: labels.value.latest }, { id: 'price-asc', label: labels.value.priceUp },
  { id: 'price-desc', label: labels.value.priceDown }, { id: 'skins', label: labels.value.skins },
] as const)
const ranges = [
  [{ key: 'minPrice', name: 'MinimumPrice' }, { key: 'maxPrice', name: 'MaximumPrice' }],
  [{ key: 'minLevel', name: 'MinimumLevel' }, { key: 'maxLevel', name: 'MaximumLevel' }],
  [{ key: 'minSkinCount', name: 'MinimumSkins' }, { key: 'maxSkinCount', name: 'MaximumSkins' }],
] as const
const showCurrencyOrder = computed(() => !filters.value.currency && filters.value.sort.startsWith('price-'))

onMounted(() => {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(historyKey) ?? '[]')
    if (Array.isArray(saved)) favorites.value = classifiedListings.filter(item => saved.includes(item.id)).map(item => item.id)
  } catch { /* Continue with in-memory favorites. */ }
})

watch([selectedId, detailRequested], async ([, showingDetail]) => {
  statusText.value = ''
  dialog.value?.close()
  if (!showingDetail) return
  await nextTick()
  const heading = document.getElementById(headingId)
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
})
watch(savedOnly, () => { filters.value = { ...filters.value, page: 1 } })
watch(() => draft.value.gameId, () => {
  if (!ranks.value.includes(draft.value.rank as typeof ranks.value[number])) draft.value.rank = ''
  if (!regions.value.includes(draft.value.region as typeof regions.value[number])) draft.value.region = ''
})

function marketLink(page: 'listings' | 'details' | 'favorites', id?: string) {
  const query: LocationQueryRaw = id ? { listing: id } : {}
  if (props.previewPage) return { path: '/preview/accounts/' + page, query }
  if (page === 'favorites') query.tab = 'saved'
  return { path: '/game-accounts', query }
}

function price(item: ClassifiedListing) {
  return formatGameAccountPrice(item.priceMinor, item.currency, locale.value)
}

function applyFilters() {
  rangeError.value = ranges.some(([min, max]) => draft.value[min.key] !== '' && draft.value[max.key] !== ''
    && Number(draft.value[min.key]) > Number(draft.value[max.key]))
  if (rangeError.value) return
  filters.value = { ...draft.value, page: 1 }
  dialog.value?.close()
}

function resetFilters() {
  draft.value = { ...defaultClassifiedFilters }
  filters.value = { ...defaultClassifiedFilters }
  rangeError.value = false
}

function chooseGame(id: string) {
  const game = classifiedGames.find(item => item.id === id)
  const rank = classifiedGames.some(item => (!game || item.id === game.id) && item.ranks.some(rank => rank === filters.value.rank))
    ? filters.value.rank : ''
  const region = classifiedGames.some(item => (!game || item.id === game.id) && item.regions.some(region => region === filters.value.region))
    ? filters.value.region : ''
  filters.value = { ...filters.value, gameId: id, rank, region, page: 1 }
  draft.value = { ...filters.value }
}

function sortBy(event: Event) {
  const sort = (event.target as HTMLSelectElement).value as ClassifiedSort
  if (!sortOptions.value.some(option => option.id === sort)) return
  filters.value = { ...filters.value, sort, page: 1 }
  draft.value.sort = sort
}

function goToPage(page: number) {
  filters.value = { ...filters.value, page }
  jumpToListings()
}

function jumpToListings() {
  const target = document.getElementById(resultsId)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}

function startSearch() {
  if (window.matchMedia('(max-width: 820px)').matches) {
    void openDialog('filters')
    return
  }
  const panel = document.getElementById(resultsId)?.parentElement
  panel?.querySelector<HTMLInputElement>('.class-filter-panel input[type="search"]')?.focus()
}

function toggleFavorite(id: string) {
  favorites.value = favorites.value.includes(id) ? favorites.value.filter(item => item !== id) : [...favorites.value, id]
  try { sessionStorage.setItem(historyKey, JSON.stringify(favorites.value)) } catch { /* Keep the session state in memory. */ }
}

async function openDialog(mode: typeof modal.value) {
  if ((mode === 'contact' || mode === 'report') && detail.value) {
    contactChannel.value = ''
    reportReason.value = ''
    message.value = ''
    statusText.value = ''
    void router.push({ query: { ...route.query, listing: detail.value.id, action: mode } })
    return
  }
  modal.value = mode
  message.value = ''
  statusText.value = ''
  if (mode === 'filters') {
    draft.value = { ...filters.value }
    rangeError.value = false
  }
  await nextTick()
  dialog.value?.showModal()
}

function submitMessage() {
  if (!detail.value || !message.value.trim()) return
  if (modal.value === 'report' && !reported.value.includes(detail.value.id)) reported.value.push(detail.value.id)
  statusText.value = labels.value.localSaved
  message.value = ''
  dialog.value?.close()
}

function submitWorkflow() {
  if (!detail.value || !requestedAction.value) return
  if (requestedAction.value === 'contact' && (!contactChannel.value.trim() || message.value.trim().length < 5)) return
  if (requestedAction.value === 'report' && (!reportReason.value || message.value.trim().length < 5)) return
  if (requestedAction.value === 'report' && !reported.value.includes(detail.value.id)) reported.value.push(detail.value.id)
  statusText.value = labels.value.localSaved
  message.value = ''
  contactChannel.value = ''
  reportReason.value = ''
}
</script>

<template>
  <DefineFilters>
    <form class="class-filter-form" @submit.prevent="applyFilters">
      <label class="class-filter-search">
        <span>{{ t('common.gameAccountSearch') }}</span>
        <input v-model="draft.query" type="search" :placeholder="t('common.gameAccountSearch')" maxlength="120">
      </label>
      <label>{{ t('common.gameAccountGameFilter') }}
        <select v-model="draft.gameId"><option value="">{{ t('common.all') }}</option><option v-for="game in classifiedGames" :key="game.id" :value="game.id">{{ game.name }}</option></select>
      </label>
      <div class="class-filter-pair">
        <label>{{ t('common.gameAccountRankFilter') }}
          <select v-model="draft.rank" :disabled="!ranks.length"><option value="">{{ t('common.all') }}</option><option v-for="rank in ranks" :key="rank" :value="rank">{{ rank }}</option></select>
        </label>
        <label>{{ t('ui.region') }}
          <select v-model="draft.region"><option value="">{{ t('common.all') }}</option><option v-for="region in regions" :key="region" :value="region">{{ region }}</option></select>
        </label>
      </div>
      <label>{{ t('common.gameAccountCurrency') }}
        <select v-model="draft.currency"><option value="">{{ t('common.all') }}</option><option v-for="currency in classifiedCurrencies" :key="currency">{{ currency }}</option></select>
      </label>
      <div v-for="range in ranges" :key="range[0].key" class="class-filter-pair">
        <label v-for="bound in range" :key="bound.key">{{ t('common.gameAccount' + bound.name) }}
          <input :value="draft[bound.key]" type="number" min="0" :step="bound.key.endsWith('Price') ? '.01' : '1'" :inputmode="bound.key.endsWith('Price') ? 'decimal' : 'numeric'" @input="draft[bound.key] = ($event.target as HTMLInputElement).value">
        </label>
      </div>
      <p v-if="rangeError" class="class-filter-error" role="alert">{{ labels.invalidRange }}</p>
      <div class="class-filter-actions">
        <button type="submit" class="class-btn class-btn--primary"><Search :size="16" aria-hidden="true" />{{ t('common.gameAccountApplyFilters') }}</button>
        <button type="button" class="class-btn" @click="resetFilters"><RotateCcw :size="16" aria-hidden="true" />{{ t('common.gameAccountResetFilters') }}</button>
      </div>
    </form>
  </DefineFilters>

  <DefineCard v-slot="{ item }">
    <article class="class-card" :data-listing="item.id" :data-game="item.gameId">
      <div class="class-card-head">
        <span class="class-card-label">{{ localizedSample }}</span>
        <button type="button" class="class-favorite" :aria-label="t('customer.wishlist') + ' · ' + item.title" :aria-pressed="favorites.includes(item.id)" @click="toggleFavorite(item.id)"><Heart :size="17" aria-hidden="true" /></button>
      </div>
      <GameTypographyCover class="class-card-image" :name="gameOptions.get(item.gameId)?.catalogName ?? item.gameId" />
      <div class="class-card-body">
        <h3 lang="th">{{ item.title }}</h3>
        <p class="class-card-game"><Gamepad2 :size="13" aria-hidden="true" /><bdi>{{ gameOptions.get(item.gameId)?.name }}</bdi></p>
        <ul class="class-card-meta">
          <li v-if="item.rank"><Trophy :size="12" aria-hidden="true" />{{ t('common.gameAccountRankFilter') }} <bdi>{{ item.rank }}</bdi></li>
          <li><Star :size="12" aria-hidden="true" />{{ t('common.gameAccountLevel') }} {{ number.format(item.level) }}</li>
          <li><Shirt :size="12" aria-hidden="true" />{{ t('common.gameAccountSkinCount') }} {{ number.format(item.skinCount) }}</li>
          <li><bdi>{{ item.region }}</bdi></li>
        </ul>
        <div class="class-card-footer">
          <strong class="class-card-price"><bdi>{{ price(item) }}</bdi></strong>
          <LocaleLink class="class-btn" :to="marketLink('details', item.id)" :aria-label="t('common.details') + ' · ' + item.title">{{ t('common.details') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
        </div>
      </div>
    </article>
  </DefineCard>

  <section class="class-market" :aria-labelledby="headingId">
    <template v-if="!detailRequested">
      <header class="class-hero class-hero--art">
        <img class="class-hero-art" :src="marketplaceHero" alt="" width="2172" height="724" decoding="async" fetchpriority="high">
        <div class="class-hero-copy">
          <span class="class-hero-brand"><Gamepad2 :size="16" aria-hidden="true" />{{ brandName }}</span>
          <h1 :id="headingId">{{ t('common.gameAccountsTitle') }}</h1>
          <p>{{ labels.intro }}</p>
          <div class="class-hero-actions">
            <button type="button" class="class-btn class-btn--primary" @click="startSearch"><Search :size="16" aria-hidden="true" />{{ t('common.gameAccountSearch') }}</button>
            <button type="button" class="class-btn" @click="openDialog('safety')"><ShieldCheck :size="16" aria-hidden="true" />{{ labels.safety }}</button>
          </div>
        </div>
      </header>
      <section class="class-games" :aria-label="labels.gameRail">
        <h2 class="class-section-heading"><Gamepad2 :size="22" aria-hidden="true" />{{ labels.gameRail }}</h2>
        <div class="class-game-rail">
          <button type="button" data-game="all" class="class-game-card" :aria-pressed="!filters.gameId" @click="chooseGame('')">
            <span class="class-game-thumb class-game-thumb--all" aria-hidden="true">{{ number.format(classifiedGames.length) }}</span>
            <strong class="class-game-name">{{ t('common.all') }}</strong>
          </button>
          <button v-for="game in classifiedGames" :key="game.id" type="button" :data-game="game.id" class="class-game-card" :aria-pressed="filters.gameId === game.id" @click="chooseGame(game.id)">
            <GameTypographyCover class="class-game-thumb" :name="game.catalogName" compact />
            <strong class="class-game-name"><bdi>{{ game.name }}</bdi></strong>
          </button>
        </div>
      </section>

      <div class="class-workspace">
        <aside class="class-filter-panel" :aria-label="t('socialCatalog.003')"><FilterFields /></aside>
        <section :id="resultsId" class="class-results" tabindex="-1">
          <p class="class-notice"><ShieldCheck :size="22" aria-hidden="true" />{{ labels.sampleNotice }}</p>
          <div class="class-results-head">
            <div>
              <h2 class="class-section-heading"><Flame :size="21" aria-hidden="true" />{{ savedOnly ? t('customer.wishlist') : filters.sort === 'latest' ? labels.featured : labels.listings }}</h2>
              <p aria-live="polite">{{ number.format(result.total) }} {{ labels.listings }}</p>
            </div>
            <div class="class-results-tools">
              <button type="button" class="class-btn class-mobile-filters" @click="openDialog('filters')"><SlidersHorizontal :size="16" aria-hidden="true" />{{ t('socialCatalog.003') }}</button>
              <LocaleLink class="class-btn" :to="marketLink(savedOnly ? 'listings' : 'favorites')"><Heart :size="16" aria-hidden="true" />{{ savedOnly ? t('common.all') : t('customer.wishlist') }}</LocaleLink>
              <label class="class-sort"><span>{{ labels.sort }}</span>
                <select :value="filters.sort" @change="sortBy"><option v-for="option in sortOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select>
              </label>
            </div>
          </div>
          <p v-if="showCurrencyOrder" class="class-currency-order">{{ t('common.gameAccountCurrency') }} · THB → USD → EUR</p>
          <div v-if="result.items.length" class="class-listings"><ListingCard v-for="item in result.items" :key="item.id" :item="item" /></div>
          <div v-else class="class-empty"><Search :size="26" aria-hidden="true" /><p>{{ t('common.gameAccountsUnavailable') }}</p><button type="button" class="class-btn" @click="resetFilters">{{ t('common.gameAccountResetFilters') }}</button></div>
          <nav v-if="result.totalPages > 1" class="class-pagination" :aria-label="t('common.gameAccountPagination')">
            <button type="button" class="class-btn" :aria-label="t('common.gameAccountPreviousPage')" :disabled="result.page === 1" @click="goToPage(result.page - 1)"><ChevronLeft :size="17" aria-hidden="true" /></button>
            <button v-for="page in currentPageNumbers" :key="page" type="button" class="class-btn" :aria-current="page === result.page ? 'page' : undefined" @click="goToPage(page)">{{ number.format(page) }}</button>
            <button type="button" class="class-btn" :aria-label="t('common.gameAccountNextPage')" :disabled="result.page === result.totalPages" @click="goToPage(result.page + 1)"><ChevronRight :size="17" aria-hidden="true" /></button>
          </nav>
          <LocaleLink v-if="!previewPage" class="class-published" :to="{ path: '/game-accounts', query: { view: 'published' } }">{{ labels.published }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
        </section>
      </div>
    </template>

    <template v-else-if="detail && requestedAction">
      <LocaleLink class="class-btn class-back" :to="marketLink('details', detail.id)"><ArrowLeft :size="16" aria-hidden="true" />{{ t('common.details') }}</LocaleLink>
      <header class="class-workflow-header">
        <h1 :id="headingId" tabindex="-1">{{ requestedAction === 'contact' ? (locale === 'th' ? 'ติดต่อผู้ลงประกาศ' : 'Contact Seller') : (locale === 'th' ? labels.report : 'Report Listing') }}</h1>
        <p>{{ requestedAction === 'contact' ? 'Contact Seller' : 'Report Listing' }}</p>
      </header>
      <div class="class-workflow-layout">
        <form class="class-workflow-form" @submit.prevent="submitWorkflow">
          <template v-if="requestedAction === 'contact'">
            <label>{{ locale === 'th' ? 'ชื่อผู้ลงประกาศ' : 'Seller name' }}<input :value="detail.seller" readonly></label>
            <label>{{ locale === 'th' ? 'ช่องทางติดต่อ' : 'Contact channel' }}<input v-model.trim="contactChannel" required maxlength="120" :placeholder="locale === 'th' ? 'ช่องทางติดต่อ' : 'Contact channel'"></label>
            <label>{{ locale === 'th' ? 'ข้อความถึงผู้ลงประกาศ' : 'Message to seller' }}<textarea v-model.trim="message" required minlength="5" maxlength="300" rows="3" :placeholder="locale === 'th' ? 'ข้อความถึงผู้ลงประกาศ' : 'Message to seller'"></textarea></label>
          </template>
          <template v-else>
            <label>{{ locale === 'th' ? 'เหตุผลในการรายงาน' : 'Report reason' }}<select v-model="reportReason" required><option value="">{{ locale === 'th' ? 'เลือกเหตุผลในการรายงาน' : 'Select a reason' }}</option><option value="misleading">{{ locale === 'th' ? 'ข้อมูลประกาศไม่ถูกต้อง' : 'Misleading listing' }}</option><option value="suspicious">{{ locale === 'th' ? 'ประกาศน่าสงสัย' : 'Suspicious listing' }}</option><option value="other">{{ locale === 'th' ? 'อื่น ๆ' : 'Other' }}</option></select></label>
            <label>{{ locale === 'th' ? 'รายละเอียดเพิ่มเติม' : 'Additional details' }}<textarea v-model.trim="message" required minlength="5" maxlength="500" rows="3" :placeholder="locale === 'th' ? 'รายละเอียดเพิ่มเติม' : 'Additional details'"></textarea></label>
            <label>{{ locale === 'th' ? 'หลักฐานอ้างอิง' : 'Reference evidence' }}<input type="url" maxlength="500" :placeholder="locale === 'th' ? 'หลักฐานอ้างอิง' : 'Reference evidence'"></label>
          </template>
          <p class="class-workflow-note">{{ labels.sampleNotice }}</p>
          <p v-if="statusText" class="class-workflow-status" role="status">{{ statusText }}</p>
          <button type="submit" class="class-btn class-btn--primary">{{ requestedAction === 'contact' ? (locale === 'th' ? 'บันทึกข้อความตัวอย่าง' : 'Save sample message') : (locale === 'th' ? 'ส่งรายงานตัวอย่าง' : 'Submit sample report') }}</button>
        </form>
        <aside class="class-workflow-aside"><h2>{{ locale === 'th' ? 'ข้อควรทราบ' : 'Before you continue' }}</h2><p>{{ requestedAction === 'contact' ? labels.contactRule : (locale === 'th' ? 'รายงานนี้เป็นข้อมูลตัวอย่างสำหรับตรวจสอบหน้าจอ ไม่มีการส่งข้อมูลออกจากเว็บไซต์' : 'This is a local sample report. No information is sent outside the site.') }}</p><LocaleLink class="class-btn" to="/help">{{ t('common.help') }}</LocaleLink></aside>
      </div>
    </template>

    <template v-else-if="detail">
      <LocaleLink class="class-btn class-back" :to="marketLink('listings')"><ArrowLeft :size="16" aria-hidden="true" />{{ t('common.gameAccountsTitle') }}</LocaleLink>
      <header class="class-detail-header">
        <p><bdi>{{ gameOptions.get(detail.gameId)?.name }}</bdi> · {{ localizedSample }}</p>
        <h1 :id="headingId" tabindex="-1" lang="th">{{ detail.title }}</h1>
        <p><time :datetime="detail.listedAt">{{ date.format(new Date(detail.listedAt)) }}</time> · {{ labels[detail.status] }}</p>
      </header>
      <div class="class-detail-layout">
        <div class="class-detail-main">
          <section class="class-gallery" :aria-label="labels.gallery">
            <button type="button" class="class-gallery-stage" :aria-label="labels.gallery" @click="openDialog('gallery')">
              <GameTypographyCover :name="gameOptions.get(detail.gameId)?.catalogName ?? detail.gameId" />
              <span><ZoomIn :size="18" aria-hidden="true" />{{ labels.gallery }}</span>
            </button>
          </section>
          <section class="class-detail-info">
            <h2>{{ labels.listingInfo }}</h2>
            <dl class="class-detail-facts">
              <div v-if="detail.rank"><dt>{{ t('common.gameAccountRankFilter') }}</dt><dd><bdi>{{ detail.rank }}</bdi></dd></div>
              <div><dt>{{ t('common.gameAccountLevel') }}</dt><dd>{{ number.format(detail.level) }}</dd></div>
              <div><dt>{{ t('ui.region') }}</dt><dd><bdi>{{ detail.region }}</bdi></dd></div>
              <div><dt>{{ t('common.gameAccountSkinCount') }}</dt><dd>{{ number.format(detail.skinCount) }}</dd></div>
              <div v-if="detail.characterCount !== null"><dt>{{ labels.characters }}</dt><dd>{{ number.format(detail.characterCount) }}</dd></div>
            </dl>
            <p lang="th">{{ detail.description }}</p>
            <ul lang="th"><li v-for="item in detail.items" :key="item">{{ item }}</li></ul>
          </section>
        </div>
        <aside class="class-detail-aside">
          <p>{{ localizedSample }}</p>
          <strong class="class-card-price"><bdi>{{ price(detail) }}</bdi></strong>
          <p><bdi>{{ detail.seller }}</bdi> · {{ labels[detail.status] }}</p>
          <button type="button" class="class-btn class-btn--primary class-contact" @click="openDialog('contact')"><ArrowRight :size="17" aria-hidden="true" />{{ t('common.gameAccountContactSeller') }} · {{ localizedSample }}</button>
          <button type="button" class="class-btn class-detail-favorite" :aria-pressed="favorites.includes(detail.id)" @click="toggleFavorite(detail.id)"><Heart :size="17" aria-hidden="true" />{{ t('customer.wishlist') }}</button>
          <button type="button" class="class-btn class-report" :disabled="reported.includes(detail.id)" @click="openDialog('report')"><Flag :size="17" aria-hidden="true" />{{ labels.report }}</button>
          <p v-if="statusText" role="status">{{ statusText }}</p>
          <div class="class-notice"><ShieldCheck :size="21" aria-hidden="true" /><div><strong>{{ labels.safety }}</strong><p>{{ labels.contactRule }}</p></div></div>
        </aside>
      </div>
      <section v-if="related.length" class="class-related"><h2 class="class-section-heading"><Sparkles :size="20" aria-hidden="true" />{{ labels.related }}</h2><div class="class-listings"><ListingCard v-for="item in related" :key="item.id" :item="item" /></div></section>
    </template>
    <section v-else class="class-empty"><h1 :id="headingId">{{ t('common.gameAccountsTitle') }}</h1><p>{{ t('common.gameAccountsUnavailable') }}</p><LocaleLink class="class-btn" :to="marketLink('listings')">{{ t('common.backHome') }}</LocaleLink></section>

    <dialog ref="dialog" class="class-modal" :class="{ 'class-filter-dialog': modal === 'filters' }" :aria-labelledby="dialogTitleId" @click.self="dialog?.close()">
      <div class="class-modal-body">
        <div class="class-modal-head">
          <h2 :id="dialogTitleId">{{ modal === 'filters' ? t('socialCatalog.003') : modal === 'gallery' ? labels.gallery : modal === 'contact' ? t('common.gameAccountContactSeller') : modal === 'report' ? labels.report : labels.safety }}</h2>
          <button type="button" class="class-btn" :aria-label="t('common.close')" @click="dialog?.close()"><X :size="20" aria-hidden="true" /></button>
        </div>
        <FilterFields v-if="modal === 'filters'" />
        <template v-else-if="modal === 'gallery' && detail">
          <GameTypographyCover class="class-dialog-cover" :name="gameOptions.get(detail.gameId)?.catalogName ?? detail.gameId" />
        </template>
        <form v-else-if="modal === 'contact' || modal === 'report'" class="class-modal-form" @submit.prevent="submitMessage">
          <p>{{ labels.sampleNotice }}</p>
          <p v-if="modal === 'contact'"><bdi>{{ detail?.seller }}</bdi> · {{ labels.contactRule }}</p>
          <label>{{ t('common.details') }}<textarea v-model="message" required maxlength="300" rows="4"></textarea></label>
          <button type="submit" class="class-btn class-btn--primary" :disabled="!message.trim()">{{ t('ui.send') }} · {{ localizedSample }}</button>
        </form>
        <p v-else>{{ labels.contactRule }}</p>
      </div>
    </dialog>
  </section>
</template>

<style src="../../../assets/css/game-account-classifieds.css"></style>
<style scoped>
.class-workflow-header { padding: 1rem 1.25rem; border: 1px solid var(--border); border-radius: .8rem; color: var(--ink); background: linear-gradient(115deg, color-mix(in srgb, var(--link) 8%, var(--surface-raised)), var(--surface-raised)); }
.class-workflow-header h1,.class-workflow-header p,.class-workflow-aside h2,.class-workflow-aside p { margin: 0; }
.class-workflow-header h1 { font-size: clamp(1.5rem, 2.5vw, 2rem); }
.class-workflow-header p { margin-top: .25rem; color: var(--secondary); }
.class-workflow-layout { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(14rem, 1fr); gap: .8rem; align-items: start; }
.class-workflow-form,.class-workflow-aside { display: grid; gap: .7rem; padding: .9rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--surface-raised); }
.class-workflow-form label { display: grid; gap: .3rem; font-weight: 650; }
.class-workflow-form :is(input,select,textarea) { width: 100%; min-height: 2.6rem; padding: .55rem .65rem; border: 1px solid var(--border); border-radius: .45rem; color: var(--ink); background: var(--surface); font: inherit; }
.class-workflow-form textarea { min-height: 5rem; resize: vertical; }
.class-workflow-form input[readonly] { background: color-mix(in srgb, var(--link) 4%, var(--surface)); }
.class-workflow-note { margin: 0; padding: .6rem .7rem; border-inline-start: 3px solid var(--link); border-radius: .3rem; color: var(--secondary); background: color-mix(in srgb, var(--link) 8%, var(--surface)); }
.class-workflow-status { margin: 0; color: var(--success, #16845b); }
.class-workflow-aside p { color: var(--secondary); line-height: 1.6; }
@media (max-width: 700px) { .class-workflow-layout { grid-template-columns: 1fr; } }
</style>
