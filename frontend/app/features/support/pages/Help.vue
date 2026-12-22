<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePublicData, type PublicData } from '../../../public-data'
import { useSession } from '../../../stores/session'
import { api } from '../../../adapters/http/api'
import EditorialSample from '../../../components/EditorialSample.vue'
import SupportDesk from '../components/SupportDesk.vue'

const session = useSession()
const snapshot = usePublicData()
const route = useRoute()
const studioHelp = ref<Array<{slug:string;data_source?:string;title:string;summary:string;body:string}>>([])
const studioFaq = ref<Array<{slug:string;data_source?:string;title:string;body:string}>>([])
const page = computed(() => snapshot.value?.page || 'help')
const guide = computed(() => snapshot.value?.guide)
const search = ref('')
const matches = (...fields: (string | undefined)[]) => fields.join(' ').toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())
const articles = computed(() => [...(snapshot.value?.articles.filter(item => ['guide', 'help'].includes(item.category)) || []).map(item => ({...item, studio:false})),
  ...studioHelp.value.map(item => ({...item, category:'help', localized_slug:item.slug, studio:true}))].filter(item => matches(item.title, item.summary, item.body)))
const guides = computed(() => snapshot.value?.guides?.filter(entry => matches(entry.title, entry.summary)) || [])
const faq = computed(() => {
  const studioEntries = studioFaq.value.map<PublicData['faq'][number]>(({ slug, title, body }) => ({
    id: slug,
    question: title,
    answer: body,
  }))
  return [...(snapshot.value?.faq || []), ...studioEntries]
    .filter(entry => matches(entry.question, entry.answer, entry.translation?.title, entry.translation?.body))
})
function faqAnchor(id: number | string | undefined) { return id === undefined || id === null ? '' : `faq-${String(id)}` }
async function focusFaqAnchor() {
  if (page.value !== 'faq' || !route.hash) return
  const currentHash = route.hash
  const targetId = route.hash.slice(1)
  const match = (snapshot.value?.faq || []).find(item => faqAnchor(item.id) === targetId)
  if (!match) return
  if (!faq.value.some(item => faqAnchor(item.id) === targetId)) search.value = ''
  await nextTick()
  if (route.hash !== currentHash || page.value !== 'faq') return
  const section = document.getElementById('help-faq-list')
  const target = document.getElementById(targetId)
  if (section?.contains(target) && target instanceof HTMLElement) target.focus()
}
onMounted(() => watch([() => route.hash, () => snapshot.value?.faq, page], () => { void focusFaqAnchor() }, { immediate: true }))
let contentLocaleRun = 0
watch(() => String(route.params.locale || 'th'), async activeLocale => {
  const run = ++contentLocaleRun
  studioHelp.value = []
  studioFaq.value = []
  try {
    const locale = encodeURIComponent(activeLocale)
    const [help, faqItems] = await Promise.all([
      api<{items:Array<{slug:string;data_source?:string;title:string;summary:string;body:string}>}>(`studio/public/items?kind=help&locale=${locale}`),
      api<{items:Array<{slug:string;data_source?:string;title:string;body:string}>}>(`studio/public/items?kind=faq&locale=${locale}`),
    ])
    if (run !== contentLocaleRun) return
    studioHelp.value = help.items
    studioFaq.value = faqItems.items
  } catch {
    if (run === contentLocaleRun) {
      studioHelp.value = []
      studioFaq.value = []
    }
  }
}, { immediate: true })
const sections = [
  { path: '/faq', key: 'common.faq' },
  { path: '/knowledge', key: 'help.knowledge' },
  { path: '/guides', key: 'common.guides' },
  { path: '/game-guides', key: 'help.gameGuides' },
  { path: '/payment-guides', key: 'help.paymentGuides' },
]
</script>

<template>
  <section class="space-y-6">
    <header class="page-heading">
      <h1 :lang="snapshot?.translation?.locale || (guide ? 'th' : undefined)">{{ guide?.title || snapshot?.translation?.title || $t(sections.find(section => section.path === '/' + page)?.key || 'common.help') }}</h1>
      <p :lang="snapshot?.translation?.locale || 'th'">{{ guide?.summary || snapshot?.translation?.description || snapshot?.summary }}</p>
    </header>
    <nav :aria-label="$t('help.002')" class="help-sections">
      <LocaleLink v-for="section in sections" :key="section.path" :to="section.path">{{ $t(section.key) }}</LocaleLink>
      <LocaleLink v-if="session.account?.role === 'customer'" to="/support">{{ $t('app.004') }}</LocaleLink>
    </nav>
    <label v-if="!guide && snapshot">{{ $t('help.search') }}<input v-model="search" type="search" maxlength="120"></label>
    <p v-if="search.trim() && !guides.length && !faq.length && !articles.length" role="status">{{ $t('help.noResults') }}</p>
    <section v-if="guide" class="surface space-y-4">
      <h2>{{ $t('help.003') }}</h2>
      <ol class="list-decimal space-y-2 ps-6" :lang="snapshot?.translation?.locale || 'th'"><li v-for="step in guide.steps" :key="step">{{ step }}</li></ol>
      <LocaleLink :to="guide.related">{{ $t('help.004') }}</LocaleLink>
    </section>
    <section v-if="guides.length && !guide" class="tile-grid help-guides">
      <article v-for="entry in guides" :key="entry.slug" class="surface">
        <h2><LocaleLink :to="'/guides/' + entry.slug">{{ entry.title }}</LocaleLink></h2>
        <p>{{ entry.summary }}</p>
      </article>
    </section>
    <section v-if="faq.length" id="help-faq-list" class="surface help-faq space-y-3" :aria-label="$t('common.faq')">
      <article v-for="item in faq" :id="faqAnchor(item.id) || undefined" :key="String(item.id ?? item.question)" class="space-y-2" tabindex="-1">
        <EditorialSample v-if="studioFaq.some(entry => entry.slug === item.id && entry.data_source === 'SIMULATED')" />
        <h2 :lang="item.translation?.locale || 'th'">{{ item.translation?.title || item.question }}</h2>
        <p :lang="item.translation?.locale || 'th'">{{ item.translation?.body || item.answer }}</p>
        <LocaleLink v-if="studioFaq.some(entry => entry.slug === item.id)" :to="'/pages/' + item.id">{{ $t('common.details') }}</LocaleLink>
        <LocaleLink v-if="item.guide" :to="'/guides/' + item.guide">{{ $t('help.005') }}</LocaleLink>
      </article>
    </section>
    <section v-if="articles.length && ['help', 'knowledge', 'guides'].includes(page) && !guide" class="surface help-articles space-y-3">
      <h2>{{ $t('help.006') }}</h2>
      <ul><li v-for="article in articles" :key="article.slug"><EditorialSample v-if="article.studio && 'data_source' in article && article.data_source === 'SIMULATED'" /><LocaleLink :to="article.studio ? '/pages/' + article.slug : '/news/' + (article.localized_slug || article.slug)">{{ article.title }}</LocaleLink></li></ul>
    </section>
    <template v-if="page === 'help'">
      <SupportDesk v-if="session.account?.role === 'customer'" />
      <section v-else class="surface space-y-3">
        <h2>{{ $t('help.007') }}</h2>
        <LocaleLink v-if="!session.account" :to="{ path: '/login', query: { next: 'support' } }">{{ $t('businessPages.005') }}</LocaleLink>
        <LocaleLink v-else-if="session.account.permissions.includes('support')" :to="{ path: '/admin-market', query: { tab: 'support' } }">{{ $t('help.008') }}</LocaleLink>
      </section>
    </template>
  </section>
</template>
<style scoped>
.help-sections { display: flex; flex-wrap: wrap; gap: .35rem var(--space-grid); min-inline-size: 0; padding: var(--space-panel); }
.help-sections a { display: inline-flex; align-items: center; min-block-size: var(--touch-control); max-inline-size: 100%; padding: .45rem .7rem; border: 1px solid var(--border); border-radius: .6rem; background: var(--surface); color: var(--link); overflow-wrap: anywhere; }
.help-sections a:hover, .help-sections a.router-link-exact-active { background: var(--soft); }
.page-heading { min-inline-size: 0; border-radius: 1rem; padding: var(--space-panel); background: radial-gradient(ellipse at 95% 0, var(--electric-glow), transparent 54%), var(--surface-raised); overflow-wrap: anywhere; }
.help-sections { border: 1px solid var(--border); border-radius: .9rem; background: var(--surface-sunken); }
.help-sections a:focus-visible { outline: .2rem solid var(--purple); outline-offset: .15rem; }
.help-faq { min-inline-size: 0; padding: var(--space-panel); }
.help-faq article { padding: .65rem 0; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
.help-faq article:last-child { border-bottom: 0; }
.help-faq h2 { margin-block: 0 .35rem; font-size: 1.05rem; }
.help-faq p, .help-articles li, .help-guides h2, .help-guides p { overflow-wrap: anywhere; }
.help-articles, .help-guides, .help-articles ul { min-inline-size: 0; }
.help a:focus-visible, :deep(a:focus-visible) { outline: .2rem solid var(--purple); outline-offset: .15rem; }
@media (max-width: 380px) {
  .help-sections { display: grid; grid-template-columns: minmax(0, 1fr); }
  .help-sections a { inline-size: 100%; }
}
</style>
