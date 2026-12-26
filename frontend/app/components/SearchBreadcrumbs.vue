<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { localeCode, localizedPath, stripLocale } from '../i18n'
import { usePublicData } from '../public-data'
import { businessCopyKey } from '../features/support/services/business-content'

const route = useRoute()
const router = useRouter()
const snapshot = usePublicData()
const { t, te } = useI18n()
const markets: Record<string, string> = {
  '/games': 'marketTopup', '/services': 'marketSocial', '/game-accounts': 'marketGameAccounts',
  '/offers/gear': 'marketGear', '/offers/membership': 'marketMembership',
}
const routeLabels: Record<string, string> = {
  wallet: 'customer.wallet',
  notifications: 'ui.notifications',
  admin: 'ui.admin',
}
const hasNavigableRoute = (path: string) => {
  const leaf = router.resolve(localizedPath(path, localeCode(route.params.locale))).matched.at(-1)
  return Boolean(leaf && !leaf.path.includes(':pathMatch'))
}
const crumbs = computed(() => stripLocale(route.path).split('/').filter(Boolean).map((part, index, all) => {
  const path = '/' + all.slice(0, index + 1).join('/')
  if (markets[path]) return { path, label: t('common.' + markets[path]), linked: true }
  if (path === '/policies') return { path, label: t('businessPages.001'), linked: hasNavigableRoute(path) }
  const businessKey = businessCopyKey(path.slice(1))
  if (businessKey) {
    const title = snapshot.value?.page === path.slice(1) ? snapshot.value.translation?.title : undefined
    return { path, label: title || t(`${businessKey}.title`), linked: hasNavigableRoute(path) }
  }
  const key = routeLabels[part] || 'common.' + part.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase())
  const data = index === all.length - 1 ? snapshot.value : undefined
  const title = data?.guide?.title || data?.detail?.name || data?.detail?.title || data?.translation?.title || data?.heading
  return { path, label: title ? String(title) : te(key) ? t(key) : part.replace(/[-_]/g, ' '), linked: hasNavigableRoute(path) }
}).filter(crumb => crumb.path !== '/offers'))
</script>

<template>
  <nav v-if="crumbs.length" class="breadcrumbs" :aria-label="te('ui.breadcrumbs') ? t('ui.breadcrumbs') : 'Breadcrumb'">
    <LocaleLink to="/">{{ t('common.home') }}</LocaleLink>
    <template v-for="(crumb, index) in crumbs" :key="crumb.path">
      <span aria-hidden="true">/</span>
      <span v-if="index === crumbs.length - 1" aria-current="page">{{ crumb.label }}</span>
      <LocaleLink v-else-if="crumb.linked" :to="crumb.path">{{ crumb.label }}</LocaleLink>
      <span v-else>{{ crumb.label }}</span>
    </template>
  </nav>
</template>

<style scoped>
.breadcrumbs { min-inline-size: 0; max-inline-size: 100%; align-items: baseline; row-gap: .3rem; }
.breadcrumbs > :deep(a), .breadcrumbs > span { min-inline-size: 0; max-inline-size: 100%; overflow-wrap: anywhere; }
.breadcrumbs > span[aria-current="page"] { flex: 1 1 auto; }
@media (max-width: 22rem) {
  .breadcrumbs { column-gap: .32rem; font-size: .9rem; }
}
</style>
