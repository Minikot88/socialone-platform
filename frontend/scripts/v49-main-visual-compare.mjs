import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import pixelmatch from 'pixelmatch'
import pngjs from 'pngjs'
import { launchBrowser } from './playwright-launch.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, 'frontend/node_modules/playwright'))
const { PNG } = pngjs
const targets = JSON.parse(readFileSync(resolve(root, 'frontend/qa/canonical-targets.json'), 'utf8'))
const screens = JSON.parse(readFileSync(resolve(root, 'zip/socialone-handoff-v49/docs/screen-inventory.json'), 'utf8')).screens
const viewports = [[320,720],[360,800],[390,844],[430,932],[640,900],[641,900],[768,1024],[820,1024],[844,390],[960,720],[961,720],[1024,768],[1180,820],[1181,820],[1440,900],[1920,1080],[2560,1440]]
const themes = ['light', 'dark']
const engines = { chromium, firefox, webkit }
const customerPaths = /^\/(?:orders|account|wishlist|followed-games|notifications|membership|referral|checkin|wallet|deposit|cart|history|payments|refunds|support|mfa)(?:\/|$)/
assert.equal(targets.length, 110)
assert.equal(screens.length, 110)

const option = name => {
  const index = process.argv.indexOf(name)
  return index < 0 ? undefined : process.argv[index + 1]
}
const selectedScreens = option('--screens')?.split(',').map(Number) ?? screens.map(screen => screen.id)
const selectedViewports = option('--viewports')?.split(',').map(Number) ?? viewports.map(([width]) => width)
const selectedThemes = option('--themes')?.split(',') ?? themes
const selectedEngines = option('--engines')?.split(',') ?? Object.keys(engines)
const phase = option('--phase') || 'before'
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:3000/v4'
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, '.local-tools/v49-full-visual-20261223'), phase)
mkdirSync(output, { recursive: true })
const refUrl = pathToFileURL(resolve(root, 'zip/socialone-handoff-v49/mockup-v49/dist/index.html'))
refUrl.searchParams.set('qa', '1')
const freeze = `*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}html{scroll-behavior:auto!important}video{visibility:hidden!important}`
const records = []
const browserVersions = {}

async function settle(page) {
  await page.evaluate(async css => {
    if (document.fonts?.ready) await document.fonts.ready
    await Promise.race([Promise.all([...document.images].map(image => image.decode?.().catch(() => undefined) ?? Promise.resolve())), new Promise(resolve => setTimeout(resolve, 2500))])
    let style = document.getElementById('v49-visual-freeze')
    if (!style) { style = document.createElement('style'); style.id = 'v49-visual-freeze'; document.head.append(style) }
    style.textContent = css
    window.scrollTo(0, 0)
  }, freeze)
}

for (const engineName of selectedEngines) {
  const type = engines[engineName]
  if (!type) throw new Error(`Unsupported browser engine: ${engineName}`)
  const browser = await launchBrowser(type, engineName)
  browserVersions[engineName] = browser.version()
  try {
    for (const theme of selectedThemes) for (const role of ['guest', 'customer', 'admin']) {
      const ids = selectedScreens.filter(id => {
        const target = targets.find(item => item.id === id)
        const expectedRole = (id >= 72 && id <= 102) || id >= 109 ? 'admin' : (customerPaths.test((target?.route || '').split(/[?#]/, 1)[0]) ? 'customer' : 'guest')
        return expectedRole === role
      })
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: theme })
      await context.addInitScript(({ theme, role }) => {
        localStorage.setItem('socialone-preview-dark', theme)
        localStorage.setItem('socialone-display-preferences', 'allow')
        localStorage.setItem('socialone-theme:qa', theme)
        sessionStorage.setItem('socialone-v49:qa-mode', '1')
        sessionStorage.setItem('socialone-local-frontend:role', role)
      }, { theme, role })
      const reference = await context.newPage()
      const local = await context.newPage()
      const consoleErrors = []
      local.on('pageerror', error => consoleErrors.push(error.message))
      local.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 250)) })
      try {
        for (const id of ids) {
          const screen = screens.find(item => item.id === id)
          const target = targets.find(item => item.id === id)
          const record = { id, title: screen?.en ?? `Screen ${id}`, route: target?.route ?? null, role, theme, engine: engineName, viewportResults: [], sourcePhase: phase }
          if (!target?.route) {
            record.result = 'NO_ROUTE_MAPPING'
            records.push(record)
            continue
          }
          try {
            await reference.goto(`${refUrl.href}#${id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
            await reference.waitForFunction(screenId => document.body.dataset.screen === String(screenId), id, { timeout: 10000 })
            const route = target.route === '/' ? '/' : target.route
            const response = await local.goto(`${base}/th${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
            if (response && !response.ok()) throw new Error(`Application route returned HTTP ${response.status()}`)
            await local.waitForSelector('main h1', { timeout: 15000 })
            await local.waitForFunction(expectedRole => document.querySelector('main')?.dataset.localSessionReady === 'true' && document.querySelector('main')?.dataset.localSessionRole === expectedRole, role, { timeout: 10000 })
            await settle(reference)
            await settle(local)
            const structures = await Promise.all([reference.evaluate(() => ({ heading: document.querySelector('#main h1')?.textContent?.trim() || '', controls: document.querySelectorAll('#main a[href],#main button:not([disabled]),#main input:not([disabled]),#main select:not([disabled]),#main textarea:not([disabled])').length })), local.evaluate(() => ({ heading: document.querySelector('main h1')?.textContent?.trim() || '', controls: document.querySelectorAll('main a[href],main button:not([disabled]),main input:not([disabled]),main select:not([disabled]),main textarea:not([disabled])').length, overflow: document.documentElement.scrollWidth > innerWidth + 1, brokenImages: [...document.images].filter(image => image.complete && !image.naturalWidth).length }))])
            for (const width of selectedViewports) {
              const size = viewports.find(([candidate]) => candidate === width)
              if (!size) throw new Error(`Unknown canonical viewport width: ${width}`)
              const [w, h] = size
              await Promise.all([reference.setViewportSize({ width: w, height: h }), local.setViewportSize({ width: w, height: h })])
              const [referenceBytes, localBytes] = await Promise.all([reference.screenshot({ type: 'png', animations: 'disabled' }), local.screenshot({ type: 'png', animations: 'disabled' })])
              const referenceImage = PNG.sync.read(referenceBytes)
              const localImage = PNG.sync.read(localBytes)
              const diff = new PNG({ width: w, height: h })
              const different = pixelmatch(referenceImage.data, localImage.data, diff.data, w, h, { threshold: 0.1, includeAA: false, alpha: 0.55 })
              const key = `${engineName}/${theme}/${w}x${h}/${id}`
              const imagePath = `${engineName}/${theme}/${w}x${h}`
              mkdirSync(resolve(output, imagePath), { recursive: true })
              writeFileSync(resolve(output, `${imagePath}/${id}-reference.png`), referenceBytes)
              writeFileSync(resolve(output, `${imagePath}/${id}-application.png`), localBytes)
              writeFileSync(resolve(output, `${imagePath}/${id}-difference.png`), PNG.sync.write(diff))
              record.viewportResults.push({ key, width: w, height: h, mismatch: Number((different / (w * h)).toFixed(6)), reference: `${imagePath}/${id}-reference.png`, application: `${imagePath}/${id}-application.png`, difference: `${imagePath}/${id}-difference.png`, overflow: structures[1].overflow, brokenImages: structures[1].brokenImages })
            }
            record.reference = structures[0]
            record.application = structures[1]
            record.result = 'VISUAL_REVIEW_REQUIRED'
          } catch (error) {
            record.result = 'CAPTURE_ERROR'
            record.error = String(error).slice(0, 400)
          }
          records.push(record)
          if (records.length % 30 === 0) {
            writeFileSync(resolve(output, 'results.json'), JSON.stringify(records))
            console.log(`${records.length} screen/theme/browser role groups captured; ${record.result}: #${id}`)
          }
        }
      } finally {
        recordConsoleErrors(records, consoleErrors, engineName, role, theme)
        await context.close()
      }
    }
  } finally { await browser.close() }
}

function recordConsoleErrors(rows, errors, engine, role, theme) {
  for (const error of errors) rows.push({ result: 'CONSOLE_ERROR', engine, role, theme, error })
}

writeFileSync(resolve(output, 'results.json'), JSON.stringify(records, null, 2) + '\n')
const visualCases = records.filter(record => record.id).flatMap(record => record.viewportResults.map(item => ({ id: record.id, title: record.title, route: record.route, role: record.role, engine: record.engine, browserVersion: browserVersions[record.engine], theme: record.theme, width: item.width, height: item.height, mismatch: item.mismatch, overflow: item.overflow, brokenImages: item.brokenImages, result: record.result })))
const csvValue = value => `"${String(value ?? '').replaceAll('"', '""')}"`
writeFileSync(resolve(output, 'acceptance-register.csv'), ['screenId,screenName,route,role,browser,browserVersion,theme,width,height,pixelMismatchRatio,overflow,brokenImages,acceptance', ...visualCases.map(item => [item.id,item.title,item.route,item.role,item.engine,item.browserVersion,item.theme,item.width,item.height,item.mismatch,item.overflow,item.brokenImages,item.result].map(csvValue).join(','))].join('\n') + '\n')
writeFileSync(resolve(output, 'manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), phase, reference: 'approved local V49 handoff bundle', application: base, canonicalScreens: selectedScreens.length, viewports: selectedViewports, themes: selectedThemes, engines: selectedEngines, browserVersions, comparisonCases: visualCases.length, screenshotFiles: visualCases.length * 3, captureErrors: records.filter(record => record.result === 'CAPTURE_ERROR').length, consoleErrors: records.filter(record => record.result === 'CONSOLE_ERROR').length, visualAcceptance: 'OWNER_REVIEW_REQUIRED', results: 'VISUAL_REVIEW_REQUIRED until each case is inspected; image mismatch values do not define acceptance' }, null, 2) + '\n')
console.log(JSON.stringify({ output, groups: records.length, cases: records.filter(record => record.id).reduce((sum, record) => sum + record.viewportResults.length, 0), captureErrors: records.filter(record => record.result === 'CAPTURE_ERROR').length }))
