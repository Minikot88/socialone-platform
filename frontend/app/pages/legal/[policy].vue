<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { legalSections } from '../../utils/membership-view'
import { asNuxtApiError } from '../../utils/nuxt-api-error'
import { legalRobots } from '../../utils/legal-robots'

definePageMeta({ validate: route => /^(terms|privacy|refunds|affiliate)$/.test(String(route.params.policy)) })

const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const policies: Record<string, { id: number; th: string; en: string }> = {
  terms: { id: 68, th: 'ข้อกำหนดการใช้งาน', en: 'Terms of use' },
  privacy: { id: 69, th: 'นโยบายความเป็นส่วนตัว', en: 'Privacy policy' },
  refunds: { id: 70, th: 'นโยบายคืนเงิน', en: 'Refund policy' },
  affiliate: { id: 71, th: 'การเปิดเผยข้อมูล Affiliate', en: 'Affiliate disclosure' },
}
const code = computed(() => String(route.params.policy))
const policy = computed(() => policies[code.value])
const relatedPolicies = computed(() => Object.entries(policies).filter(([key]) => key !== code.value))
const english = computed(() => locale.value === 'en')
const requestedLocale = computed(() => english.value ? 'en-US' : 'th-TH')
const copy = computed(() => english.value ? {
  home: 'Home', policies: 'Policies', breadcrumb: 'Breadcrumb', notFound: 'Policy not found',
  loading: 'Loading the policy…', unavailable: 'The published policy is unavailable.',
  failed: 'Could not load the policy.', retry: 'Try again',
  empty: 'No published policy is available', help: 'Contact support', related: 'Related policies', back: 'Back to help', version: 'Version',
  effective: 'Effective date', fallback: 'The published policy is available in Thai.',
} : {
  home: 'หน้าแรก', policies: 'ข้อมูลนโยบาย', breadcrumb: 'เส้นทางหน้า', notFound: 'ไม่พบเอกสาร',
  loading: 'กำลังโหลดเอกสาร…', unavailable: 'เอกสารฉบับเผยแพร่ยังไม่พร้อม',
  failed: 'โหลดเอกสารไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  empty: 'ยังไม่มีเอกสารฉบับเผยแพร่', help: 'ติดต่อทีมช่วยเหลือ', related: 'นโยบายที่เกี่ยวข้อง', back: 'กลับหน้าที่เกี่ยวข้อง', version: 'ฉบับ',
  effective: 'มีผลตั้งแต่', fallback: '',
})

const key = computed(() => `legal:${code.value}:${requestedLocale.value}`)
const { data, status, error, refresh } = await useAsyncData(key, async (_app, { signal }) => {
  const language = requestedLocale.value
  const endpoint = `v1/content/legal/${encodeURIComponent(code.value)}`
  const read = (documentLocale: string) =>
    $api.getJson<Record<string, unknown>>(`${endpoint}?locale=${documentLocale}`, { signal })
  try {
    return { document: await read(language), language }
  } catch (cause) {
    if (language === 'en-US' && cause instanceof ApiRequestError && cause.status === 404 && !signal.aborted) {
      return { document: await read('th-TH').catch(asNuxtApiError), language: 'th-TH' }
    }
    return asNuxtApiError(cause)
  }
})

const document = computed(() => data.value?.document)
const sections = computed(() => legalSections(document.value))
const hasPublishedText = computed(() => status.value === 'success' && sections.value.length > 0)
const isFallback = computed(() => hasPublishedText.value && data.value?.language !== requestedLocale.value)
const headingLanguage = computed(() => hasPublishedText.value && typeof document.value?.title === 'string'
  ? data.value?.language : undefined)
const title = computed(() => headingLanguage.value ? document.value?.title as string
  : policy.value?.[english.value ? 'en' : 'th'] ?? copy.value.notFound)
const version = computed(() => typeof document.value?.version === 'string' ? document.value.version : '')
const effective = computed(() => {
  if (typeof document.value?.effective_at !== 'string') return null
  const date = new Date(document.value.effective_at)
  return Number.isFinite(date.getTime()) ? date : null
})
const ready = ref(false)
const heading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
onMounted(() => { ready.value = true })

async function retry() {
  const requestedKey = key.value
  await refresh()
  await nextTick()
  if (key.value === requestedKey) (error.value ? retryButton.value : heading.value)?.focus()
}

useSeoMeta({
  title: () => `${title.value} | SocialOne`,
  robots: () => isFallback.value ? 'noindex' : legalRobots(status.value, sections.value.length),
})
import PublicContentHeader from '../../components/PublicContentHeader.vue'
</script>

<template>
  <section class="policy-page" :data-v49-screen="policy?.id">
    <PublicContentHeader group="ข่าวสารและช่วยเหลือ" :title="title"
      :subtitle="code === 'terms' ? 'Terms of Service' : code === 'privacy' ? 'Privacy Policy' : code === 'refunds' ? 'Refund Policy' : 'Affiliate Disclosure'" narrow>
      <h1 ref="heading" class="page-title" :lang="headingLanguage" tabindex="-1">{{ title }}</h1>
    </PublicContentHeader>
    <article class="policy-content">
      <header class="policy-intro">
        <span class="policy-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>
          </svg>
        </span>
        <div><span>{{ english ? 'Published document' : 'เอกสารฉบับเผยแพร่' }}</span><h2>{{ title }}</h2></div>
      </header>
      <div v-if="status === 'pending'" class="policy-status" role="status">{{ copy.loading }}</div>
      <div v-else-if="error || !hasPublishedText" class="policy-status" :role="error && error.statusCode !== 404 ? 'alert' : 'status'">
        <h3>{{ error ? (error.statusCode === 404 ? copy.unavailable : copy.failed) : copy.empty }}</h3>
      </div>
      <nav v-if="status !== 'pending' && (error || !hasPublishedText)" class="policy-related" :aria-label="copy.related">
        <h3>{{ copy.related }}</h3>
        <NuxtLink v-for="[key, item] in relatedPolicies" :key="key" :to="localePath('/legal/' + key)">
          {{ english ? item.en : item.th }}
        </NuxtLink>
      </nav>
      <template v-else-if="status !== 'pending' && !error && hasPublishedText">
        <p v-if="isFallback" class="policy-fallback">{{ copy.fallback }}</p>
        <div class="policy-body" :lang="data?.language">
          <dl v-if="version || effective" class="policy-version" :lang="locale">
            <template v-if="version"><dt>{{ copy.version }}</dt><dd>{{ version }}</dd></template>
            <template v-if="effective">
              <dt>{{ copy.effective }}</dt>
              <dd><time :datetime="effective.toISOString()">{{ effective.toLocaleDateString(requestedLocale, { timeZone: 'Asia/Bangkok' }) }}</time></dd>
            </template>
          </dl>
          <section v-for="(section, index) in sections" :key="index">
            <h3 v-if="section.title">{{ section.title }}</h3>
            <p>{{ section.text }}</p>
          </section>
        </div>
      </template>
      <footer class="policy-footer">
        <button v-if="error || (!hasPublishedText && status !== 'pending')" ref="retryButton" type="button"
          class="button-secondary" :disabled="!ready" @click="retry">{{ copy.retry }}</button>
        <NuxtLink class="button-secondary" :to="localePath('/help')">{{ copy.help }}</NuxtLink>
      </footer>
    </article>
  </section>
</template>
<style scoped>
.policy-page { width: 100%; overflow-wrap: anywhere; }
.policy-content { width: min(850px, 100%); margin: 10px auto 0; overflow: hidden; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.policy-intro { display: flex; align-items: center; gap: 14px; padding: 20px 23px; background: var(--surface-soft); border-bottom: 1px solid var(--border); }
.policy-icon { display: grid; place-items: center; flex: 0 0 47px; height: 47px; color: var(--primary-text); border: 1px solid var(--border); border-radius: 10px; }
.policy-icon svg { width: 27px; height: 27px; }
.policy-intro span:not(.policy-icon) { color: var(--muted); font-size: 13px; }
.policy-intro h2 { margin: 2px 0 0; font-size: 19px; line-height: 1.4; font-weight: 700; }
.policy-body, .policy-status { padding: 7px 23px; }
.policy-body section, .policy-status { line-height: 1.7; }
.policy-body section { padding: 18px 0; }
.policy-body section + section { border-top: 1px solid var(--border); }
.policy-body h3, .policy-status h3 { margin: 0 0 7px; font-size: 17.6px; line-height: 1.35; }
.policy-body p, .policy-fallback { margin: 0; color: var(--muted); font-size: 15.52px; white-space: pre-wrap; }
.policy-status { padding: 24px 23px; color: var(--muted); }
.policy-status h3 { margin: 0; color: var(--text); }
.policy-related { padding: 0 23px 8px; }
.policy-related h3 { margin: 0; padding: 8px 0; font-size: 16px; font-weight: 700; }
.policy-related a { display: block; padding: 13px 0; border-top: 1px solid var(--border); color: var(--primary-text); font-weight: 600; text-decoration: none; }
.policy-related a:hover { text-decoration: underline; }
.policy-fallback { padding: 12px 23px 0; }
.policy-version { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 8px 0; color: var(--muted); }
.policy-version dd { margin: 0 8px 0 0; }
.policy-footer { display: flex; flex-wrap: wrap; justify-content: end; gap: 8px; border-top: 1px solid var(--border); padding: 12px 23px 18px; }
@media (max-width: 640px) {
  .policy-intro { padding: 15px; gap: 10px; }
  .policy-icon { flex-basis: 38px; height: 38px; }
  .policy-body, .policy-status { padding: 4px 15px; }
  .policy-related { padding: 0 15px 8px; }
  .policy-status { padding-block: 18px; }
  .policy-body section { padding: 13px 0; }
  .policy-body h3, .policy-status h3 { font-size: 16px; }
  .policy-body p, .policy-fallback { font-size: 14.4px; }
  .policy-footer { padding: 10px 15px 14px; }
}
</style>
