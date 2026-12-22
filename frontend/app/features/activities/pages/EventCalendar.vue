<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import EditorialSample from '../../../components/EditorialSample.vue'
import { locales } from '../../../i18n'
import { usePublicData } from '../../../public-data'
import { api } from '../../../adapters/http/api'
import type { Article } from '../../../services/market'
import { thaiDate } from '../../../services/market'
import MediaCover from '../../../components/MediaCover.vue'
import { contentStatus, intersectsMonth } from '../services/content-status'
import { editorialDetailRoute } from '../../../services/public-snapshot-path'

const timeZone = 'Asia/Bangkok'
const { locale } = useI18n()
const snapshot = usePublicData()
const articles = ref<Article[]>(snapshot.value?.articles || [])
type StudioEvent = Article & { data_source?: string; kind: 'event' | 'skin'; image_url: string | null; source_owner: string }
const scheduled = ref<Array<Article & {studio: true}>>([])
let generation = 0
async function loadCalendar() {
  const current = ++generation
  scheduled.value = []
  try {
    const feeds = await Promise.all(['event', 'skin'].map(kind =>
      api<{items: StudioEvent[]}>(`studio/public/items?kind=${kind}&locale=${encodeURIComponent(locale.value)}`)))
    if (current !== generation) return
    scheduled.value = feeds.flatMap(feed => feed.items.map(item => ({
      ...item, studio: true as const, game: '', category: item.kind, verified: item.data_source !== 'SIMULATED', is_sample: item.data_source === 'SIMULATED',
      image: item.image_url, image_credit: item.source_owner, starts_at: item.starts_at || item.publish_at,
    })))
  } catch { if (current === generation) scheduled.value = [] }
}
onMounted(loadCalendar)
watch(locale, loadCalendar)
const currentDate = new Intl.DateTimeFormat('en', {
  calendar: 'gregory', numberingSystem: 'latn', timeZone, year: 'numeric', month: '2-digit',
}).formatToParts(new Date())
const selectedYear = ref(currentDate.find(part => part.type === 'year')!.value)
const selectedMonth = ref(currentDate.find(part => part.type === 'month')!.value)
const month = computed(() => selectedYear.value + '-' + selectedMonth.value)
const monthOptions = computed(() => {
  const language = locales.find(item => item.code === locale.value)?.htmlLang ?? 'th'
  const formatter = new Intl.DateTimeFormat(language, { calendar: 'gregory', timeZone, month: 'long' })
  return Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, '0'),
    label: formatter.format(new Date(Date.UTC(2000, index, 1))),
  }))
})

function commitYear(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  if (/^\d{4}$/.test(input.value) && Number(input.value) >= 1) selectedYear.value = input.value
  else input.value = selectedYear.value
}

const error = ref('')
const loading = ref(!snapshot.value)
const events = computed(() => [...articles.value, ...scheduled.value].filter(a => ['event', 'skin'].includes(a.category))
  .filter(a => intersectsMonth(a, month.value))
  .sort((a, b) => (a.release_date || a.starts_at || '').localeCompare(b.release_date || b.starts_at || '')))
onMounted(async () => {
  try { if (!snapshot.value) articles.value = (await api<{ articles: Article[] }>('market/articles')).articles }
  catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
})
watch(snapshot, data => { if (data) { articles.value = data.articles; loading.value = false } })
</script>
<template>
  <div class="page-heading event-heading"><h1>{{ snapshot?.translation?.title || $t('common.events') }}</h1><p>{{ $t('eventCalendar.001') }}</p></div>
  <div class="surface calendar-month-fields">
    <label>{{ $t('eventCalendar.002') }}
      <select v-model="selectedMonth">
        <option v-for="item in monthOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
    </label>
    <label>{{ $t('eventCalendar.yearLabel') }}
      <input :value="selectedYear" type="number" inputmode="numeric" min="1" max="9999" step="1"
        @change="commitYear" @keydown.enter.prevent="commitYear">
    </label>
  </div>
  <p v-if="error" role="alert">{{ error }}</p><p v-else-if="loading" role="status">{{ $t('eventCalendar.003') }}</p><p v-else-if="!events.length">{{ $t('eventCalendar.004') }}</p>
  <section class="tile-grid event-card-grid">
    <article v-for="event in events" :key="event.slug" class="surface event-card">
      <EditorialSample :slug="event.slug" v-if="event.is_sample === true" />
      <MediaCover v-else class="event-card-cover" :src="event.image" :alt="event.image_alt" :title="event.title" :credit="event.image_credit || undefined" />
      <p class="eyebrow">{{ event.category === 'skin' ? $t('eventCalendar.005') : $t('eventCalendar.006') }} · {{ event.game }}</p>
      <h2>{{ event.title }}</h2>
      <p v-if="event.starts_at">{{ thaiDate(event.starts_at) }}<template v-if="event.ends_at"> – {{ thaiDate(event.ends_at) }}</template></p>
      <p v-else>{{ $t('realContent.dateOnly') }}: {{ event.release_date }}<template v-if="event.sale_end_date"> – {{ event.sale_end_date }}</template></p>
      <p>{{ event.summary }}</p>
      <p class="status-badge" :data-availability="contentStatus(event)">{{ $t('realContent.' + contentStatus(event)) }}</p>
      <LocaleLink :to="'studio' in event ? '/pages/' + event.slug : editorialDetailRoute(event.category === 'skin' ? 'skins' : 'events', event.slug, event.localized_slug)">{{ $t('common.details') }}</LocaleLink>
    </article>
  </section>
  <div class="calendar-links"><LocaleLink to="/skins">{{ $t('eventCalendar.009') }}</LocaleLink></div>
</template>

<style scoped>
.calendar-month-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); align-items: end; gap: var(--space-grid); }
.calendar-month-fields :is(select, input) { inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.event-heading, .calendar-month-fields, .event-card { overflow-wrap: anywhere; }
.event-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.event-card { min-inline-size: 0; align-content: start; }
.event-card-cover { aspect-ratio: 16 / 9; min-block-size: 0; border-radius: var(--radius-control); }
.event-card h2 { color: var(--navy); }
:root[data-theme="dark"] .event-card h2 { color: var(--ink); }
.event-card > :deep(a), .calendar-links > :deep(a) { display: inline-flex; align-items: center; min-block-size: var(--touch-control); max-inline-size: 100%; overflow-wrap: anywhere; }
@media (max-width: 640px) { .event-card-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
