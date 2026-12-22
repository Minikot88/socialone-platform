import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const targets = JSON.parse(readFileSync(resolve(root, 'frontend/qa/canonical-targets.json'), 'utf8'))
const output = resolve(root, '.local-tools/nuxt-visual-20261222')
mkdirSync(output, { recursive: true })
const results = []
const browser = await chromium.launch()
try {
  for (const theme of ['light', 'dark']) for (const width of [1440, 390]) for (const role of ['customer', 'admin']) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } })
    await context.addInitScript(({ theme, role }) => {
      localStorage.setItem('socialone-display-preferences', 'allow')
      localStorage.setItem('socialone-theme:qa', theme)
      sessionStorage.setItem('socialone-local-frontend:role', role)
      sessionStorage.setItem('socialone-v49:qa-mode', '1')
    }, { theme, role })
    const page = await context.newPage()
    for (const target of targets) {
      const admin = (target.id >= 72 && target.id <= 102) || target.id >= 109
      if (!target.route || admin !== (role === 'admin')) continue
      try {
        await page.goto((process.env.APP_BASE_URL || 'http://127.0.0.1:5176/v4') + '/th' + (target.route === '/' ? '/' : target.route), { waitUntil: 'domcontentloaded' })
        await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__ && !!document.querySelector('main h1'), undefined, { timeout: 15000 })
        if (target.route.startsWith('/admin?section=')) {
          const section = new URL(target.route, 'http://local.invalid').searchParams.get('section')
          await page.waitForFunction(section => document.querySelector('.business-admin-picker select')?.value === section, section)
        }
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        await page.screenshot({ path: resolve(output, 'chromium-' + theme + '-' + target.id + '-' + width + '.png') })
        results.push({ id: target.id, theme, width, result: 'CAPTURED' })
      } catch (error) { results.push({ id: target.id, theme, width, result: 'FAILED', error: String(error) }) }
    }
    await context.close()
  }
} finally { await browser.close() }
writeFileSync(resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-structure-20261222'), 'candidate-captures.json'), JSON.stringify(results, null, 2))
console.log('Captured', results.filter(r => r.result === 'CAPTURED').length, 'of', results.length)
