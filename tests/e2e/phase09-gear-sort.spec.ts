import { expect, test, type Page } from '@playwright/test'
import { verifyPopulatedLayout } from './v49-viewports'

const brand = '10000000-0000-4000-8000-000000000022'
const category = '20000000-0000-4000-8000-000000000022'
const older = { id: '30000000-0000-4000-8000-000000000022', name: 'Alpha Gear' }
const recent = { id: '40000000-0000-4000-8000-000000000022', name: 'Zulu Gear' }
const laterPage = { id: '50000000-0000-4000-8000-000000000022', name: 'Second page fixture' }
const endpoint = '/v1/marketplace/gear'

async function enterGear(page: Page) {
  const calls: Array<Record<string, string>> = []
  await page.route(`**${endpoint}**`, route => {
    const request = route.request()
    expect(request.method()).toBe('GET')
    const { pathname, searchParams } = new URL(request.url())
    if (pathname === `${endpoint}/brands`) return route.fulfill({ json: [{ id: brand, name: 'Fixture brand' }] })
    if (pathname === `${endpoint}/categories`) return route.fulfill({ json: [{ id: category, name: 'Fixture category' }] })
    expect(pathname).toBe(endpoint)
    const params = Object.fromEntries(searchParams)
    calls.push(params)
    expect(['name', 'newest']).toContain(params.sort)
    const data = params.page === '2' ? [laterPage] : params.sort === 'newest' ? [recent, older] : [older, recent]
    return route.fulfill({ json: { data, total: 27, page: Number(params.page), pageSize: 24 } })
  })
  await page.goto('/status/empty')
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__))
  await page.evaluate(() => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } }
    }
    return root.__vue_app__.config.globalProperties.$router.push('/marketplace/gear')
  })
  await expect(page.getByRole('heading', { name: older.name })).toBeVisible()
  return calls
}

test('#22 chooses the server sort, retains filters and resets the page and catalog controls', async ({ page }) => {
  const calls = await enterGear(page)
  const sort = page.getByRole('combobox', { name: 'เรียงอุปกรณ์' })
  const search = page.getByRole('textbox', { name: 'ค้นหาอุปกรณ์' })
  const brandFilter = page.getByRole('combobox', { name: 'กรองแบรนด์' })
  const categoryFilter = page.getByRole('combobox', { name: 'กรองหมวดหมู่' })
  const productHeadings = page.locator('.gear-grid').getByRole('heading', { level: 2 })
  await expect(sort).toHaveValue('name')
  await expect(sort.getByRole('option')).toHaveText(['เรียงตาม: ชื่อ', 'เรียงตาม: ใหม่ล่าสุด'])
  const disclosure = page.locator('details').filter({ has: brandFilter })
  if (!(await disclosure.evaluate((element: HTMLDetailsElement) => element.open))) await page.getByText('ตัวกรอง', { exact: true }).click()
  await expect(productHeadings).toHaveText([older.name, recent.name])
  await search.fill('Gear')
  await brandFilter.selectOption(brand)
  await page.getByRole('group', { name: 'หมวดหมู่' }).getByRole('checkbox', { name: 'Fixture category' }).check()
  const filters = { q: 'Gear', brand_id: brand, category_id: category }
  await expect.poll(() => calls.at(-1)).toEqual({ page: '1', pageSize: '24', sort: 'name', ...filters })
  await expect(productHeadings).toHaveText([older.name, recent.name])

  await page.getByRole('button', { name: 'ถัดไป' }).press('Enter')
  await expect.poll(() => calls.at(-1)).toEqual({ page: '2', pageSize: '24', sort: 'name', ...filters })
  await expect(productHeadings).toHaveText([laterPage.name])

  const beforeSort = calls.length
  await sort.selectOption('newest')
  await expect(productHeadings).toHaveText([recent.name, older.name])
  expect(calls.slice(beforeSort)).toEqual([{ page: '1', pageSize: '24', sort: 'newest', ...filters }])
  await expect(page.getByRole('button', { name: 'ก่อนหน้า' })).toBeDisabled()
  await expect(search).toHaveValue('Gear')
  await expect(brandFilter).toHaveValue(brand)
  await expect(page.getByRole('group', { name: 'หมวดหมู่' }).getByRole('checkbox', { name: 'Fixture category' })).toBeChecked()

  await page.getByRole('button', { name: 'ล้างตัวกรอง' }).press('Enter')
  await expect(productHeadings).toHaveText([older.name, recent.name])
  await expect.poll(() => calls.at(-1)).toEqual({ page: '1', pageSize: '24', sort: 'name' })
  await expect(sort).toHaveValue('name')
  await expect(search).toHaveValue('')
  await expect(brandFilter).toHaveValue('')
  await expect(page.getByRole('group', { name: 'หมวดหมู่' }).getByRole('checkbox', { name: 'Fixture category' })).not.toBeChecked()
})

test('#22 sort retains the same compare choices on the populated catalog layouts', async ({ page }) => {
  await enterGear(page)
  const one = page.getByRole('checkbox', { name: `เปรียบเทียบ ${older.name}` })
  const two = page.getByRole('checkbox', { name: `เปรียบเทียบ ${recent.name}` })
  await one.check()
  await two.check()
  const comparison = page.getByRole('link', { name: 'เปรียบเทียบ 2 รายการ' })
  const before = await comparison.getAttribute('href')
  const sort = page.getByRole('combobox', { name: 'เรียงอุปกรณ์' })
  await sort.selectOption('newest')
  const productHeadings = page.locator('.gear-grid').getByRole('heading', { level: 2 })
  await expect(productHeadings).toHaveText([recent.name, older.name])
  await expect(one).toBeChecked()
  await expect(two).toBeChecked()
  await expect(comparison).toHaveAttribute('href', before!)
  await verifyPopulatedLayout(page, async label => {
    await expect(sort, label).toBeVisible()
    await expect(comparison, label).toBeVisible()
  })
})
