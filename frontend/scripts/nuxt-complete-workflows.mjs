import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const engines = require(process.env.PLAYWRIGHT_MODULE || resolve(root, '.local-tools/v49-playwright/node_modules/playwright'))
const axePath = require.resolve('axe-core', { paths: [resolve(root, 'frontend')] })
const base = process.env.APP_BASE_URL || 'http://127.0.0.1:5178/v4'
const origin = new URL(base)
assert.equal(origin.protocol, 'http:')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname), 'Workflow checks require the loopback fixture app')
const availableEngines = { chromium: engines.chromium, firefox: engines.firefox, webkit: engines.webkit }
const selectedEngine = process.env.APP_ENGINE
assert.ok(!selectedEngine || Object.hasOwn(availableEngines, selectedEngine), 'Unknown workflow browser engine')
const results = []
for (const [engine, type] of Object.entries(availableEngines)) {
  if (selectedEngine && selectedEngine !== engine) continue
  const browser = await type.launch()
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await context.addInitScript(() => {
    sessionStorage.setItem('socialone-v49:qa-mode', '1')
    sessionStorage.setItem('socialone-local-frontend:role', 'admin')
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('dialog', dialog => dialog.accept())
  async function test(name, run) {
    try { await run(); results.push({ engine, name, result: 'PASS' }) }
    catch (error) { results.push({ engine, name, result: 'FAIL', error: String(error) }) }
  }
  await test('classified review approval and persistence', async () => {
    await page.goto(base + '/en/admin/game-accounts')
    await page.getByRole('button', { name: /#1 · 1 · pending/ }).click()
    await page.getByRole('button', { name: 'Approve', exact: true }).click()
    await page.locator('.listing-row').filter({ hasText: 'Local sample listing' }).getByText(/published/).waitFor()
    await page.reload()
    await page.locator('.listing-row').filter({ hasText: 'Local sample listing' }).getByText(/published/).waitFor()
  })
  await test('classified draft, submit and archive', async () => {
    await page.goto(base + '/en/admin/game-accounts')
    await page.getByRole('button', { name: 'New draft' }).click()
    const form = page.locator('.listing-editor')
    await form.locator('select').first().selectOption('1')
    await form.getByLabel('Title', { exact: true }).fill('QA listing')
    await form.getByLabel('Description').fill('Local test description')
    await form.getByLabel('Price').fill('100')
    await form.getByLabel('Rank').fill('Gold')
    await form.getByLabel('Contact URL').fill('https://line.me/R/ti/p/@socialone-demo')
    await form.getByRole('button', { name: 'Save draft' }).click()
    const row = page.locator('.listing-row').filter({ hasText: 'QA listing' })
    await row.getByRole('button', { name: 'Submit review' }).click()
    await row.getByText(/pending_review/).waitFor()
    await row.getByRole('button', { name: 'Archive', exact: true }).click()
    await row.getByText(/archived/).waitFor()
    await page.reload()
    await page.locator('.listing-row').filter({ hasText: 'QA listing' }).getByText(/archived/).waitFor()
  })
  await test('sync history filters and refresh', async () => {
    await page.goto(base + '/en/admin/sync-history')
    await page.getByText('No synchronization history').waitFor()
    await page.locator('.sync-history select').first().selectOption('24term')
    await page.getByRole('button', { name: 'Refresh' }).click()
    await page.getByText('No synchronization history').waitFor()
  })
  await test('product feed management opens', async () => {
    await page.goto(base + '/en/admin/product-feeds')
    await page.locator('.source-panel').first().waitFor()
  })
  await context.close()
  const customer = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await customer.addInitScript(() => {
    sessionStorage.setItem('socialone-v49:qa-mode', '1')
    sessionStorage.setItem('socialone-local-frontend:role', 'customer')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { sessionStorage.setItem('qa-referral-clipboard', value) } },
    })
  })
  const cp = await customer.newPage()
  cp.setDefaultTimeout(12000)
  await test('daily check-in persists and prevents repeat', async () => {
    await cp.goto(base + '/en/checkin')
    const button = cp.locator('.customer-account-panel button.primary').first()
    await cp.getByText('0 activity points · 0 check-in days', { exact: true }).waitFor()
    await button.click()
    await cp.getByRole('button', { name: /Checked in/i }).first().waitFor()
    await cp.reload()
    await cp.getByText('10 activity points · 1 check-in days', { exact: true }).waitFor()
    assert.equal(await cp.getByRole('button', { name: /Checked in/i }).first().isDisabled(), true)
  })
  await test('membership benefits reflect check-in and link to referral', async () => {
    await cp.goto(base + '/en/membership')
    const panel = cp.locator('.customer-account-panel').first()
    await panel.getByRole('heading', { name: /Standard.*0% membership discount/ }).waitFor()
    await panel.getByText('10 activity points · 1 check-in days', { exact: true }).waitFor()
    await panel.getByRole('link', { name: /Referral/ }).click()
    await cp.waitForURL(url => url.pathname.endsWith('/referral'))
  })
  await test('referral copies account code and displays successful referral count', async () => {
    await cp.goto(base + '/en/referral')
    await cp.locator('input[value="LOCAL-MEMBER"]').waitFor()
    await cp.getByText('0 successful referrals', { exact: true }).waitFor()
    await cp.getByRole('button', { name: 'Copy code' }).click()
    await cp.getByText('Code copied', { exact: true }).waitFor()
    assert.equal(await cp.evaluate(() => sessionStorage.getItem('qa-referral-clipboard')), 'LOCAL-MEMBER')
  })
  await test('empty wishlist links back to the catalog', async () => {
    await cp.goto(base + '/en/wishlist')
    const wishlist = cp.locator('.customer-saved-panel')
    await wishlist.getByText('No records found', { exact: true }).waitFor()
    await wishlist.getByRole('link').click()
    await cp.waitForURL(url => url.pathname.endsWith('/shop'))
  })
  await test('policy index and localized documents open with staging SEO', async () => {
    const index = await cp.goto(base + '/en/policies')
    assert.equal(index.status(), 200)
    for (const [slug, title] of [['terms', 'Terms of service'], ['privacy', 'Privacy notice'], ['refunds', 'Refund policy']]) {
      await cp.locator(`main nav a[href$="/policies/${slug}"]`).click()
      await cp.locator('main h1').filter({ hasText: title }).waitFor()
      await cp.waitForFunction(value => document.title.toLowerCase().includes(value.toLowerCase()), title)
      assert.match(await cp.locator('meta[name=robots]').getAttribute('content'), /noindex/)
      assert.equal(await cp.locator('link[rel=canonical]').count(), 0)
      const serverResponse = await cp.reload()
      assert.equal(serverResponse.status(), 200)
      assert.match(await serverResponse.text(), /<h1\b[^>]*>/i)
      await cp.locator('main h1').filter({ hasText: title }).waitFor()
      await cp.goto(base + '/en/policies')
    }
  })
  await test('legal links stay in reach and pass focused accessibility checks', async () => {
    await cp.goto(base + '/en/policies/terms')
    await cp.locator('main h1').waitFor()
    await cp.addScriptTag({ path: axePath })
    for (const width of [320, 390, 1440]) {
      await cp.setViewportSize({ width, height: 844 })
      const layout = await cp.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        clippedLinks: [...document.querySelectorAll('main a')].filter(link => {
          const bounds = link.getBoundingClientRect()
          return bounds.width > 0 && (bounds.left < -1 || bounds.right > innerWidth + 1)
        }).length,
      }))
      assert.deepEqual(layout, { overflow: false, clippedLinks: 0 })
    }
    const violations = await cp.evaluate(async () => (await window.axe.run('main')).violations
      .filter(rule => ['critical', 'serious'].includes(rule.impact)).map(rule => rule.id))
    assert.deepEqual(violations, [])
  })
  await test('unknown policy and storefront URLs return an accessible 404', async () => {
    for (const route of ['/en/policies/unknown', '/en/unknown-screen']) {
      assert.equal((await cp.goto(base + route)).status(), 404)
      const heading = cp.getByRole('heading', { level: 1, name: 'Page not found' })
      await heading.waitFor()
      await cp.waitForFunction(() => document.activeElement?.id === 'site-error-heading')
      await cp.getByRole('link', { name: 'Back to home' }).click()
      await cp.waitForURL(url => url.pathname === '/v4/en/')
    }
  })
  await test('social detail deep link and close', async () => {
    await cp.goto(base + '/en/services?service=demo-content')
    const dialog = cp.getByRole('dialog')
    await dialog.waitFor()
    await cp.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await cp.waitForURL(url => !url.searchParams.has('service'))
    assert.equal(new URL(cp.url()).searchParams.has('service'), false)
  })
  await test('published event detail opens', async () => {
    await cp.goto(base + '/en/events/sample-friends-game-night')
    await cp.getByRole('heading', { name: 'กิจกรรมเกมประจำเดือน' }).waitFor()
  })
  await test('skin and article details display reviewed artwork', async () => {
    await cp.goto(base + '/en/skins/sample-skin-comet-pilot')
    await cp.getByRole('heading', { name: 'Comet Pilot' }).waitFor()
    await cp.locator('.editorial-sample img').waitFor()
    await cp.goto(base + '/en/news/sample-strategy-after-a-patch')
    await cp.getByRole('heading', { name: 'กลยุทธ์หลังอัปเดตเกม' }).waitFor()
    await cp.locator('.editorial-sample img').waitFor()
  })
  await test('affiliate details and comparison selection', async () => {
    for (const [market, id, title] of [['gear', 101, 'Mechanical Gaming Keyboard'], ['membership', 201, 'Gaming Monthly Plan']]) {
      await cp.goto(base + '/en/offers/' + market + '?offer=' + id)
      await cp.getByRole('heading', { name: title }).waitFor()
      await cp.goto(base + '/en/offers/' + market + '?compare=1')
      const choices = cp.locator('.affiliate-comparison input[type=checkbox]')
      await choices.first().check()
      await choices.nth(1).check()
      const table = cp.locator('.affiliate-table-wrap table')
      await table.waitFor()
      assert.equal(await table.locator('thead th').count(), 3)
      assert.match(await table.innerText(), new RegExp(title))
    }
  })
  await customer.close(); await browser.close()
}
const output = resolve(process.env.APP_QA_OUTPUT || resolve(root, 'frontend/qa-artifacts/complete-20261222'))
mkdirSync(output, { recursive: true })
writeFileSync(resolve(output, selectedEngine ? `new-workflows-${selectedEngine}.json` : 'new-workflows.json'), JSON.stringify(results, null, 2) + '\n')
console.log(JSON.stringify(results))
process.exitCode = results.some(row => row.result === 'FAIL') ? 1 : 0
