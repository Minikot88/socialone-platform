import { computed, type Component } from 'vue'
import { NuxtImg, NuxtPage } from '#components'
import { ApplicationOutletKey } from '../../src/services/application-outlet'
import { HeroImageKey } from '../../src/services/hero-image'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import LocaleLink from '../../src/components/LocaleLink.vue'
import { installApplicationGuards } from '../../src/app-factory'
import { PublicKey, type PublicData } from '../../src/public-data'
import { localeCode, locales, messagesFor, stripLocale } from '../../src/i18n'
import { registerSocialOnePwa } from '../../src/services/pwa-registration'

export default defineNuxtPlugin({
  name: 'socialone',
  enforce: 'post',
  async setup(nuxtApp) {
    // This state contains public catalog data only and is scoped to the Nuxt request.
    const publicData = useState<PublicData | undefined>('socialone-public', () => undefined)
    const pathname = useRequestURL().pathname.replace(/^\/v4(?=\/|$)/, '') || '/'
    const code = localeCode(pathname.split('/')[1])
    const path = stripLocale(pathname).replace(/^\//, '')
    const config = useRuntimeConfig()
    const route = nuxtApp.$router.currentRoute
    const routeLocale = computed(() => locales.find(item => item.code === localeCode(route.value.params.locale))!)
    const privatePage = computed(() => route.value.meta.account === true || route.value.meta.preview === true || route.value.matched.some(record => record.path.includes(':pathMatch')) ||
      /\/(login|register|recovery)(?:\/|$)/.test(route.value.path) || Object.keys(route.value.query).length > 0)
    const canonical = computed(() => {
      if (!config.socialonePublicOrigin || privatePage.value) return undefined
      try {
        const origin = new URL(String(config.socialonePublicOrigin))
        if (origin.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(origin.hostname)) return undefined
        return new URL('/v4' + route.value.path, origin.origin).href
      } catch { return undefined }
    })
    useHead({
      htmlAttrs: { lang: () => routeLocale.value.htmlLang, dir: () => routeLocale.value.dir === 'rtl' ? 'rtl' : 'ltr' },
      link: [{ rel: 'canonical', href: () => canonical.value }],
    })
    useSeoMeta({
      title: () => publicData.value?.translation?.seo_title || 'SocialOne',
      description: () => publicData.value?.translation?.seo_description || 'SocialOne Digital Marketplace',
      robots: () => canonical.value ? 'index,follow' : 'noindex,nofollow,noarchive',
      ogTitle: () => publicData.value?.translation?.seo_title || 'SocialOne',
      ogDescription: () => publicData.value?.translation?.seo_description || 'SocialOne Digital Marketplace',
    })
    const kind = path.split('/')[0] || ''
    const publicRoute = ['', 'games', 'services', 'shop', 'offers', 'game-accounts', 'promotions', 'news', 'skins', 'events', 'help', 'faq', 'knowledge', 'guides', 'game-guides', 'payment-guides'].includes(kind)
    if (import.meta.server && publicRoute) {
      const query = new URLSearchParams({ locale: code, path })
      try {
        if (import.meta.env.VITE_LOCAL_FRONTEND === '1') {
          const { localCatalogResponse } = await import('../../src/services/local-catalog')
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
    nuxtApp.vueApp.provide(ApplicationOutletKey, NuxtPage as unknown as Component)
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
        queryFn: async () => (await import('../../src/services/api')).api<PublicData>('market/render-snapshot?' + query) }))
    if (import.meta.client) nuxtApp.hook('app:mounted', () => { void registerSocialOnePwa('/v4/') })
  },
})
