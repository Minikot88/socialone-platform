<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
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
const visible = computed(() => sectionArticles.value.filter(article => {
  if (gameFilter.value && article.game !== gameFilter.value) return false
  if (regionFilter.value && article.region !== regionFilter.value) return false
  if (props.section !== 'skins') return true
  if (filter.value && article.category !== filter.value) return false
  return !availabilityFilter.value || contentStatus(article) === availabilityFilter.value
}))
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
  <div class="page-heading editorial-heading">
    <h1>{{ snapshot?.translation?.title || $t('common.' + section) }}</h1>
    <p>{{ section === 'skins' ? $t('content.001') : section === 'promotions' ? $t('content.002') : $t('content.003') }}</p>
  </div>
  <div class="form-grid surface"><label>{{ $t('common.games') }}<select v-model="gameFilter"><option value="">{{ $t('common.all') }}</option><option v-for="game in gameOptions" :key="game" :value="game">{{ game }}</option></select></label><label>{{ $t('ui.region') }}<select v-model="regionFilter"><option value="">{{ $t('common.all') }}</option><option v-for="region in regionOptions" :key="region" :value="region">{{ region }}</option></select></label><label v-if="section === 'skins'">{{ $t('realContent.availability') }}<select v-model="availabilityFilter"><option value="">{{ $t('common.all') }}</option><option v-for="state in ['upcoming','available','ended','unverified']" :key="state" :value="state">{{ $t('realContent.' + state) }}</option></select></label></div>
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
  <article v-for="article in visible" :key="article.slug" class="surface editorial-card space-y-3">
    <p class="eyebrow">
      {{ article.game || $t('common.' + section) }}
      <span v-if="section === 'skins' && article.is_sample !== true && article.verified"> · {{ $t('content.011') }}</span>
    </p>
    <EditorialSample :slug="article.slug" v-if="article.is_sample === true" cover />
    <MediaCover v-else :src="article.image" :alt="article.image_alt" :title="article.title" :credit="article.image_credit || undefined" />
    <h2><LocaleLink :to="article.studio ? '/pages/' + article.slug : section === 'skins' || section === 'promotions' ? editorialDetailRoute(section, article.slug, article.localized_slug) : publicDetailRoute('news', article.slug, article.localized_slug)">{{ article.title }}</LocaleLink></h2><p>{{ article.summary }}</p>
    <MediaGallery v-if="article.is_sample !== true" :assets="article.assets" :title="article.title" />
    <p v-if="['skin','event','promotion'].includes(article.category)" class="status-badge" :data-availability="articleStatus(article)">{{ $t('realContent.' + articleStatus(article)) }}</p>
    <p v-if="article.release_date">{{ $t('realContent.dateOnly') }}: {{ article.release_date }}<template v-if="article.sale_end_date"> – {{ article.sale_end_date }}</template></p>
    <p v-if="article.starts_at">{{ $t('content.012') }} {{ thaiDate(article.starts_at) }} <span v-if="article.ends_at"> · {{ $t('content.013') }} {{ thaiDate(article.ends_at) }}</span></p>
    <p v-if="article.region">{{ $t('ui.region') }} {{ article.region }}</p>
    <details :open="route.query.article === article.slug"><summary>{{ $t('content.014') }}</summary><p class="prose-text">{{ article.body }}</p></details>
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
@media (max-width: 640px) { .editorial-grid { grid-template-columns: minmax(0, 1fr); } }
</style>

