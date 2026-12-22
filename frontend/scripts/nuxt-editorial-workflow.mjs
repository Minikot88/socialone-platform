import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launchBrowser } from './playwright-launch.mjs'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5176/v4'
const results = []
for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await launchBrowser(type, engine)
  const page = await browser.newPage()
  try {
    const response = await page.goto(base + '/th/events/sample-friends-game-night')
    assert.equal(response?.status(), 200)
    await page.locator('.editorial-detail h1').getByText('กิจกรรมเกมประจำเดือน').waitFor()
    await page.locator('.editorial-detail a').first().click()
    await page.waitForURL('**/th/events')
    await page.goto(base + '/th/skins/demo-events')
    await page.getByRole('status').getByText('ไม่พบหน้า').waitFor()
    results.push({ engine, result: 'PASS' })
  } catch (error) { results.push({ engine, result: 'FAIL', error: String(error) }) }
  finally { await browser.close() }
}
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-structure-20261222'))
mkdirSync(output, { recursive: true })
writeFileSync(resolve(output, 'editorial-workflows.json'), JSON.stringify(results, null, 2) + '\n')
console.log(JSON.stringify(results))
process.exitCode = results.some(row => row.result === 'FAIL') ? 1 : 0
