<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { locales } from '../../../i18n'
import { useSession } from '../../../stores/session'
const session = useSession()
const { t, locale } = useI18n()
const rows = ref<Record<string, unknown>[]>([])
const error = ref('')
const status = ref('')
const busy = ref(false)
const initial = { entity: 'page', reference: 'home', locale: 'en', source_locale: 'th', slug: 'home', title: '', description: '', body: '', seo_title: '', seo_description: '', image_alt: '', state: 'DRAFT', expected_version: 0 }
const draft = reactive({ ...initial })
const redirect = reactive({ source_path: '/v4/th/old-page', target_path: '/v4/th/games', status: 308 })
const redirects = ref<{ source_path: string; target_path: string; status: number }[]>([])
const coverage = ref<{ code: string; expected: number; published: number; started: number; eligible: number; pending: { entity: string; reference: string; state: string | null }[] }[]>([])
type Policy = { path: string; include_in_sitemap: boolean; emit_schema: boolean }
const policies = ref<Policy[]>([])
const policy = reactive<Policy>({ path: '', include_in_sitemap: true, emit_schema: true })
const inventory = ref<Record<string, {canonical: string[]; sitemap: string[]}>>({})
const htmlLang = computed(() => locales.find(item => item.code === locale.value)?.htmlLang || 'th')
const paths = computed(() => [...new Set([...Object.values(inventory.value).flatMap(value => value.canonical), ...policies.value.map(value => value.path)])])
const coverageLocale = ref('en')
const searchCoverage = computed(() => coverage.value.find(row => row.code === coverageLocale.value))
function choosePath() {
  const existing = policies.value.find(row => row.path === policy.path)
  Object.assign(policy, existing || { include_in_sitemap: true, emit_schema: true })
}
async function load() {
  const data = await api<{ translations: typeof rows.value; redirects: typeof redirects.value; coverage: typeof coverage.value; inventory: typeof inventory.value; policies: Policy[] }>('market/staff/seo')
  rows.value = data.translations
  redirects.value = data.redirects
  coverage.value = data.coverage
  inventory.value = data.inventory
  policies.value = data.policies
  choosePath()
}
function edit(row: Record<string, unknown>) {
 Object.assign(draft, Object.fromEntries(Object.keys(initial).map(k => [k, k === 'expected_version' ? row.version : row[k]])))
}
async function save(path: string, body: object) {
 if (busy.value) return
 busy.value = true; error.value = ''; status.value = ''
 try { const result = await api<{ version?: number }>(path, { body, csrf: session.account?.csrf }); if (result.version) draft.expected_version = result.version; await load(); status.value = t('admin.saved') }
 catch (e) { error.value = (e as Error).message } finally { busy.value = false }
}
onMounted(() => load().catch(e => { error.value = (e as Error).message }))
</script>
<template><section class="surface space-y-4" :lang="htmlLang"><div class="section-heading"><div><p class="eyebrow">{{ t('admin.publishing') }}</p><h2>{{ t('admin.seoCenter') }}</h2></div><button @click="Object.assign(draft, initial)">{{ t('admin.newTranslation') }}</button></div><p>{{ t('admin.localNotice') }}</p><p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p><div class="asset-list"><button v-for="(row, index) in rows" :key="index" @click="edit(row)">{{ row.entity }} / {{ row.reference }} / {{ row.locale }}<small>{{ row.state }} · v{{ row.version }}</small></button></div>
 <details><summary>{{ t('admin.coverage') }}</summary><p>{{ t('admin.coverageScope') }}</p><div class="table-scroll"><table><thead><tr><th>{{ t('admin.targetLanguage') }}</th><th>{{ t('admin.started') }}</th><th>{{ t('admin.published') }}</th><th>{{ t('admin.expected') }}</th></tr></thead><tbody><tr v-for="item in coverage" :key="item.code"><td>{{ item.code }}</td><td>{{ item.started }}</td><td>{{ item.published }}</td><td>{{ item.expected }}</td></tr></tbody></table></div></details>
 <details v-if="coverage.length"><summary>{{ t('admin.missingByPage') }}</summary>
  <label>{{ t('admin.targetLanguage') }}<select v-model="coverageLocale"><option v-for="item in coverage" :key="item.code" :value="item.code">{{ item.code }}</option></select></label>
  <p>{{ t('admin.publishedSearchPages') }} {{ searchCoverage?.eligible }}</p>
  <ul class="list-disc pl-6"><li v-for="item in searchCoverage?.pending" :key="item.entity + ':' + item.reference">{{ item.entity }} / {{ item.reference }} · {{ item.state || t('admin.missing') }}</li></ul>
 </details>
 <form class="form-grid" @submit.prevent="save('market/staff/translations', { ...draft })">
  <label>{{ t('admin.entity') }}<select v-model="draft.entity"><option value="page">{{ t('admin.page') }}</option><option value="game">{{ t('admin.game') }}</option><option value="product">{{ t('admin.product') }}</option><option value="article">{{ t('admin.article') }}</option><option value="faq">{{ t('common.faq') }}</option><option value="guide">{{ t('common.guides') }}</option></select></label>
  <label>{{ t('admin.reference') }}<input v-model="draft.reference" required maxlength="80"></label>
  <label>{{ t('admin.sourceLanguage') }}<select v-model="draft.source_locale"><option v-for="l in locales" :key="l.code" :value="l.code">{{ l.nativeName }}</option></select></label>
  <label>{{ t('admin.targetLanguage') }}<select v-model="draft.locale"><option v-for="l in locales" :key="l.code" :value="l.code">{{ l.nativeName }}</option></select></label>
  <label>{{ t('admin.slug') }}<input v-model="draft.slug" required maxlength="100"></label><label>{{ t('admin.translationState') }}<select v-model="draft.state"><option>DRAFT</option><option>TRANSLATED</option><option>REVIEW_REQUIRED</option><option>APPROVED</option><option>PUBLISHED</option></select></label>
  <label>{{ t('admin.title') }}<input v-model="draft.title" required maxlength="160"></label><label>{{ t('admin.description') }}<textarea v-model="draft.description" required maxlength="500"></textarea></label>
  <label>{{ t('admin.seoTitle') }}<input v-model="draft.seo_title" required maxlength="160"></label><label>{{ t('admin.seoDescription') }}<textarea v-model="draft.seo_description" required maxlength="320"></textarea></label>
  <label>{{ t('admin.imageAlt') }}<input v-model="draft.image_alt" maxlength="180"></label><label>{{ t('admin.body') }}<textarea v-model="draft.body" maxlength="12000" rows="5"></textarea></label>
  <button class="primary" :disabled="busy">{{ t('admin.saveTranslation') }}</button>
 </form>
 <details>
  <summary>{{ t('admin.sitemapStructuredData') }}</summary>
  <p><a href="/sitemap.xml">{{ t('admin.previewSitemap') }}</a></p>
  <p v-for="(listing, code) in inventory" :key="code">{{ code }} · {{ listing.sitemap.length }} / {{ listing.canonical.length }}</p>
  <form class="form-grid" @submit.prevent="save('market/staff/seo/policy', { ...policy })">
   <label>{{ t('admin.canonicalPage') }}<select v-model="policy.path" required @change="choosePath"><option value="" disabled>{{ t('admin.selectPage') }}</option><option v-for="path in paths" :key="path" :value="path">{{ path }}</option></select></label>
   <label><input v-model="policy.include_in_sitemap" type="checkbox">{{ t('admin.includeSitemapHreflang') }}</label>
   <label><input v-model="policy.emit_schema" type="checkbox">{{ t('admin.generateJsonLd') }}</label>
   <button :disabled="busy || !policy.path">{{ t('admin.saveSeoSettings') }}</button>
  </form>
 </details>
 <details><summary>{{ t('admin.redirects') }}</summary><form class="form-grid" @submit.prevent="save('market/staff/redirects', { ...redirect })"><label>{{ t('admin.sourcePath') }}<input v-model="redirect.source_path" required></label><label>{{ t('admin.targetPath') }}<input v-model="redirect.target_path" required></label><label>{{ t('admin.httpStatus') }}<select v-model.number="redirect.status"><option :value="301">301</option><option :value="308">308</option></select></label><button :disabled="busy">{{ t('admin.saveRedirect') }}</button></form><div v-for="r in redirects" :key="r.source_path"><p>{{ r.source_path }} → {{ r.target_path }} ({{ r.status }})</p><button type="button" :disabled="busy" @click="save('market/staff/redirects/remove', { source_path: r.source_path })">{{ t('admin.removeRedirect') }}</button></div></details>
</section></template>
