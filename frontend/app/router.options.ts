import type { RouterConfig } from '@nuxt/schema'
import { createApplicationRoutes } from '../src/app-factory'
import StorefrontApp from '../src/App.vue'

export default {
  routes: () => createApplicationRoutes(undefined, undefined, 'th', StorefrontApp),
} satisfies RouterConfig
