import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5176/v4'
const browser = await chromium.launch()
const context = await browser.newContext()
try {
  const page = await context.newPage()
  await page.goto(base + '/th/')
  const registration = await page.evaluate(async () => {
    const worker = await navigator.serviceWorker.register('/v4/sw.js', { scope: '/v4/' })
    await navigator.serviceWorker.ready
    return { scope: worker.scope, active: !!worker.active }
  })
  assert.equal(registration.active, true)
  await context.setOffline(true)
  const response = await page.reload({ waitUntil: 'domcontentloaded' })
  assert.equal(response?.status(), 503)
  assert.match(await page.locator('body').innerText(), /ออฟไลน์|offline/i)
  const result = { engine: 'chromium', registration, offlineStatus: response.status(), result: 'PASS', note: 'Manual registration on loopback; application restricts automatic registration to approved local ports or HTTPS.' }
  writeFileSync(resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-transition-20261222'), 'pwa-smoke.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result))
} finally { await context.close(); await browser.close() }
