<script setup lang="ts">
import { useDuplicateGameNames } from '../../game-topup/services/game-name-index'
import { ArrowRight, Gamepad2, Search, ShieldCheck, Sparkles } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { usePublicData, type PublicData } from '../../../public-data'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, money } from '../../../adapters/http/api'
import type { Article, Catalog } from '../../../services/market'
import { contentStatus, promotionStatus } from '../../activities/services/content-status'
import { buildStorefrontSearchResults, filterStorefrontSearchResults, publicDetailRoute, storefrontSearchQueryLimit } from '../services/storefront-search'
import EditorialSample from '../../../components/EditorialSample.vue'
import MediaCover from '../../../components/MediaCover.vue'
import GameTypographyCover from '../../game-topup/components/GameTypographyCover.vue'
import { selectFeaturedGames } from '../../game-topup/services/game-display'
import EmptyPanel from '../../../components/EmptyPanel.vue'
import { Skeleton } from '../../../components/ui/skeleton/index'
import StorefrontSearch from '../../../components/StorefrontSearch.vue'
import { websiteSettings } from '../../../services/website'
import { marketNavigation, marketSettingByHref, isMarketPathActive } from '../../../components/navigation/market-navigation'
import HomepageMarketCards from '../../../components/HomepageMarketCards.vue'
import HomepageHero from '../../../components/HomepageHero.vue'
import HomepageMarketsShowcase from '../../../components/HomepageMarketsShowcase.vue'
import { sampleLabel } from '../../../services/sample-label'
import '../../game-topup/components/homepage-game-row.css'
type Item = PublicData['catalog']['games'][number]
function normalizeGames(value: unknown): Item[] {
 return Array.isArray(value)
  ? value.filter((game): game is Item => !!game && typeof game === 'object' && typeof (game as { name?: unknown }).name === 'string')
  : []
}
function normalizeArticles(value: unknown): Article[] {
 return Array.isArray(value)
  ? value.filter((article): article is Article => !!article && typeof article === 'object')
  : []
}
const catalogCoverSizes = 'auto, (max-width: 640px) 45vw, (max-width: 1000px) 30vw, (max-width: 1280px) 23vw, 294px'
const { t, locale } = useI18n()
const route = useRoute()
const snapshot = usePublicData()
const search = computed(() => typeof route.query.q === 'string' ? route.query.q.trim() : '')
const category = ref('')
const catalogOpened = ref(false)
function showCatalog(event: Event) {
 if ((event.currentTarget as HTMLDetailsElement).open) catalogOpened.value = true
}
const games = ref<Item[]>(normalizeGames(snapshot.value?.catalog?.games))
const articles = ref<Article[]>(normalizeArticles(snapshot.value?.articles))
const catalog = ref<Catalog | undefined>(snapshot.value?.shop)
const error = ref('')
const loading = ref(!snapshot.value)
const categories = computed(() => [...new Set(games.value.map(g => g.category).filter((c): c is string => !!c))])
watch(categories, available => { if (category.value && !available.includes(category.value)) category.value = '' })
const isDuplicateGame = useDuplicateGameNames(games)
const visibleGames = computed(() => games.value.filter(g => (!category.value || g.category === category.value) && g.name.toLowerCase().includes(search.value.toLowerCase())))
const enabledSections = computed(() => websiteSettings.value.home.sections.filter(block => block.enabled))
const contactLinks = computed(() => [
 ['WhatsApp', websiteSettings.value.contact.whatsapp_url], ['LINE', websiteSettings.value.contact.line_url],
 ['Facebook', websiteSettings.value.contact.facebook_url], ['Instagram', websiteSettings.value.contact.instagram_url],
 ['YouTube', websiteSettings.value.contact.youtube_url],
].filter((item): item is [string, string] => !!item[1]))
const hero = computed(() => websiteSettings.value.hero)
const showShowcaseAfterMarket = computed(() => !enabledSections.value.some(({ id }) => id === 'featured_games') || !websiteSettings.value.markets.games)
const heroTargetEnabled = computed(() => !marketNavigation.some(({ href }) =>
 isMarketPathActive(hero.value.link.split(/[?#]/)[0] || '/', href) && !websiteSettings.value.markets[marketSettingByHref[href]]))
function chosen<T extends { id: string | number }>(items: T[], ids: string[]) {
 const byId = new Map(items.map(item => [String(item.id), item]))
 return ids.flatMap(id => byId.get(id) ?? [])
}
const featuredProducts = computed(() => {
 const choices = websiteSettings.value.home.featured_product_ids
 const items = catalog.value?.products || []
 return choices.length ? chosen(items, choices) : items.slice(0, 4)
})
const featuredGames = computed(() => {
 const choices = websiteSettings.value.home.featured_game_ids
 const preferred = choices.length ? chosen(games.value, choices) : games.value.filter(g => g.popular === true || g.popular === 1)
 return selectFeaturedGames(preferred, games.value)
})
const news = computed(() => articles.value.filter(a => !['skin', 'event', 'promotion', 'help'].includes(a.category)).slice(0, 3))
const skins = computed(() => articles.value.filter(a => a.category === 'skin' && contentStatus(a) !== 'ended').slice(0, 3))
const events = computed(() => articles.value.filter(a => a.category === 'event' && contentStatus(a) !== 'ended').slice(0, 3))
const promotions = computed(() => articles.value.filter(a => a.category === 'promotion' && promotionStatus(a) === 'available').slice(0, 3))
const results = computed(() => {
 const source = snapshot.value
 if (!search.value || source?.locale !== locale.value) return []
 const index = buildStorefrontSearchResults(normalizeGames(source.catalog?.games), source.catalog?.services || [], source.shop, normalizeArticles(source.articles), t)
 const sampleProductRoutes = new Set((source.shop?.products ?? []).filter(product => product.is_sample === true)
  .map(product => publicDetailRoute('shop', product.sku, product.localized_slug).path))
 return filterStorefrontSearchResults(index, search.value, locale.value).map(item =>
  sampleProductRoutes.has(item.to.path) ? { ...item, is_sample: true as const } : item)
})
async function load() {
 loading.value = true; error.value = ''
 try {
 const [store, editorial, live] = await Promise.all([api<Catalog>('shop/products'), api<{ articles: Article[] }>('market/articles'), api<{ games: Item[] }>('market/catalog')])
 catalog.value = store; articles.value = normalizeArticles(editorial?.articles); games.value = normalizeGames(live?.games)
 } catch { error.value = t('storefront.catalogUnavailable') } finally { loading.value = false }
}
onMounted(() => { if (!snapshot.value) return load() })
watch(snapshot, data => { if (data) { games.value = normalizeGames(data.catalog?.games); articles.value = normalizeArticles(data.articles); catalog.value = data.shop; loading.value = false } })
</script>
<template>
 <template v-if="search">
  <h1>{{ t('ui.searchResults') }}</h1>
  <StorefrontSearch :query="search" :fallback="results" :games="games" :articles="articles" />
 </template>
 <template v-else>
 <p v-if="error" role="alert">{{ error }} <button @click="load">{{ $t('ui.retry') }}</button></p>
 <template v-for="block in enabledSections" :key="block.id">
 <HomepageHero v-if="block.id === 'hero'" :image="hero.image_url"
  :subtitle="hero.subtitle || block.subtitle || snapshot?.translation?.description || t('common.subtitle')">
  <template v-if="hero.title || block.title">{{ hero.title || block.title }}</template>
  <template v-else-if="snapshot?.translation?.title">{{ snapshot.translation.title }}</template>
  <template v-else>{{ t('common.headline1') }} <em>{{ t('common.headline2') }}</em></template>
  <template #actions>
    <LocaleLink v-if="heroTargetEnabled" :to="hero.link">{{ t('common.cta') }} <ArrowRight :size="17" aria-hidden="true" /></LocaleLink>
    <LocaleLink v-if="websiteSettings.markets.accounts" class="hero-secondary" to="/game-accounts">{{ t('common.marketGameAccounts') }} <Gamepad2 :size="17" aria-hidden="true" /></LocaleLink>
  </template>
  <template #note><span class="hero-trust"><ShieldCheck :size="16" aria-hidden="true" /> {{ $t('storefront.paymentUnavailable') }}</span></template>
 </HomepageHero>
 <form v-if="block.id === 'hero'" class="homepage-search" role="search" method="get">
  <label class="sr-only" for="homepage-search-input">{{ $t('app.002') }}</label>
  <Search :size="20" aria-hidden="true" />
  <input id="homepage-search-input" type="search" name="q" :maxlength="storefrontSearchQueryLimit" :placeholder="$t('app.003')" :value="search">
  <button type="submit"><Search :size="19" aria-hidden="true" /><span>{{ $t('common.search') }}</span></button>
 </form>
 <template v-if="block.id === 'markets' && Object.values(websiteSettings.markets).some(Boolean)">
  <h2 v-if="block.title">{{ block.title }}</h2>
  <p v-if="block.subtitle">{{ block.subtitle }}</p>
  <HomepageMarketCards />
  <HomepageMarketsShowcase v-if="showShowcaseAfterMarket" />
 </template>
 <section v-if="block.id === 'featured_games' && websiteSettings.markets.games && !error && featuredGames.length"  class="discovery-section featured-games-section">
  <div class="section-heading">
   <h2 class="home-game-heading"><Gamepad2 aria-hidden="true" />{{ block.title || $t('storefront.featuredGamesTitle') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p>
   <LocaleLink class="section-link" to="/games">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink>
  </div>
  <div class="home-popular-row">
   <LocaleLink v-for="g in featuredGames" :key="g.id" :to="publicDetailRoute('games', g.id, g.localized_slug)" class="visual-card featured-game-card">
    <GameTypographyCover :name="g.name" />
    <div class="home-popular-copy">
     <h3>{{ g.name }}</h3>
     <p>{{ g.price !== null ? $t('common.fromPrice') + ' ' + money(g.price) : $t('common.details') }}</p>
     <small v-if="isDuplicateGame(g.name)" class="game-offer-identity">#{{ g.id }}<template v-if="g.category"> · {{ g.category }}</template></small>
     <ArrowRight class="home-popular-arrow" :size="17" aria-hidden="true" />
    </div>
   </LocaleLink>
  </div>
 </section>
 <HomepageMarketsShowcase v-if="block.id === 'featured_games' && !showShowcaseAfterMarket && enabledSections.some(({ id }) => id === 'markets')" />
 <section v-if="block.id === 'featured_games' && websiteSettings.markets.games && !error" class="discovery-section all-games-section" ><div class="section-heading"><div><h2>{{ $t('storefront.allGamesTitle') }}</h2></div><LocaleLink class="section-link" to="/games">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div>
  <details class="all-games-disclosure" @toggle="showCatalog"><summary>{{ $t('ui.viewAll') }} · {{ games.length }}</summary><div v-if="categories.length" class="category-tabs"><button :aria-pressed="!category" @click="category = ''">{{ $t('common.all') }} <span v-if="games.length">{{ games.length }}</span></button><button v-for="c in categories" :key="c" :aria-pressed="category === c" @click="category = c">{{ c }}</button></div>
   <div v-if="loading" class="game-card-grid" role="status" :aria-label="$t('ui.loadingGames')"><Skeleton v-for="n in 8" :key="n" class="h-64 rounded-2xl" /></div>
   <div v-else class="game-card-grid">
    <LocaleLink v-for="g in visibleGames" :key="g.id" :to="publicDetailRoute('games', g.id, g.localized_slug)" class="visual-card storefront-game-card">
     <GameTypographyCover v-if="catalogOpened" :name="g.name" />
     <div class="visual-card-body">
      <h3>{{ g.name }}</h3>
      <p>{{ g.price !== null ? $t('common.fromPrice') + ' ' + money(g.price) : $t('common.details') }}</p>
      <small v-if="isDuplicateGame(g.name)" class="game-offer-identity">#{{ g.id }}<template v-if="g.category"> · {{ g.category }}</template></small>
      <span class="card-arrow"><ArrowRight :size="17" aria-hidden="true" /></span>
     </div>
    </LocaleLink>
   </div>
  </details>
 </section>
 <section v-if="block.id === 'featured_products' && !error && featuredProducts.length" class="discovery-section product-gallery"><div class="section-heading"><h2>{{ block.title || $t('storefront.010') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p><LocaleLink class="section-link" to="/shop">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div><div class="game-card-grid"><LocaleLink v-for="p in featuredProducts" :key="p.id" class="visual-card shop-gallery-card" :to="publicDetailRoute('shop', p.sku, p.localized_slug)"><MediaCover variant="banner" :sizes="catalogCoverSizes" :src="p.image" :alt="p.image_alt" :title="p.name" :credit="p.image_credit" :kind="p.platform" /><div class="visual-card-body"><h3>{{ p.name }}</h3><small v-if="p.is_sample" class="product-sample-label">{{ sampleLabel(locale) }}</small><p>{{ money(p.price) }}</p></div></LocaleLink></div></section>
 <section v-if="block.id === 'promotions' && !error" class="discovery-section">
  <div class="section-heading"><div><p class="eyebrow">{{ $t('storefront.heroOffersEyebrow') }}</p><h2>{{ block.title || $t('common.promotions') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p></div><LocaleLink class="section-link" to="/promotions">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div>
  <div v-if="promotions.length" class="tile-grid">
   <article v-for="promotion in promotions" :key="promotion.slug" class="surface">
    <EditorialSample v-if="promotion.is_sample === true" :slug="promotion.slug" />
    <MediaCover v-else-if="promotion.image" variant="banner" :src="promotion.image" :title="promotion.title" :alt="promotion.image_alt" :credit="promotion.image_credit" />
    <h3>{{ promotion.title }}</h3><p>{{ promotion.summary }}</p>
    <LocaleLink :to="{ path: '/promotions', query: { article: promotion.slug } }">{{ $t(promotion.is_sample === true ? 'common.details' : 'storefront.019') }}</LocaleLink>
   </article>
  </div>
  <EmptyPanel v-else :title="$t('storefront.020')" :description="$t('storefront.021')" to="/games" :action="$t('storefront.022')" />
 </section>
 <section v-if="block.id === 'skins' && !error" class="discovery-section">
  <div class="section-heading"><div><h2>{{ block.title || $t('common.skins') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p></div><LocaleLink class="section-link" to="/skins">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div>
  <div v-if="skins.length" class="tile-grid home-editorial-grid">
   <LocaleLink v-for="a in skins" :key="a.slug" class="visual-card" :to="publicDetailRoute('news', a.slug, a.localized_slug)">
    <EditorialSample v-if="a.is_sample === true" :slug="a.slug" cover />
    <MediaCover v-else variant="banner" :src="a.image" :alt="a.image_alt" :title="a.game || a.title" :credit="a.image_credit" />
    <div class="visual-card-body"><h3>{{ a.title }}</h3><p>{{ a.summary }}</p></div>
   </LocaleLink>
  </div>
  <EmptyPanel v-else :title="$t('storefront.skinsEmptyTitle')" :description="$t('storefront.026')" to="/skins" :action="$t('ui.viewAll')" />
 </section>
 <section v-if="block.id === 'events' && !error" class="discovery-section">
  <div class="section-heading"><div><h2>{{ block.title || $t('common.events') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p></div><LocaleLink class="section-link" to="/events">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div>
  <div v-if="events.length" class="tile-grid home-editorial-grid">
   <LocaleLink v-for="a in events" :key="a.slug" class="visual-card" :to="publicDetailRoute('news', a.slug, a.localized_slug)">
    <EditorialSample v-if="a.is_sample === true" :slug="a.slug" cover />
    <MediaCover v-else variant="banner" :src="a.image" :alt="a.image_alt" :title="a.game || a.title" :credit="a.image_credit" />
    <div class="visual-card-body"><h3>{{ a.title }}</h3><p>{{ a.summary }}</p></div>
   </LocaleLink>
  </div>
  <EmptyPanel v-else :title="$t('storefront.eventsEmptyTitle')" :description="$t('storefront.026')" to="/events" :action="$t('ui.viewAll')" />
 </section>
 <section v-if="block.id === 'news' && !error" class="discovery-section">
  <div class="section-heading"><div><p class="eyebrow">{{ $t('storefront.heroNewsEyebrow') }}</p><h2>{{ block.title || $t('storefront.023') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p></div><LocaleLink class="section-link" to="/news">{{ $t('storefront.024') }} <ArrowRight :size="17" /></LocaleLink></div>
  <div v-if="news.length" class="tile-grid home-editorial-grid">
   <LocaleLink v-for="a in news" :key="a.slug" class="visual-card" :to="publicDetailRoute('news', a.slug, a.localized_slug)">
    <EditorialSample v-if="a.is_sample === true" :slug="a.slug" cover />
    <MediaCover v-else variant="banner" :src="a.image" :alt="a.image_alt" :title="a.game || a.title" :credit="a.image_credit" />
    <div class="visual-card-body"><h3>{{ a.title }}</h3><p>{{ a.summary }}</p></div>
   </LocaleLink>
  </div>
  <EmptyPanel v-else :title="$t('storefront.025')" :description="$t('storefront.026')" to="/news" :action="$t('storefront.027')" />
 </section>
 <section v-if="block.id === 'contact' && (block.title || block.subtitle || contactLinks.length || websiteSettings.contact.email || websiteSettings.contact.phone)" class="surface">
  <h2>{{ block.title || $t('app.012') }}</h2>
  <p v-if="block.subtitle">{{ block.subtitle }}</p>
  <p v-if="websiteSettings.contact.email"><a :href="'mailto:' + websiteSettings.contact.email">{{ websiteSettings.contact.email }}</a></p>
  <p v-for="[label, href] in contactLinks" :key="label"><a :href="href" rel="noopener noreferrer" target="_blank">{{ label }}</a></p>
  <p v-if="websiteSettings.contact.phone"><a :href="'tel:' + websiteSettings.contact.phone">{{ websiteSettings.contact.phone }}</a></p>
 </section>
 </template>
 <section class="help-strip"><ShieldCheck :size="28" /><div><h2>{{ $t('common.faq') }} · {{ $t('storefront.031') }}</h2><p>{{ $t('storefront.032') }}</p></div><LocaleLink to="/faq">{{ $t('common.faq') }}</LocaleLink><LocaleLink to="/help">{{ $t('common.help') }} <ArrowRight :size="17" /></LocaleLink><Sparkles :size="24" aria-hidden="true" /></section>
 <aside class="design-preview-entry"><LocaleLink to="/preview">{{ locale === 'th' ? 'ทดลองหน้าตา SocialOne' : 'Explore the design preview' }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></aside>
 </template>
</template>

<style scoped>
.homepage-search { position:relative; z-index:1; display:flex; align-items:center; gap:.55rem; width:min(100% - 1rem, 47.5rem); margin:-.75rem auto .8rem; padding:.35rem .45rem .35rem .8rem; border:1px solid var(--border); border-radius:.75rem; background:var(--surface-raised); box-shadow:0 6px 18px #14334d13; color:var(--secondary); }
.homepage-search input { flex:1; min-width:0; min-height:2.6rem; border:0; outline:0; background:transparent; color:var(--ink); font-size:.95rem; }
.homepage-search input:focus-visible { outline:2px solid var(--electric-strong); outline-offset:1px; border-radius:.25rem; }
.homepage-search button { display:inline-flex; align-items:center; justify-content:center; gap:.35rem; min-height:2.6rem; padding:.4rem 1rem; border:0; border-radius:.55rem; background:var(--primary); color:white; font-weight:700; }
@media(max-width:40rem) { .homepage-search { margin:-.5rem .3rem .7rem; width:calc(100% - .6rem); padding:.25rem .3rem .25rem .55rem; } .homepage-search button { min-width:2.65rem; padding-inline:.55rem; } }
.design-preview-entry { display: flex; justify-content: flex-end; margin-block-end: .35rem; }
.design-preview-entry a { display: inline-flex; align-items: center; gap: .4rem; min-block-size: 2.75rem; font-weight: 650; }
.home-game-heading { display: flex; align-items: center; gap: .5rem; }
.home-game-heading > svg { flex: none; color: var(--electric); }
.game-offer-identity { color: var(--secondary); font-variant-numeric: tabular-nums; }
.all-games-disclosure { margin-top: var(--space-grid); padding: var(--space-grid); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); }
.all-games-disclosure > summary { display: flex; align-items: center; min-height: 2.75rem; padding: .5rem .75rem; border-radius: .6rem; color: var(--link); }
.all-games-disclosure[open] > summary { margin-bottom: .75rem; background: var(--soft); }
.home-editorial-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.hero-trust { margin: 0; line-height: 1.45; }
.hero-trust svg { flex: none; }
@media (max-width: 35.99rem) {
 .home-editorial-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
