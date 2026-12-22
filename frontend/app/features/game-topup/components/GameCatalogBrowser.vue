<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronRight, Flame, Gamepad2, Heart, LayoutGrid, ListFilter, Monitor, RotateCcw, Search, Smartphone } from 'lucide-vue-next'
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  featuredPosition, gamePlatforms, gamePublisher, gamePublishers, hasGamePlatform,
  type GameCatalogCard, type GamePlatform,
} from '../services/game-catalog-display'
import GameCatalogGrid from './GameCatalogGrid.vue'

const props = withDefaults(defineProps<{
  items: readonly GameCatalogCard[]
  titleId?: string
  title?: string
  favoriteIds?: readonly string[]
  favoritesOnly?: boolean
  busy?: boolean
  error?: boolean
}>(), { titleId: 'game-catalog-title' })
const query = defineModel<string>('query', { required: true })
defineSlots<{
  action?(props: { game: GameCatalogCard }): unknown
  status?(): unknown
}>()

type View = 'all' | 'popular' | 'favorites' | GamePlatform
type Sort = 'featured' | 'popular' | 'price-ascending' | 'price-descending' | 'name'
const { t, locale } = useI18n()
const local = (thai: string, english: string) => locale.value === 'th' ? thai : english
const number = computed(() => new Intl.NumberFormat(locale.value))
const view = ref<View>(props.favoritesOnly ? 'favorites' : 'all')
const sort = ref<Sort>('featured')
const catalogCategory = ref('')
const platforms = ref<GamePlatform[]>([])
const publishers = ref<string[]>([])
const pricedOnly = ref(false)
const filtersOpen = ref(false)
const filterFieldsId = useId()
const page = ref(1)
const searchInput = ref<HTMLInputElement>()
const pageSize = 10
const catalogCategories = computed(() => [...new Set(props.items.flatMap(game => game.metadata?.trim() || []))])

const platformOptions = computed(() => [
  { id: gamePlatforms[0], label: local('มือถือ', 'Mobile'), icon: Smartphone },
  { id: gamePlatforms[1], label: 'PC', icon: Monitor },
  { id: gamePlatforms[2], label: local('คอนโซล', 'Console'), icon: Gamepad2 },
].map(option => ({ ...option, count: props.items.filter(game => hasGamePlatform(game, option.id)).length })))
const publisherOptions = computed(() => gamePublishers.map(publisher => ({
  publisher,
  count: props.items.filter(game => gamePublisher(game) === publisher).length,
})).filter(option => option.count > 0))
const tabs = computed<{ id: View; label: string; icon: typeof Gamepad2 }[]>(() => [
  { id: 'all', label: t('common.all'), icon: LayoutGrid },
  { id: 'popular', label: local('เกมยอดนิยม', 'Popular games'), icon: Flame },
  ...platformOptions.value.filter(option => option.count).map(({ id, label, icon }) => ({ id, label, icon })),
  ...(props.favoriteIds ? [{ id: 'favorites' as const, label: local('รายการโปรด', 'Favorites'), icon: Heart }] : []),
])
const results = computed(() => {
  const term = query.value.trim().toLocaleLowerCase(locale.value)
  const collator = new Intl.Collator(locale.value)
  return props.items.filter(game => (
    (!term || [game.name, game.metadata, game.note].some(value => value?.toLocaleLowerCase(locale.value).includes(term))) &&
    (view.value !== 'favorites' || props.favoriteIds?.includes(String(game.id))) &&
    (view.value !== 'popular' || !!game.popular) &&
    (!gamePlatforms.some(platform => platform === view.value) || hasGamePlatform(game, view.value as GamePlatform)) &&
    (!platforms.value.length || platforms.value.some(platform => hasGamePlatform(game, platform))) &&
    (!publishers.value.length || publishers.value.some(publisher => gamePublisher(game) === publisher)) &&
    (!catalogCategory.value || game.metadata === catalogCategory.value) &&
    (!pricedOnly.value || game.price !== null)
  )).sort((first, second) => {
    switch (sort.value) {
      case 'popular': return Number(!!second.popular) - Number(!!first.popular) || featuredPosition(first) - featuredPosition(second)
      case 'price-ascending':
      case 'price-descending':
        if (first.price === null) return second.price === null ? 0 : 1
        if (second.price === null) return -1
        return sort.value === 'price-ascending' ? first.price - second.price : second.price - first.price
      case 'name': return collator.compare(first.name, second.name)
      default: return featuredPosition(first) - featuredPosition(second)
    }
  })
})
const pageCount = computed(() => Math.max(1, Math.ceil(results.value.length / pageSize)))
const start = computed(() => (page.value - 1) * pageSize)
const pageItems = computed(() => results.value.slice(start.value, start.value + pageSize))
const pages = computed(() => Array.from({ length: pageCount.value }, (_, index) => index + 1))
const hasFilters = computed(() => Boolean(query.value || catalogCategory.value || platforms.value.length || publishers.value.length || pricedOnly.value || view.value !== 'all' || sort.value !== 'featured'))

watch([query, view, sort, catalogCategory, platforms, publishers, pricedOnly], () => { page.value = 1 })
watch(pageCount, count => { page.value = Math.min(count, page.value) })
watch(() => props.favoritesOnly, active => { view.value = active ? 'favorites' : 'all' })

function selectView(next: View) {
  platforms.value = []
  view.value = next
}

function clearFilters() {
  query.value = ''
  view.value = 'all'
  sort.value = 'featured'
  catalogCategory.value = ''
  platforms.value = []
  publishers.value = []
  pricedOnly.value = false
}

function changePage(next: number) {
  if (next < 1 || next > pageCount.value || next === page.value) return
  page.value = next
  searchInput.value?.focus({ preventScroll: true })
  searchInput.value?.scrollIntoView?.({ block: 'start' })
}
</script>

<template>
  <div class="doodle-catalog">
    <header class="catalog-game-heading">
      <Gamepad2 class="catalog-hero-mark" :stroke-width="2.5" aria-hidden="true" />
      <div class="catalog-hero-copy">
        <h1 :id="titleId">{{ title || local('เติมเกม', 'Game top-up') }}</h1>
        <p>{{ local('เลือกเกมที่ต้องการเติม และแพ็กเกจจากผู้ให้บริการ', 'Select a game and explore packages from the provider.') }}</p>
      </div>
      <svg class="catalog-hero-art" viewBox="0 0 420 120" fill="none" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
        <path d="M13 134 133 38 115 72 174 35 155 68 267-13h165v147Z" fill="#4da2f9" fill-opacity=".18" />
        <path d="M91 137 242-10 218 32 276-6h156v143Z" fill="#2588f4" fill-opacity=".18" />
        <path d="M164 137 277-4 249 47 300 10 285 48 381-8h53v145Z" fill="#207bee" fill-opacity=".17" />
        <g stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-9 292 60)">
          <path d="M244 42c5-10 11-15 26-15h40c14 0 21 5 26 15 6 12 10 34 6 44-5 11-19 8-25 1l-9-12h-36l-10 12c-7 8-20 10-25 0-5-9 1-33 7-45Z"/>
          <path d="M258 51h18m-9-9v18m38-11h.01m16 0h.01m-8-8h.01m0 16h.01m-24 1h7M217 43l-12-9m8 23h-16m18 14-11 7m153-37 13-9m-10 22 15-1m-16 14 11 6" />
        </g>
      </svg>
    </header>

    <nav class="catalog-game-categories" :aria-label="local('หมวดหมู่เกม', 'Game categories')">
      <button v-for="tab in tabs" :key="tab.id" type="button" :aria-pressed="view === tab.id" @click="selectView(tab.id)">
        <component :is="tab.icon" :size="22" aria-hidden="true" />
        <span>{{ tab.label }}<template v-if="tab.id === 'all' && items.length"> ({{ number.format(items.length) }})</template></span>
      </button>
    </nav>

    <div class="catalog-game-workspace">
      <aside class="catalog-game-filter" :class="{ 'catalog-game-filter--expanded': filtersOpen }" :aria-label="local('ตัวกรอง', 'Filters')">
        <h2><ListFilter :size="22" aria-hidden="true" /> {{ local('ตัวกรอง', 'Filters') }}</h2>
        <button class="catalog-filter-toggle" type="button" :aria-expanded="filtersOpen" :aria-controls="filterFieldsId" @click="filtersOpen = !filtersOpen">
          <ListFilter :size="19" aria-hidden="true" /> {{ local('ตัวกรอง', 'Filters') }} <ChevronDown :size="19" aria-hidden="true" />
        </button>
        <div :id="filterFieldsId" class="catalog-filter-fields">
        <fieldset v-if="platformOptions.some(option => option.count)">
          <legend>{{ local('ประเภทแพลตฟอร์ม', 'Platforms') }}</legend>
          <label v-for="option in platformOptions.filter(option => option.count)" :key="option.id">
            <input v-model="platforms" type="checkbox" :value="option.id" @change="view = 'all'">
            <span>{{ option.label }}</span>
            <span class="catalog-filter-count">{{ number.format(option.count) }}</span>
          </label>
        </fieldset>
        <fieldset v-if="publisherOptions.length">
          <legend>{{ local('ผู้เผยแพร่เกม', 'Game publishers') }}</legend>
          <label v-for="option in publisherOptions" :key="option.publisher">
            <input v-model="publishers" type="checkbox" :value="option.publisher">
            <span>{{ option.publisher }}</span>
            <span class="catalog-filter-count">{{ number.format(option.count) }}</span>
          </label>
        </fieldset>
        <label v-if="catalogCategories.length" class="catalog-category-select">
          {{ t('portal.014') }}
          <select v-model="catalogCategory">
            <option value="">{{ t('common.all') }}</option>
            <option v-for="entry in catalogCategories" :key="entry" :value="entry">{{ entry }}</option>
          </select>
        </label>
        <label class="catalog-price-filter"><input v-model="pricedOnly" type="checkbox"> {{ t('publicCatalog.014') }}</label>
        <button class="catalog-clear" type="button" :disabled="!hasFilters" @click="clearFilters">
          <RotateCcw :size="16" aria-hidden="true" /> {{ local('ล้างตัวกรอง', 'Clear filters') }}
        </button>
        </div>
      </aside>

      <div class="catalog-game-results">
        <div class="catalog-game-toolbar">
          <label class="catalog-game-search">
            <span class="sr-only">{{ t('ui.searchGames') }}</span>
            <Search :size="19" aria-hidden="true" />
            <input ref="searchInput" v-model="query" type="search" :placeholder="local('ค้นหาเกม เช่น RoV, Free Fire, Valorant', 'Search games, e.g. RoV, Free Fire, Valorant')">
          </label>
          <label class="catalog-game-sort">
            <span class="sr-only">{{ local('เรียงตาม', 'Sort by') }}</span>
            <select v-model="sort">
              <option value="featured">{{ local('เรียงตาม: แนะนำ', 'Sort by: Featured') }}</option>
              <option value="popular">{{ local('ยอดนิยม', 'Popularity') }}</option>
              <option value="price-ascending">{{ local('ราคา: ต่ำไปสูง', 'Price: low to high') }}</option>
              <option value="price-descending">{{ local('ราคา: สูงไปต่ำ', 'Price: high to low') }}</option>
              <option value="name">{{ local('ชื่อเกม', 'Game name') }}</option>
            </select>
          </label>
        </div>

        <div v-if="busy || error" class="catalog-game-empty" :aria-busy="busy || undefined"><slot name="status" /></div>
        <div v-else-if="!pageItems.length" class="catalog-game-empty"><p role="status">{{ t(items.length ? 'publicCatalog.011' : 'ui.noGames') }}</p></div>
        <template v-else>
          <GameCatalogGrid id="game-options" :items="pageItems">
            <template v-if="$slots.action" #action="{ game }"><slot name="action" :game="game" /></template>
          </GameCatalogGrid>
          <div class="catalog-game-pagination">
            <p role="status">
              {{ local('แสดง', 'Showing') }} {{ number.format(start + 1) }} – {{ number.format(start + pageItems.length) }}
              {{ local('จาก', 'of') }} {{ number.format(results.length) }} {{ local('รายการ', 'games') }}
            </p>
            <nav v-if="pageCount > 1" :aria-label="local('หน้ารายการเกม', 'Game catalog pages')">
              <button type="button" :disabled="page === 1" :aria-label="local('หน้าก่อนหน้า', 'Previous page')" @click="changePage(page - 1)"><ChevronLeft :size="18" aria-hidden="true" /></button>
              <button v-for="entry in pages" :key="entry" type="button" :aria-current="entry === page ? 'page' : undefined" @click="changePage(entry)">{{ number.format(entry) }}</button>
              <button type="button" :disabled="page === pageCount" :aria-label="local('หน้าถัดไป', 'Next page')" @click="changePage(page + 1)"><ChevronRight :size="18" aria-hidden="true" /></button>
            </nav>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style>
.preview-layout:has(.doodle-catalog) {
  --pv-content-max: 100rem;
  --pv-gutter: clamp(.8rem, 2.85vw, 2.75rem);
  max-inline-size: 100rem;
}
</style>

<style scoped>
.doodle-catalog {
  display: grid;
  gap: clamp(.85rem, 1.6vw, 1.42rem);
  min-inline-size: 0;
  color: var(--ink);
}
.catalog-game-heading {
  display: flex;
  position: relative;
  align-items: center;
  gap: clamp(.65rem, 1.5vw, 1.2rem);
  isolation: isolate;
  overflow: hidden;
  min-block-size: clamp(6.4rem, 8vw, 7.75rem);
  padding: clamp(.8rem, 1.75vw, 1.45rem);
  border-radius: 1rem;
  color: #142c50;
  background: linear-gradient(110deg, #e9f3ff 12%, #cfe4fb 68%, #94c8fb);
}
.catalog-hero-mark { flex: none; inline-size: clamp(2.1rem, 4vw, 3.55rem); block-size: auto; color: #065bc9; }
.catalog-hero-copy { position: relative; z-index: 1; }
.catalog-game-heading h1 { margin: 0; color: #142c50; font-size: clamp(1.65rem, 2.8vw, 2.75rem); line-height: 1.15; font-weight: 850; }
.catalog-game-heading p { margin: .2rem 0 0; font-size: clamp(.8rem, 1.25vw, 1.1rem); font-weight: 600; }
.catalog-hero-art { position: absolute; inset-block: 0; inset-inline-end: 0; inline-size: min(42%, 30rem); block-size: 100%; pointer-events: none; }
:global([dir='rtl']) .catalog-hero-art, :global([dir='rtl']) .catalog-game-pagination nav svg { transform: scaleX(-1); }
.catalog-game-categories {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.8rem), 1fr));
  gap: clamp(.45rem, 1vw, .86rem);
}
.catalog-game-categories button {
  min-block-size: clamp(2.75rem, 4vw, 3.55rem);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  padding: .4rem;
  color: var(--ink);
  font-weight: 760;
  border: 1px solid var(--border);
  border-radius: .9rem;
  background: var(--surface-raised);
}
.catalog-game-categories svg, .catalog-clear svg, .catalog-game-search svg { flex: none; color: var(--electric-strong); }
.catalog-game-categories button[aria-pressed='true'], .catalog-game-pagination button[aria-current='page'] { border-color: #075bd5; background: #075bd5; color: white; }
.catalog-game-categories button[aria-pressed='true'] svg { color: inherit; }
.catalog-game-workspace {
  display: grid;
  grid-template-columns: minmax(10.5rem, 17%) minmax(0, 1fr);
  gap: clamp(.75rem, 1.6vw, 1.35rem);
  align-items: start;
}
.catalog-game-filter, .catalog-game-toolbar, .catalog-game-empty { border: 1px solid var(--border); border-radius: 1rem; background: var(--surface-raised); }
.catalog-game-filter { display: grid; gap: .8rem; min-inline-size: 0; padding: clamp(.75rem, 1.45vw, 1.3rem); }
.catalog-game-filter h2 { display: flex; align-items: center; gap: .5rem; margin: 0; font-size: 1.1rem; font-weight: 780; }
.catalog-filter-fields { display: grid; min-inline-size: 0; gap: inherit; }
.catalog-filter-toggle { display: none; }
.catalog-game-filter fieldset { display: grid; gap: .12rem; padding: .1rem 0 .5rem; margin: 0; min-inline-size: 0; border: 0; border-block-end: 1px solid var(--border); }
.catalog-game-filter legend { padding-block: .32rem; color: var(--ink); font-weight: 780; }
.catalog-game-filter label { display: flex; gap: .45rem; align-items: center; min-block-size: 2.05rem; font-size: .83rem; font-weight: 600; cursor: pointer; }
.catalog-game-filter input { inline-size: 1rem; block-size: 1rem; flex: none; accent-color: #075bd5; }
.catalog-category-select { flex-wrap: wrap; }
.catalog-category-select select { min-inline-size: 0; inline-size: 100%; }
.catalog-filter-count { margin-inline-start: auto; color: var(--secondary); font-variant-numeric: tabular-nums; }
.catalog-clear {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: .4rem;
  min-block-size: 2.7rem;
  padding: .4rem .55rem;
  border: 1px solid var(--border);
  border-radius: .75rem;
  color: var(--link);
  font-weight: 720;
}
.catalog-clear:disabled { opacity: .68; cursor: default; }
.catalog-game-results { display: grid; gap: clamp(.7rem, 1.4vw, 1.15rem); min-inline-size: 0; container: game-catalog-results / inline-size; }
.catalog-game-toolbar { display: flex; flex-wrap: wrap; gap: .55rem clamp(.55rem, 1.4vw, 1.2rem); padding: .55rem; }
.catalog-game-search { position: relative; min-inline-size: min(100%, 12rem); flex: 1 1 13rem; }
.catalog-game-search svg { position: absolute; inset-inline-start: .62rem; inset-block-start: 50%; transform: translateY(-50%); pointer-events: none; }
.catalog-game-toolbar :is(input,select) { min-inline-size: 0; min-block-size: 2.55rem; inline-size: 100%; padding: .32rem .55rem; border: 1px solid var(--border); border-radius: .75rem; color: var(--ink); background: var(--surface); }
.catalog-game-toolbar input { padding-inline-start: 2.15rem; scroll-margin-block-start: 5.25rem; }
.catalog-game-toolbar select { font-weight: 650; }
.catalog-game-sort { flex: 0 1 clamp(9.1rem, 14vw, 13rem); }
.catalog-game-empty { padding: .85rem; color: var(--secondary); }
.catalog-game-pagination, .catalog-game-pagination nav { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .38rem; }
.catalog-game-pagination p { margin: 0; color: var(--secondary); font-size: .82rem; }
.catalog-game-pagination button { display: grid; place-items: center; min-block-size: 2.45rem; min-inline-size: 2.45rem; padding: .25rem; border: 1px solid var(--border); border-radius: .65rem; color: var(--link); background: var(--surface-raised); font-weight: 760; }
.catalog-game-pagination button:disabled { opacity: .48; cursor: default; }
@media (max-width: 61rem) {
  .catalog-game-workspace { grid-template-columns: minmax(0, 1fr); }
  .catalog-filter-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .95rem; }
  .catalog-game-filter label { min-block-size: 1.9rem; }
}
@media (max-width: 37rem) {
  .catalog-hero-art { opacity: .42; }
  .catalog-game-categories { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .catalog-game-categories button { gap: .22rem; font-size: .73rem; }
  .catalog-game-categories svg { inline-size: .95rem; }
  .catalog-game-filter { padding: 0; gap: 0; }
  .catalog-game-filter h2, .catalog-game-filter:not(.catalog-game-filter--expanded) .catalog-filter-fields { display: none; }
  .catalog-filter-toggle { display: flex; align-items: center; gap: .5rem; min-block-size: 2.75rem; padding-inline: .8rem; border: 0; border-radius: inherit; background: transparent; color: var(--ink); font-weight: 760; }
  .catalog-filter-toggle svg { color: var(--electric-strong); }
  .catalog-filter-toggle svg:last-child { margin-inline-start: auto; }
  .catalog-filter-toggle[aria-expanded='true'] svg:last-child { transform: rotate(180deg); }
  .catalog-filter-fields { padding: .25rem .8rem .8rem; }
  .catalog-game-sort { flex-grow: 1; }
  .catalog-game-pagination nav { justify-content: flex-start; }
  .catalog-game-pagination button { min-inline-size: 2.05rem; }
}
</style>
