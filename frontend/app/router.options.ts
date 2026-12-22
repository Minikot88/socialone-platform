import type { RouterConfig } from '@nuxt/schema'
import { locales } from './i18n'
import { compatibilityRoutes } from './routing/compatibility'
import type { RouteRecordRaw } from 'vue-router'

export default {
  routes: generated => {
    const locale = '/:locale(' + locales.map(item => item.code).join('|') + ')?'
    // Feature pages compose independently. Nuxt's directory nesting would otherwise
    // require each parent feature page to render a second page outlet.
    function flatten(routes: readonly RouteRecordRaw[], parent = ''): RouteRecordRaw[] {
      return routes.flatMap(route => {
        const { children, ...record } = route
        const path = route.path.startsWith('/') ? route.path : (parent + '/' + route.path).replace(/\/$/, '')
        return [{ ...record, path } as RouteRecordRaw, ...flatten(children ?? [], path)]
      })
    }
    const pages = flatten(generated).map(route => ({
      ...route,
      path: route.path.replace(/^\/:locale\?(?=\/|$)/, locale)
        .replace('/history/:kind/:id', '/history/:kind(social|game|shop)/:id(\\d+)'),
    }))
    return [...pages, ...compatibilityRoutes(locale)]
  },
} satisfies RouterConfig
