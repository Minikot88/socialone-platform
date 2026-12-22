import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { defaultWebsiteSettings, normalizeWebsiteSettings, websiteSettings } from '../app/services/website'
import { makeI18n } from '../app/i18n'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, observeUnauthorized: vi.fn() }))

const page = defineComponent({ template: '<h1>Fixture page</h1>' })
let wrapper: ReturnType<typeof mount> | undefined

beforeEach(() => {
  localStorage.clear()
  document.head.innerHTML = '<title>Original</title><meta name="description" content="Original description">'
  websiteSettings.value = normalizeWebsiteSettings(defaultWebsiteSettings)
  const configured = normalizeWebsiteSettings({
    ...defaultWebsiteSettings,
    appearance: { ...defaultWebsiteSettings.appearance, default_locale: 'ja' },
    seo: { title: 'Configured storefront', description: 'Configured description', canonical_url: 'https://shop.example', robots: 'index' },
  })
  apiMock.mockReset().mockImplementation(async (endpoint: string) => {
    if (endpoint === 'me') return { user: null }
    if (endpoint === 'market/notifications/unread') return { unread: 0 }
    if (endpoint === 'website') return { value: configured }
    return {}
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.restoreAllMocks()
  localStorage.clear()
})

it('applies website SEO fields while keeping local pages noindex and using the locale selected for this mount', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale(th|en|ja)?/:pathMatch(.*)*', component: page }] })
  await router.push('/')
  wrapper = mount(App, {
    attachTo: document.body,
    props: { initialLocale: 'ja', initialLocaleImplicit: true },
    global: {
      plugins: [createPinia(), router, await makeI18n('th')],
      components: { LocaleLink },
      stubs: { SharedHeader: true, CustomerNavigation: true, SearchBreadcrumbs: true, Toaster: true },
    },
  })
  await flushPromises()

  expect(document.title).toBe('Configured storefront')
  expect(document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content).toBe('Configured description')
  expect(document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toBe('noindex,nofollow,noarchive')
  expect(document.querySelector('link[rel="canonical"]')).toBeNull()
  expect(router.currentRoute.value.fullPath).toBe('/ja/')
})
