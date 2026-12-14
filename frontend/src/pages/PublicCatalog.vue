<script setup lang="ts">
import { useDuplicateGameNames } from '../services/game-name-index'
import './topup-selector.css'
import { computed, defineAsyncComponent, nextTick, onMounted, ref, watch } from 'vue'
import { Check, ChevronRight, Clock3, Gamepad2, Info, PackageOpen, Search } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { usePublicData, type PublicData } from '../public-data'
import { api, money, type Game } from '../services/api'
import { revealFocusedGame } from '../services/game-rail'
import { thaiDate } from '../services/market'
import { syncLabel, syncedPackagesLabel, unavailableLabel } from '../services/sample-label'
import { publicDetailRoute } from '../services/storefront-search'
import MediaCover from '../components/MediaCover.vue'
import MarketHero from '../components/MarketHero.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import { Button } from '../components/ui/button'
const ServicePreviewDialog = defineAsyncComponent(() => import('../components/ServicePreviewDialog.vue'))

interface Item { id: number | string; name: string; category: string | null; source: string; price: number | null; synced_packages?: number | null; platform?: string; unit?: string; image?: string | null; image_alt?: string | null; image_credit?: string | null; localized_slug?: string }
const props = defineProps<{ domain: 'games' | 'services'; signedIn?: boolean; catalogFallback?: PublicData['catalog'] }>()
const { t, locale } = useI18n()
const route = useRoute()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const category = ref('')
const snapshot = usePublicData()
const fetchedCatalog = ref<PublicData['catalog']>()
const catalogData = computed(() => snapshot.value?.catalog ?? props.catalogFallback ?? fetchedCatalog.value)
const rows = computed<Item[] | undefined>(() => catalogData.value?.[props.domain] as Item[] | undefined)
const termSync = computed(() => props.domain === 'games' ? catalogData.value?.term_sync : undefined)
const error = ref('')
const picked = ref<Item>()
const detail = ref<Pick<Game, 'description' | 'packages' | 'assets' | 'image' | 'image_alt' | 'image_credit'> & { synced_packages?: number | null }>()
const banner = computed(() => detail.value?.assets?.find(asset => asset.role === 'banner'))
const selectedCover = computed(() => detail.value?.image === undefined ? picked.value : detail.value)
const packageId = ref<number>()
const detailError = ref('')
const unavailableGameIds = ref<Set<string>>(new Set())
const staleGameNotice = ref(false)
const open = ref(false)
const expanded = ref(false)
const panel = ref<HTMLElement>()
const gameRail = ref<HTMLElement>()
let revision = 0

const catalog = computed(() => props.signedIn || termSync.value ? rows.value?.filter(row => row.source === 'live') : rows.value)
const visible = computed(() => catalog.value?.filter(x => (!category.value || (x.category || x.platform) === category.value) && [x.name,x.category,x.platform].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())) || [])
const categories = computed(() => [...new Set(catalog.value?.map(x => x.category || x.platform).filter((x): x is string => !!x) || [])])
const isDuplicateGame = useDuplicateGameNames(catalog)
const gameRoute = computed(() => picked.value && publicDetailRoute('games', picked.value.id, picked.value.localized_slug))
const packageRoute = computed(() => gameRoute.value && {
  ...gameRoute.value, hash: packageId.value ? '#package-' + packageId.value : '',
})
const syncedPackageCount = computed(() => picked.value?.synced_packages ?? detail.value?.synced_packages ?? 0)

function resetSelection() {
  revision++
  picked.value = undefined
  packageId.value = undefined
  detail.value = undefined
  detailError.value = ''
  staleGameNotice.value = false
}

async function pick(item: Item, focus = true, restorePackageFromRoute = false) {
  if (props.domain === 'games' && unavailableGameIds.value.has(String(item.id))) return
  const showPanel = focus && (expanded.value || !!termSync.value)
  expanded.value = false
  const needsDetail = item.id !== picked.value?.id || !!detailError.value
  if (needsDetail) {
    resetSelection()
    picked.value = item
  }
  if (showPanel) void nextTick(() => panel.value?.focus())
  if (!needsDetail) return
  const request = revision
  try {
    const data = await api<Game>('market/games/' + item.id)
    if (request !== revision) return
    if (!data || String(data.id) !== String(item.id) || !Array.isArray(data.packages)) {
      detailError.value = t('common.loadError')
      return
    }
    detail.value = data
    const routePackageId = restorePackageFromRoute
      ? /^#package-(\d+)$/.exec(route.hash)?.[1]
      : undefined
    packageId.value = data.packages.find(pack => String(pack.id) === routePackageId)?.id
      ?? data.packages[0]?.id
  } catch (failure) {
    if (request !== revision) return
    if ((failure as Error & { status?: number }).status === 404) {
      unavailableGameIds.value = new Set([...unavailableGameIds.value, String(item.id)])
      resetSelection()
      staleGameNotice.value = true
      return
    }
    detailError.value = (failure as Error).message
  }
}

function selectInitialGame() {
  if (props.domain !== 'games') return
  resetSelection()
  const requestedId = typeof route.query.game === 'string' ? route.query.game : ''
  const requested = requestedId ? visible.value.find(item => String(item.id) === requestedId) : undefined
  if (requestedId && (!requested || unavailableGameIds.value.has(String(requested.id)))) {
    staleGameNotice.value = true
    return
  }
  const selected = requested
    ?? visible.value.find(item => item.price !== null && !unavailableGameIds.value.has(String(item.id)))
    ?? visible.value.find(item => (item.synced_packages ?? 0) > 0 && !unavailableGameIds.value.has(String(item.id)))
  if (selected) void pick(selected, false, Boolean(route.hash))
}

function resetGameRailPosition() {
  void nextTick(() => {
    if (props.domain === 'games' && gameRail.value) gameRail.value.scrollLeft = 0
  })
}

onMounted(async () => {
  resetGameRailPosition()
  if (!catalogData.value) {
    try {
      fetchedCatalog.value = await api<PublicData['catalog']>('market/catalog')
    } catch (failure) {
      if (!catalogData.value) error.value = (failure as Error).message
    }
  } else {
    selectInitialGame()
  }
})
watch(() => route.path, resetGameRailPosition)
watch(catalogData, data => {
  if (data) error.value = ''
  selectInitialGame()
})
watch(() => route.query.game, () => { void nextTick(selectInitialGame) })
watch(() => route.query.q, value => { query.value = typeof value === 'string' ? value : '' })
watch(visible, items => {
  if (props.domain === 'games' && picked.value && !items.includes(picked.value)) resetSelection()
})
</script>

<template>
  <MarketHero v-if="!signedIn" :class="{ 'topup-hero': domain === 'games' }"
    :market="domain === 'games' ? 'games' : 'social'"
    :title="snapshot?.translation?.title || $t('common.' + domain)"
    :description="termSync ? undefined : domain === 'games' ? $t('publicCatalog.001') : $t('publicCatalog.002')" />
  <div :class="domain === 'games' ? 'topup-chooser public-topup-chooser' : 'service-catalog-contents'">
    <p v-if="termSync?.at" class="catalog-sync">
      <Clock3 :size="16" aria-hidden="true" />
      {{ syncLabel(locale) }} <time :datetime="termSync.at">{{ thaiDate(termSync.at) }}</time>
    </p>
    <div class="catalog-tools">
      <label>
        <span class="sr-only">{{ domain === 'games' ? $t('ui.searchGames') : $t('socialCatalog.searchLabel') }}</span>
        <Search :size="18" aria-hidden="true" />
        <input v-model="query" type="search" :placeholder="$t(domain === 'games' ? 'ui.searchGames' : 'publicCatalog.003')">
      </label>
      <label v-if="categories.length" class="catalog-category">
        <span>{{ $t('portal.014') }}</span>
        <select v-model="category"><option value="">{{ $t('common.all') }}</option><option v-for="c in categories" :key="c">{{ c }}</option></select>
      </label>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!rows" role="status">{{ $t('publicCatalog.004') }}</p>
    <div class="section-heading" :class="{ 'topup-game-heading': domain === 'games' }">
      <h2><Gamepad2 v-if="domain === 'games'" aria-hidden="true" />{{ domain === 'games' ? $t('common.cta') : $t('publicCatalog.006') }}</h2>
      <button v-if="domain === 'games' && visible.length > 1" type="button" :aria-expanded="expanded" aria-controls="game-options" @click="expanded = !expanded">
        {{ expanded ? $t('common.close') : $t('ui.viewAll') }} <ChevronRight :size="17" aria-hidden="true" />
      </button>
      <span v-else-if="domain === 'services'">{{ visible.length }} {{ $t('assetManager.002') }}</span>
    </div>
    <p v-if="domain === 'games' && route.query.game && visible.length && !picked" role="status">{{ $t('games.004') }}</p>
    <p v-else-if="domain === 'games' && staleGameNotice" role="status">{{ $t('games.004') }}</p>
    <p v-else-if="domain === 'games' && !route.query.game && !picked && visible.length && !visible.some(item => item.price !== null && !unavailableGameIds.has(String(item.id)))" role="status">{{ $t('games.004') }}</p>
    <section id="game-options" ref="gameRail" :aria-label="domain === 'games' ? $t('common.cta') : $t('publicCatalog.006')" :class="domain === 'games' ? ['game-options', { expanded }] : 'game-card-grid'"
      @focusin="domain === 'games' && revealFocusedGame($event)">
      <article v-for="item in visible" :key="item.id" :class="{ 'topup-game-card': domain === 'games', 'visual-card': domain === 'services' }">
        <template v-if="domain === 'games'">
          <button type="button" :disabled="unavailableGameIds.has(String(item.id))" :aria-label="item.name + (isDuplicateGame(item.name) ? ' #' + item.id : '')" :title="item.name" :aria-pressed="picked?.id === item.id" @click="pick(item)">
            <div class="topup-game-icon">
              <MediaCover class="topup-game-cover" :src="item.image" :alt="item.image_alt" :title="item.name"
                :credit="item.image_credit" variant="game" :sizes="expanded ? 'auto, (max-width: 540px) 46vw, 11rem' : 'auto, (max-width: 680px) 4.4rem, 7rem'" compact-missing />
              <Gamepad2 class="topup-cover-fallback" aria-hidden="true" />
              <Check v-if="picked?.id === item.id" class="chosen" aria-hidden="true" />
            </div>
            <strong dir="auto">{{ item.name }}</strong>
            <small v-if="isDuplicateGame(item.name)" dir="auto">#{{ item.id }}<template v-if="item.category"> · {{ item.category }}</template></small>
            <small v-if="unavailableGameIds.has(String(item.id))" class="topup-card-availability">{{ $t('games.004') }}</small>
            <small v-else-if="item.price !== null" class="topup-card-availability">{{ $t('common.fromPrice') }} {{ money(item.price) }}</small>
            <small v-else-if="(item.synced_packages ?? 0) > 0" class="topup-card-availability synced-package-status">{{ syncedPackagesLabel(locale, item.synced_packages!) }}</small>
            <small v-else class="topup-card-availability">{{ termSync ? unavailableLabel(locale) : $t('publicCatalog.008') }}</small>
          </button>
          <LocaleLink v-if="expanded && !unavailableGameIds.has(String(item.id))" :to="publicDetailRoute('games', item.id, item.localized_slug)">{{ $t('common.details') }}<span class="sr-only"> {{ item.name }} #{{ item.id }}</span></LocaleLink>
        </template>
        <template v-else>
          <MediaCover :src="item.image" :alt="item.image_alt" :title="item.name" :credit="item.image_credit || undefined" :kind="item.platform" />
          <div class="visual-card-body">
            <h2>{{ item.name }}</h2><p>{{ item.category }}</p>
            <p v-if="item.price !== null">{{ $t('publicCatalog.007') }} {{ money(item.price) }} {{ item.unit ? '/ ' + item.unit : '' }}</p>
            <p v-else>{{ $t('publicCatalog.008') }}</p>
            <Button class="mt-3 w-full" variant="outline" @click="picked = item; open = true">{{ $t('publicCatalog.010') }}</Button>
          </div>
        </template>
      </article>
    </section>
  </div>
  <div v-if="domain === 'games' && rows && !visible.length" class="empty-panel">
    <p role="status">{{ catalog?.length ? $t('publicCatalog.011') : $t('ui.noGames') }}</p>
    <button v-if="query || category" type="button" @click="query = ''; category = ''">{{ $t('ui.clearSearch') }}</button>
  </div>
  <EmptyPanel v-else-if="rows && !visible.length" :title="$t('publicCatalog.011')" :description="$t('publicCatalog.012')" to="/games" :action="$t('publicCatalog.013')" />
  <div v-if="domain === 'games' && picked" class="topup-flow public-topup-flow">
    <ol class="topup-steps" role="list" :aria-label="$t('common.guides')">
      <li :aria-current="!detail ? 'step' : undefined"><span class="topup-step-number" aria-hidden="true">1</span><Gamepad2 aria-hidden="true" />{{ $t('common.cta') }}</li>
      <li :aria-current="detail ? 'step' : undefined"><span class="topup-step-number" aria-hidden="true">2</span><PackageOpen aria-hidden="true" />{{ $t(detail?.packages.length ? 'storefront.014' : 'ui.package') }}</li>
      <li><span class="topup-step-number" aria-hidden="true">3</span><Info aria-hidden="true" />{{ $t('common.details') }}</li>
    </ol>
    <section ref="panel" tabindex="-1" class="surface topup-selection topup-panel" aria-labelledby="selected-game">
      <header class="topup-game-summary" :class="{ 'has-summary-banner': banner }">
        <MediaCover v-if="selectedCover?.image || !banner" class="selected-cover topup-summary-cover" :src="selectedCover?.image"
          :alt="selectedCover?.image_alt" :title="picked.name" :credit="selectedCover?.image_credit" variant="game" sizes="auto, 6rem" compact-missing />
        <div class="topup-summary-copy">
          <h2 id="selected-game" dir="auto">{{ picked.name }}</h2>
          <small v-if="isDuplicateGame(picked.name)" dir="auto">#{{ picked.id }}<template v-if="picked.category"> · {{ picked.category }}</template></small>
          <p v-if="detail?.description" dir="auto">{{ detail.description }}</p>
        </div>
        <MediaCover v-if="banner" class="game-banner topup-summary-banner" :src="banner.url" :alt="banner.alt" :title="picked.name"
          :credit="banner.owner_name" variant="banner" sizes="auto, (max-width: 680px) 7.5rem, 22rem" compact-missing />
      </header>
      <div v-if="detailError"><p role="alert">{{ detailError }}</p><button type="button" @click="pick(picked)">{{ $t('ui.retry') }}</button></div>
      <p v-else-if="!detail" role="status">{{ $t('publicCatalog.016') }}</p>
      <template v-else>
        <fieldset v-if="detail.packages.length" class="topup-fieldset">
          <legend class="topup-step-label"><span class="topup-step-number" aria-hidden="true">2</span>{{ $t('storefront.014') }}</legend>
          <div class="package-options">
            <div v-for="pack in detail.packages" :key="pack.id" class="topup-package">
              <input :id="'topup-package-' + pack.id" v-model="packageId" class="sr-only" type="radio" name="topup-package" :value="pack.id">
              <div class="topup-package-media">
                <MediaCover v-if="pack.image" :src="pack.image" :alt="pack.image_alt" :title="pack.name" :credit="pack.image_credit"
                  sizes="auto, (max-width: 540px) 45vw, 12rem" contain compact-missing />
                <PackageOpen v-else :size="26" aria-hidden="true" />
                <span class="topup-package-mark" aria-hidden="true"><Check :size="13" /></span>
              </div>
              <label :for="'topup-package-' + pack.id">
                <span dir="auto">{{ pack.name }}</span>
                <strong dir="auto">{{ money(pack.retail) }}</strong>
              </label>
            </div>
          </div>
        </fieldset>
        <div v-else class="topup-package-notice">
          <h3 class="topup-step-label"><span class="topup-step-number" aria-hidden="true">2</span>{{ $t('ui.package') }}</h3>
          <p role="status" :class="{ 'synced-package-status': syncedPackageCount > 0 }">{{ syncedPackageCount > 0 ? syncedPackagesLabel(locale, syncedPackageCount) : termSync ? unavailableLabel(locale) : $t('gameDetail.001') }}</p>
        </div>
      </template>
      <footer class="topup-actions">
        <Button v-if="packageRoute" as-child>
          <LocaleLink class="topup-primary-action" :to="packageRoute"><Info :size="18" aria-hidden="true" />{{ $t('common.details') }} <ChevronRight :size="16" aria-hidden="true" /></LocaleLink>
        </Button>
        <Button v-if="detail?.packages.length && !signedIn && !termSync" as-child variant="outline">
          <LocaleLink :to="{ path: '/login', query: { game: picked.id } }">{{ $t('common.login') }}</LocaleLink>
        </Button>
      </footer>
    </section>
  </div>
  <ServicePreviewDialog v-if="domain === 'services' && picked" v-model:open="open" :picked="picked" />
</template>

<style scoped>
.catalog-tools { min-inline-size: 0; max-inline-size: 100%; }
.catalog-tools > label { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
.catalog-tools > label:first-child { min-block-size: var(--touch-control, 2.75rem); }
.catalog-tools input, .catalog-tools select { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control, 2.75rem); }
.catalog-tools > label:last-child select { flex: 1 1 auto; }
.game-options, .game-card-grid { min-inline-size: 0; max-inline-size: 100%; }
.topup-game-card button { min-block-size: var(--touch-control, 2.75rem); overflow-wrap: anywhere; }
.topup-game-card > a { min-block-size: var(--touch-control, 2.75rem); max-inline-size: 100%; overflow-wrap: anywhere; }
.visual-card, .visual-card-body { min-inline-size: 0; overflow-wrap: anywhere; }
.visual-card-body :deep(button) { min-block-size: var(--touch-control, 2.75rem); white-space: normal; }
.section-heading { flex-wrap: wrap; }
.section-heading h2, .section-heading button { display: inline-flex; gap: .45rem; align-items: center; }
.section-heading h2 svg, .section-heading button { color: var(--electric-strong); }
.section-heading button { border: none; background: transparent; }
.section-heading button[aria-expanded=true] svg { transform: rotate(-90deg); }
.service-catalog-contents { display: contents; }
.catalog-sync { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; margin: 0; color: var(--secondary); font-size: .82rem; }
.catalog-sync svg { color: var(--electric-strong); }
.topup-game-card a { position: relative; display: inline-flex; align-items: center; min-height: 2.75rem; font-size: .8rem; }
.topup-package-notice { display: grid; gap: .25rem; }
.topup-package-notice p { margin: 0; }
.synced-package-status { color: var(--electric-strong); font-size: .78rem; font-weight: 650; }
@media (max-width: 22rem) {
  .catalog-tools > label:first-child { flex-basis: 100%; }
  .topup-game-card strong { font-size: .84rem; }
  .topup-game-card small { font-size: .72rem; }
  .visual-card-body { padding: .65rem; }
}
</style>

<style>
.topup-chooser {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: .55rem;
}
.topup-chooser > p { margin-block: 0; }
.topup-chooser .catalog-tools { gap: .5rem; }
.topup-chooser .catalog-tools > label:first-child { padding-block: 0; }
.topup-chooser .catalog-tools :is(input, select) { min-block-size: var(--touch-control, 2.75rem); }
.topup-chooser .catalog-tools svg { flex: none; color: var(--electric-strong); }
.topup-chooser .topup-game-heading { align-items: center; gap: .15rem .55rem; }
.topup-chooser .topup-game-heading button { margin-inline-start: auto; }
.topup-chooser .topup-game-heading button svg { flex: none; }
.topup-chooser .topup-game-heading button[aria-expanded="true"] svg { transform: rotate(-90deg); }
:root[dir="rtl"] .topup-chooser .topup-game-heading button[aria-expanded="false"] svg,
:root[dir="rtl"] .topup-primary-action .lucide-chevron-right { transform: scaleX(-1); }
.topup-chooser .game-options {
  grid-auto-columns: clamp(4.25rem, 8.65vw, 7.15rem);
  gap: clamp(.5rem, 1.2vw, .95rem);
  padding-block: .35rem .55rem;
}
.topup-chooser .topup-game-card { border: 0; text-align: center; }
.topup-chooser .topup-game-card button {
  padding: .16rem;
  text-align: center;
  justify-items: stretch;
}
.topup-chooser .topup-game-card button[aria-pressed="true"] strong { padding-inline-end: 0; }
.topup-game-icon { position: relative; min-inline-size: 0; }
.topup-game-icon:has(.media-cover--compact) { inline-size: 2.75rem; max-inline-size: 100%; margin-inline: auto; }
.topup-game-icon .topup-game-cover { outline: none; }
.topup-game-icon .media-cover-credit,
.topup-flow .topup-summary-cover .media-cover-credit {
  padding: .12rem .18rem;
  text-align: center;
}
.topup-game-icon .topup-game-cover .media-cover-frame { border-radius: var(--radius-control); }
.topup-game-icon .media-cover--compact > .media-cover-frame {
  aspect-ratio: 1;
  border: 1px solid var(--border);
  background: radial-gradient(ellipse at 75% 15%, var(--electric-glow), transparent 70%), var(--surface-raised);
}
.topup-game-icon .topup-game-cover.media-cover--compact .cover-placeholder {
  position: absolute;
  block-size: 100%;
  padding: 0;
  background: transparent;
}
.topup-game-icon .media-cover--compact .cover-status {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.topup-cover-fallback {
  display: none;
  position: absolute;
  inset: 0;
  margin: auto;
  inline-size: 42%;
  block-size: 42%;
  color: var(--electric-strong);
  pointer-events: none;
}
.topup-game-icon:has(.media-cover--compact) .topup-cover-fallback { display: block; }
.topup-chooser .topup-game-card button[aria-pressed="true"] .topup-game-cover {
  outline: 2px solid var(--electric-strong);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px var(--electric-glow);
}
.topup-game-icon .chosen {
  inline-size: 1.44rem;
  block-size: 1.44rem;
  inset-block-start: .2rem;
  inset-inline-end: .2rem;
}
.topup-chooser .game-options.expanded .topup-game-icon:not(:has(.media-cover--compact)) .cover-status {
  position: static;
  inline-size: auto;
  block-size: auto;
  clip-path: none;
  white-space: normal;
}
.topup-chooser .game-options.expanded .topup-game-icon .cover-placeholder { padding: .3rem; align-items: end; }
.topup-chooser .game-options.expanded .topup-cover-fallback { inset-block-end: 35%; inline-size: 30%; block-size: 30%; }
.topup-flow > .topup-steps li svg { flex: none; inline-size: 1.1rem; color: var(--electric-strong); }
.topup-flow > .topup-panel { gap: .9rem; padding: clamp(.65rem, 1.55vw, 1rem); }
.topup-flow .topup-game-summary {
  gap: .75rem;
  border-radius: var(--radius-card);
  background: radial-gradient(ellipse at 80% 0%, var(--electric-glow), transparent 72%), var(--surface-sunken);
}
.topup-flow .topup-summary-cover { inline-size: clamp(3.45rem, 8vw, 5rem); }
.topup-flow .topup-summary-cover.media-cover--compact { inline-size: min(100%, 7rem); }
.topup-flow .topup-game-summary.has-summary-banner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
}
.topup-flow .has-summary-banner .topup-summary-cover { grid-column: 1; grid-row: 1; order: initial; }
.topup-flow .has-summary-banner .topup-summary-copy { grid-column: 2; grid-row: 1; }
.topup-flow .has-summary-banner:not(:has(.topup-summary-cover)) .topup-summary-copy { grid-column: 1 / -1; }
.topup-flow .has-summary-banner .topup-summary-banner { grid-column: 1 / -1; grid-row: 2; }
.topup-flow .topup-summary-banner > .media-cover-frame { aspect-ratio: 3 / 1; }
.topup-flow .topup-summary-banner.media-cover--compact > .media-cover-frame { aspect-ratio: auto; }
.topup-flow .topup-package {
  display: grid;
  position: relative;
  align-content: start;
  justify-items: stretch;
  grid-template-columns: minmax(0, 1fr);
  gap: .28rem;
  padding: .3rem .3rem .5rem;
  border-radius: .8rem;
  text-align: center;
  box-shadow: var(--shadow-card);
}
.topup-flow .topup-package label { gap: .2rem; padding-inline: .25rem; cursor: pointer; }
.topup-flow .topup-package label::after { content: ""; position: absolute; inset: 0; }
.topup-flow .topup-package strong { font-size: clamp(1rem, 2vw, 1.2rem); }
.topup-package-media {
  position: relative;
  display: grid;
  place-items: center;
  min-block-size: 2.65rem;
  border-radius: var(--radius-control);
  color: #e5f6ff;
  background: radial-gradient(ellipse at 50% 110%, #147ae0, transparent 84%), var(--navy);
}
.topup-flow .topup-package-media .media-cover { aspect-ratio: auto; }
.topup-flow .topup-package .media-cover > .media-cover-frame { flex: none; aspect-ratio: 2.2; }
.topup-flow .topup-package .media-cover--compact > .media-cover-frame { aspect-ratio: auto; }
.topup-package-mark {
  position: absolute;
  inset-block-start: .2rem;
  inset-inline-end: .2rem;
  inline-size: 1.2rem;
  block-size: 1.2rem;
  display: grid;
  place-items: center;
  border: 1px solid #eef6ff;
  border-radius: 50%;
  background: var(--navy);
}
.topup-package-mark svg { visibility: hidden; }
.topup-package:has(input:checked) .topup-package-mark { border-color: white; background: #145dc4; color: white; }
.topup-package:has(input:checked) .topup-package-mark svg { visibility: visible; }
.topup-flow .topup-actions { justify-content: center; }
.topup-flow .topup-primary-action {
  flex: 1 1 min(100%, 16rem);
  max-inline-size: min(100%, 32rem);
  block-size: auto;
  min-block-size: var(--touch-control, 2.75rem);
  border-radius: .75rem;
  font-weight: 700;
  color: white;
  background: linear-gradient(#146add, #174ac9);
}
.topup-flow .topup-actions > a[data-variant="outline"] { block-size: auto; }
@media (min-width: 60rem) {
  .topup-flow .topup-game-summary.has-summary-banner { grid-template-columns: minmax(0, 1.55fr) auto minmax(11rem, 1fr); }
  .topup-flow .has-summary-banner .topup-summary-cover { grid-column: 2; }
  .topup-flow .has-summary-banner .topup-summary-copy,
  .topup-flow .has-summary-banner:not(:has(.topup-summary-cover)) .topup-summary-copy { grid-column: 3; }
  .topup-flow .has-summary-banner .topup-summary-banner { grid-column: 1; grid-row: 1; }
}
@media (max-width: 680px) {
  .topup-chooser .catalog-tools:has(.catalog-category) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(5.5rem, 32%);
  }
  .topup-chooser .catalog-category { position: relative; inline-size: auto; }
  .topup-chooser .catalog-category > span {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .public-topup-chooser { gap: .35rem; }
  .public-topup-chooser .game-options:not(.expanded) {
    grid-auto-columns: clamp(4.5rem, 18vw, 4.8rem);
    gap: .45rem;
    padding-block: var(--topup-rail-padding);
  }
  .public-topup-chooser .game-options:not(.expanded) .topup-game-card button {
    gap: .2rem;
    line-height: 1.25;
  }
  .public-topup-chooser .game-options:not(.expanded) .topup-game-card button > strong {
    margin-block-start: 0;
    font-size: .85rem;
    overflow-wrap: normal;
    word-break: normal;
    hyphens: manual;
  }
  .public-topup-chooser .game-options:not(.expanded) .topup-game-card button > .topup-card-availability {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .public-topup-flow .topup-game-summary,
  .public-topup-flow .topup-game-summary.has-summary-banner {
    display: flex;
    flex-wrap: nowrap;
    gap: .5rem;
  }
  .public-topup-flow .topup-summary-cover {
    flex: 0 0 auto;
    inline-size: clamp(2.65rem, 12vw, 3.8rem);
  }
  .public-topup-flow .topup-summary-copy { flex: 1 1 0; }
  .public-topup-flow .topup-summary-copy p { font-size: .875rem; line-height: 1.4; }
  .public-topup-flow .topup-summary-banner {
    flex: 0 0 clamp(3.5rem, 23vw, 7.5rem);
    overflow: hidden;
  }
  .public-topup-flow .topup-summary-banner > .media-cover-frame { aspect-ratio: 4 / 3; }
  .public-topup-flow .topup-summary-banner .media-cover-frame > .media-cover-image { object-fit: cover; }
  .public-topup-flow :is(.topup-summary-cover, .topup-summary-banner).media-cover--compact { display: none; }
  .topup-flow > .topup-steps { display: none; }
  .topup-flow .topup-primary-action { max-inline-size: none; }
}
</style>
