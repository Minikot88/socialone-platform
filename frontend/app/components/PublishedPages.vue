<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePublicData, type PublicStudioItem } from '../public-data'
import { api } from '../adapters/http/api'
import LocaleLink from './navigation/LocaleLink.vue'
type PublishedItem = PublicStudioItem
const props = withDefaults(defineProps<{ mode?: 'page'|'banner'|'listing' }>(), { mode:'page' })
const route = useRoute()
const snapshot = usePublicData()
const { t, locale } = useI18n()
const labels: Record<string, string> = {
  page: 'pages', news: 'news', event: 'events', skin: 'skins', promotion: 'promotions',
  help: 'help', faq: 'faq', banner: 'publishedAnnouncements',
}
function localTime(instant: string) {
  const date = new Date(instant)
  if (!Number.isFinite(date.valueOf())) return instant
  return date.toLocaleString(locale.value, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Bangkok', timeZoneName: 'short',
  })
}
const item = ref<PublishedItem | undefined>(snapshot.value?.published_item)
const banners = ref<PublishedItem[]>([])
const pages = ref<PublishedItem[]>(snapshot.value?.published_items || [])
const error = ref('')
const loading = ref(true)
let loadId = 0
function collectionPath(kind: string) {
  if (kind === 'faq' || kind === 'help') return '/help'
  if (kind === 'skin') return '/skins'
  if (kind === 'event') return '/events'
  if (kind === 'promotion') return '/promotions'
  if (kind === 'banner' || kind === 'page') return '/pages'
  return '/news'
}
async function load() {
  loading.value = true
  const request = ++loadId
  error.value=''; item.value=undefined; banners.value=[]; pages.value=[]
  try {
    const locale=encodeURIComponent(String(route.params.locale || 'th'))
    if (props.mode === 'banner') { const result=await api<{items:PublishedItem[]}>(`studio/public/banners?locale=${locale}`); if(request===loadId) banners.value=result.items }
    else if (props.mode === 'listing') { const result=await api<{items:PublishedItem[]}>(`studio/public/items?kind=page&locale=${locale}`); if(request===loadId) pages.value=result.items }
    else { const result=await api<{item:PublishedItem}>(`studio/public/${encodeURIComponent(String(route.params.slug || ''))}?locale=${locale}`); if(request===loadId) item.value=result.item }
  } catch(e) { if(request===loadId) error.value=(e as Error).message }
  finally { if(request===loadId) loading.value = false }
}
onMounted(()=>{
  const hydrated = props.mode === 'listing'
    ? snapshot.value?.page === 'published-pages' && Array.isArray(snapshot.value.published_items)
    : snapshot.value?.page === 'published-page' && Boolean(snapshot.value.published_item)
  if (!hydrated) void load()
})
watch(()=>[props.mode,route.params.slug,route.params.locale],()=>{void load()})
</script>
<template>
  <section v-if="mode==='banner'" class="published-banners" :aria-label="t('common.publishedAnnouncements')"><article v-for="banner in banners" :key="banner.slug"><LocaleLink :to="'/pages/'+banner.slug"><img v-if="banner.image_url" :src="banner.image_url" :alt="banner.image_alt"><span><b>{{ banner.title }} <span v-if="banner.data_source==='SIMULATED'" class="simulated-content-label">SIMULATED EXAMPLE</span></b><small>{{ banner.summary }}</small></span></LocaleLink></article></section>
  <section v-else-if="mode==='listing'" class="published-page"><h1>{{ t('common.pages') }}</h1><p v-if="loading" role="status">{{ t('common.loadingPage') }}</p><p v-else-if="error" role="status">{{ error }}</p><article v-for="page in pages" :key="page.slug"><LocaleLink :to="'/pages/'+page.slug"><h2>{{ page.title }} <span v-if="page.data_source==='SIMULATED'" class="simulated-content-label">SIMULATED EXAMPLE</span></h2><p>{{ page.summary }}</p></LocaleLink></article><p v-if="!loading && !error && !pages.length" role="status">{{ t('common.noPublishedPages') }}</p></section>
  <section v-else class="published-page"><p v-if="loading" role="status">{{ t('common.loadingPage') }}</p><p v-else-if="error" role="status">{{ error }}</p><article v-if="item" :data-content-kind="item.kind" :data-content-source="item.data_source"><p class="eyebrow">{{ t('common.' + (labels[item.kind] ?? 'pages')) }}<span v-if="item.region"> · {{ item.region }}</span> <span v-if="item.data_source==='SIMULATED'" class="simulated-content-label">SIMULATED EXAMPLE</span></p><img v-if="item.image_url" :src="item.image_url" :alt="item.image_alt"><h1>{{ item.title }}</h1><p class="summary">{{ item.summary }}</p><p class="body">{{ item.body }}</p><p v-if="item.starts_at || item.ends_at" class="published-window">
      <span v-if="item.starts_at">{{ t('common.publishedStart') }} <time :datetime="item.starts_at">{{ localTime(item.starts_at) }}</time></span>
      <span v-if="item.ends_at">{{ t('common.publishedEnd') }} <time :datetime="item.ends_at">{{ localTime(item.ends_at) }}</time></span>
    </p><a :href="item.source_url" target="_blank" rel="noopener noreferrer">{{ t('common.publishedSource') }} · <bdi>{{ item.source_owner }}</bdi></a><p><template v-if="collectionPath(item.kind) !== '/pages'"><LocaleLink :to="collectionPath(item.kind)">{{ t('common.browsePublishedCategory') }}</LocaleLink> · </template><LocaleLink to="/pages">{{ t('common.pages') }}</LocaleLink></p></article></section>
</template>
<style scoped>
.published-window{display:flex;flex-wrap:wrap;gap:.5rem 1.25rem}.simulated-content-label{display:inline-block;padding:.1rem .35rem;border:1px solid currentColor;border-radius:var(--radius-control);font-size:.72rem;font-weight:700;letter-spacing:.04em}
.published-page,.published-banners{min-inline-size:0;overflow-wrap:anywhere}.published-page{max-inline-size:72rem;margin-inline:auto;padding:var(--space-panel)}.published-page article{display:grid;gap:var(--space-grid)}.published-page img{max-inline-size:100%;max-block-size:34rem;object-fit:contain;border-radius:var(--radius-card)}.published-page h1{font-size:clamp(1.8rem,5vw,3rem)}.published-page .summary{font-size:1.2rem;color:var(--text-muted)}.published-page .body{white-space:pre-wrap}.published-page a{min-block-size:var(--touch-control);display:inline-flex;align-items:center}.published-banners{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:var(--space-grid)}.published-banners article{min-inline-size:0}.published-banners a{display:flex;gap:var(--space-grid);align-items:center;min-block-size:var(--touch-control);padding:var(--space-grid);border-radius:var(--radius-card);background:var(--surface-raised)}.published-banners img{width:5rem;height:4rem;object-fit:cover}.published-banners span{display:grid;overflow-wrap:anywhere}
</style>
