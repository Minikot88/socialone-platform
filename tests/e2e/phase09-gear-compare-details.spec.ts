import { expect, test } from '@playwright/test'

const products = [
  { id: '10000000-0000-4000-8000-000000000024', name: 'คีย์บอร์ด Mechanical', minor: '129000' },
  { id: '20000000-0000-4000-8000-000000000024', name: 'เมาส์ไร้สาย', minor: '89000' },
  { id: '30000000-0000-4000-8000-000000000024', name: 'หูฟัง Gaming', minor: '149000' },
] as const

test('#24 populated comparison opens the selected published item from each named action', async ({ page, browserName }, testInfo) => {
  const reads: string[] = []
  await page.route('**/v1/marketplace/gear/**', route => {
    const request = route.request()
    expect(request.method()).toBe('GET')
    const target = new URL(request.url()).pathname
    const id = target.split('/')[4]
    const product = products.find(entry => entry.id === id)!
    expect(product).toBeDefined()
    if (target.endsWith('/offers')) return route.fulfill({ json: [] })
    reads.push(id)
    return route.fulfill({ json: {
      ...product, description: 'สินค้าอุปกรณ์เกมมิ่งตัวอย่าง',
      prices: [{ variant: 'รุ่นมาตรฐาน', currency_code: 'THB', retail_minor: product.minor }],
      fromMarketplaceGearDetailsProductId: { specifications: { ประเภท: 'Gaming Gear', รายละเอียด: 'ตรวจสอบกับร้านค้า' } },
    } })
  })
  await page.goto('/status/empty')
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__))
  await page.evaluate(path => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } }
    }
    return root.__vue_app__.config.globalProperties.$router.push(path)
  }, `/marketplace/gear/compare?ids=${products.map(product => product.id).join(',')}`)

  for (const product of products) {
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible()
    await expect(page.getByRole('link', { name: `ดูรายละเอียด ${product.name}`, exact: true })).toHaveAttribute('href', `/marketplace/gear/${product.id}`)
  }
  if (browserName === 'chromium' && process.env.SOCIALONE_PHASE09_POPULATED_MATRIX === '1') {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width: 1440, height: 900 })
      const themeToggle = page.getByRole('button', { name: 'สลับธีม' })
      if (await themeToggle.getAttribute('aria-pressed') !== String(theme === 'dark')) await themeToggle.click()
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
      await page.screenshot({ path: testInfo.outputPath(`24-1440-${theme}-local.png`) })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.screenshot({ path: testInfo.outputPath(`24-390-${theme}-local.png`) })
    }
  }
  const chosen = products[1]
  await page.getByRole('link', { name: `ดูรายละเอียด ${chosen.name}` }).press('Enter')
  await expect(page).toHaveURL(new RegExp(`/marketplace/gear/${chosen.id}$`))
  await expect(page.getByRole('heading', { name: chosen.name })).toBeVisible()
  expect(reads.filter(id => id === chosen.id)).toHaveLength(2)
})
