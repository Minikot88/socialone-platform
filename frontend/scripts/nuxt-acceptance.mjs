import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser } from './playwright-launch.mjs'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const targets = JSON.parse(readFileSync(resolve(root, 'frontend/qa/canonical-targets.json'), 'utf8'))
const inventory = JSON.parse(readFileSync(resolve(root, 'zip/socialone-handoff-v49/docs/screen-inventory.json'), 'utf8')).screens
const sizes = [[320,720],[360,800],[390,844],[430,932],[640,900],[641,900],[768,1024],[820,1024],[844,390],[960,720],[961,720],[1024,768],[1180,820],[1181,820],[1440,900],[1920,1080],[2560,1440]]
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5176/v4'
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-transition-20261222'))
const visual = resolve(root, '.local-tools/nuxt-visual-20261222')
mkdirSync(output, { recursive: true }); mkdirSync(visual, { recursive: true })
const resultFile = resolve(output, 'layout.jsonl')
writeFileSync(resultFile, '')
const summary = { generatedAt: new Date().toISOString(), planned: 11220, executed: 0, missing: 0, passed: 0, failed: 0, consoleErrors: [], engines: {} }
const customerPaths = /^\/(?:orders|account|wishlist|followed-games|notifications|membership|referral|checkin|wallet|deposit|cart|history|payments|refunds|support|mfa)(?:\/|$)/
const roleFor = target => (target.id >= 72 && target.id <= 102) || target.id >= 109 ? 'admin' : (customerPaths.test((target.route || '').split(/[?#]/, 1)[0]) ? 'customer' : 'guest')
for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
  if (process.env.APP_ENGINE && process.env.APP_ENGINE !== engine) continue
  const browser = await launchBrowser(type, engine)
  const stats = { executed: 0, missing: 0, passed: 0, failed: 0 }
  try {
    for (const theme of ['light', 'dark']) for (const role of ['guest', 'customer', 'admin']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      await context.addInitScript(({ theme, role }) => {
        localStorage.setItem('socialone-display-preferences', 'allow')
        localStorage.setItem('socialone-theme:qa', theme)
        sessionStorage.setItem('socialone-local-frontend:role', role)
        sessionStorage.setItem('socialone-v49:qa-mode', '1')
      }, { theme, role })
      const page = await context.newPage()
      let id = 0
      page.on('pageerror', e => summary.consoleErrors.push({ engine, theme, id, error: e.message }))
      page.on('console', m => { if (m.type() === 'error') summary.consoleErrors.push({ engine, theme, id, error: m.text().slice(0, 300) }) })
      for (const target of targets.filter(t => roleFor(t) === role)) {
        id = target.id
        if (!target.route) {
          stats.missing += sizes.length; summary.missing += sizes.length
          for (const [width, height] of sizes) appendFileSync(resultFile, JSON.stringify({ engine, theme, id, width, height, result: 'NOT_IMPLEMENTED' }) + '\n')
          continue
        }
        const url = base + '/th' + (target.route === '/' ? '/' : target.route)
        let navigationError
        try {
          const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
          // Playwright returns null for same-document navigations, including
          // the reset-token hash that follows the recovery route. In that
          // case the existing document is the navigation result; the render
          // checks below still verify that the target screen is available.
          if (response && !response.ok()) throw new Error('HTTP ' + response.status())
          await page.waitForFunction(() => !!document.querySelector('main h1') && !!document.documentElement.dataset.theme && document.querySelector('main')?.dataset.localSessionReady === 'true', undefined, { timeout: 8000 })
          const actualRole = await page.locator('#main-content').getAttribute('data-local-session-role')
          if (actualRole !== role) throw new Error(`Local fixture role mismatch: expected ${role}, received ${actualRole}`)
          if (target.route.startsWith('/admin?section=')) {
            const section = new URL(target.route, 'http://local.invalid').searchParams.get('section')
            await page.waitForFunction(section => document.querySelector('.business-admin-picker select')?.value === section, section, { timeout: 8000 })
          }
          if (role === 'admin' && !['/admin/game-accounts', '/admin/sync-history', '/admin/product-feeds'].includes(target.route))
            await page.locator('.business-admin, .utility-admin, .affiliate-admin').first().waitFor({ timeout: 8000 })
          if (target.id === 15) await page.getByRole('dialog').waitFor({ timeout: 8000 })
        } catch (e) { navigationError = String(e).slice(0, 250) }
        for (const [width, height] of sizes) {
          let state
          try {
            if (navigationError) throw new Error(navigationError)
            await page.setViewportSize({ width, height })
            state = await page.evaluate(() => ({
              theme: document.documentElement.dataset.theme,
              heading: !!document.querySelector('main h1'),
              overflow: document.documentElement.scrollWidth > innerWidth + 1,
              broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.currentSrc || i.src).slice(0, 5),
              modalOverflow: [...document.querySelectorAll('[role=dialog]')].some(e => e.getBoundingClientRect().width > innerWidth + 1),
            }))
            if (engine === 'chromium' && [390, 1440].includes(width))
              await page.screenshot({ path: resolve(visual, engine + '-' + theme + '-' + id + '-' + width + '.png'), timeout: 10000 })
          } catch (e) { state = { error: String(e).slice(0, 250) } }
          const pass = !state.error && state.theme === theme && state.heading && !state.overflow && !state.broken.length && !state.modalOverflow
          stats.executed++; summary.executed++; stats[pass ? 'passed' : 'failed']++; summary[pass ? 'passed' : 'failed']++
          appendFileSync(resultFile, JSON.stringify({ engine, theme, id, title: inventory.find(s => s.id === id)?.en, route: target.route, coverage: 'candidate', width, height, result: pass ? 'LAYOUT_PASS' : 'LAYOUT_FAIL', ...state }) + '\n')
        }
      }
      await context.close()
      console.log(engine, theme, role, JSON.stringify(stats))
      writeFileSync(resolve(output, 'layout-summary.json'), JSON.stringify(summary, null, 2) + '\n')
    }
  } finally { await browser.close() }
  summary.engines[engine] = stats
}
writeFileSync(resolve(output, 'layout-summary.json'), JSON.stringify(summary, null, 2) + '\n')
console.log(JSON.stringify({ ...summary, consoleErrors: summary.consoleErrors.length }))
process.exitCode = summary.failed || summary.consoleErrors.length ? 1 : 0
