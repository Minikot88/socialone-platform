<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePublicData } from '../../../public-data'
import { contentStatus, promotionStatus } from '../services/content-status'
import { thaiDate } from '../../../services/market'
import EditorialSample from '../../../components/EditorialSample.vue'
import MediaCover from '../../../components/MediaCover.vue'
import MediaGallery from '../../../components/MediaGallery.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { useSession } from '../../../stores/session'
import { api } from '../../../adapters/http/api'
import { publicDetailRoute } from '../../catalog/services/storefront-search'
import { editorialDetailRoute } from '../../../services/public-snapshot-path'

const props = defineProps<{ section: 'events' | 'skins' | 'promotions' }>()
const route = useRoute()
const snapshot = usePublicData()
const session = useSession()
const follows = ref<string[]>([])
const tracked = ref<{ game_id: number; kind: string; reference: string }[]>([])
const busy = ref(false)
const error = ref('')
const category = computed(() => ({ events: 'event', skins: 'skin', promotions: 'promotion' })[props.section])
const article = computed(() => {
  const items = snapshot.value?.articles.filter(item => item.category === category.value) ?? []
  return route.query.source_ref === '1' ? items.find(item => item.slug === route.params.slug)
    : items.find(item => item.localized_slug === route.params.slug) ?? items.find(item => item.slug === route.params.slug)
})
const sourceUrl = computed(() => {
  try {
    const url = new URL(article.value?.source_url ?? '')
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch { return undefined }
})
const availability = computed(() => article.value?.category === 'promotion' ? promotionStatus(article.value) : article.value ? contentStatus(article.value) : 'unverified')
const related = computed(() => (snapshot.value?.articles ?? []).filter(item => item.slug !== article.value?.slug &&
  (item.category === category.value || (!!article.value?.game && item.game === article.value.game))).slice(0, 4))
function link(item: NonNullable<typeof article.value>) {
  const section = ({ event: 'events', skin: 'skins', promotion: 'promotions' } as Record<string, string>)[item.category]
  return section ? editorialDetailRoute(section, item.slug, item.localized_slug) : publicDetailRoute('news', item.slug, item.localized_slug)
}
async function loadFollows() {
  if (session.account?.role !== 'customer') { follows.value = []; tracked.value = []; return }
  try {
    const [games, items] = await Promise.all([api<{ games: string[] }>('market/follows'),
      api<{ follows: typeof tracked.value }>('market/game-content/follows')])
    follows.value = games.games; tracked.value = items.follows
  } catch (failure) { error.value = (failure as Error).message }
}
const isTracked = computed(() => tracked.value.some(item => item.game_id === article.value?.game_id &&
  item.kind === category.value && item.reference === article.value?.slug))
async function toggleFollow() {
  const item = article.value
  if (!item || !session.account || busy.value) return
  busy.value = true; error.value = ''
  try {
    if (item.game_id && ['event', 'skin'].includes(item.category)) {
      await api('market/game-content/follows', { body: { game_id: item.game_id, kind: item.category, reference: item.slug, enabled: !isTracked.value }, csrf: session.account.csrf })
    } else if (item.game) {
      await api('market/follows', { body: { game: item.game, enabled: !follows.value.includes(item.game) }, csrf: session.account.csrf })
    }
    await loadFollows()
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
onMounted(loadFollows)
watch(() => session.account?.id, loadFollows)
</script>

<template>
  <article v-if="article" class="surface editorial-detail">
    <LocaleLink :to="'/' + section">{{ $t('common.' + section) }}</LocaleLink>
    <header class="editorial-heading">
      <p class="eyebrow">{{ article.game }}</p>
      <h1>{{ article.title }}</h1>
      <p>{{ article.summary }}</p>
    </header>
    <EditorialSample v-if="article.is_sample" :slug="article.slug" />
    <MediaCover v-else-if="article.image" :src="article.image" :alt="article.image_alt" :title="article.title" :credit="article.image_credit || undefined" />
    <p class="status-badge" :data-availability="availability">{{ $t('realContent.' + availability) }}</p>
    <p v-if="article.starts_at">{{ $t('content.012') }} {{ thaiDate(article.starts_at) }} <span v-if="article.ends_at"> · {{ thaiDate(article.ends_at) }}</span></p>
    <p v-if="article.region">{{ $t('ui.region') }} · {{ article.region }}</p>
    <div class="prose-text">{{ article.body }}</div>
    <MediaGallery v-if="!article.is_sample" :assets="article.assets" :title="article.title" />
    <a v-if="sourceUrl && !article.is_sample" :href="sourceUrl" target="_blank" rel="noopener noreferrer">{{ $t('content.015') }}</a>
    <button v-if="!article.is_sample && session.account?.role === 'customer' && (article.game_id || article.game) && section !== 'promotions'"
      type="button" :disabled="busy" :aria-pressed="article.game_id ? isTracked : follows.includes(article.game)" @click="toggleFollow">
      {{ $t(article.game_id ? 'realContent.followItem' : 'notifications.follow') }}
    </button>
    <p v-if="error" role="alert">{{ error }}</p>
    <nav v-if="related.length" :aria-label="$t('common.details')">
      <h2>{{ $t('common.related') }}</h2>
      <ul><li v-for="item in related" :key="item.slug"><LocaleLink :to="link(item)">{{ item.title }}</LocaleLink></li></ul>
    </nav>
  </article>
  <section v-else class="surface" role="status">
    <h1>{{ $t('common.notFound') }}</h1>
    <LocaleLink :to="'/' + section">{{ $t('common.' + section) }}</LocaleLink>
  </section>
</template>

<style scoped>
.editorial-detail { display: grid; gap: 1rem; min-inline-size: 0; overflow-wrap: anywhere; }
.editorial-detail :deep(img) { max-inline-size: 100%; }
.editorial-detail :deep(.editorial-sample) { max-inline-size: 42rem; }
.editorial-heading { padding: clamp(1rem, 3vw, 2rem); border-radius: .75rem; color: #f4f8ff;
  background: radial-gradient(ellipse at 90% 0, #2358a1, transparent 55%), linear-gradient(120deg, #102644, #173968); }
.editorial-heading :is(h1, p) { margin: 0; }
.editorial-heading h1 { margin-block: .35rem; line-height: 1.2; }
.editorial-heading .eyebrow { color: #a8d6ff; }
</style>
