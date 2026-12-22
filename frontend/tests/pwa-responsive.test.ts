import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8')
const styles = source('../app/assets/css/pwa.css')

it('uses the same top inset for standalone media and the iOS fallback class', () => {
  expect(source('../nuxt.config.ts')).toMatch(/assets\/css\/styles\.css[\s\S]*assets\/css\/pwa\.css/)
  expect(source('../legacy/main.ts')).toMatch(/import '\.\.\/app\/assets\/css\/styles\.css'[\s\S]*import '\.\.\/app\/assets\/css\/pwa\.css'/)
  expect(source('../index.html')).toContain('viewport-fit=cover')
  expect(styles).toMatch(/:root\.pwa-standalone\s*\{\s*--pwa-top-inset: env\(safe-area-inset-top, 0px\)/)
  expect(styles).toMatch(/@media \(display-mode: standalone\)\s*\{\s*:root\s*\{\s*--pwa-top-inset: env\(safe-area-inset-top, 0px\)/)
})

it('keeps notices in flow and reserves space around the notch in either writing direction', () => {
  const notice = styles.match(/#app \.pwa-update-notice-visible\s*\{([^}]+)\}/)?.[1]
  expect(notice).toContain('env(safe-area-inset-left), env(safe-area-inset-right)')
  expect(notice).toContain('inline-size: min(calc(100% - 2 * var(--pwa-notice-gutter))')
  expect(notice).not.toMatch(/position:\s*(fixed|absolute|sticky)/)

  const app = source('../app/components/layout/StorefrontShell.vue')
  expect(app).toMatch(/<PwaNetworkStatus\s*\/>\s*<PwaInstallPrompt v-show="!authSurface"\s*\/>\s*<PwaUpdateNotice\s*\/>[\s\S]*?<main\b/)
  expect(app.match(/class="market-quick-links"/g)).toHaveLength(1)
})

it('returns the mobile bar to normal flow and releases its scroll clearance when the header search is focused', () => {
  const search = styles.match(/@media \(max-width: 50rem\) and \(min-height: 30rem\)\s*\{[\s\S]*?:root:has\(#header-search-input:focus\)\s*\{([^}]+)\}/)?.[1]
  expect(search).toContain('--mobile-bar-position: static')
  expect(search).toContain('--mobile-bar-clearance: 0px')
  expect(search).toContain('scroll-padding-block-end: 0px')
})
