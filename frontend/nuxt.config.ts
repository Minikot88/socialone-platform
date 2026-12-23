import localeManifest from './i18n/locales/manifest.json'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-07-01',
  pages: true,
  ssr: true,
  app: { baseURL: '/v4/', head: { title: 'SocialOne', htmlAttrs: { lang: 'th' }, meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }], link: [{ rel: 'icon', href: '/v4/socialone-favicon.ico' }, { rel: 'manifest', href: '/v4/manifest.webmanifest' }] } },
  alias: { '@': fileURLToPath(new URL('./app', import.meta.url)) },
  components: false,
  image: { providers: { passthrough: { provider: fileURLToPath(new URL('./image/providers/passthrough.ts', import.meta.url)) } } },
  modules: ['@pinia/nuxt', '@nuxt/image', '@nuxtjs/i18n'],
  i18n: { strategy: 'no_prefix', defaultLocale: 'th', locales: localeManifest.map(item => ({ code: item.code, language: item.htmlLang })), detectBrowserLanguage: false, vueI18n: './i18n.config.ts' },
  css: ['~/assets/css/styles.css', '~/assets/css/pwa.css', '~/assets/css/social-catalog.css', 'vue-sonner/style.css'],
  vite: { plugins: [tailwindcss()], ssr: { noExternal: ['vue-i18n', 'reka-ui', 'vue-sonner', '@radix-icons/vue'] } },
  // Windows without symlink privileges can run locally with installed dependencies.
  // Linux production builds retain Nitro's default dependency tracing.
  nitro: { externals: { trace: process.platform !== 'win32', inline: ['@vue/shared', 'hookable'] } },
  routeRules: { '/th/account/**': { headers: { 'cache-control': 'no-store' } }, '/th/admin/**': { headers: { 'cache-control': 'no-store' } } },
  runtimeConfig: { socialoneApiOrigin: '', socialonePublicOrigin: '' },
  devServer: { host: '127.0.0.1', port: 5175 },
})
