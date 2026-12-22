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
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, 'frontend/node_modules/playwright'))
const { PNG } = pngjs
const targets = JSON.parse(readFileSync(resolve(root, 'frontend/qa/canonical-targets.json'), 'utf8'))
const screens = JSON.parse(readFileSync(resolve(root, 'zip/socialone-handoff-v49/docs/screen-inventory.json'), 'utf8')).screens
assert.equal(targets.length, 110)
assert.equal(screens.length, 110)

const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5179/v4'
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, '.local-tools/v49-main-visual-compare'))
mkdirSync(output, { recursive: true })
const referenceUrl = pathToFileURL(resolve(root, 'zip/socialone-handoff-v49/mockup-v49/dist/index.html'))
referenceUrl.searchParams.set('qa', '1')
const browser = await launchBrowser(chromium, 'chromium')
const viewport = { width: 1440, height: 900 }
const reference = await browser.newPage({ viewport })
const local = await browser.newPage({ viewport })
await local.addInitScript(() => {
  localStorage.setItem('socialone-display-preferences', 'allow')
  localStorage.setItem('socialone-theme:qa', 'light')
  sessionStorage.setItem('socialone-v49:qa-mode', '1')
  sessionStorage.setItem('socialone-local-frontend:role', 'customer')
})
await reference.goto(referenceUrl.href + '#1', { waitUntil: 'domcontentloaded' })
await reference.waitForSelector('#main')
await local.goto(base + '/th/', { waitUntil: 'domcontentloaded' })
await local.waitForSelector('main h1')

const rows = []
for (const screen of screens) {
  const target = targets.find(row => row.id === screen.id)
  const admin = (screen.id >= 72 && screen.id <= 102) || screen.id >= 109
  const route = target?.route
  let error = null
  let localStats = null
  let referenceStats = null
  let ratio = null
  try {
    await reference.evaluate(id => { location.hash = String(id) }, screen.id)
    await reference.waitForFunction(id => document.body.dataset.screen === String(id), screen.id, { timeout: 10000 })
    referenceStats = await reference.evaluate(() => ({
      heading: document.querySelector('#main h1')?.textContent?.trim() || '',
      controls: document.querySelectorAll('#main a[href],#main button:not([disabled]),#main input:not([disabled]),#main select:not([disabled]),#main textarea:not([disabled])').length,
    }))
    if (!route) throw new Error('No route mapping in canonical-targets.json')
    await local.addInitScript(role => {
      sessionStorage.setItem('socialone-v49:qa-mode', '1')
      sessionStorage.setItem('socialone-local-frontend:role', role)
    }, admin ? 'admin' : 'customer')
    const url = base + '/th' + (route === '/' ? '/' : route)
    const response = await local.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 })
    if (!response?.ok()) throw new Error(`Local route returned ${response?.status()}`)
    await local.waitForSelector('main h1', { timeout: 10000 })
    if (screen.id === 15) await local.getByRole('dialog').waitFor({ timeout: 10000 })
    localStats = await local.evaluate(() => ({
      heading: document.querySelector('main h1')?.textContent?.trim() || '',
      controls: document.querySelectorAll('main a[href],main button:not([disabled]),main input:not([disabled]),main select:not([disabled]),main textarea:not([disabled])').length,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      brokenImages: [...document.images].filter(image => image.complete && !image.naturalWidth).length,
    }))
    const referenceImage = PNG.sync.read(await reference.screenshot({ animations: 'disabled' }))
    const localImage = PNG.sync.read(await local.screenshot({ animations: 'disabled' }))
    assert.equal(referenceImage.width, localImage.width)
    assert.equal(referenceImage.height, localImage.height)
    const diff = new PNG({ width: viewport.width, height: viewport.height })
    const differing = pixelmatch(referenceImage.data, localImage.data, diff.data, viewport.width, viewport.height, { threshold: 0.1, includeAA: false })
    ratio = Number((differing / (viewport.width * viewport.height)).toFixed(6))
    writeFileSync(resolve(output, `diff-${screen.id}.png`), PNG.sync.write(diff))
  } catch (cause) {
    error = String(cause).slice(0, 300)
  }
  rows.push({ id: screen.id, title: screen.en, route, role: admin ? 'admin' : 'customer', reference: referenceStats, local: localStats, pixelMismatchRatio: ratio, result: error ? 'CAPTURE_ERROR' : 'DIFFERENCE_REVIEW_REQUIRED', error })
  if (screen.id % 10 === 0) console.log(`${screen.id}/110`)
}

await browser.close()
writeFileSync(resolve(output, 'screen-differences.json'), JSON.stringify({ viewport, theme: 'light', source: 'local V49 handoff HTML against the Nuxt main application', screenCount: rows.length, rows }, null, 2) + '\n')
writeFileSync(resolve(output, 'screen-differences.csv'), ['id,title,route,role,referenceControls,localControls,pixelMismatchRatio,result,error', ...rows.map(row => [row.id, JSON.stringify(row.title), JSON.stringify(row.route), row.role, row.reference?.controls ?? '', row.local?.controls ?? '', row.pixelMismatchRatio ?? '', row.result, JSON.stringify(row.error ?? '')].join(','))].join('\n') + '\n')
console.log(JSON.stringify({ screens: rows.length, captureErrors: rows.filter(row => row.error).length, output }))
process.exitCode = rows.some(row => row.error) ? 1 : 0
