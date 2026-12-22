import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'

// Keep the preload inventory in the same immutable HTML as the current entry.
// The native server reads these names only on a direct visit to the game selector.
function gamePreloads(): Plugin {
  return {
    name: 'socialone-game-preloads',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const visited = new Set<string>()
        const files = new Set<string>()
        function collect(file: string) {
          if (visited.has(file)) return
          visited.add(file)
          const part = bundle?.[file]
          if (part?.type !== 'chunk' || html.includes('/v4/' + file)) return
          files.add(file)
          const metadata = (part as { viteMetadata?: { importedCss: Set<string> } }).viteMetadata
          for (const css of metadata?.importedCss ?? []) {
            if (!html.includes('/v4/' + css)) files.add(css)
          }
          for (const name of part.imports) collect(name)
        }
        for (const entry of Object.values(bundle)) {
          if (entry.type === 'chunk' && /\/pages\/(Games|PublicCatalog)\.vue$/.test(entry.facadeModuleId ?? '')) {
            collect(entry.fileName)
          }
        }
        const names = [...files].filter(file => /^assets\/[\w-]+\.(js|css)$/.test(file))
        if (names.length) return [{ tag: 'meta', attrs: { name: 'socialone-game-preloads', content: names.join(' ') } }]
      },
    },
  }
}

function pwaRelease(): Plugin {
  return {
    name: 'socialone-pwa-release',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const hash = createHash('sha256')
        for (const file of Object.keys(bundle).sort()) {
          const entry = bundle[file]
          if (!entry) continue
          hash.update(file).update('\0')
          hash.update(entry.type === 'chunk' ? entry.code : entry.source).update('\0')
        }
        const [worker, manifest, offlinePage] = await Promise.all([
          readFile(new URL('./public/sw.js', import.meta.url), 'utf8'),
          readFile(new URL('./public/manifest.webmanifest', import.meta.url)),
          readFile(new URL('./public/offline.html', import.meta.url)),
        ])
        const document = offlinePage.toString('utf8').replace(/\r\n?/g, '\n')
        const csp = ["default-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"]
        for (const tag of ['script', 'style']) {
          const hashes = Array.from(document.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g')), match =>
            `'sha256-${createHash('sha256').update(match[1] ?? '').digest('base64')}'`,
          )
          if (hashes.length) csp.push(`${tag}-src ${hashes.join(' ')}`)
        }
        const script = worker.replace(/\/\* build-offline-policy \*\/ "[^"]*"/, () => JSON.stringify(csp.join('; ')))
        // A new bundle queues an update; unchanged builds keep the same worker bytes.
        const release = hash.update(manifest).update('\0').update(offlinePage).digest('hex')
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: `${script}\n// SocialOne release ${release}\n` })
      },
    },
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  base: '/v4/',
  build: {
    target: 'es2022',
    copyPublicDir: !isSsrBuild,
    ssrManifest: !isSsrBuild,
    rolldownOptions: isSsrBuild ? {} : {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            // Bundle the small shared modules on the storefront's critical path together.
            { test: /\/app\/(?:components\/(?:navigation\/LocaleLink|MediaCover|EmptyPanel|EditorialSample)\.vue|adapters\/http\/api\.ts|features\/(?:catalog\/services\/storefront-search|activities\/services\/content-status)\.ts|services\/(?:sample-label|market)\.ts|i18n\.ts|public-data\.ts|stores\/session\.ts|business-pages\.json)$/, name: 'storefront-shared' },
            // Keep each locale lazy, without a request per translation namespace.
            { test: /\/i18n\/locales\/[^/]+\/[^/]+\.json$/, name: id => 'locale-' + id.split('/').at(-2) },
            { test: /\/lucide-vue-next\//, name: 'icons' },
            { test: /\/node_modules\/(?:@vue\/|vue-router\/|pinia\/|vue\/)/, name: 'vue-runtime' },
          ],
        },
      },
    },
  },
  ssr: { noExternal: ['vue-i18n', 'reka-ui', 'vue-sonner', '@radix-icons/vue'] },
  resolve: { alias: { '@': fileURLToPath(new URL('./app', import.meta.url)) } },
  plugins: [vue(), tailwindcss(), !isSsrBuild && gamePreloads(), !isSsrBuild && pwaRelease()],
}))
