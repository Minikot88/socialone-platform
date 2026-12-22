import type { RouteLocation, RouteRecordRaw } from 'vue-router'
import { localizedPath } from '../i18n'
import businessPages from '../business-pages.json'

/** Published content keys and historical URLs do not need individual page files. */
export function compatibilityRoutes(localePrefix: string): RouteRecordRaw[] {
  const path = (suffix: string) => localePrefix + '/' + suffix
  const aliases = [['dashboard', ''], ['profile', '#personal'], ['settings', '#settings'],
    ['security', '#security'], ['sessions', '#devices'], ['change-password', '#password']] as const
  return [
    { path: path('preview/v49'), component: () => import('../features/reference-review/v49/V49Review.vue'), meta: { preview: true } },
    { path: path('preview/v49/:screenId(\\d+)'), component: () => import('../features/reference-review/v49/V49CanonicalScreen.vue'), meta: { preview: true } },
    { path: path('preview/:section?/:page?'), component: () => import('../features/reference-review/preview/PreviewExperience.vue'), meta: { preview: true } },
    ...aliases.map(([alias, hash]) => ({ path: path(alias), meta: { account: true, customer: true },
      redirect: (to: RouteLocation) => ({ path: localizedPath('/account', String(to.params.locale || 'th')), query: to.query, hash: to.hash || hash }) })),
    ...['policies', ...Object.keys(businessPages)].map(key => ({ path: path(key), component: () => import('../features/support/pages/BusinessPages.vue') })),
    { path: path(':pathMatch(.*)*'), component: () => import('../features/catalog-other/pages/NotFound.vue') },
  ]
}
