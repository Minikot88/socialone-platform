import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const output = resolve(process.env.APP_REFERENCE_IMAGES || resolve(root, '.local-tools/v49-reference-20261222'))
mkdirSync(output, { recursive: true })
const browser = await chromium.launch()
const results = []
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } })
    // Isolate the reference session so visiting an admin screen does not leave
    // storefront captures in the persistent admin preview mode.
    await page.goto('https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/?qa=1', { waitUntil: 'domcontentloaded' })
    for (const theme of ['light', 'dark']) {
      const actual = await page.locator('html').getAttribute('data-theme')
      if (actual !== theme) await page.locator('[data-action="theme"]').evaluate(el => el.click())
      for (let id = 1; id <= 110; id++) {
        try {
          await page.evaluate(id => { location.hash = String(id) }, id)
          await page.waitForTimeout(120)
          if (await page.locator('html').getAttribute('data-theme') !== theme) throw new Error('Theme did not apply')
          await page.screenshot({ path: resolve(output, theme + '-' + width + '-' + id + '.png'), timeout: 10000 })
          results.push({ id, theme, width, title: await page.title(), result: 'CAPTURED' })
        } catch (error) { results.push({ id, theme, width, result: 'FAILED', error: String(error) }) }
      }
    }
    await page.close()
  }
} finally { await browser.close() }
writeFileSync(resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-transition-20261222'), 'reference-captures.json'), JSON.stringify(results, null, 2))
console.log('Captured', results.filter(r => r.result === 'CAPTURED').length, 'of', results.length)
