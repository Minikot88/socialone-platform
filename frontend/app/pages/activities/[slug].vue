<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import StoreIcon from "~/components/StoreIcon.vue"
import { ApiRequestError } from '@socialone/api-client'

type Activity = {
  id: string
  slug: string
  body?: { title?: string; summary?: string | null; content?: string | null; category?: string }
  starts_at?: string | null
  ends_at?: string | null
  fromContentActivityAssetsActivityId?: Array<{ usage: string; relatedAssetId: { id: string; mime_type: string; artwork_url: string | null } }>
}

const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const slug = computed(() => String(route.params.slug))
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  home: 'Home', activities: 'Activities', details: 'Activity details', breadcrumb: 'Breadcrumb',
  loading: 'Loading activity details…', notFound: 'This activity could not be found or is not published.',
  failed: 'Could not load activity details.', retry: 'Try again', back: 'Back to activities',
  noDetails: 'No additional details are available.', starts: 'Starts', ends: 'Ends',
} : {
  home: 'หน้าร้านหลัก', activities: 'กิจกรรม', details: 'รายละเอียดกิจกรรม', breadcrumb: 'เส้นทางหน้า',
  loading: 'กำลังโหลดรายละเอียด…', notFound: 'ไม่พบกิจกรรมนี้หรือกิจกรรมไม่ได้เผยแพร่',
  failed: 'โหลดรายละเอียดกิจกรรมไม่สำเร็จ', retry: 'ลองอีกครั้ง', back: 'กลับไปหน้ากิจกรรม',
  noDetails: 'ไม่มีรายละเอียดเพิ่มเติม', starts: 'เริ่ม', ends: 'สิ้นสุด',
})
const { data: response, status, error, refresh } = await useAsyncData(
  () => `activity:${slug.value}`,
  async () => {
    try {
      return await $api.getJson<Activity>(`v1/content/activities/${encodeURIComponent(slug.value)}`)
    } catch (failure) {
      if (failure instanceof ApiRequestError) throw createError({ statusCode: failure.status })
      throw failure
    }
  },
)
const data = computed(() => status.value === 'success' && !error.value && response.value?.slug === slug.value
  ? response.value : undefined)
const notPublished = computed(() => error.value?.statusCode === 404 || (status.value === 'success' && !data.value))
const ready = ref(false)
const titleHeading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
onMounted(() => { ready.value = true })

const title = computed(() => data.value?.body?.title || data.value?.slug || copy.value.details)
const body = computed(() => data.value?.body?.content || data.value?.body?.summary)
const approvedArtwork = new Set(['/v49/activity-rov-skin.webp', '/v49/activity-esports-arena.webp', '/v49/socialone-market-games.webp', '/v49/socialone-market-social.webp', '/v49/socialone-hero-controller.webp', '/v49/socialone-service-game-codes.webp'])
function approvedArtworkUrl(value: unknown): string | undefined {
  return typeof value === 'string' && approvedArtwork.has(value) ? value : undefined
}
const artTitle = computed(() => title.value.split(' · ').at(-1) || title.value)
const artwork = computed(() => {
  const assets = data.value?.fromContentActivityAssetsActivityId ?? []
  const asset = assets.find(a => a.usage === 'poster') ?? assets.find(a => a.usage === 'thumbnail') ?? assets[0]
  return approvedArtworkUrl(asset?.relatedAssetId?.artwork_url)
})
const message = computed(() => error.value?.statusCode === 404 ? copy.value.notFound : copy.value.failed)
const dateFormat = computed(() => new Intl.DateTimeFormat(english.value ? 'en-GB' : 'th-TH', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok',
}))
useSeoMeta({ title: () => title.value })

function sourceLanguage(value?: string | null) {
  return english.value && value && /\p{Script=Thai}/u.test(value) ? 'th' : undefined
}

async function retry() {
  const requestedSlug = slug.value
  await refresh()
  await nextTick()
  if (slug.value === requestedSlug) (retryButton.value ?? titleHeading.value)?.focus()
}
</script>

<template>
  <section class="activity-detail" :lang="locale" data-v49-screen="4">
    <nav class="breadcrumb" :aria-label="copy.breadcrumb">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink>
      <span aria-hidden="true"> / </span>
      <NuxtLink :to="localePath('/')">{{ copy.home }}</NuxtLink>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">{{ copy.details }}</span>
    </nav>
    <div class="activity-heading-wrap">
    <V49SectionHeading :title="title" :subtitle="data?.body?.category ?? copy.details" icon="activity">
      <template #title><span ref="titleHeading" :lang="sourceLanguage(title)" tabindex="-1">{{ title }}</span></template>
    </V49SectionHeading>
    <svg class="activity-heading-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="7" width="32" height="34" rx="4"/><rect x="10" y="14" width="10" height="10" rx="1"/>
      <path d="M24 15h6m-6 6h6m-20 9h20m-20 5h14m16-30 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
    </svg>
    </div>
    <article class="detail-card" aria-labelledby="activity-detail-heading">
      <div v-if="artwork && data" class="activity-detail-art" :style="{ backgroundImage: 'linear-gradient(0deg, #102035 2%, rgba(16,32,53,.7) 25%, transparent 58%), url(' + artwork + ')' }" aria-hidden="true">
        <span v-if="data.body?.category" class="art-category">{{ data.body.category }}</span>
        <strong>{{ artTitle }}</strong>
      </div>
      <div v-else class="activity-detail-art empty-art" aria-hidden="true"><StoreIcon name="calendar" /></div>
      <div class="activity-copy">
      <template v-if="status === 'pending' || status === 'idle'">
        <h2 id="activity-detail-heading">{{ copy.details }}</h2>
        <p role="status">{{ copy.loading }}</p>
      </template>
      <template v-else-if="notPublished || error">
        <p class="art-caption">{{ copy.activities }}</p>
        <h2 id="activity-detail-heading">{{ copy.details }}</h2>
        <p class="detail-body" :role="notPublished ? 'status' : 'alert'">{{ notPublished ? copy.notFound : message }}</p>
        <button v-if="!notPublished" ref="retryButton" class="button-secondary" type="button" :disabled="!ready" @click="retry">{{ copy.retry }}</button>
        <NuxtLink class="button-secondary detail-back" :to="localePath('/activities')">{{ copy.back }}</NuxtLink>
      </template>
      <template v-else-if="data">
      <p v-if="data.body?.category" class="art-caption">{{ data.body.category }}</p>
      <p v-if="data.body?.summary && data.body.summary !== body" class="page-intro" :lang="sourceLanguage(data.body.summary)">
        {{ data.body.summary }}
      </p>
      <dl v-if="data.starts_at || data.ends_at" class="activity-period">
        <div v-if="data.starts_at">
          <dt>{{ copy.starts }}</dt>
          <dd><time :datetime="data.starts_at">{{ dateFormat.format(new Date(data.starts_at)) }}</time></dd>
        </div>
        <div v-if="data.ends_at">
          <dt>{{ copy.ends }}</dt>
          <dd><time :datetime="data.ends_at">{{ dateFormat.format(new Date(data.ends_at)) }}</time></dd>
        </div>
      </dl>
      <h2 id="activity-detail-heading">{{ copy.details }}</h2>
      <p class="detail-body" :lang="sourceLanguage(body)">{{ body || copy.noDetails }}</p>
      <NuxtLink class="button-secondary detail-back" :to="localePath('/activities')">{{ copy.back }}</NuxtLink>
      </template>
      </div>
    </article>
  </section>
</template>

<style scoped>
.activity-heading-wrap { position:relative; }
.activity-heading-art { position:absolute; z-index:1; right:28px; top:50%; transform:translateY(-50%); width:48px; height:48px; color:var(--primary-text); opacity:.38; pointer-events:none; }
.breadcrumb a { color:var(--primary-text); font-weight:700; }
.activity-detail { max-width: 980px; margin: auto; overflow-wrap: anywhere; }
.breadcrumb { margin-bottom: 10px; }
.activity-title, .detail-card { padding: clamp(14px, 3vw, 28px); border: 1px solid var(--border); border-radius: 12px; }
.activity-title { margin-bottom: 12px; background: var(--surface-soft); }
.activity-title .page-title, .activity-category { margin: 0; }
.activity-category { color: var(--muted); }
.detail-card { background: var(--surface); }
.detail-card h2 { margin: 0 0 8px; font-size: 1.15rem; }
.detail-body { margin: 0; line-height: 1.8; white-space: pre-wrap; }
.activity-period { display: flex; flex-wrap: wrap; gap: 6px 28px; margin: 0 0 16px; color: var(--muted); }
.activity-period div { display: flex; flex-wrap: wrap; gap: 0 6px; }
.activity-period dt { font-weight: 600; }
.activity-period dd { margin: 0; }
.back-link { display: inline-flex; margin-top: 18px; }
.activity-detail { max-width: none; }
.detail-card { max-width: 1050px; padding: 18px; }

.detail-card { display:grid; grid-template-columns:minmax(0, 340px) minmax(0, 1fr); gap:24px; align-items:start; }
.activity-detail-art { aspect-ratio:3 / 4; background-size:cover; background-position:center; border-radius:10px; display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-end; gap:6px; padding:20px; color:white; overflow:hidden; }
.empty-art { display:grid; place-items:center; background:var(--surface-soft); color:var(--primary-text); }
.empty-art .store-icon { width:35px; height:35px; opacity:.65; }
.activity-detail :deep(.v49-section-heading h1) { font-weight:750; }
.art-category { border:1px solid #56779a; background:#214365; border-radius:4px; padding:3px 8px; font-size:12px; font-weight:700; }
.activity-detail-art strong { font-size:clamp(20px,2.3vw,30px); line-height:1.25; }
.activity-copy { min-width:0; padding-top:5px; }
.art-caption { color:var(--muted); margin:0 0 8px; font-size:14px; }
.detail-back { display:inline-flex; margin-top:16px; }
@media(max-width:700px) {
  .activity-heading-art { right:16px; width:32px; height:32px; }
  .detail-card { grid-template-columns:minmax(0,1fr); gap:16px; }
  .activity-detail-art { padding:12px; }
  .activity-detail-art strong { font-size:20px; }
}
</style>
