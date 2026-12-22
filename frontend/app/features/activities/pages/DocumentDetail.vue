<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { usePublicData } from '../../../public-data'
import { money } from '../../../adapters/http/api'
import { stripLocale } from '../../../i18n'
import { useRoute } from 'vue-router'
import EditorialSample from '../../../components/EditorialSample.vue'
import MediaCover from '../../../components/MediaCover.vue'
import MediaGallery from '../../../components/MediaGallery.vue'
import { useSession } from '../../../stores/session'
import { useRecentShopViews } from '../../../stores/recent-shop-views'
import { sampleLabel } from '../../../services/sample-label'
import type { PublicAsset } from '../../../services/market'
interface Detail { slug?: string; id?: number; name?: string; title?: string; description?: string; summary?: string; body?: string; source_url?: string | null; publish_at?: string; price?: number; stock?: number; warranty?: string; sku?: string; platform?: string; region?: string; image?: string | null; image_alt?: string; image_credit?: string | null; assets?: PublicAsset[]; is_sample?: boolean }
const props = defineProps<{ domain: 'shop' | 'news' }>()
const snapshot = usePublicData()
const route = useRoute()
const session = useSession()
const recentViews = useRecentShopViews()
const detail = computed(() => snapshot.value?.detail as Detail | undefined)
const isSampleArticle = computed(() => props.domain === 'news' && detail.value?.is_sample === true)
const isSampleProduct = computed(() => props.domain === 'shop' && detail.value?.is_sample === true)
const activeLocale = computed(() => String(route.params.locale || 'th'))
const candidateProductId = computed(() => {
  const data = snapshot.value
  const product = detail.value
  const routeRef = route.params.sku
  if (props.domain !== 'shop' || session.account?.role !== 'customer' || !data || !product
    || data.page !== 'shop' || data.locale !== activeLocale.value
    || stripLocale(route.path).split('/').filter(Boolean).length !== 2
    || typeof routeRef !== 'string' || !Number.isSafeInteger(product.id) || (product.id ?? 0) <= 0
    || typeof product.sku !== 'string' || product.stock === undefined || product.stock <= 0) return null

  const canonicalRef = data.canonical_path?.split('/').at(-1)
  return routeRef === product.sku || routeRef === canonicalRef ? product.id! : null
})

if (!import.meta.env.SSR) {
  watch([() => session.account?.id, () => session.account?.role], ([id, role]) => {
    recentViews.syncIdentity(id, role)
  }, { immediate: true, flush: 'sync' })
  watch(candidateProductId, productId => {
    if (productId !== null) recentViews.record(productId)
  }, { flush: 'sync' })
  onMounted(() => {
    const productId = candidateProductId.value
    if (productId !== null) recentViews.record(productId)
  })
}
</script>
<template>
  <article class="surface detail-panel space-y-4">
    <EditorialSample :slug="detail?.slug" v-if="isSampleArticle" />
    <h1>{{ detail?.name || detail?.title || $t('common.notFound') }}</h1>
    <small v-if="isSampleProduct" class="product-sample-label">{{ sampleLabel(activeLocale) }}</small>
    <MediaCover v-if="!isSampleArticle && detail?.image" :src="detail.image" :alt="detail.image_alt" :title="detail.name || detail.title || 'SocialOne'" :credit="detail.image_credit || undefined" />
    <MediaGallery v-if="!isSampleArticle" :assets="detail?.assets" :title="detail?.name || detail?.title || 'SocialOne'" />
    <p>{{ detail?.description || detail?.summary }}</p>
    <p v-if="detail?.body" class="prose-text">{{ detail.body }}</p>
    <p v-if="detail?.price"><bdi class="detail-price">{{ money(detail.price) }}</bdi> · {{ $t('common.testWallet') }}</p>
    <p v-if="detail?.platform">{{ detail.platform }} · {{ detail.region }} · {{ detail.sku }}</p>
    <p v-if="detail?.stock !== undefined">{{ $t('ui.stock') }} {{ detail.stock }}</p>
    <p v-if="detail?.warranty">{{ detail.warranty }}</p>
    <time v-if="detail?.publish_at" :datetime="detail.publish_at">{{ detail.publish_at.slice(0, 10) }}</time>
    <p v-if="!isSampleArticle && detail?.source_url" class="detail-source"><a :href="detail.source_url" rel="noopener noreferrer">{{ detail.source_url }}</a></p>
    <LocaleLink v-if="domain === 'shop'" :to="{ path: '/shop', query: { q: detail?.sku, exact_sku: '1' } }">{{ $t('common.details') }}</LocaleLink>
  </article>
</template>

<style scoped>
.detail-panel { min-inline-size: 0; }
.product-sample-label { display: block; width: fit-content; color: var(--secondary); font-size: .85rem; font-weight: 700; }
.detail-panel > * { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
.detail-price { white-space: nowrap; unicode-bidi: isolate; }
.detail-source { overflow-wrap: anywhere; word-break: break-word; }
.detail-panel :deep(a) { display: inline-flex; align-items: center; min-block-size: var(--touch-control); }
</style>
