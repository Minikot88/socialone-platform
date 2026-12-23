import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devServer: { host: '127.0.0.1', port: 3000 },
  modules: ['@pinia/nuxt', '@nuxt/image', '@nuxtjs/i18n'],
  i18n: { defaultLocale: 'en', locales: [{ code: 'en', file: 'en.json' }], langDir: 'locales' },
  css: ['~/app/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
})
