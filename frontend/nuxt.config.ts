import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devServer: { host: '127.0.0.1', port: 3000 },
  modules: [
    '@pinia/nuxt',
    '@nuxt/image',
    '@nuxtjs/i18n',
    '@nuxtjs/color-mode',
    'shadcn-nuxt',
    ...(process.env.VITEST ? [] : ['@vite-pwa/nuxt']),
    '@nuxt/eslint',
  ],
  i18n: {
    defaultLocale: 'th',
    strategy: 'prefix_except_default',
    locales: [{ code: 'th', file: 'th.json', name: 'ไทย' }, { code: 'en', file: 'en.json', name: 'English' }],
    langDir: 'locales',
  },
  colorMode: { classSuffix: '', preference: 'system', fallback: 'light', storage: 'localStorage' },
  shadcn: { prefix: '', componentDir: './app/components/ui' },
  pwa: {
    registerType: 'prompt',
    devOptions: { enabled: false },
    includeAssets: ['offline.htm'],
    generateSW: {
      navigateFallback: null,
      clientsClaim: true,
      runtimeCaching: [{
        urlPattern: ({ request, sameOrigin }) => sameOrigin && request.mode === 'navigate',
        handler: 'NetworkOnly',
        options: { precacheFallback: { fallbackURL: '/offline.htm' } },
      }],
    },
    manifest: { name: 'SocialOne', short_name: 'SocialOne', lang: 'th', display: 'standalone', start_url: '/', theme_color: '#10243e', background_color: '#ffffff' },
  },
  runtimeConfig: { public: { apiBaseUrl: '' } },
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
});
