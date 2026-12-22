<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import pages from '../../../business-pages.json'
import { stripLocale } from '../../../i18n'
import { businessMeta } from '../services/business-content'
import { remembersDisplay, saveDisplayPreference } from '../../../services/browser-preferences'
import { useSession } from '../../../stores/session'
import { usePublicData } from '../../../public-data'

const route = useRoute()
const session = useSession()
const snapshot = usePublicData()
const { t } = useI18n()
const path = computed(() => stripLocale(route.path).replace(/^\//, ''))
const language = computed(() => String(route.params.locale || 'th'))
const current = computed(() => businessMeta(path.value))
const reviewed = computed(() => snapshot.value?.page === path.value ? snapshot.value.translation : undefined)
const pageKeys: Record<string, string> = {
  about: 'about', contact: 'contact', 'policies/terms': 'terms', 'policies/privacy': 'privacy',
  'policies/cookies': 'cookies', 'policies/refunds': 'refunds', 'policies/warranty': 'warranty',
  'policies/payments': 'payments', 'policies/game-code-delivery': 'gameCodeDelivery',
}
const pageKey = computed(() => pageKeys[path.value] || 'about')
const title = computed(() => reviewed.value?.title || (current.value
  ? t(`businessPages.page.${pageKey.value}.title`) : t('businessPages.001')))
const description = computed(() => reviewed.value?.description || t(`businessPages.page.${pageKey.value}.description`))
const pending = computed(() => t(`businessPages.page.${pageKey.value}.pending`))
const remember = ref(false)
const resultKey = ref('')
const result = computed(() => resultKey.value ? t(`businessPages.${resultKey.value}`) : '')
const storageError = ref(false)
onMounted(() => { remember.value = remembersDisplay() })
function save() {
  try {
    saveDisplayPreference(remember.value, String(route.params.locale || 'th'))
    storageError.value = false
    resultKey.value = 'saveSuccess'
  } catch {
    storageError.value = true
    resultKey.value = 'saveFailure'
  }
}
function pageTitleKey(key: string) {
  const id = pageKeys[key] || 'about'
  return `businessPages.page.${id}.title`
}
</script>

<template>
  <div class="page-heading business-heading" :lang="reviewed?.locale || language">
    <h1>{{ title }}</h1>
    <p v-if="current">{{ description }}</p>
  </div>
  <section v-if="current" class="surface business-content space-y-4" :lang="reviewed?.locale || language">
    <p v-if="reviewed?.body" :lang="reviewed.locale" class="prose-text">{{ reviewed.body }}</p>
    <div v-if="current.pending" class="space-y-2">
      <h2>{{ $t('businessPages.002') }}</h2>
      <p>{{ pending }}</p>
      <p v-if="language !== 'th' && reviewed?.locale !== language">{{ $t('businessPages.003') }}</p>
    </div>
    <template v-if="path === 'contact'">
      <LocaleLink v-if="session.account?.role === 'customer'" to="/support">{{ $t('businessPages.004') }}</LocaleLink>
      <LocaleLink v-else-if="!session.account" :to="{ path: '/login', query: { next: 'support' } }">{{ $t('businessPages.005') }}</LocaleLink>
      <LocaleLink v-if="session.account?.permissions.includes('support')" :to="{ path: '/admin-market', query: { tab: 'support' } }">{{ $t('businessPages.006') }}</LocaleLink>
    </template>
    <form v-if="path === 'policies/cookies'" class="space-y-3" @submit.prevent="save">
      <h2>{{ $t('businessPages.007') }}</h2>
      <p><strong>{{ $t('businessPages.008') }}</strong> · {{ $t('businessPages.009') }}</p>
      <label class="inline-choice"><input v-model="remember" type="checkbox">{{ $t('businessPages.010') }}</label>
      <p>{{ $t('businessPages.011') }}</p>
      <button class="primary" type="submit">{{ $t('businessPages.012') }}</button>
      <p v-if="result" :role="storageError ? 'alert' : 'status'">{{ result }}</p>
    </form>
  </section>
  <nav class="surface business-nav space-y-3" :lang="language" :aria-label="$t('businessPages.001')">
    <h2 v-if="current">{{ $t('businessPages.001') }}</h2>
    <ul class="space-y-2">
      <li v-for="(_, key) in pages" :key="key"><LocaleLink :to="'/' + key">{{ $t(pageTitleKey(key)) }}</LocaleLink></li>
    </ul>
  </nav>
</template>

<style scoped>
.business-heading, .business-content, .business-nav { min-inline-size: 0; padding: var(--space-panel); }
.business-heading { overflow-wrap: anywhere; }
.business-content { display: grid; gap: var(--space-grid); overflow-wrap: anywhere; }
.business-nav ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .35rem var(--space-grid); margin: 0; padding: 0; list-style: none; }
.business-nav a { display: flex; align-items: center; min-block-size: var(--touch-control); padding: .45rem .6rem; border-radius: var(--radius-control); overflow-wrap: anywhere; }
.business-content :deep(button), .business-content :deep(a) { min-block-size: var(--touch-control); max-inline-size: 100%; }
.business-content :deep(input), .business-content :deep(select), .business-content :deep(textarea) { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.business-content :deep(p), .business-content :deep(h2), .business-nav :deep(h2) { overflow-wrap: anywhere; }
.business-nav a:focus-visible, .business-content :deep(a:focus-visible), .business-content :deep(button:focus-visible) { outline: .2rem solid var(--purple); outline-offset: .15rem; }
</style>
