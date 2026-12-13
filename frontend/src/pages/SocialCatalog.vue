<script setup lang="ts">
import { BadgeCheck, ChevronRight, Clock3, Grid2X2, Layers3, Network, RefreshCw, Search, ShieldCheck, SlidersHorizontal } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import MarketHero from '../components/MarketHero.vue'
import PlatformIcon from '../components/PlatformIcon.vue'
import ResponsiveFilters from '../components/ResponsiveFilters.vue'
import { Button } from '../components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog'
import { usePublicData, type PublicData } from '../public-data'
import { api, displayLocale, money } from '../services/api'
import { pendingLabel, syncLabel, unavailableLabel } from '../services/sample-label'
import type { SocialOffer } from '../services/social-catalog'
import { matchesSocialOfferSearch } from '../services/storefront-search'
import '../social-catalog.css'

const route = useRoute()
const { locale, t } = useI18n()
const snapshot = usePublicData()
type SocialCatalogData = Pick<PublicData['catalog'], 'services' | 'social_sync'>
const fallback = ref<SocialCatalogData>()
const error = ref('')
const searchInput = ref<HTMLInputElement>()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const exactId = ref(route.query.exact_id === 'true')
const platform = ref('')
const platformsExpanded = ref(false)
const category = ref('')
const serviceId = ref('')
const maxPrice = ref('')
const priceError = ref('')
const priceSort = ref<'' | 'asc' | 'desc'>('')
const hasFilters = computed(() => Boolean(query.value || exactId.value || platform.value || category.value || serviceId.value ||
  maxPrice.value || priceError.value || priceSort.value))
const picked = ref<SocialOffer>()
const open = ref(false)
let detailButton: HTMLButtonElement | undefined
const catalog = computed(() => snapshot.value?.catalog ?? fallback.value)
const rows = computed(() => catalog.value?.services)
const syncSummary = computed(() => rows.value?.length === 0 ? catalog.value?.social_sync : undefined)
const syncedAt = computed(() => {
  const at = syncSummary.value?.at
  if (!at) return undefined
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return undefined
  const display = new Intl.DateTimeFormat(locale.value, {
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    hourCycle: 'h23', timeZone: 'Asia/Bangkok', timeZoneName: 'short',
  }).format(date)
  return { at, display }
})
const platforms = computed(() => [...new Set(rows.value?.map(x => x.platform))].sort())
const platformRows = computed(() => (rows.value ?? []).filter(x => !platform.value || x.platform === platform.value))
const categories = computed(() => [...new Set(platformRows.value.map(x => x.category))].sort())
const serviceOptions = computed(() => platformRows.value
  .filter(x => !category.value || x.category === category.value)
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name) || a.service_id.localeCompare(b.service_id)))
const visible = computed(() => {
  // Filter the displayed retail amount in THB. Each card retains its own rate unit.
  const ceiling = !maxPrice.value || priceError.value ? Infinity : Number(maxPrice.value)
  const matches = platformRows.value.filter(x => (!category.value || x.category === category.value) &&
    (!serviceId.value || x.id === serviceId.value) &&
    x.price / 100 <= ceiling &&
    matchesSocialOfferSearch(x, query.value, exactId.value))
  if (!priceSort.value) return matches
  const direction = priceSort.value === 'asc' ? 1 : -1
  return matches.sort((a, b) => direction * (a.price - b.price))
})

watch(platform, () => { category.value = ''; serviceId.value = '' })
watch(category, () => { serviceId.value = '' })
watch([() => route.query.q, () => route.query.exact_id], ([value, exact]) => {
  clearFilters()
  query.value = typeof value === 'string' ? value : ''
  exactId.value = exact === 'true'
})
const number = (value: number) => new Intl.NumberFormat(displayLocale()).format(value)
const heroTrust = computed(() => {
  if (!rows.value) return undefined
  const catalogOnly = { icon: ShieldCheck, label: t('socialCatalog.018') }
  if (syncSummary.value) return [catalogOnly]
  return [{ icon: Network, label: t('socialCatalog.resultsCount', { count: number(rows.value.length) }) }, catalogOnly]
})
function pick(item: SocialOffer, event: MouseEvent) {
  detailButton = event.currentTarget as HTMLButtonElement
  picked.value = item
  open.value = true
}
function restoreDetailFocus(event: Event) {
  event.preventDefault()
  if (detailButton?.isConnected) detailButton.focus()
  else searchInput.value?.focus()
  detailButton = undefined
}
function updateCeiling(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  maxPrice.value = input.value
  priceError.value = input.validationMessage
}
function clearFilters() {
  platform.value = ''; category.value = ''; serviceId.value = ''; query.value = ''; exactId.value = false
  maxPrice.value = ''; priceError.value = ''; priceSort.value = ''
}
async function resetFromButton() {
  clearFilters()
  await nextTick()
  searchInput.value?.focus()
}

onMounted(async () => {
  if (snapshot.value) return
  try { fallback.value = await api<SocialCatalogData>('market/catalog') }
  catch (failure) { error.value = (failure as Error).message }
})
</script>

<template>
  <MarketHero class="social-catalog-hero" market="social" :title="snapshot?.translation?.title || $t('socialCatalog.001')"
    :description="syncSummary ? undefined : $t('socialCatalog.002')" :trust="heroTrust" trust-class="social-hero-meta" />
  <section v-if="syncSummary" class="social-sync-summary" aria-labelledby="social-sync-heading">
    <div class="social-sync-header">
      <span class="social-sync-icon"><ShieldCheck :size="26" aria-hidden="true" /></span>
      <div class="social-sync-heading">
        <h2 id="social-sync-heading">{{ unavailableLabel(locale) }}</h2>
        <p>{{ $t('socialCatalog.014') }}</p>
      </div>
      <span class="social-sync-review"><Clock3 :size="16" aria-hidden="true" /> {{ pendingLabel(locale) }}</span>
    </div>
    <div class="social-sync-metrics">
      <div class="social-sync-source">
        <h3><RefreshCw :size="16" aria-hidden="true" /> {{ syncLabel(locale) }}</h3>
        <time v-if="syncedAt" :datetime="syncedAt.at">{{ syncedAt.display }}</time>
        <dl>
          <div><dt>{{ $t('adminCenter.menu.services') }}</dt><dd>{{ number(syncSummary.services) }}</dd></div>
          <div><dt>{{ $t('socialCatalog.005') }}</dt><dd>{{ number(syncSummary.categories) }}</dd></div>
        </dl>
      </div>
      <dl class="social-sync-publication">
        <div><dt>{{ $t('adminCenter.status.published') }}</dt><dd>{{ number(0) }}</dd></div>
      </dl>
    </div>
  </section>
  <div v-else class="social-catalog-shell">
  <div v-if="platforms.length" class="social-platform-heading">
    <p><Layers3 :size="21" aria-hidden="true" />{{ $t('socialCatalog.platformLabel') }}</p>
    <Button v-if="platforms.length > 2" class="social-platform-toggle" type="button" variant="ghost"
      aria-controls="social-platform-options" :aria-expanded="platformsExpanded" @click="platformsExpanded = !platformsExpanded">
      {{ platformsExpanded ? $t('common.close') : $t('ui.viewAll') }}
      <ChevronRight class="social-platform-toggle-arrow" :size="17" aria-hidden="true" />
    </Button>
  </div>
  <div v-if="platforms.length" id="social-platform-options" class="platform-filters" role="group"
    :data-expanded="platformsExpanded" :aria-label="$t('socialCatalog.platformLabel')">
    <Button class="social-platform-tile" type="button" variant="outline" :aria-pressed="!platform" @click="platform = ''">
      <span class="social-all-platforms-icon" aria-hidden="true"><Grid2X2 :size="24" /></span>
      <span>{{ $t('socialCatalog.006') }}</span>
    </Button>
    <Button v-for="value in platforms" :key="value" class="social-platform-tile" :data-brand="value" type="button" variant="outline"
      :aria-pressed="platform === value" @click="platform = value">
      <PlatformIcon :platform="value" /><span dir="auto">{{ value }}</span>
    </Button>
  </div>
  <div class="social-catalog-layout">
  <section class="social-filters" :aria-label="$t('socialCatalog.003')">
    <p v-if="rows?.length" class="social-filter-heading"><SlidersHorizontal :size="19" aria-hidden="true" />{{ $t('socialCatalog.003') }}</p>
    <div class="social-search"><Search :size="20" aria-hidden="true" /><label><span class="sr-only">{{ $t('socialCatalog.searchLabel') }}</span><input ref="searchInput" v-model="query" type="search" :placeholder="$t('socialCatalog.004')" @input="exactId = false"></label></div>
    <ResponsiveFilters v-slot="{ close }" :title="$t('socialCatalog.003')">
    <div class="social-filter-controls">
    <label class="social-category">{{ $t('socialCatalog.categoryLabel') }}<select v-model="category" :aria-label="$t('socialCatalog.categoryLabel')"><option value="">{{ $t('socialCatalog.005') }}</option><option v-for="value in categories" :key="value">{{ value }}</option></select></label>
    <label v-if="serviceOptions.length" class="social-category social-service-filter">
      <span>{{ $t('adminCenter.menu.services') }}</span>
      <select v-model="serviceId" :aria-label="$t('adminCenter.menu.services')">
        <option value="">{{ $t('common.all') }}</option>
        <option v-for="item in serviceOptions" :key="item.id" :value="item.id">{{ item.name }} · #{{ item.service_id }}</option>
      </select>
    </label>
    <div v-if="rows?.length" class="social-price-controls">
      <label class="social-price-filter">
        <span>{{ $t('common.gameAccountMaximumPrice') }} (THB)</span>
        <input name="maxPrice" type="number" inputmode="decimal" min="0" step="0.01" :value="maxPrice"
          :aria-invalid="Boolean(priceError)" :aria-describedby="priceError ? 'social-price-error' : undefined" @input="updateCeiling">
      </label>
      <label class="social-category">
        <span>{{ $t('socialCatalog.016') }}</span>
        <select v-model="priceSort" name="priceSort">
          <option value="">{{ $t('affiliateMarketplace.filters.sort') }}</option>
          <option value="asc">{{ $t('affiliateMarketplace.filters.priceAsc') }}</option>
          <option value="desc">{{ $t('affiliateMarketplace.filters.priceDesc') }}</option>
        </select>
      </label>
      <small v-if="priceError" id="social-price-error" role="alert">{{ priceError }}</small>
    </div>
    <Button v-if="hasFilters" class="social-reset" type="button" variant="outline" @click="resetFromButton(); close()">{{ $t('socialCatalog.015') }}</Button>
    </div>
    </ResponsiveFilters>
  </section>
  <section class="social-catalog-results">
  <p v-if="error" role="alert">{{ $t('socialCatalog.loadError') }}</p>
  <p v-else-if="!rows" role="status">{{ $t('socialCatalog.007') }}</p>
  <template v-else>
    <div class="section-heading social-results-heading">
      <h2><Layers3 v-if="rows.length" :size="23" aria-hidden="true" />{{ $t('socialCatalog.resultsHeading') }}</h2>
      <span role="status">{{ $t('socialCatalog.resultsCount', { count: number(visible.length) }) }}</span>
    </div>
    <div v-if="visible.length" class="social-offer-grid">
      <article v-for="item in visible" :key="item.id" class="social-offer" :data-brand="item.platform">
        <div class="social-offer-top">
          <svg class="social-cover-pattern" viewBox="0 0 320 114" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-12 111C49 41 84 87 145 73S242 8 332 22M-14 119C56 62 78 103 153 84S241 32 332 39M-18 129C64 75 88 113 162 96S246 54 337 58" />
            <circle cx="244" cy="56" r="48" /><circle cx="244" cy="56" r="38" />
          </svg>
          <span class="social-offer-platform"><strong dir="auto">{{ item.platform }}</strong></span>
          <span class="social-offer-art" aria-hidden="true"><PlatformIcon :platform="item.platform" /></span>
        </div>
        <div class="social-offer-content">
          <h3 dir="auto">{{ item.name }}</h3>
          <p v-if="item.description" class="social-offer-description" dir="auto">{{ item.description }}</p>
          <div class="social-offer-meta">
            <small dir="auto">{{ item.category }}</small>
            <span class="social-offer-state" :class="item.available ? 'is-available' : 'is-unavailable'">
              <BadgeCheck v-if="item.available" :size="15" aria-hidden="true" /><ShieldCheck v-else :size="15" aria-hidden="true" />
              {{ item.available ? $t('socialCatalog.009') : $t('socialCatalog.010') }}
            </span>
          </div>
          <div class="social-offer-footer">
            <div class="social-offer-price"><strong>{{ money(item.price) }}</strong><small>{{ $t('socialCatalog.008') }} {{ number(item.rate_unit) }} {{ $t('socialCatalog.unit') }}</small></div>
            <Button class="social-detail-button" type="button" variant="outline" size="icon" aria-haspopup="dialog"
              :aria-label="[$t('socialCatalog.details'), item.name, $t('socialCatalog.serviceId', { id: item.service_id })].join(' · ')"
              @click="pick(item, $event)">
              <ChevronRight class="social-detail-arrow" :size="17" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </article>
    </div>
    <div v-else class="empty-panel"><ShieldCheck :size="35" aria-hidden="true" /><div>
      <h3>{{ rows.length ? $t('socialCatalog.011') : $t('socialCatalog.012') }}</h3>
      <p>{{ rows.length ? $t('socialCatalog.013') : $t('socialCatalog.014') }}</p></div>
      <Button v-if="rows.length" variant="outline" @click="resetFromButton">{{ $t('socialCatalog.015') }}</Button></div>
  </template>
  </section>
  </div>
  </div>
  <Dialog v-model:open="open"><DialogContent v-if="picked" class="max-h-[85vh] overflow-y-auto [overflow-wrap:anywhere]" @close-auto-focus="restoreDetailFocus">
    <DialogHeader><DialogTitle>{{ picked.name }}</DialogTitle><DialogDescription>{{ picked.platform }} · {{ picked.category }} · {{ $t('socialCatalog.serviceId', { id: picked.service_id }) }}</DialogDescription></DialogHeader>
    <p class="prose-text">{{ picked.description }}</p>
    <dl class="social-facts"><div><dt>{{ $t('socialCatalog.016') }}</dt><dd>{{ money(picked.price) }} {{ $t('socialCatalog.008') }} {{ number(picked.rate_unit) }} {{ $t('socialCatalog.unit') }}</dd></div>
      <div><dt>{{ $t('socialCatalog.minimum') }}</dt><dd>{{ number(picked.minimum) }}</dd></div><div><dt>{{ $t('socialCatalog.maximum') }}</dt><dd>{{ number(picked.maximum) }}</dd></div>
      <div><dt>{{ $t('socialCatalog.017') }}</dt><dd>{{ $t('socialCatalog.018') }}</dd></div></dl>
  </DialogContent></Dialog>
</template>

<style scoped>
.social-catalog-layout, .social-filters, .social-filter-controls, .social-catalog-results, .social-offer-grid, .social-offer { min-inline-size: 0; max-inline-size: 100%; }
.social-catalog-layout { grid-template-columns: minmax(12rem, 15rem) minmax(0, 1fr); }
.social-filters { gap: .7rem; background: color-mix(in srgb, var(--link) 3%, var(--surface-raised)); }
.social-filter-controls { display: grid; gap: .7rem; }
.social-search input, .social-category select, .social-price-filter input { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control); }
.social-platform-heading p, .social-filter-heading, .social-results-heading h2 {
  display: flex;
  align-items: center;
  gap: .5rem;
  margin: 0;
}
.social-platform-heading p, .social-filter-heading { font-weight: 750; }
.social-platform-heading { display: none; }
.social-platform-heading svg, .social-filter-heading svg, .social-results-heading svg { flex: none; color: var(--link); }
.social-platform-heading .social-platform-toggle {
  min-block-size: var(--touch-control);
  block-size: auto;
  max-inline-size: 100%;
  padding: .3rem .4rem;
  color: var(--link);
  text-align: end;
  white-space: normal;
  overflow-wrap: anywhere;
}
.social-platform-toggle-arrow:dir(rtl) { transform: scaleX(-1); }
.social-platform-toggle[aria-expanded='true'] .social-platform-toggle-arrow { transform: rotate(90deg); }
.social-results-heading > span { color: var(--secondary); font-size: .86rem; }

.social-platform-tile, .social-offer {
  --brand-icon: #065cce;
  --brand-base: #08163d;
  --brand-glow: #087cf7;
}
[data-brand='Facebook'] { --brand-icon: #0866ff; --brand-base: #081658; --brand-glow: #007fff; }
[data-brand='YouTube'] { --brand-icon: #c80017; --brand-base: #30051d; --brand-glow: #fa143f; }
[data-brand='Instagram'] { --brand-icon: linear-gradient(145deg, #6b2dce, #bc1873 55%, #c4461b); --brand-base: #2f1780; --brand-glow: #f7477d; }
[data-brand='TikTok'] { --brand-icon: #111424; --brand-base: #061022; --brand-glow: #197aab; }
[data-brand='LINE'] { --brand-icon: #087f38; --brand-base: #062d3e; --brand-glow: #039b46; }
[data-brand='X'] { --brand-icon: #131924; --brand-base: #0e1829; --brand-glow: #4a67a2; }
[data-brand='Twitch'] { --brand-icon: #6b30c9; --brand-base: #280956; --brand-glow: #814cfd; }
[data-brand='Discord'] { --brand-icon: #444bd4; --brand-base: #171b63; --brand-glow: #5764f9; }
[data-brand='Shopee'] { --brand-icon: #bd390b; --brand-base: #57200f; --brand-glow: #f67633; }
[data-brand='Kick'], [data-brand='Roblox'] { --brand-icon: #18733e; --brand-base: #132b23; --brand-glow: #278552; }

.platform-filters { gap: .55rem; padding: .25rem .2rem .55rem; scroll-padding-inline: .2rem; }
.platform-filters .social-platform-tile {
  flex: 1 0 6rem;
  min-inline-size: 0;
  max-inline-size: 11rem;
  min-block-size: 4.7rem;
  block-size: auto;
  gap: .35rem;
  padding: .45rem .45rem .35rem;
  background: color-mix(in srgb, var(--link) 3%, var(--surface-raised));
  color: var(--foreground);
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  font-weight: 700;
  line-height: 1.16;
}
.platform-filters .social-platform-tile:hover { background: color-mix(in srgb, var(--link) 9%, var(--surface-raised)); }
.platform-filters .social-platform-tile[aria-pressed='true'] {
  border-color: var(--link);
  background: color-mix(in srgb, var(--link) 12%, var(--surface-raised));
  color: var(--link);
}
.platform-filters .social-platform-tile:focus-visible {
  outline: 2px solid var(--link);
  outline-offset: -3px;
}
.social-platform-tile :deep(.platform-icon), .social-all-platforms-icon {
  display: grid;
  place-items: center;
  flex: none;
  inline-size: 2.1rem;
  block-size: 2.1rem;
  border-radius: .6rem;
  background: var(--brand-icon);
  color: #fff;
  box-shadow: 0 .2rem .5rem #11264e22;
}
.social-all-platforms-icon { background: color-mix(in srgb, var(--link) 13%, var(--surface-raised)); color: var(--link); box-shadow: none; }
.social-platform-tile :deep(.platform-icon svg), .social-all-platforms-icon svg { inline-size: 1.25rem; block-size: 1.25rem; }
[data-brand='TikTok'] :deep(.platform-icon svg) { filter: drop-shadow(-1px 0 #35e9f3) drop-shadow(1px 0 #fa4e77); }

.social-offer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(.55rem, 1.1vw, .95rem); }
.social-offer {
  padding: 0;
  border-color: color-mix(in srgb, var(--link) 13%, var(--border));
  background: var(--surface-raised);
  overflow: hidden;
}
.social-offer:focus-within { border-color: var(--link); }
.social-offer-top {
  position: relative;
  isolation: isolate;
  min-block-size: clamp(5.25rem, 8vw, 7.15rem);
  align-items: flex-start;
  justify-content: space-between;
  padding: .65rem;
  border: 0;
  background:
    radial-gradient(ellipse at 67% 90%, var(--brand-glow), transparent 68%),
    linear-gradient(148deg, var(--brand-base) 10%, color-mix(in srgb, var(--brand-base) 62%, var(--brand-glow)) 100%);
}
.social-cover-pattern { position: absolute; inset: 0; z-index: -1; inline-size: 100%; block-size: 100%; fill: none; stroke: #ffffff30; }
.social-cover-pattern:dir(rtl) { transform: scaleX(-1); }
.social-offer-platform {
  z-index: 1;
  min-inline-size: 0;
  padding: .25rem .45rem;
  border: 1px solid #ffffff38;
  border-radius: .43rem;
  color: #fff;
  background: #070e26d9;
  font-size: clamp(.72rem, 1.25vw, .9rem);
  line-height: 1.2;
}
.social-offer-platform strong { display: block; white-space: normal; }
.social-offer-art {
  position: absolute;
  inset-inline-end: 12%;
  inset-block-end: .55rem;
  display: grid;
  place-items: center;
  inline-size: clamp(2.75rem, 4.9vw, 4.5rem);
  aspect-ratio: 1;
  border: 1px solid #ffffff62;
  border-radius: 24%;
  background: var(--brand-icon);
  box-shadow: 0 .45rem 1.25rem #050a2688, inset 0 0 .8rem #ffffff25;
}
.social-offer-art :deep(.platform-icon) {
  inline-size: 100%;
  block-size: 100%;
  background: transparent;
  color: #fff;
  box-shadow: none;
}
.social-offer-art :deep(svg) { inline-size: 56%; block-size: 56%; stroke-width: 2.1; }
.social-offer-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: stretch;
  gap: .38rem;
  padding: clamp(.55rem, 1vw, .85rem);
}
.social-offer h3 { margin: 0; font-size: clamp(.92rem, 1.4vw, 1.08rem); line-height: 1.3; }
.social-offer-description {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--secondary);
  font-size: .82rem;
  line-height: 1.45;
}
.social-offer-meta { display: flex; align-items: baseline; flex-wrap: wrap; gap: .2rem .4rem; color: var(--secondary); }
.social-offer-meta small { font-size: .69rem; }
.social-offer-state {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: .25rem;
  max-inline-size: 100%;
  padding: .2rem .35rem;
  border-radius: .4rem;
  background: var(--surface-sunken);
  color: var(--secondary);
  font-size: .72rem;
  line-height: 1.22;
}
.social-offer-state svg { flex: none; }
.social-offer-state.is-available { color: var(--link); }
.social-offer-footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: .25rem;
  margin-block-start: auto;
  padding-block-start: .2rem;
}
.social-offer-price {
  min-inline-size: 0;
  align-items: baseline;
  gap: .1rem .36rem;
  margin: 0;
  padding: 0;
  border: 0;
}
.social-offer-price strong { font-size: clamp(1.08rem, 1.7vw, 1.43rem); line-height: 1.2; white-space: normal; }
.social-offer-price small { color: var(--secondary); font-size: .72rem; }
.social-offer-footer .social-detail-button {
  inline-size: var(--touch-control);
  block-size: var(--touch-control);
  padding: 0;
  border-color: color-mix(in srgb, var(--link) 22%, var(--border));
  border-radius: 50%;
  background: color-mix(in srgb, var(--link) 6%, var(--surface-raised));
  color: var(--link);
}
.social-offer-footer .social-detail-button:hover { background: color-mix(in srgb, var(--link) 12%, var(--surface-raised)); }
.social-offer-footer .social-detail-button:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }
.social-detail-arrow:dir(rtl) { transform: scaleX(-1); }

@media (min-width: 64rem) { .social-offer-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 80rem) { .social-offer-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 760px) { .social-catalog-layout { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 44rem) {
  .social-catalog-shell { gap: .55rem; }
  .social-platform-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .25rem .5rem; }
  .social-filter-heading { display: none; }
  .platform-filters .social-platform-tile { flex-basis: 5.1rem; min-block-size: 3.9rem; padding-inline: .25rem; font-size: .75rem; }
  .platform-filters[data-expanded='true'] { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 5.1rem), 1fr)); }
  .platform-filters[data-expanded='true'] .social-platform-tile { max-inline-size: none; }
  .social-filters { gap: .45rem; padding: .55rem; }
  .social-search { min-block-size: var(--touch-control); }
  .social-filters :deep(.filter-launcher) { inline-size: 100%; justify-self: stretch; }
}
@media (max-width: 21rem) { .social-offer-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
