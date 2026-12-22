import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launchBrowser } from './playwright-launch.mjs'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const engines = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5176/v4'
const results = []
for (const [engine, type] of Object.entries({ chromium: engines.chromium, firefox: engines.firefox, webkit: engines.webkit })) {
  const browser = await launchBrowser(type, engine)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await context.addInitScript(() => {
    sessionStorage.setItem('socialone-v49:qa-mode', '1')
    sessionStorage.setItem('socialone-local-frontend:role', 'admin')
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('dialog', dialog => dialog.accept())
  try {
    await page.goto(base + '/th/admin')
    await page.locator('.business-admin-picker select').selectOption('services')
    await page.locator('.section-heading button').filter({ hasText: /สร้าง|Create/ }).first().click()
    const form = page.locator('.admin-record form')
    const fields = form.locator('input:not([type=checkbox]):not([type=radio])')
    await fields.nth(0).fill('QA Nuxt Service')
    await fields.nth(1).fill('Content')
    await fields.nth(2).fill('YouTube')
    await form.locator('textarea').fill('Local test description')
    await fields.nth(3).fill('1000')
    await fields.nth(4).fill('1000')
    await fields.nth(5).fill('10000')
    await fields.nth(6).fill('100')
    await fields.nth(7).fill('200')
    await fields.nth(8).fill('100')
    await form.locator('button.primary').first().click()
    await page.getByText('QA Nuxt Service', { exact: true }).first().waitFor()
    await page.reload()
    await page.getByText('QA Nuxt Service', { exact: true }).first().waitFor()
    assert.ok(await page.getByText('QA Nuxt Service', { exact: true }).count())
    results.push({ engine, test: 'admin service draft persists after reload', result: 'PASS' })
    await page.locator('.business-admin-picker select').selectOption('reviews')
    await page.locator('.business-admin-table tbody button').first().click()
    await page.locator('.business-admin-review button.primary').click()
    await page.locator('.business-admin-review').waitFor({ state: 'hidden' })
    await page.reload()
    await page.locator('.business-admin-filters select').first().selectOption('approved')
    await page.locator('.business-admin-filters button').click()
    await page.locator('.business-admin-table tbody tr').first().waitFor()
    results.push({ engine, test: 'admin review approval persists after reload', result: 'PASS' })
    await page.goto(base + '/th/admin/affiliate')
    await page.locator('.source-panel .source-controls button').first().click()
    await page.locator('.source-panel input[type=search]').waitFor()
    await page.locator('.source-panel .source-controls:has(input[type=search]) > button').click()
    await page.locator('.source-panel form input[name=name]').fill('QA affiliate network')
    await page.locator('.source-panel form button[type=submit]').click()
    await page.getByText('QA affiliate network', { exact: true }).first().waitFor()
    await page.reload()
    await page.locator('.source-panel .source-controls button').first().click()
    await page.getByText('QA affiliate network', { exact: true }).first().waitFor()
    results.push({ engine, test: 'affiliate network persists after reload', result: 'PASS' })
  } catch (error) { results.push({ engine, test: 'admin service draft persists after reload', result: 'FAIL', error: String(error) }) }
  finally { await context.close(); await browser.close() }
}
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/nuxt-transition-20261222'))
mkdirSync(output, { recursive: true })
writeFileSync(resolve(output, 'admin-workflows.json'), JSON.stringify(results, null, 2) + '\n')
console.log(JSON.stringify(results))
process.exitCode = results.some(r => r.result === 'FAIL') ? 1 : 0
