<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePublicData } from '../../../public-data'
import { contentStatus } from '../services/content-status'
import { thaiDate } from '../../../services/market'
import EditorialSample from '../../../components/EditorialSample.vue'
import MediaCover from '../../../components/MediaCover.vue'
import MediaGallery from '../../../components/MediaGallery.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'

const props = defineProps<{ section: 'events' | 'skins' | 'promotions' }>()
const route = useRoute()
const snapshot = usePublicData()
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
</script>

<template>
  <article v-if="article" class="surface editorial-detail">
    <LocaleLink :to="'/' + section">{{ $t('common.' + section) }}</LocaleLink>
    <EditorialSample v-if="article.is_sample" :slug="article.slug" />
    <MediaCover v-else-if="article.image" :src="article.image" :alt="article.image_alt" :title="article.title" :credit="article.image_credit || undefined" />
    <p class="eyebrow">{{ article.game }}</p>
    <h1>{{ article.title }}</h1>
    <p>{{ article.summary }}</p>
    <p class="status-badge" :data-availability="contentStatus(article)">{{ $t('realContent.' + contentStatus(article)) }}</p>
    <p v-if="article.starts_at">{{ $t('content.012') }} {{ thaiDate(article.starts_at) }} <span v-if="article.ends_at"> · {{ thaiDate(article.ends_at) }}</span></p>
    <p v-if="article.region">{{ $t('ui.region') }} · {{ article.region }}</p>
    <div class="prose-text">{{ article.body }}</div>
    <MediaGallery v-if="!article.is_sample" :assets="article.assets" :title="article.title" />
    <a v-if="sourceUrl && !article.is_sample" :href="sourceUrl" target="_blank" rel="noopener noreferrer">{{ $t('content.015') }}</a>
    <LocaleLink v-if="section === 'skins'" :to="{ path: '/skins', query: { article: article.slug } }">{{ $t('common.details') }}</LocaleLink>
  </article>
  <section v-else class="surface" role="status">
    <h1>{{ $t('common.notFound') }}</h1>
    <LocaleLink :to="'/' + section">{{ $t('common.' + section) }}</LocaleLink>
  </section>
</template>

<style scoped>
.editorial-detail { display: grid; gap: 1rem; min-inline-size: 0; overflow-wrap: anywhere; }
.editorial-detail :deep(img) { max-inline-size: 100%; }
</style>
