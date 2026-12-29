<script setup lang="ts">
type Entry = {
  id: string
  slug: string
  content_type: string
  published_at?: string | null
  starts_at?: string | null
  ends_at?: string | null
  body?: { title?: string; summary?: string | null; content?: string | null; category?: string }
}

const props = defineProps<{ section: 'news' | 'skins' | 'events' }>()
const screen = { news: 55, skins: 57, events: 59 }[props.section]
const allowed = { news: ['news', 'article'], skins: ['skin'], events: ['event'] }[props.section]
const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const sectionCopy = computed(() => english.value ? {
  news: { list: 'Game news and articles', detail: 'News and article details', content: 'Article details', overview: 'Update overview' },
  skins: { list: 'Skins and game items', detail: 'Skin and item details', content: 'Details', overview: 'Overview' },
  events: { list: 'Events', detail: 'Event details', content: 'Details', overview: 'Overview' },
}[props.section] : {
  news: { list: 'ข่าวเกมและบทความ', detail: 'รายละเอียดข่าวและบทความ', content: 'รายละเอียดข่าว', overview: 'ภาพรวมการอัปเดต' },
  skins: { list: 'สกินและไอเทมเกม', detail: 'รายละเอียดสกินและไอเทม', content: 'รายละเอียด', overview: 'ภาพรวม' },
  events: { list: 'อีเวนต์', detail: 'รายละเอียดอีเวนต์', content: 'รายละเอียด', overview: 'ภาพรวม' },
}[props.section])
const copy = computed(() => english.value ? {
  breadcrumb: 'Breadcrumb', loading: 'Loading details…', failed: 'Could not load details.', retry: 'Try again',
  empty: 'No published item was found in this category.', missingBody: 'No additional details are available.',
  published: 'Published', starts: 'Starts', ends: 'Ends', back: 'Back to ', calendar: 'View event calendar',
} : {
  breadcrumb: 'เส้นทางหน้า', loading: 'กำลังโหลดรายละเอียด…', failed: 'โหลดรายละเอียดไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  empty: 'ไม่พบรายการที่เผยแพร่ในหมวดนี้', missingBody: 'ยังไม่มีรายละเอียดเพิ่มเติม',
  published: 'เผยแพร่', starts: 'เริ่ม', ends: 'สิ้นสุด', back: 'กลับไปยัง', calendar: 'ดูปฏิทินกิจกรรม',
})
const slug = computed(() => String(route.params.slug))
const ready = ref(false)
const titleHeading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
onMounted(() => { ready.value = true })

const { data, status, error, refresh } = await useAsyncData(
  () => `published-content:${props.section}:${slug.value}`,
  async () => {
    try {
      const requestedSlug = slug.value
      const entry = await $api.getJson<Entry>('v1/content/activities/' + encodeURIComponent(requestedSlug))
      return { entry: entry.slug === requestedSlug && allowed.includes(entry.content_type) ? entry : null }
    } catch (cause) { return asNuxtApiError(cause) }
  },
)
const entry = computed(() => {
  const candidate = data.value?.entry
  return candidate?.slug === slug.value ? candidate : null
})
const title = computed(() => entry.value?.body?.title || entry.value?.slug || sectionCopy.value.detail)
const dateLocale = computed(() => english.value ? 'en-GB' : 'th-TH')
const dateFormat = computed(() => new Intl.DateTimeFormat(dateLocale.value, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }))
const timeFormat = computed(() => new Intl.DateTimeFormat(dateLocale.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }))
const periodFormat = computed(() => props.section === 'events' ? timeFormat.value : dateFormat.value)
useSeoMeta({
  title: () => title.value + ' | SocialOne',
  description: () => entry.value?.body?.summary ?? undefined,
  ogTitle: () => entry.value ? title.value : undefined,
  robots: () => entry.value ? undefined : 'noindex',
})
const request = useRequestEvent()
if (request && error.value) {
  setResponseStatus(request, error.value.statusCode ?? 503)
} else if (request && status.value === 'success' && !entry.value) {
  setResponseStatus(request, 404)
}

function sourceLanguage(value?: string | null) {
  return english.value && value && /\p{Script=Thai}/u.test(value) ? 'th' : undefined
}

async function retry() {
  const requestedSlug = slug.value
  const focusedBefore = document.activeElement
  await refresh()
  await nextTick()
  if (slug.value !== requestedSlug) return
  if (document.activeElement === document.body || document.activeElement === focusedBefore) {
    (retryButton.value ?? titleHeading.value)?.focus()
  }
}
import PublicContentHeader from './PublicContentHeader.vue'
</script>

<template>
  <section class="published-detail" :lang="locale" :data-v49-screen="screen">
    <PublicContentHeader group="ข่าวสารและช่วยเหลือ" :title="sectionCopy.detail"
      :subtitle="section === 'news' ? 'Article Detail' : section === 'skins' ? 'Skin Detail' : 'Event Detail'" narrow>
      <h1 ref="titleHeading" class="page-title" tabindex="-1">{{ sectionCopy.detail }}</h1>
    </PublicContentHeader>
    <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
    <div v-else-if="error && error.statusCode !== 404" class="state-panel error-panel" role="alert">
      <strong>{{ copy.failed }}</strong>
      <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retry">{{ copy.retry }}</button>
    </div>
    <article v-else-if="!entry && section === 'news'" class="article-view empty-news" aria-labelledby="empty-news-title">
      <header class="article-title">
        <span class="article-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h4m3 0h3m-10 3h4"/></svg></span>
        <div><span>{{ sectionCopy.list }}</span><h2 id="empty-news-title">{{ sectionCopy.detail }}</h2></div>
      </header>
      <section class="empty-news-section">
        <h3>{{ sectionCopy.overview }}</h3>
        <p role="status">{{ copy.empty }}</p>
      </section>
      <section class="empty-news-section">
        <h3>{{ sectionCopy.content }}</h3>
        <p>{{ copy.missingBody }}</p>
      </section>
      <section class="empty-news-section">
        <h3>{{ english ? 'Related news' : 'ข่าวที่เกี่ยวข้อง' }}</h3>
        <p>{{ english ? 'Browse published news in the news list.' : 'ค้นหาข่าวที่เผยแพร่ได้จากหน้ารวมข่าว' }}</p>
      </section>
      <footer class="empty-news-footer"><NuxtLink class="button-secondary" :to="localePath('/news')">{{ copy.back + sectionCopy.list }}</NuxtLink></footer>
    </article>
    <div v-else-if="!entry && section !== 'news'" class="empty-catalog-detail">
      <article class="empty-catalog-main">
        <div class="empty-catalog-art" aria-hidden="true"></div>
        <h2>{{ english ? 'Details' : 'รายละเอียด' }}</h2>
        <dl>
          <template v-if="section === 'skins'">
            <div><dt>{{ english ? 'Item details' : 'รายละเอียดของไอเทม' }}</dt><dd>—</dd></div>
            <div><dt>{{ english ? 'Activity period' : 'ระยะเวลากิจกรรม' }}</dt><dd>—</dd></div>
          </template>
          <template v-else>
            <div><dt>{{ english ? 'Event date' : 'วันที่จัดกิจกรรม' }}</dt><dd>—</dd></div>
            <div><dt>{{ english ? 'Rules' : 'กติกา' }}</dt><dd>—</dd></div>
            <div><dt>{{ english ? 'How to participate' : 'วิธีเข้าร่วม' }}</dt><dd>—</dd></div>
          </template>
        </dl>
      </article>
      <aside class="empty-catalog-aside">
        <span>{{ english ? 'Details' : 'รายละเอียด' }}</span>
        <h2>{{ sectionCopy.detail }}</h2>
        <p role="status">{{ copy.empty }}</p>
        <NuxtLink class="button-primary" :to="localePath('/' + section)">{{ copy.back + sectionCopy.list }}</NuxtLink>
        <NuxtLink v-if="section === 'events'" class="button-secondary" :to="localePath('/events/calendar')">{{ copy.calendar }}</NuxtLink>
      </aside>
    </div>
    <div v-else-if="!entry" class="state-panel empty-state">
      <p role="status">{{ copy.empty }}</p>
      <NuxtLink class="button-secondary" :to="localePath('/' + section)">{{ copy.back + sectionCopy.list }}</NuxtLink>
    </div>
    <article v-else class="article-view" aria-labelledby="published-article-title">
      <header class="article-title"><span>{{ sectionCopy.overview }}</span><h2 id="published-article-title">{{ title }}</h2></header>
      <dl v-if="entry.published_at || entry.starts_at || entry.ends_at" class="published-dates">
        <div v-if="entry.published_at">
          <dt>{{ copy.published }}</dt>
          <dd><time :datetime="entry.published_at">{{ dateFormat.format(new Date(entry.published_at)) }}</time></dd>
        </div>
        <div v-if="entry.starts_at">
          <dt>{{ copy.starts }}</dt>
          <dd><time :datetime="entry.starts_at">{{ periodFormat.format(new Date(entry.starts_at)) }}</time></dd>
        </div>
        <div v-if="entry.ends_at">
          <dt>{{ copy.ends }}</dt>
          <dd><time :datetime="entry.ends_at">{{ periodFormat.format(new Date(entry.ends_at)) }}</time></dd>
        </div>
      </dl>
      <section
v-if="entry.body?.summary && entry.body.summary !== entry.body.content" class="article-overview"
        aria-labelledby="published-overview-heading">
        <h2 id="published-overview-heading">{{ sectionCopy.overview }}</h2>
        <p :lang="sourceLanguage(entry.body.summary)">{{ entry.body.summary }}</p>
      </section>
      <h2 id="published-content-heading">{{ sectionCopy.content }}</h2>
      <p class="article-body" :lang="sourceLanguage(entry.body?.content)">{{ entry.body?.content || copy.missingBody }}</p>
      <div class="article-actions">
        <NuxtLink class="button-secondary" :to="localePath(`/${section}`)">{{ copy.back + sectionCopy.list }}</NuxtLink>
        <NuxtLink v-if="section === 'events'" class="button-secondary" :to="localePath('/events/calendar')">{{ copy.calendar }}</NuxtLink>
      </div>
    </article>
  </section>
</template>

<style scoped>
.published-detail { width: 100%; overflow-wrap: anywhere; }
.breadcrumb { margin-bottom: 10px; }
.published-heading, .article-view { padding: clamp(14px, 3vw, 28px); border: 1px solid var(--border); border-radius: 12px; }
.published-heading { margin-bottom: 12px; background: var(--surface-soft); }
.published-heading h1, .published-heading p { margin: 0; }
.published-heading p, .published-dates { color: var(--muted); }
.article-view { width: min(850px, 100%); margin: 0 auto; padding: 0; overflow: hidden; background: var(--surface); }
.article-title { padding: 20px 24px; background: var(--surface-soft); border-bottom: 1px solid var(--border); }
.article-title span { color: var(--muted); font-size: 14px; }
.article-title h2 { margin: 3px 0 0; font-size: 20px; }
.article-view > :not(.article-title) { margin: 16px 24px; }
.article-view h2:not(.article-title h2) { margin: 0 0 8px; font-size: 1.15rem; }
.article-overview { margin-bottom: 16px; }
.article-overview p, .article-body { margin: 0; }
.article-body { white-space: pre-wrap; line-height: 1.8; }
.published-dates { display: flex; flex-wrap: wrap; gap: 6px 28px; margin: 0 0 16px; }
.published-dates div { display: flex; flex-wrap: wrap; gap: 0 6px; }
.published-dates dt { font-weight: 600; }
.published-dates dd { margin: 0; }
.article-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.empty-news .article-title { display:flex; align-items:center; gap:12px; padding:18px 22px; }
.article-icon { display:grid; place-items:center; width:36px; height:36px; flex:none; border:1px solid var(--border); border-radius:8px; color:var(--primary-text); background:var(--surface); }
.article-icon svg { width:21px; height:21px; }
.empty-news .article-title span { font-size:13px; }
.empty-news-section { margin:0 !important; padding:18px 22px; border-bottom:1px solid var(--border); }
.empty-news-section h3 { margin:0 0 6px; font-size:17px; }
.empty-news-section p { margin:0; color:var(--muted); font-size:14px; }
.empty-news .empty-news-footer { display:flex; justify-content:flex-end; margin:0 !important; padding:12px 22px; }
.empty-catalog-detail { display:grid; grid-template-columns:minmax(0, 1.7fr) minmax(240px, .7fr); gap:12px; align-items:start; }
.empty-catalog-main, .empty-catalog-aside { min-width:0; padding:14px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.empty-catalog-art { aspect-ratio:3.4 / 1; min-height:100px; border-radius:8px; background:var(--primary) url('/v49/signature-background.webp') center / cover; }
.empty-catalog-main h2, .empty-catalog-aside h2 { margin:12px 0 8px; font-size:18px; }
.empty-catalog-main dl { margin:0; }
.empty-catalog-main dl div { display:flex; justify-content:space-between; gap:8px; padding:9px 0; border-top:1px solid var(--border); font-size:14px; }
.empty-catalog-main dt, .empty-catalog-aside p { color:var(--muted); }
.empty-catalog-main dd { margin:0; font-weight:700; }
.empty-catalog-aside span { display:inline-block; padding:3px 7px; border-radius:5px; background:var(--surface-soft); color:var(--primary-text); font-size:12px; }
.empty-catalog-aside a { display:inline-flex; align-items:center; min-height:34px; margin:4px 6px 0 0; padding:5px 10px; text-decoration:none; }
.empty-catalog-aside .button-primary { border-radius:7px; color:white; background:var(--primary); }
@media(max-width:760px) { .empty-catalog-detail { grid-template-columns:minmax(0,1fr); } }
@media(max-width:600px) {
  .empty-news .article-title, .empty-news-section { padding:14px; }
  .empty-news .empty-news-footer { padding:12px 14px; }
}
</style>
