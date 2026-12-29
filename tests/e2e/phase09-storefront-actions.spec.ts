import { expect, test } from '@playwright/test'
import { verifyPopulatedLayout } from './v49-viewports'

test('#31 recovery holds the complete form through hydration', async ({ page }) => {
  let release = () => {}
  const scripts = new Promise<void>(done => { release = done })
  await page.route('**/_nuxt/**', async route => {
    if (route.request().resourceType() === 'script') await scripts
    return route.continue()
  })
  try {
    await page.goto('/auth/recovery', { waitUntil: 'commit' })
    await expect(page.getByRole('textbox', { name: 'อีเมล' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'ส่งคำขอกู้คืน' })).toBeDisabled()
  } finally { release() }
  await expect(page.getByRole('textbox', { name: 'อีเมล' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'ส่งคำขอกู้คืน' })).toBeEnabled()
})

test('#31 recovery keeps an address after failure and focuses the neutral confirmation', async ({ page, browserName }, testInfo) => {
  const endpoint = '/v1/auth/password-recovery'
  const payloads: unknown[] = []
  let release = () => {}
  const pending = new Promise<void>(done => { release = done })
  await page.route(`**${endpoint}`, async route => {
    const request = route.request()
    expect(request.method()).toBe('POST')
    expect(new URL(request.url()).pathname).toBe(endpoint)
    payloads.push(request.postDataJSON())
    if (payloads.length === 1) { await pending; return route.fulfill({ status: 503, json: {} }) }
    return route.fulfill({ json: { accepted: true } })
  })
  await page.goto('/auth/recovery')
  const email = page.getByRole('textbox', { name: 'อีเมล' })
  const submit = page.getByRole('button', { name: 'ส่งคำขอกู้คืน' })
  await expect(email).toBeEnabled()
  await verifyPopulatedLayout(page, async label => { await expect(email, label).toBeVisible() })
  if (browserName === 'chromium' && process.env.SOCIALONE_PHASE09_POPULATED_MATRIX === '1') {
    const themeSwitch = page.getByRole('button', { name: 'สลับธีม' })
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width: 1440, height: 900 })
      if (await themeSwitch.getAttribute('aria-pressed') !== String(theme === 'dark')) await themeSwitch.click()
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
      await page.screenshot({ path: testInfo.outputPath(`31-1440-${theme}-local.png`) })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.screenshot({ path: testInfo.outputPath(`31-390-${theme}-local.png`) })
    }
  }
  const address = 'recovery-fixture@example.test'
  try {
    await email.fill(address)
    await submit.press('Enter')
    await expect.poll(() => payloads.length).toBe(1)
    await expect(page.getByRole('button', { name: 'กำลังส่ง…' })).toBeDisabled()
    await expect(email).toHaveAttribute('readonly', '')
  } finally { release() }
  const alert = page.getByRole('alert')
  await expect(alert).toBeFocused()
  await expect(email).toHaveValue(address)
  await submit.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'หากอีเมลมีสิทธิ์' })).toBeFocused()
  await expect(email).toHaveCount(0)
  expect(payloads).toEqual([{ email: address }, { email: address }])
  await expect(page.getByRole('link', { name: 'กลับเข้าสู่ระบบ' })).toHaveAttribute('href', '/auth/login')
})

test('#31 English recovery names controls and retains the localized sign-in link', async ({ page }) => {
  await page.goto('/en/auth/recovery')
  await expect(page.getByRole('heading', { name: 'Recover your password' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Send recovery request' })).toBeEnabled()
  await expect(page.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/en/auth/login')
})

const one = '10000000-0000-4000-8000-000000000024'
const two = '20000000-0000-4000-8000-000000000024'
const longKey = 'PublishedSpecification'.repeat(12)
async function compare(page: Parameters<typeof verifyPopulatedLayout>[0], failureAttempts = 0) {
  const reads = new Map<string, number>()
  await page.route('**/v1/marketplace/gear/**', route => {
    const request = route.request()
    expect(request.method()).toBe('GET')
    const id = new URL(request.url()).pathname.split('/').at(-1)!
    expect([one, two]).toContain(id)
    const attempt = (reads.get(id) ?? 0) + 1
    reads.set(id, attempt)
    if (id === two && attempt <= failureAttempts) return route.fulfill({ status: 503, json: {} })
    return route.fulfill({ json: {
      id, name: id === one ? 'Fixture Keyboard' : 'Fixture Headset',
      prices: [{ variant: 'Edition', currency_code: 'THB', retail_minor: '12900' }],
      fromMarketplaceGearDetailsProductId: { warranty_months: 12, specifications: { [longKey]: 'published value' } },
    } })
  })
  await page.goto('/status/empty')
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__))
  await page.evaluate(path => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } }
    }
    return root.__vue_app__.config.globalProperties.$router.push(path)
  }, `/marketplace/gear/compare?ids=${one},${two}`)
  return reads
}

test('#24 comparison wraps long published labels in populated layouts', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await compare(page)
  await expect(page.getByRole('heading', { name: 'Fixture Keyboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fixture Headset' })).toBeVisible()
  const labels = page.getByText(longKey, { exact: true })
  await expect(labels).toHaveCount(2)
  const clipping = () => labels.evaluateAll(nodes => nodes.map(node => node.scrollWidth - node.clientWidth))
  for (const difference of await clipping()) expect(difference).toBeLessThanOrEqual(1)
  await verifyPopulatedLayout(page, async label => {
    for (const difference of await clipping()) expect(difference, label).toBeLessThanOrEqual(1)
  })
})

test('#24 comparison retry keeps keyboard access after failure and focuses the recovered heading', async ({ page }) => {
  const calls = await compare(page, 2)
  await expect(page.getByRole('heading', { name: 'Fixture Keyboard' })).toBeVisible()
  const retry = page.getByRole('alert').getByRole('button', { name: 'ลองอีกครั้ง' })
  await retry.press('Enter')
  await expect.poll(() => calls.get(two)).toBe(2)
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Fixture Headset' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'เปรียบเทียบสินค้า', exact: true })).toBeFocused()
  expect(calls.get(one)).toBe(3)
  expect(calls.get(two)).toBe(3)
})
