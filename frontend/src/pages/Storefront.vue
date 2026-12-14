<script setup lang="ts">
import { useDuplicateGameNames } from '../services/game-name-index'
import { ArrowRight, Gamepad2, ShieldCheck, Sparkles } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { usePublicData, type PublicData } from '../public-data'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, money } from '../services/api'
import type { Article, Catalog } from '../services/market'
import { contentStatus, promotionStatus } from '../services/content-status'
import { buildStorefrontSearchResults, filterStorefrontSearchResults, publicDetailRoute } from '../services/storefront-search'
import EditorialSample from '../components/EditorialSample.vue'
import MediaCover from '../components/MediaCover.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import StorefrontSearch from '../components/StorefrontSearch.vue'
import { websiteSettings } from '../services/website'
import { marketNavigation, marketSettingByHref, isMarketPathActive } from '../components/market-navigation'
import HomepageMarketCards from '../components/HomepageMarketCards.vue'
import { sampleLabel } from '../services/sample-label'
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
const featuredCoverSizes = 'auto, (max-width: 760px) 45vw, (max-width: 1280px) 23vw, 294px'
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
 if (choices.length) return chosen(games.value, choices)
 const popular = games.value.filter(g => g.popular === true || g.popular === 1)
 const seenImages = new Set<string>()
 const illustrated = popular.filter(game => {
  if (!game.image || seenImages.has(game.image)) return false
  seenImages.add(game.image)
  return true
 })
 return [...illustrated, ...popular.filter(game => !game.image)].slice(0, 4)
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
 <StorefrontSearch v-if="search" :query="search" :fallback="results" :games="games" :articles="articles" />
 <p v-if="error" role="alert">{{ error }} <button @click="load">{{ $t('ui.retry') }}</button></p>
 <template v-for="block in enabledSections" :key="block.id">
 <section v-if="block.id === 'hero'" class="electric-hero" data-hero-layout="responsive">
  <picture class="hero-visual">
   <source v-if="!hero.image_url" srcset="../assets/socialone-controller-banner.webp" type="image/webp">
   <img v-if="hero.image_url" class="hero-artwork" :src="hero.image_url" width="1672" height="941" alt="" fetchpriority="high">
   <img v-else class="hero-artwork"  src="../assets/socialone-hero-controller.jpg" width="1672" height="941" alt="" fetchpriority="high">
  </picture>
  <div class="hero-copy">
   <h1 v-if="hero.title || block.title">{{ hero.title || block.title }}</h1><h1 v-else-if="snapshot?.translation?.title">{{ snapshot.translation.title }}</h1><h1 v-else>{{ t('common.headline1') }} <em>{{ t('common.headline2') }}</em></h1>
   <p>{{ hero.subtitle || block.subtitle || snapshot?.translation?.description || t('common.subtitle') }}</p>
   <div class="hero-actions">
    <Button v-if="heroTargetEnabled" as-child size="lg"><LocaleLink :to="hero.link">{{ t('common.cta') }} <ArrowRight :size="18" /></LocaleLink></Button>
    <LocaleLink v-if="websiteSettings.markets.accounts" class="hero-secondary" to="/game-accounts">{{ t('common.marketGameAccounts') }} <Gamepad2 :size="17" aria-hidden="true" /></LocaleLink>
   </div>
   <span class="hero-trust"><ShieldCheck :size="16" /> {{ $t('storefront.paymentUnavailable') }}</span>
  </div>
 </section>
 <template v-if="block.id === 'markets' && Object.values(websiteSettings.markets).some(Boolean)">
  <h2 v-if="block.title">{{ block.title }}</h2>
  <p v-if="block.subtitle">{{ block.subtitle }}</p>
  <HomepageMarketCards class="storefront-homepage-markets" />
 </template>
 <section v-if="block.id === 'featured_games' && websiteSettings.markets.games && !error && featuredGames.length"  class="discovery-section featured-games-section">
  <div class="section-heading">
   <h2 class="home-game-heading"><Gamepad2 aria-hidden="true" />{{ block.title || $t('storefront.featuredGamesTitle') }}</h2><p v-if="block.subtitle">{{ block.subtitle }}</p>
   <LocaleLink class="section-link" to="/games">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink>
  </div>
  <div class="game-card-grid featured-game-grid">
   <LocaleLink v-for="g in featuredGames" :key="g.id" :to="publicDetailRoute('games', g.id, g.localized_slug)" class="visual-card featured-game-card">
    <MediaCover class="storefront-game-cover" variant="game" :sizes="featuredCoverSizes" compact-missing
      :src="g.image" :alt="g.image_alt" :title="g.name" :credit="g.image_credit" />
    <div class="visual-card-body">
     <h3>{{ g.name }}</h3>
     <p>{{ g.price !== null ? $t('common.fromPrice') + ' ' + money(g.price) : $t('common.details') }}</p>
     <small v-if="isDuplicateGame(g.name)" class="game-offer-identity">#{{ g.id }}<template v-if="g.category"> · {{ g.category }}</template></small>
     <span class="featured-topup-cta">{{ $t('common.cta') }}</span>
    </div>
   </LocaleLink>
  </div>
 </section>
 <section v-if="block.id === 'featured_games' && websiteSettings.markets.games && !error" class="discovery-section all-games-section" ><div class="section-heading"><div><h2>{{ $t('storefront.allGamesTitle') }}</h2></div><LocaleLink class="section-link" to="/games">{{ $t('ui.viewAll') }} <ArrowRight :size="17" /></LocaleLink></div>
  <details class="all-games-disclosure" @toggle="showCatalog"><summary>{{ $t('ui.viewAll') }} · {{ games.length }}</summary><div v-if="categories.length" class="category-tabs"><button :aria-pressed="!category" @click="category = ''">{{ $t('common.all') }} <span v-if="games.length">{{ games.length }}</span></button><button v-for="c in categories" :key="c" :aria-pressed="category === c" @click="category = c">{{ c }}</button></div>
   <div v-if="loading" class="game-card-grid" role="status" :aria-label="$t('ui.loadingGames')"><Skeleton v-for="n in 8" :key="n" class="h-64 rounded-2xl" /></div>
   <div v-else class="game-card-grid">
    <LocaleLink v-for="g in visibleGames" :key="g.id" :to="publicDetailRoute('games', g.id, g.localized_slug)" class="visual-card storefront-game-card">
     <MediaCover v-if="catalogOpened" class="storefront-game-cover" variant="game" :sizes="catalogCoverSizes" compact-missing
       :src="g.image" :alt="g.image_alt" :title="g.name" :credit="g.image_credit" />
     <div class="visual-card-body">
      <h3>{{ g.name }}</h3>
      <p>{{ g.price !== null ? $t('common.fromPrice') + ' ' + money(g.price) : $t('common.details') }}</p>
      <small v-if="isDuplicateGame(g.name)" class="game-offer-identity">#{{ g.id }}<template v-if="g.category"> · {{ g.category }}</template></small>
      <span class="card-arrow"><ArrowRight :size="17" /></span>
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
</template>

<style scoped>
.home-game-heading { display: flex; align-items: center; gap: .5rem; }
.home-game-heading > svg { flex: none; color: var(--electric); }
.featured-game-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-grid); }
.featured-game-card { display: flex; flex-direction: column; }
.featured-game-card :deep(.storefront-game-cover:not(.media-cover--compact) > .media-cover-frame) { aspect-ratio: 3 / 4; }
.featured-game-card :deep(.storefront-game-cover.media-cover--game:not(.media-cover--compact) > .media-cover-frame) { aspect-ratio: 3 / 4 !important; }
.featured-game-card :deep(.storefront-game-cover .media-cover-frame > .media-cover-image.asset-contain) { object-fit: cover; }
.featured-game-card .visual-card-body { flex: 1; display: flex; flex-direction: column; gap: .35rem; }
.featured-game-card h3 { padding-inline: 0; }
.featured-topup-cta { display: grid; place-items: center; min-block-size: var(--touch-control); margin-block-start: auto; padding: .4rem .6rem; border-radius: var(--radius-control); background: var(--primary); color: #fff; text-align: center; font-weight: 700; }
.game-offer-identity { color: var(--secondary); font-variant-numeric: tabular-nums; }
.all-games-disclosure { margin-top: var(--space-grid); padding: var(--space-grid); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); }
.all-games-disclosure > summary { display: flex; align-items: center; min-height: 2.75rem; padding: .5rem .75rem; border-radius: .6rem; color: var(--link); }
.all-games-disclosure[open] > summary { margin-bottom: .75rem; background: var(--soft); }
.home-editorial-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.electric-hero {
 position: relative;
 display: grid;
 grid-template-columns: minmax(0, 1fr);
 min-block-size: clamp(18rem, 25vw, 23rem);
 padding: 0;
 overflow: hidden;
 border: 1px solid color-mix(in srgb, var(--cyber-cyan) 42%, var(--electric));
 border-radius: var(--radius-card);
 background: #142c50;
}
.hero-visual {
 position: absolute;
 inset: 0;
 display: block;
 aspect-ratio: auto;
 max-block-size: none;
 overflow: hidden;
 border-radius: inherit;
}
.hero-artwork { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: center; display: block; }
.electric-hero .hero-copy {
 position: relative;
 z-index: 1;
 grid-area: 1 / 1;
 display: grid;
 align-content: center;
 justify-items: start;
 inline-size: 100%;
 gap: .5rem;
 padding: clamp(1.25rem, 4vw, 3rem);
 background: linear-gradient(90deg, #142c50 0%, color-mix(in srgb, #142c50 96%, transparent) 34%, color-mix(in srgb, #142c50 72%, transparent) 54%, transparent 82%);
 color: #f3f7ff;
}
.electric-hero .hero-copy > :is(h1, p, .hero-actions, .hero-trust) { max-inline-size: min(58%, 42rem); }
.electric-hero .hero-copy > h1 { font-size: clamp(1.7rem, 3vw, 2.8rem); line-height: 1.1; margin: 0; overflow-wrap: anywhere; text-wrap: balance; }
.electric-hero .hero-copy > p { color: #c5d9f2; margin: 0; line-height: 1.5; }
.electric-hero .hero-trust { margin: 0; line-height: 1.45; }
.hero-trust svg { flex: none; }
.hero-actions { max-inline-size: 100%; gap: .5rem; }
.hero-actions > a { min-block-size: var(--touch-control); block-size: auto; white-space: normal; text-align: center; justify-content: center; }
.electric-hero .hero-secondary { background: #22d3ee; color: #102342; border-radius: var(--radius-control); padding: .5rem .85rem; font-weight: 700; }
.storefront-homepage-markets:deep(.market-nav-card) {
 min-block-size: clamp(4.75rem, 6.5vw, 5.5rem);
 position: relative;
 overflow: hidden;
 background: var(--surface-raised);
 border-color: color-mix(in srgb, var(--electric) 16%, var(--border));
 box-shadow: 0 3px 12px color-mix(in srgb, var(--electric) 8%, transparent);
}
.storefront-homepage-markets:deep(.homepage-market-navigation) {
 grid-template-columns: repeat(5, minmax(0, 1fr));
 grid-auto-rows: 1fr;
}
.storefront-homepage-markets:deep(.market-nav-icon) {
 border-color: color-mix(in srgb, var(--electric) 32%, var(--cyber-cyan));
 color: var(--electric-strong);
 background: color-mix(in srgb, var(--soft) 86%, #fff);
 box-shadow: inset 0 0 0 1px color-mix(in srgb, #fff 65%, transparent);
}
.storefront-homepage-markets:deep(.market-nav-card:is(:hover, [aria-current])) {
 transform: translateY(-1px);
 border-color: var(--electric-strong);
 box-shadow: 0 7px 18px color-mix(in srgb, var(--electric) 15%, transparent);
}
[data-hero-layout="responsive"] {
 display: grid;
 grid-template-columns: minmax(0, 1fr);
 min-block-size: clamp(18rem, 25vw, 23rem);
}
[data-hero-layout="responsive"] > .hero-visual {
 position: absolute;
 inset: 0;
 display: block;
 inline-size: 100%;
 block-size: 100%;
 aspect-ratio: auto;
}
[data-hero-layout="responsive"] > .hero-visual .hero-artwork { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: center; }
[data-hero-layout="responsive"] .hero-copy { inline-size: 100%; max-inline-size: none; padding: clamp(1.25rem, 4vw, 3rem); }
[data-hero-layout="responsive"] .hero-copy > h1 { font-size: clamp(1.7rem, 3.1vw, 2.6rem); line-height: 1.1; text-wrap: balance; }
@media (min-width: 64rem) {
 [data-hero-layout="responsive"] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
 }
 [data-hero-layout="responsive"] > .hero-visual {
  grid-area: 1 / 1 / 2 / -1;
  aspect-ratio: auto;
  min-block-size: 100%;
  max-block-size: none;
  border-radius: inherit;
 }
 [data-hero-layout="responsive"] .hero-copy { grid-area: 1 / 1 / 2 / -1; order: 0; padding: 1.5rem clamp(1.5rem, 4vw, 3.5rem); }
 [data-hero-layout="responsive"] .hero-copy > h1 { font-size: clamp(1.9rem, 3.5vw, 3.1rem); }
}
@media (max-width: 47.99rem) {
 [data-hero-layout="responsive"] { min-block-size: clamp(17rem, 70vw, 19rem); }
 [data-hero-layout="responsive"] > .hero-visual { block-size: 100%; aspect-ratio: auto; }
 [data-hero-layout="responsive"] .hero-copy {
  align-content: end;
  padding: clamp(1rem, 5vw, 1.5rem);
  background: linear-gradient(0deg, #142c50 0%, color-mix(in srgb, #142c50 96%, transparent) 44%, color-mix(in srgb, #142c50 58%, transparent) 72%, transparent 100%);
 }
 .electric-hero .hero-copy > :is(h1, p, .hero-actions, .hero-trust) { max-inline-size: 100%; }
 [data-hero-layout="responsive"] .hero-copy > h1 { font-size: clamp(1.5rem, 7vw, 2.2rem); }
 .featured-game-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
 .featured-game-card .visual-card-body { padding: var(--space-grid); }
}
@media (max-width: 35.99rem) {
 .home-editorial-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 56.25rem) {
 .storefront-homepage-markets:deep(.homepage-market-navigation) { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
</style>
