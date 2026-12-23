<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Heart, Newspaper } from 'lucide-vue-next'
import { usePublicData } from '../../../public-data'
import { useRoute } from 'vue-router'
import { api } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import type { Article } from '../../../services/market'
import EditorialSample from '../../../components/EditorialSample.vue'
import MediaCover from '../../../components/MediaCover.vue'
import MediaGallery from '../../../components/MediaGallery.vue'
import { contentStatus, promotionStatus } from '../services/content-status'
import { useSession } from '../../../stores/session'
import { publicDetailRoute } from '../../catalog/services/storefront-search'
import { editorialDetailRoute } from '../../../services/public-snapshot-path'

const props = defineProps<{ section: 'news' | 'skins' | 'promotions' }>()
const route = useRoute()
const session = useSession()
const snapshot = usePublicData()
const baseArticles = ref<Article[] | undefined>(snapshot.value?.articles)
const studioArticles = ref<Array<Article & {studio:true}>>([])
const articles = computed(() => baseArticles.value ? [...baseArticles.value.map(item => ({...item, studio:false as const})), ...studioArticles.value.filter(item => !baseArticles.value!.some(existing => existing.slug === item.slug))] : undefined)
const followed = ref<string[]>([])
interface ContentFollow { game_id: number; kind: 'character' | 'skin' | 'event'; reference: string }
const contentFollows = ref<ContentFollow[]>([])
const error = ref('')
const busy = ref(false)
const filter = ref('')
const newsSearch = ref('')
const newsView = ref<'all' | 'featured' | 'latest'>('all')
const likedNews = ref(new Set<string>())
const gameFilter = ref('')
const regionFilter = ref('')
const availabilityFilter = ref('')
const sectionArticles = computed(() => (articles.value ?? []).filter(({ category }) => {
  if (props.section === 'skins') return category === 'skin' || category === 'event'
  if (props.section === 'promotions') return category === 'promotion'
  return !['skin', 'event', 'promotion', 'help'].includes(category)
}))
const gameOptions = computed(() => [...new Set(sectionArticles.value.map(article => article.game).filter(Boolean))])
const regionOptions = computed(() => [...new Set(sectionArticles.value.map(article => article.region).filter(Boolean))])
const articleStatus = (article: Article) => article.category === 'promotion' ? promotionStatus(article) : contentStatus(article)
const articleHref = (article: Article & { studio?: boolean }) => article.studio ? '/pages/' + article.slug
  : props.section === 'skins' || props.section === 'promotions' ? editorialDetailRoute(props.section, article.slug, article.localized_slug)
    : publicDetailRoute('news', article.slug, article.localized_slug)
const visible = computed(() => sectionArticles.value.filter(article => {
  if (props.section === 'news' && newsSearch.value.trim() &&
    !`${article.title} ${article.summary} ${article.body}`.toLocaleLowerCase().includes(newsSearch.value.trim().toLocaleLowerCase())) return false
  if (props.section === 'news' && newsView.value === 'featured' && !article.is_featured) return false
  if (gameFilter.value && article.game !== gameFilter.value) return false
  if (regionFilter.value && article.region !== regionFilter.value) return false
  if (props.section !== 'skins') return true
  if (filter.value && article.category !== filter.value) return false
  return !availabilityFilter.value || contentStatus(article) === availabilityFilter.value
}).sort((a, b) => newsView.value === 'latest' ? Date.parse(b.publish_at) - Date.parse(a.publish_at) : 0))
function follows(game: string) { return followed.value.includes(game.toLowerCase()) }
let studioLoad = 0
async function loadStudioArticles() {
  const request = ++studioLoad
  try {
    if (!snapshot.value) baseArticles.value = (await api<{ articles: Article[] }>('market/articles')).articles
    const kinds = props.section === 'skins' ? ['skin','event'] : props.section === 'promotions' ? ['promotion'] : ['news']
    const locale = encodeURIComponent(String(route.params.locale || 'th'))
    const published = await Promise.all(kinds.map(kind => api<{items: Array<{slug:string;kind:string;data_source?:string;title:string;summary:string;body:string;image_url:string|null;image_alt:string;source_url:string;source_owner:string;region:string;starts_at:string|null;ends_at:string|null;publish_at:string}>}>(`studio/public/items?kind=${kind}&locale=${locale}`)))
    if (request !== studioLoad) return
    studioArticles.value = published.flatMap(({items}) => items.map(item => ({ ...item, category:item.kind, game:'', source_url:item.source_url, verified:item.data_source !== 'SIMULATED', image:item.image_url, image_credit:item.source_owner, is_sample:item.data_source === 'SIMULATED', studio:true as const })))
  } catch (failure) { if (request === studioLoad) error.value = (failure as Error).message }
}
onMounted(async () => {
  await loadStudioArticles()
  try {
    if (session.account?.role === 'customer') {
      followed.value = (await api<{ games: string[] }>('market/follows')).games
      contentFollows.value = (await api<{ follows: ContentFollow[] }>('market/game-content/follows')).follows
    }
  } catch (failure) { error.value = (failure as Error).message }
})
async function follow(game: string) {
  if (!session.account || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await api('market/follows', { body: { game, enabled: !follows(game) }, csrf: session.account.csrf })
    followed.value = (await api<{ games: string[] }>('market/follows')).games
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
watch(snapshot, data => { if (data) baseArticles.value = data.articles })
watch([() => props.section, () => route.params.locale], () => { void loadStudioArticles() })
watch([gameOptions, regionOptions], ([games, regions]) => {
  if (!games.includes(gameFilter.value)) gameFilter.value = ''
  if (!regions.includes(regionFilter.value)) regionFilter.value = ''
})
function tracks(target: ContentFollow) {
  return contentFollows.value.some(f => f.game_id === target.game_id && f.kind === target.kind && f.reference === target.reference)
}
function toggleNewsLike(slug: string) {
  const next = new Set(likedNews.value)
  if (next.has(slug)) next.delete(slug)
  else next.add(slug)
  likedNews.value = next
}
async function track(target: ContentFollow) {
  if (!session.account || busy.value) return
  busy.value = true; error.value = ''
  try {
    await api('market/game-content/follows', { body: { ...target, enabled: !tracks(target) }, csrf: session.account.csrf })
    contentFollows.value = (await api<{ follows: ContentFollow[] }>('market/game-content/follows')).follows
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
</script>
<template>
  <div class="page-heading editorial-heading" :class="{ 'editorial-heading--news': section === 'news' }">
    <span v-if="section === 'news'" class="news-v49-heading-icon"><Newspaper :size="21" aria-hidden="true" /></span>
    <div><h1>{{ snapshot?.translation?.title || $t('common.' + section) }}</h1>
      <p>{{ section === 'news' ? 'Gaming News' : section === 'skins' ? $t('content.001') : $t('content.002') }}</p>
    </div>
  </div>
  <div v-if="section === 'news'" class="news-v49-tools">
    <label class="news-v49-search"><span class="sr-only">{{ $t('common.search') }}</span><input v-model="newsSearch" type="search" :placeholder="$t('common.search')"></label>
    <div class="news-v49-tabs" role="group" :aria-label="$t('common.news')">
      <button type="button" :aria-pressed="newsView === 'all'" @click="newsView = 'all'">{{ $t('common.all') }}</button>
      <button type="button" :aria-pressed="newsView === 'featured'" @click="newsView = 'featured'">{{ $t('storefront.featuredGamesTitle') }}</button>
      <button type="button" :aria-pressed="newsView === 'latest'" @click="newsView = 'latest'">{{ $t('affiliateMarketplace.filters.latest') }}</button>
    </div>
  </div>
  <div v-else class="form-grid surface"><label>{{ $t('common.games') }}<select v-model="gameFilter"><option value="">{{ $t('common.all') }}</option><option v-for="game in gameOptions" :key="game" :value="game">{{ game }}</option></select></label><label>{{ $t('ui.region') }}<select v-model="regionFilter"><option value="">{{ $t('common.all') }}</option><option v-for="region in regionOptions" :key="region" :value="region">{{ region }}</option></select></label><label v-if="section === 'skins'">{{ $t('realContent.availability') }}<select v-model="availabilityFilter"><option value="">{{ $t('common.all') }}</option><option v-for="state in ['upcoming','available','ended','unverified']" :key="state" :value="state">{{ $t('realContent.' + state) }}</option></select></label></div>
  <div v-if="section === 'skins'" class="skin-gallery-tools surface">
    <p>{{ $t('content.004') }}</p>
    <label>{{ $t('ui.category') }}<select v-model="filter"><option value="">{{ $t('common.all') }}</option><option value="skin">{{ $t('content.005') }}</option><option value="event">{{ $t('content.006') }}</option></select></label>
    <p v-if="followed.length">{{ $t('content.007') }}</p>
    <button v-for="game in followed" :key="game" type="button" :disabled="busy" @click="follow(game)">{{ $t('content.008') }} {{ game }}</button>
    <button v-for="target in contentFollows" :key="target.game_id + target.kind + target.reference" type="button" :disabled="busy" @click="track(target)">{{ $t('content.008') }} {{ target.reference }}</button>
  </div>
  <p v-if="error" role="alert">{{ error }}</p>
  <p v-if="!articles && !error" role="status">{{ $t('content.009') }}</p>
  <p v-else-if="articles && !visible.length" role="status">{{ $t('content.010') }}</p>
  <section class="editorial-grid">
  <article v-for="article in visible" :key="article.slug" class="surface editorial-card" :class="{ 'editorial-card--news': section === 'news', 'space-y-3': section !== 'news' }">
    <p class="eyebrow">
      {{ article.game || $t('common.' + section) }}
      <span v-if="section === 'skins' && article.is_sample !== true && article.verified"> · {{ $t('content.011') }}</span>
    </p>
    <div v-if="section === 'news' && article.is_sample === true" class="news-v49-art"><strong>{{ article.title }}</strong><span>SOCIALONE</span></div>
    <EditorialSample :slug="article.slug" v-else-if="article.is_sample === true" cover />
    <MediaCover v-else :src="article.image" :alt="article.image_alt" :title="article.title" :credit="article.image_credit || undefined" />
    <h2><LocaleLink :to="articleHref(article)">{{ article.title }}</LocaleLink></h2><p>{{ article.summary }}</p>
    <LocaleLink v-if="section === 'news'" class="news-v49-more" :to="articleHref(article)">{{ $t('common.details') }}</LocaleLink>
    <MediaGallery v-if="article.is_sample !== true" :assets="article.assets" :title="article.title" />
    <p v-if="['skin','event','promotion'].includes(article.category)" class="status-badge" :data-availability="articleStatus(article)">{{ $t('realContent.' + articleStatus(article)) }}</p>
    <p v-if="article.release_date">{{ $t('realContent.dateOnly') }}: {{ article.release_date }}<template v-if="article.sale_end_date"> – {{ article.sale_end_date }}</template></p>
    <p v-if="article.starts_at">{{ $t('content.012') }} {{ thaiDate(article.starts_at) }} <span v-if="article.ends_at"> · {{ $t('content.013') }} {{ thaiDate(article.ends_at) }}</span></p>
    <p v-if="article.region && section !== 'news'">{{ $t('ui.region') }} {{ article.region }}</p>
    <details v-if="section !== 'news'" :open="route.query.article === article.slug"><summary>{{ $t('content.014') }}</summary><p class="prose-text">{{ article.body }}</p></details>
    <button v-if="section === 'news'" class="news-v49-like" type="button" :aria-pressed="likedNews.has(article.slug)" :aria-label="likedNews.has(article.slug) ? $t('content.008') : $t('content.016')" @click="toggleNewsLike(article.slug)"><Heart :size="16" aria-hidden="true" /></button>
    <template v-if="article.is_sample !== true">
      <a v-if="article.source_url" :href="article.source_url" target="_blank" rel="noopener noreferrer">{{ $t('content.015') }}</a>
      <div v-if="section === 'skins' && article.game && session.account?.role === 'customer'" class="article-actions">
        <button type="button" :aria-pressed="follows(article.game)" :disabled="busy" @click="follow(article.game)">
          {{ follows(article.game) ? $t('content.008') : $t('content.016') }} {{ article.game }}
        </button>
        <template v-if="article.game_id">
          <button v-if="article.character_name" type="button" :disabled="busy" :aria-pressed="tracks({ game_id: article.game_id, kind: 'character', reference: article.character_name })" @click="track({ game_id: article.game_id, kind: 'character', reference: article.character_name })">{{ $t('realContent.followCharacter') }} · {{ article.character_name }}</button>
          <button v-if="['skin','event'].includes(article.category)" type="button" :disabled="busy" :aria-pressed="tracks({ game_id: article.game_id, kind: article.category as 'skin' | 'event', reference: article.slug })" @click="track({ game_id: article.game_id, kind: article.category as 'skin' | 'event', reference: article.slug })">{{ $t('realContent.followItem') }}</button>
        </template>
      </div>
      <LocaleLink v-else-if="section === 'skins' && !session.account" to="/login">{{ $t('content.017') }}</LocaleLink>
    </template>
  </article>
  </section>
</template>

<style scoped>
.editorial-heading { padding: var(--space-panel); border-radius: var(--radius-card); background: radial-gradient(ellipse at 95% 0, var(--electric-glow), transparent 52%), var(--surface-raised); }
.editorial-heading, .editorial-card, .skin-gallery-tools { overflow-wrap: anywhere; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); align-items: end; gap: var(--space-grid); }
.skin-gallery-tools, .article-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-grid); }
.skin-gallery-tools > :is(p, label) { flex-basis: 100%; min-inline-size: 0; }
:is(.form-grid, .skin-gallery-tools) select { inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.editorial-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-grid); }
.editorial-card { min-inline-size: 0; align-content: start; }
.editorial-card :deep(.media-cover) { aspect-ratio: 16 / 9; min-block-size: 0; border-radius: var(--radius-control); }
.editorial-card h2 { font-size: 1.2rem; }
.editorial-card h2 :deep(a), .editorial-card > :deep(a) { display: inline-flex; align-items: center; min-block-size: var(--touch-control); max-inline-size: 100%; }
.editorial-card summary, :is(.skin-gallery-tools, .article-actions) button { min-block-size: var(--touch-control); }
:is(.skin-gallery-tools, .article-actions) button { max-inline-size: 100%; white-space: normal; }
.news-v49-tools { display: grid; gap: .55rem; margin-block-end: .15rem; }
.news-v49-search { display: block; min-inline-size: 0; }
.news-v49-search input { inline-size: 100%; min-inline-size: 0; min-block-size: 2.5rem; padding-inline: .7rem; border: 1px solid var(--border); border-radius: .45rem; background: var(--surface-raised); color: var(--foreground); }
.editorial-heading--news { display: flex; align-items: center; gap: .9rem; inline-size: 100%; max-inline-size: none; min-block-size: 5.25rem; margin-block-start: -.65rem; padding: .8rem; }
.editorial-heading--news h1 { margin: 0; font-size: 1.45rem; }
.editorial-heading--news p { margin: .2rem 0 0; font-size: .84rem; }
.news-v49-heading-icon { display: grid; flex: 0 0 2.4rem; inline-size: 2.4rem; block-size: 2.4rem; place-items: center; border: 1px solid #c5ddf9; border-radius: .5rem; color: #1767b5; background: white; }
.news-v49-tabs { display: flex; flex-wrap: wrap; gap: .4rem; }
.news-v49-tabs button { min-block-size: 2.25rem; padding-inline: .75rem; border: 1px solid var(--border); border-radius: .45rem; background: var(--surface-raised); color: var(--foreground); font-size: .82rem; font-weight: 700; }
.news-v49-tabs button[aria-pressed='true'] { border-color: #1767b5; background: #1767b5; color: white; }
.editorial-grid:has(.editorial-card--news) { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .8rem; margin-block-start: .25rem; }
.editorial-card--news { position: relative; gap: .45rem; padding: .55rem; border: 1px solid #d6e0eb; box-shadow: 0 7px 18px #17375b0c; }
.editorial-card--news > .eyebrow { display: none; }
.news-v49-art { position: relative; display: grid; min-block-size: 8.45rem; align-content: center; justify-items: center; gap: .5rem; overflow: hidden; border-radius: .42rem .42rem 0 0; background: linear-gradient(118deg, #143e70, #2d70ad 66%, #1e4d83); color: white; text-align: center; }
.news-v49-art::after { content: ''; position: absolute; inline-size: 8rem; block-size: 8rem; margin-inline-start: 68%; margin-block-start: 4rem; border: 2px dashed #a9d0f888; border-radius: 50%; transform: rotate(-24deg); pointer-events: none; }
.news-v49-art strong { z-index: 1; max-inline-size: 90%; font-size: clamp(1rem, 1.5vw, 1.45rem); font-weight: 800; }
.news-v49-art span { z-index: 1; font-size: .65rem; font-weight: 800; letter-spacing: .16em; color: #cae3ff; }
.editorial-card--news h2 { margin-block: .15rem 0; font-size: .96rem; }
.editorial-card--news > p { margin-block: 0; font-size: .82rem; }
.news-v49-more { display: inline-flex; align-items: center; min-block-size: 2.25rem; width: fit-content; padding-inline: .6rem; border-radius: .4rem; background: #1767b5; color: white; font-size: .78rem; font-weight: 700; text-decoration: none; }
.news-v49-like { position: absolute; inset-inline-end: .55rem; inset-block-end: .55rem; display: grid; inline-size: 2.25rem; block-size: 2.25rem; place-items: center; border: 1px solid #d8e2ee; border-radius: .45rem; background: white; color: #19334d; }
.news-v49-like[aria-pressed='true'] { color: #e14568; }
@media (max-width: 640px) { .editorial-grid { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 1080px) { .editorial-grid:has(.editorial-card--news) { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 820px) { .editorial-grid:has(.editorial-card--news) { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) { .editorial-grid:has(.editorial-card--news) { grid-template-columns: minmax(0, 1fr); } }
</style>

