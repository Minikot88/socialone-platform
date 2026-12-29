<script setup lang="ts">
import PublicContentHeader from './PublicContentHeader.vue'
type Entry = {
  id: string
  slug: string
  body?: { title?: string; summary?: string | null; content?: string | null; category?: string }
  published_at?: string | null
  starts_at?: string | null
  ends_at?: string | null
}

const props = defineProps<{ section: 'news' | 'skins' | 'events' }>()
const screen = { news: 54, skins: 56, events: 58 }[props.section]
const news = props.section === 'news'
const events = props.section === 'events'
const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const sectionCopy = computed(() => english.value ? {
  news: { title: 'Game news and articles', search: 'Search news' },
  skins: { title: 'Skins and game items', search: 'Search game items' },
  events: { title: 'Game activities and events', search: 'Search events' },
}[props.section] : {
  news: { title: 'ข่าวสารเกม', search: 'ค้นหาข่าว' },
  skins: { title: 'สกินและไอเทมใหม่', search: 'ค้นหาไอเทม' },
  events: { title: 'กิจกรรม', search: 'ค้นหาอีเวนต์' },
}[props.section])
const copy = computed(() => english.value ? {
  home: 'Home', breadcrumb: 'Breadcrumb', filters: 'Published content filters', search: 'Search', reset: 'Reset filters', details: 'View details',
  type: 'Content type', news: 'Game news', article: 'Articles',
  loading: 'Loading published content…', failed: 'Could not load published content.', retry: 'Try again',
  empty: 'No published items match these filters.', previous: 'Previous', next: 'Next',
  pagination: 'Published content pages', page: 'Page', calendar: 'View calendar', eventIntro: 'Browse the published event schedule.',
} : {
  home: 'หน้าแรก', breadcrumb: 'เส้นทางหน้า', filters: 'ตัวกรองรายการเผยแพร่', search: 'ค้นหา', reset: 'ล้างตัวกรอง', details: 'ดูรายละเอียด',
  type: 'ประเภทเนื้อหา', news: 'ข่าวเกม', article: 'บทความ',
  loading: 'กำลังโหลดรายการ…', failed: 'โหลดรายการไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  empty: 'ไม่พบรายการที่เผยแพร่ตามตัวกรอง', previous: 'ก่อนหน้า', next: 'ถัดไป',
  pagination: 'แบ่งหน้ารายการเผยแพร่', page: 'หน้า', calendar: 'ดูปฏิทิน', eventIntro: 'ตารางกิจกรรมที่เผยแพร่จริง',
})
const { $api } = useNuxtApp()
type ContentType = 'news' | 'article' | 'skin' | 'event'
const defaultType: ContentType = news ? 'news' : events ? 'event' : 'skin'
const criteria = ref<{ type: ContentType; search: string; page: number }>({ type: defaultType, search: '', page: 1 })
const view = ref<'all' | 'featured' | 'latest'>('all')
const sort = ref<'newest' | 'oldest' | 'start_date'>('newest')
const searchInput = ref('')
const searchField = ref<HTMLInputElement | null>(null)
const filtersChanged = computed(() =>
  sort.value !== 'newest' || view.value !== 'all' || searchInput.value !== '' || criteria.value.search !== '' || criteria.value.type !== defaultType || criteria.value.page !== 1,
)
const pageSize = 20
const ready = ref(false)
const heading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
onMounted(() => { ready.value = true })

const query = computed(() => new URLSearchParams({
  type: criteria.value.type, page: String(criteria.value.page), pageSize: String(pageSize),
  ...(view.value === 'featured' ? { featured: 'true' } : {}),
  sort: sort.value,
  ...(criteria.value.search ? { q: criteria.value.search } : {}),
}).toString())
const { data, status, error, refresh } = await useAsyncData(
  () => 'published-feed:' + query.value,
  () => $api.getJson<{ data: Entry[]; total: number }>('v1/content/activities?' + query.value),
)
const pages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / pageSize)))
const dateLocale = computed(() => english.value ? 'en-GB' : 'th-TH')
const dateFormat = computed(() => new Intl.DateTimeFormat(dateLocale.value, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }))
const dateTimeFormat = computed(() => new Intl.DateTimeFormat(dateLocale.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }))
useSeoMeta({ title: () => sectionCopy.value.title + ' | SocialOne' })

function applySearch() {
  if (!ready.value) return
  criteria.value = { ...criteria.value, page: 1, search: searchInput.value.trim().slice(0, 120) }
}

watch(searchInput, (value, _previous, onCleanup) => {
  if (!ready.value) return
  const timer = setTimeout(() => {
    const search = value.trim().slice(0, 120)
    if (search !== criteria.value.search) criteria.value = { ...criteria.value, page: 1, search }
  }, 300)
  onCleanup(() => clearTimeout(timer))
})

function changeType(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (value !== 'news' && value !== 'article') return
  criteria.value = { ...criteria.value, page: 1, type: value }
}

function changePage(page: number) {
  if (page < 1 || page > pages.value) return
  criteria.value = { ...criteria.value, page }
}

function resetFilters() {
  searchInput.value = ''
  view.value = 'all'
  sort.value = 'newest'
  criteria.value = { type: defaultType, search: '', page: 1 }
  searchField.value?.focus()
}

function sourceLanguage(value?: string | null) {
  return english.value && value && /\p{Script=Thai}/u.test(value) ? 'th' : undefined
}

async function retry() {
  const requestedQuery = query.value
  await refresh()
  await nextTick()
  if (query.value === requestedQuery && document.activeElement === document.body) (retryButton.value ?? heading.value)?.focus()
}
</script>

<template>
  <section class="published-feed" :lang="locale" :data-v49-screen="screen">
    <PublicContentHeader group="ข่าวสารและช่วยเหลือ" :title="sectionCopy.title"
      :subtitle="section === 'news' ? 'Gaming News' : section === 'skins' ? 'Skins & Items' : 'Events'">
      <h1 ref="heading" class="page-title" tabindex="-1">{{ sectionCopy.title }}</h1>
    </PublicContentHeader>
    <form class="catalog-toolbar feed-search" role="search" :aria-label="copy.filters" @submit.prevent="applySearch">
      <label class="form-field"><span class="sr-only">{{ sectionCopy.search }}</span><input ref="searchField" v-model="searchInput" name="q" type="search" maxlength="120" :placeholder="english ? 'Search items' : 'ค้นหารายการ'" :disabled="!ready"></label>
      <label class="form-field"><span class="sr-only">{{ english ? 'Sort' : 'เรียงลำดับ' }}</span>
        <select v-model="sort" :disabled="!ready" @change="criteria.page = 1">
          <option value="newest">{{ english ? 'Latest' : 'ล่าสุด' }}</option>
          <option value="oldest">{{ english ? 'Oldest' : 'เก่าสุด' }}</option>
          <option v-if="events" value="start_date">{{ english ? 'Event date' : 'วันที่จัดกิจกรรม' }}</option>
        </select>
      </label>
      <button type="submit" class="feed-submit sr-only" :disabled="!ready">{{ copy.search }}</button>
    </form>
    <div v-if="events" class="feed-calendar"><NuxtLink class="button-secondary" :to="localePath('/events/calendar')">{{ copy.calendar }}</NuxtLink></div>
    <div class="feed-tabs" role="group" :aria-label="copy.filters">
      <button v-for="tab in (['all', 'featured', 'latest'] as const)" :key="tab" type="button" :aria-pressed="view === tab"
        :disabled="!ready" @click="view = tab; criteria.page = 1">
        {{ (english ? { all: 'All', featured: 'Recommended', latest: 'Latest' } : { all: 'ทั้งหมด', featured: 'แนะนำ', latest: 'ล่าสุด' })[tab] }}
      </button>
    </div>
    <details v-if="news" class="feed-type">
      <summary>{{ copy.type }}</summary>
      <label class="form-field"><span class="sr-only">{{ copy.type }}</span>
        <select :value="criteria.type" :disabled="!ready" @change="changeType">
          <option value="news">{{ copy.news }}</option>
          <option value="article">{{ copy.article }}</option>
        </select>
      </label>
    </details>
    <button v-if="filtersChanged" type="button" class="button-secondary feed-reset" @click="resetFilters">{{ copy.reset }}</button>
    <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      <strong>{{ copy.failed }}</strong>
      <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retry">{{ copy.retry }}</button>
    </div>
    <p v-else-if="!data?.data.length" class="state-panel empty-state" role="status">{{ copy.empty }}</p>
    <div v-else class="feed-grid">
      <article v-for="item in data.data" :key="item.id" class="feed-card">
        <NuxtLink :to="localePath(`/${section}/${encodeURIComponent(item.slug)}`)" :aria-labelledby="`feed-title-${item.id}`">
          <div class="feed-cover" aria-hidden="true">
            <strong>{{ item.body?.title ?? item.slug }}</strong><span>SOCIALONE</span>
          </div>
          <div class="feed-card-body">
          <span v-if="item.body?.category" class="eyebrow" :lang="sourceLanguage(item.body.category)">{{ item.body.category }}</span>
          <h2 :id="`feed-title-${item.id}`" :lang="sourceLanguage(item.body?.title)">{{ item.body?.title ?? item.slug }}</h2>
          <p v-if="item.body?.summary ?? item.body?.content" :lang="sourceLanguage(item.body?.summary ?? item.body?.content)">
            {{ item.body?.summary ?? item.body?.content }}
          </p>
          <p v-if="events && (item.starts_at || item.ends_at)" class="feed-date">
            <time v-if="item.starts_at" :datetime="item.starts_at">{{ dateTimeFormat.format(new Date(item.starts_at)) }}</time>
            <span v-if="item.starts_at && item.ends_at" aria-hidden="true"> – </span>
            <time v-if="item.ends_at" :datetime="item.ends_at">{{ dateTimeFormat.format(new Date(item.ends_at)) }}</time>
          </p>
          <time v-else-if="item.published_at" :datetime="item.published_at">{{ dateFormat.format(new Date(item.published_at)) }}</time>
          <span class="feed-card-action" aria-hidden="true">{{ copy.details }}</span>
          </div>
        </NuxtLink>
      </article>
    </div>
    <nav v-if="pages > 1" class="feed-pager" :aria-label="copy.pagination">
      <button type="button" class="button-secondary" :disabled="!ready || criteria.page <= 1" @click="changePage(criteria.page - 1)">{{ copy.previous }}</button>
      <span>{{ copy.page }} {{ criteria.page }} / {{ pages }}</span>
      <button type="button" class="button-secondary" :disabled="!ready || criteria.page >= pages" @click="changePage(criteria.page + 1)">{{ copy.next }}</button>
    </nav>
  </section>
</template>

<style scoped>
.published-feed { width: 100%; overflow-wrap: anywhere; }
.feed-search, .feed-pager, .feed-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.feed-search { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0 0 10px; gap: 8px; }
.feed-search .form-field { flex: 1 1 180px; margin: 0; }
.feed-search .form-field + .form-field { flex: 0 1 auto; }
.feed-search input, .feed-search select { min-height: 36px; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); color: var(--text); padding: 0 10px; }
.feed-search { position: relative; }
.feed-search > .feed-submit { position: absolute; top: 0; left: 0; width: 1px; min-width: 0; height: 1px; padding: 0; margin: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.feed-search > .feed-submit:focus { position: static; width: auto; height: auto; min-width: 0; padding: 8px 12px; margin: 0; overflow: visible; clip: auto; white-space: normal; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); }
.feed-calendar, .feed-type, .feed-reset { margin: 0 0 8px; }
.feed-type { color: var(--muted); font-size: 13px; }
.feed-type summary { cursor: pointer; }
.feed-tabs { margin: 0 0 10px; }
.feed-tabs button { border: 1px solid var(--border); background: var(--surface); color: var(--muted); padding: 7px 10px; border-radius: 7px; font-weight: 700; cursor: pointer; }
.feed-tabs button[aria-pressed="true"] { background: var(--primary); color: white; border-color: var(--primary); }
.feed-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 338px)); gap: 12px; }
.feed-card { min-width: 0; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--surface); }
.feed-card a { display: block; height: 100%; color: inherit; text-decoration: none; }
.feed-cover { position: relative; overflow: hidden; display: grid; align-content: center; justify-items: center; gap: 5px; aspect-ratio: 2.52; padding: 12px; color: white; background: linear-gradient(125deg, #1c426f, #397ab6 70%, #244e80); text-align: center; }
.feed-cover::after { content: ''; position: absolute; width: 220px; height: 220px; border: 2px dashed rgb(255 255 255 / 23%); border-radius: 50%; right: -110px; top: -90px; pointer-events: none; }
.feed-cover strong { position: relative; z-index: 1; font-size: clamp(16px, 1.8vw, 24px); line-height: 1.3; }
.feed-cover span { font-size: 11px; letter-spacing: .08em; font-weight: 700; color: #c5e1fa; }
.feed-card-body { padding: 12px; }
.feed-card h2 { font-size: 16px; margin: 0 0 5px; }
.feed-card p, .feed-card time { color: var(--muted); font-size: 13px; margin: 4px 0; }
.feed-card-action { display: inline-block; margin-top: 8px; padding: 7px 10px; border-radius: 7px; color: white; background: var(--primary); font-weight: 700; }
.feed-card a:hover h2 { text-decoration: underline; }
.feed-pager { justify-content: center; margin-top: 16px; }
@media (max-width: 600px) {
  .feed-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .feed-cover { aspect-ratio: 1.65; }
  .feed-cover::after { width: 160px; height: 160px; right: -55px; top: -45px; }
  .feed-cover strong { font-size: 16px; }
  .feed-card-body { padding: 8px; }
}
@media (min-width: 701px) {
  .feed-search { grid-template-columns: minmax(0, 1fr) max-content; }
  .feed-search .form-field, .feed-search input { min-width: 0; }
  .feed-search input { width: 100%; }
  .feed-search select { min-width: 88px; }
}
</style>
