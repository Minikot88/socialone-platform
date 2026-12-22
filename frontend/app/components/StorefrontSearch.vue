<script setup lang="ts">
import MediaCover from './MediaCover.vue'
import GameTypographyCover from '../features/game-topup/components/GameTypographyCover.vue'
import { ArrowRight } from 'lucide-vue-next'
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { usePublicData } from '../public-data'
import { localizedPath } from '../i18n'
import { api } from '../adapters/http/api'
import { sampleLabel } from '../services/sample-label'
import { gameSearchCoverName, storefrontSearchPage, storefrontSearchPageLimit, storefrontSearchQueryLimit,
  type StorefrontSearchPage, type StorefrontSearchResult } from '../features/catalog/services/storefront-search'

type SearchCover = { image?: string | null; image_alt?: string | null }
const props = defineProps<{
  query: string
  fallback: StorefrontSearchResult[]
  games?: { id: number; name: string; localized_slug?: string }[]
  articles?: (SearchCover & { slug: string })[]
}>()
const articleCovers = computed(() => new Map(props.articles?.map(article => [article.slug, article])))
const { locale, t } = useI18n()
const route = useRoute()
const router = useRouter()
const snapshot = usePublicData()
const heading = useId()
const page = computed(() => storefrontSearchPage(route.query.page))
const invalidQuery = computed(() => [...props.query].length > storefrontSearchQueryLimit)
const request = computed(() => new URLSearchParams({ q: props.query, locale: locale.value, page: String(page.value) }).toString())
const reload = ref(0)
const remote = shallowRef<{ request: string; result?: StorefrontSearchPage; error?: string }>()
const localResponse = computed(() => remote.value?.request === request.value ? remote.value : undefined)
const serverResponse = computed(() => {
  const initial = snapshot.value?.storefront_search
  return snapshot.value?.locale === locale.value && initial?.q === props.query && initial.page === page.value ? initial : undefined
})
const result = computed(() => localResponse.value?.result ?? serverResponse.value?.result ?? undefined)
const error = computed(() => invalidQuery.value ? t('validation.invalid') : localResponse.value
  ? localResponse.value.error : serverResponse.value?.result === null ? t('common.loadError') : undefined)
const pending = computed(() => !result.value && !error.value)
const kindLabel = { affiliate_gear: 'common.marketGear', affiliate_membership: 'common.marketMembership',
  game: 'common.games', social: 'common.services', product: 'common.shop', news: 'common.news',
  skin: 'common.skins', event: 'common.events', promotion: 'common.promotions', help: 'common.help', faq: 'common.faq', package: 'ui.package' } as const
const items = computed(() => {
  if (result.value) return result.value.items.map(item => ({
    cover: ['news', 'skin', 'event', 'promotion'].includes(item.kind) && !item.is_sample ? articleCovers.value.get(item.ref) : undefined,
    gameName: gameSearchCoverName(item, props.games),
    name: item.name, kind: t(kindLabel[item.kind]), to: item.route, is_sample: item.is_sample,
  }))
  return pending.value && page.value === 1 ? props.fallback.map(item => ({ ...item, cover: undefined,
    gameName: item.gameRef ? item.name : undefined,
  })) : []
})
const pageCount = computed(() => result.value ? Math.max(1, Math.ceil(result.value.total / result.value.size)) : 1)
const hasNext = computed(() => page.value < Math.min(pageCount.value, storefrontSearchPageLimit))

function pageLink(target: number) {
  const query = { ...route.query, page: target === 1 ? undefined : String(target) }
  return { path: '/', query, hash: route.hash }
}
function clearSearch() {
  const query = { ...route.query, q: undefined, page: undefined }
  void router.replace({ path: localizedPath('/', locale.value), query, hash: route.hash })
}

onMounted(() => {
  watch([request, reload], async ([params], _previous, onCleanup) => {
    if (invalidQuery.value || serverResponse.value?.result) return
    let active = true
    onCleanup(() => { active = false })
    remote.value = { request: params }
    try {
      const data = await api<StorefrontSearchPage>('market/search?' + params)
      if (active) remote.value = { request: params, result: data }
    } catch (failure) {
      if (active) remote.value = { request: params, error: (failure as Error).message || t('common.loadError') }
    }
  }, { immediate: true })
})
</script>

<template>
  <section class="surface storefront-search-results" :aria-labelledby="heading" :aria-busy="pending">
    <div class="section-heading">
      <h2 :id="heading">{{ t('ui.searchResults') }} · {{ query }}</h2>
      <button type="button" @click="clearSearch">{{ t('ui.clearSearch') }}</button>
    </div>
    <p v-if="pending" role="status">{{ t('adminCenter.loading') }}</p>
    <p v-else-if="error" role="alert">{{ error }} <button v-if="!invalidQuery" type="button" @click="reload++">{{ t('ui.retry') }}</button></p>
    <p v-else-if="!items.length" role="status">{{ t('ui.noResults') }}</p>
    <ul v-if="items.length" class="search-results">
      <li v-for="(item, index) in items" :key="`${item.to.path}:${index}`">
        <LocaleLink :to="item.to">
          <GameTypographyCover v-if="item.gameName" class="search-cover game-search-cover" :name="item.gameName" compact />
          <MediaCover v-else-if="item.cover?.image" class="search-cover" :src="item.cover.image" :title="item.name"
            :alt="item.cover.image_alt" variant="game" sizes="52px" />
          <div class="result-name">
            {{ item.name }}
            <small v-if="item.is_sample" class="search-result-sample">{{ sampleLabel(locale) }}</small>
          </div>
          <span>{{ item.kind }} <ArrowRight :size="14" aria-hidden="true" /></span>
        </LocaleLink>
      </li>
    </ul>
    <nav v-if="result && (page > 1 || hasNext)" class="search-pages" :aria-label="t('ui.searchResults')">
      <LocaleLink v-if="page > 1" :to="pageLink(Math.min(page - 1, pageCount))" aria-current-value="false">{{ t('adminCenter.previous') }}</LocaleLink>
      <span v-if="page <= pageCount" aria-current="page">{{ page }} / {{ pageCount }}</span>
      <LocaleLink v-if="hasNext" :to="pageLink(page + 1)" aria-current-value="false">{{ t('adminCenter.next') }}</LocaleLink>
    </nav>
  </section>
</template>

<style scoped>
.storefront-search-results { min-inline-size: 0; }
.storefront-search-results > .section-heading { min-inline-size: 0; align-items: flex-start; }
.storefront-search-results > .section-heading h2 { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
.storefront-search-results > .section-heading button,
.storefront-search-results button { min-block-size: var(--touch-control, 2.75rem); max-inline-size: 100%; padding-inline: .65rem; overflow-wrap: anywhere; }
.search-results { min-inline-size: 0; }
.search-results li, .search-results li > a { min-inline-size: 0; }
.search-results li > a { min-block-size: var(--touch-control, 2.75rem); gap: .55rem; }
.search-results li > a > span { max-inline-size: 38%; overflow-wrap: anywhere; }
.search-results .search-cover { --search-cover-size: 3.25rem; inline-size: var(--search-cover-size); flex: 0 0 var(--search-cover-size); border-radius: .6rem; overflow: hidden; }
.search-results .game-search-cover { --search-cover-size: 4.8rem; align-self: center; }
.search-results .result-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.search-result-sample { display: block; color: var(--secondary); }
.search-pages { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; margin-block-start: .75rem; }
.search-pages a { display: inline-flex; align-items: center; min-height: var(--touch-control, 2.75rem); max-width: 100%; padding-inline: .6rem; overflow-wrap: anywhere; }
@media (max-width: 22rem) {
  .search-results .search-cover { --search-cover-size: 2.75rem; }
  .search-results .game-search-cover { --search-cover-size: 3.8rem; }
  .search-results li > a { gap: .4rem; }
  .search-results li > a > span { max-inline-size: 34%; font-size: .8rem; }
}
</style>
