import { computed, type Component } from 'vue'
import { NuxtImg } from '#components'
import { HeroImageKey } from '../services/hero-image'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import LocaleLink from '../components/navigation/LocaleLink.vue'
import { installApplicationGuards } from '../routing/guards'
import { PublicKey, type PublicData } from '../public-data'
import { localeCode, locales, messagesFor, stripLocale } from '../i18n'
import { registerSocialOnePwa } from '../services/pwa-registration'
import { publicSnapshotPath } from '../services/public-snapshot-path'
import { businessCopyKey, businessMeta } from '../features/support/services/business-content'

export default defineNuxtPlugin({
  name: 'socialone',
  enforce: 'post',
  async setup(nuxtApp) {
    // This state contains public catalog data only and is scoped to the Nuxt request.
    const publicData = useState<PublicData | undefined>('socialone-public', () => undefined)
    const requestUrl = useRequestURL()
    if (import.meta.env.VITE_LOCAL_FRONTEND === '1' && !['localhost', '127.0.0.1', '[::1]'].includes(requestUrl.hostname)) {
      throw createError({ statusCode: 503, statusMessage: 'Local fixtures require a loopback host' })
    }
    const pathname = requestUrl.pathname.replace(/^\/v4(?=\/|$)/, '') || '/'
    const code = localeCode(pathname.split('/')[1])
    const path = stripLocale(pathname).replace(/^\/|\/$/g, '')
    const config = useRuntimeConfig()
    const publicOrigin = useState('socialone-public-origin', () => {
      if (!import.meta.server || !config.socialonePublicOrigin) return ''
      try {
        const origin = new URL(String(config.socialonePublicOrigin))
        return origin.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) ? origin.origin : ''
      } catch { return '' }
    })
    const route = nuxtApp.$router.currentRoute
    const routeLocale = computed(() => locales.find(item => item.code === localeCode(route.value.params.locale))!)
    const routePath = computed(() => stripLocale(route.value.path).replace(/^\/|\/$/g, ''))
    const businessTitle = computed(() => {
      const key = businessCopyKey(routePath.value)
      return key ? nuxtApp.$i18n.t(`${key}.title`) : routePath.value === 'policies' ? nuxtApp.$i18n.t('businessPages.001') : undefined
    })
    const activeTranslation = computed(() => publicData.value?.page === routePath.value || !businessMeta(routePath.value)
      ? publicData.value?.translation : undefined)
    const privatePage = computed(() => route.value.meta.account === true || route.value.meta.preview === true || route.value.matched.some(record => record.path.includes(':pathMatch')) ||
      /\/(login|register|recovery)(?:\/|$)/.test(route.value.path) || Object.keys(route.value.query).length > 0)
    const canonical = computed(() => {
      if (import.meta.env.VITE_LOCAL_FRONTEND === '1' || !publicOrigin.value || privatePage.value) return undefined
      const translation = activeTranslation.value
      if (businessMeta(routePath.value) && (translation?.locale !== routeLocale.value.code || !translation.body?.trim())) return undefined
      return new URL('/v4' + route.value.path, publicOrigin.value).href
    })
    const editorial = computed(() => {
      const match = /^(events|skins|promotions)\/([^/]+)$/.exec(stripLocale(route.value.path).replace(/^\//, ''))
      if (!match) return undefined
      const category = ({ events: 'event', skins: 'skin', promotions: 'promotion' } as const)[match[1] as 'events' | 'skins' | 'promotions']
      return publicData.value?.articles.find(item => item.category === category && (item.slug === match[2] || item.localized_slug === match[2]))
    })
    useHead({
      htmlAttrs: { lang: () => routeLocale.value.htmlLang, dir: () => routeLocale.value.dir === 'rtl' ? 'rtl' : 'ltr' },
      link: () => canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
    })
    useSeoMeta({
      title: () => editorial.value?.title || activeTranslation.value?.seo_title || businessTitle.value || 'SocialOne',
      description: () => editorial.value?.summary || activeTranslation.value?.seo_description || 'SocialOne Digital Marketplace',
      robots: () => canonical.value ? 'index,follow' : 'noindex,nofollow,noarchive',
      ogTitle: () => activeTranslation.value?.seo_title || businessTitle.value || 'SocialOne',
      ogDescription: () => activeTranslation.value?.seo_description || 'SocialOne Digital Marketplace',
    })
    const kind = path.split('/')[0] || ''
    const publicRoute = businessMeta(path) || ['', 'games', 'services', 'shop', 'offers', 'game-accounts', 'promotions', 'news', 'skins', 'events', 'help', 'faq', 'knowledge', 'guides', 'game-guides', 'payment-guides'].includes(kind)
    if (import.meta.server && publicRoute) {
      const query = new URLSearchParams({ locale: code, path: publicSnapshotPath(path) })
      try {
        if (import.meta.env.VITE_LOCAL_FRONTEND === '1') {
          const { localCatalogResponse } = await import('../adapters/mock/local-catalog')
          publicData.value = localCatalogResponse('market/render-snapshot?' + query) as PublicData | undefined
        } else {
          const origin = useRuntimeConfig().socialoneApiOrigin
          if (origin) {
            const base = new URL(origin)
            if (base.protocol !== 'https:' && !(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname))) throw new Error('Invalid API origin')
            publicData.value = await $fetch<PublicData>('/api/v1/market/render-snapshot?' + query, { baseURL: base.origin, timeout: 5000, redirect: 'error' })
          }
        }
      } catch { publicData.value = undefined }
    }
    nuxtApp.vueApp.component('LocaleLink', LocaleLink)
    nuxtApp.vueApp.provide(PublicKey, publicData)
    nuxtApp.vueApp.provide(HeroImageKey, NuxtImg as unknown as Component)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })
    nuxtApp.vueApp.use(VueQueryPlugin, { queryClient })
    const composer = nuxtApp.$i18n
    composer.setLocaleMessage('th', await messagesFor('th'))
    if (code !== 'th') composer.setLocaleMessage(code, await messagesFor(code))
    composer.locale.value = code as typeof composer.locale.value
    const translations = {
      hasLocale: (locale: string) => composer.availableLocales.includes(localeCode(locale)),
      setMessages: (locale: string, messages: Awaited<ReturnType<typeof messagesFor>>) => composer.setLocaleMessage(localeCode(locale), messages as never),
      setLocale: (locale: string) => { composer.locale.value = localeCode(locale) },
    }
    installApplicationGuards(nuxtApp.$router, translations, publicData, publicData.value, import.meta.server, undefined, 'th',
      query => queryClient.fetchQuery({ queryKey: ['public-snapshot', query.toString()], staleTime: 0,
        queryFn: async () => (await import('../adapters/http/api')).api<PublicData>('market/render-snapshot?' + query) }))
    if (import.meta.client) nuxtApp.hook('app:mounted', () => { void registerSocialOnePwa('/v4/') })
  },
})
