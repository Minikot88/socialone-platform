import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser } from './playwright-launch.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5174/v4'
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, '.local-tools/application-acceptance'))
mkdirSync(output, { recursive: true })
const sizes = [[320,720],[360,800],[390,844],[430,932],[640,900],[641,900],[768,1024],[820,1024],[844,390],[960,720],[961,720],[1024,768],[1180,820],[1181,820],[1280,800],[1440,900],[1920,1080]]
const userRoutes = ['/', '/?q=RoV', '/games', '/games/1', '/services', '/game-accounts', '/offers/gear', '/offers/membership',
  '/mobile-topup', '/prepaid-cards', '/utilities/cart', '/login', '/register', '/recovery', '/account', '/cart',
  '/deposit', '/history', '/wallet', '/notifications', '/support', '/news', '/skins', '/events', '/help', '/faq']
const adminRoutes = ['/admin', '/admin/mobile-topup', '/admin/prepaid-cards']
const results = [], errors = []
for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
  if (process.env.APP_ENGINE && process.env.APP_ENGINE !== engine) continue
  const browser = await launchBrowser(type, engine)
  try {
    for (const theme of ['light', 'dark']) {
      for (const [role, routes] of [['customer', userRoutes], ['admin', adminRoutes]]) {
        const context = await browser.newContext()
        await context.addInitScript(({ theme, role }) => {
          localStorage.setItem('socialone-display-preferences', 'allow')
          localStorage.setItem('socialone-theme:qa', theme)
          sessionStorage.setItem('socialone-local-frontend:role', role)
          sessionStorage.setItem('socialone-v49:qa-mode', '1')
        }, { theme, role })
        const page = await context.newPage()
        let current = ''
        page.on('pageerror', error => errors.push({ engine, theme, route: current, error: error.message }))
        page.on('console', message => { if (message.type() === 'error') errors.push({ engine, theme, route: current, error: message.text() }) })
        for (const route of routes) {
          current = route
          try {
            await page.goto(base + '/th' + route, { waitUntil: 'domcontentloaded', timeout: 30000 })
            await page.locator('main').waitFor({ timeout: 10000 })
          } catch (error) {
            for (const [width, height] of sizes) results.push({ engine, theme, role, route, width, height, pass: false, error: String(error) })
            continue
          }
          for (const [width, height] of sizes) {
            current = route
            try {
              await page.setViewportSize({ width, height })
              await page.waitForTimeout(40)
              const state = await page.evaluate(() => ({
                theme: document.documentElement.dataset.theme,
                heading: !!document.querySelector('main h1'),
                overflow: document.documentElement.scrollWidth > innerWidth + 1,
                brokenImages: Array.from(document.images).filter(image => image.complete && image.naturalWidth === 0).map(image => image.src),
                width: innerWidth,
              }))
              results.push({ engine, theme, role, route, width, height, ...state,
                pass: state.theme === theme && state.heading && !state.overflow && !state.brokenImages.length })
              if (engine === 'chromium' && [390,1440].includes(width) && ['/', '/games/1', '/mobile-topup', '/admin/mobile-topup'].includes(route)) {
                await page.screenshot({ path: resolve(output, engine + '-' + theme + '-' + width + '-' + (route.slice(1).replaceAll('/', '-') || 'home') + '.png') })
              }
            } catch (error) { results.push({ engine, theme, role, route, width, height, pass: false, error: String(error) }) }
          }
        }
        await context.close()
        console.log(engine, theme, role, results.length)
        writeFileSync(resolve(output, 'progress.json'), JSON.stringify({
          total: results.length, passed: results.filter(x => x.pass).length,
          failed: results.filter(x => !x.pass).length, consoleErrors: errors.length,
          last: { engine, theme, role },
        }, null, 2))
      }
    }
  } finally { await browser.close() }
}
const summary = { generatedAt: new Date().toISOString(), base, routes: userRoutes.length + adminRoutes.length,
  sizes: sizes.length, engine: process.env.APP_ENGINE || 'all', engines: process.env.APP_ENGINE ? 1 : 3,
  themes: 2, total: results.length, passed: results.filter(x => x.pass).length,
  failed: results.filter(x => !x.pass).length, consoleErrors: errors, failures: results.filter(x => !x.pass) }
writeFileSync(resolve(output, 'summary-' + (process.env.APP_ENGINE || 'all') + '.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify({ ...summary, failures: summary.failures.length, consoleErrors: errors.length }))
process.exitCode = summary.failed || errors.length ? 1 : 0
