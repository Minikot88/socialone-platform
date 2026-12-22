<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

interface Source { game_id: number; name: string; official_url: string; news_url: string; mode: string; enabled: boolean; interval_minutes: number; access_note: string; checked_at: string | null; health: string; pending: number; last_success_at: string | null; source_review: string }
interface QueueItem { id: number; game: string; title: string; url: string; published_at: string }
interface Receipt { id: number; kind: string; outcome: string; item_count: number; created_at: string }
const session = useSession()
const rows = ref<Source[]>([])
const items = ref<QueueItem[]>([])
const history = ref<Receipt[]>([])
const selected = ref<number>()
const error = ref('')
const notice = ref('')
const busy = ref(false)
const filter = ref('')
const draftSlugs = reactive<Record<number, string>>({})
const form = reactive({ news_url: '', mode: 'manual', enabled: false, interval_minutes: 360, access_note: '', access_verified: false })
watch(() => form.mode, mode => { if (mode === 'manual') form.enabled = false })
async function load() {
  const [sources, queue] = await Promise.all([
    api<{ sources: Source[]; history: Receipt[] }>('market/staff/game-content/sources'),
    api<{ items: QueueItem[] }>('market/staff/game-content/queue'),
  ])
  rows.value = sources.sources; history.value = sources.history; items.value = queue.items
}
function edit(row: Source) {
  selected.value = row.game_id
  Object.assign(form, { news_url: row.news_url, mode: row.mode, enabled: row.enabled, interval_minutes: row.interval_minutes, access_note: row.access_note, access_verified: Boolean(row.checked_at) })
  notice.value = ''
}
async function perform(action: 'save' | 'sync') {
  if (!selected.value || busy.value) return
  busy.value = true; error.value = ''; notice.value = ''
  try {
    await api('market/staff/game-content/sources/' + selected.value + (action === 'sync' ? '/sync' : ''), {
      body: action === 'sync' ? {} : { ...form }, csrf: session.account?.csrf,
    })
    await load()
    notice.value = action === 'sync' ? 'realContent.queued' : 'realContent.saved'
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
onMounted(async () => { try { await load() } catch (e) { error.value = (e as Error).message } })
async function review(item: QueueItem, state: 'reviewed' | 'rejected') {
  busy.value = true; error.value = ''
  try {
    await api(`market/staff/game-content/queue/${item.id}/review`, { body: { state, article_slug: draftSlugs[item.id] || null }, csrf: session.account?.csrf })
    await load()
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
</script>
<template>
  <section class="surface source-center space-y-3" aria-labelledby="game-sources-title">
    <div class="section-heading"><div><p class="eyebrow">OFFICIAL GAME SOURCES</p><h2 id="game-sources-title">{{ $t('realContent.sources') }}</h2></div><span>{{ rows.length }}</span></div>
    <p>{{ $t('realContent.reviewBoundary') }}</p>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="notice" role="status">{{ $t(notice) }}</p>
    <label>{{ $t('common.search') }}<input v-model="filter" type="search"></label>
    <div class="asset-list"><button v-for="row in rows.filter(r => r.name.toLowerCase().includes(filter.toLowerCase()))" :key="row.game_id" type="button" :aria-pressed="selected === row.game_id" @click="edit(row)"><span dir="auto">{{ row.name }}</span><small>{{ row.source_review }} · {{ row.mode }} · {{ row.health }} · {{ row.pending }}</small></button></div>
    <form v-if="selected" class="form-grid" @submit.prevent="perform('save')">
      <label>{{ $t('realContent.newsUrl') }}<input v-model="form.news_url" type="url" required @input="form.access_verified = false"></label>
      <label>{{ $t('realContent.mode') }}<select v-model="form.mode"><option value="manual">CMS / Manual</option><option value="rss">RSS</option><option value="atom">Atom</option></select></label>
      <label>{{ $t('realContent.interval') }}<input v-model.number="form.interval_minutes" type="number" min="60" max="10080" required></label>
      <label>{{ $t('realContent.access') }}<textarea v-model="form.access_note" maxlength="2000"></textarea></label>
      <label><input v-model="form.access_verified" type="checkbox">{{ $t('realContent.accessVerified') }}</label>
      <label><input v-model="form.enabled" type="checkbox" :disabled="form.mode === 'manual'">{{ $t('realContent.enableSync') }}</label>
      <button class="primary" :disabled="busy">{{ $t('realContent.save') }}</button>
      <button type="button" :disabled="busy" @click="perform('sync')">{{ $t('realContent.sync') }}</button>
    </form>
    <h3>{{ $t('realContent.queue') }} · {{ items.length }}</h3>
    <article v-for="item in items" :key="item.id" class="surface space-y-2">
      <p dir="auto">{{ item.game }}</p><h4 dir="auto">{{ item.title }}</h4><a :href="item.url" target="_blank" rel="noopener noreferrer">{{ $t('realContent.official') }}</a>
      <p>{{ $t('realContent.ownSummary') }}</p>
      <label>{{ $t('realContent.draftSlug') }}<input v-model="draftSlugs[item.id]" maxlength="80"></label>
      <div class="review-actions">
        <button type="button" :disabled="busy || !draftSlugs[item.id]" @click="review(item, 'reviewed')">{{ $t('realContent.linkDraft') }}</button>
        <button type="button" :disabled="busy" @click="review(item, 'rejected')">{{ $t('realContent.reject') }}</button>
      </div>
    </article>
    <h3>{{ $t('realContent.history') }}</h3>
    <div class="table-scroll"><table><thead><tr><th>{{ $t('realContent.checked') }}</th><th>{{ $t('realContent.mode') }}</th><th>{{ $t('realContent.result') }}</th></tr></thead><tbody><tr v-for="receipt in history" :key="receipt.id"><td>{{ receipt.created_at }}</td><td>{{ receipt.kind }}</td><td>{{ receipt.outcome }} · {{ receipt.item_count }}</td></tr></tbody></table></div>
  </section>
</template>

<style scoped>
.source-center { min-inline-size: 0; overflow-wrap: anywhere; }
.asset-list, .form-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); }
.asset-list { max-block-size: min(15rem, 40dvh); }
.asset-list button { text-align: start; }
.form-grid { display: grid; gap: var(--space-grid); align-items: end; }
.review-actions { display: flex; flex-wrap: wrap; gap: var(--space-grid); }
.source-center :is(input:not([type="checkbox"]), select, textarea) { inline-size: 100%; min-inline-size: 0; }
.source-center button, .form-grid label:has(> input[type="checkbox"]) { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control); white-space: normal; }
.form-grid label:has(> input[type="checkbox"]) { grid-template-columns: auto minmax(0, 1fr); align-items: center; }
.source-center article a { display: inline-flex; align-items: center; min-block-size: var(--touch-control); max-inline-size: 100%; }
</style>
