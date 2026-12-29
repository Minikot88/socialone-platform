import { expect, test } from '@playwright/test'

const endpoint = '/v1/commerce/orders/me'
const role = 'fixture-order-history-owner'
const completedId = '10000000-0000-4000-8000-000000000050'
const completed = { id: completedId, order_number: 'SO-FIND-COMPLETED', status: 'completed', currency_code: 'THB',
  total_minor: '12500', created_at: '2026-12-25T12:00:00Z' }
const processing = { ...completed, id: '10000000-0000-4000-8000-000000000051', order_number: 'SO-FIND-PROCESSING', status: 'processing' }

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: role, url: baseURL!, httpOnly: true }])
  await page.route('**/*', async route => {
    const origin = new URL(route.request().url()).origin
    if (origin !== new URL(baseURL!).origin) return route.abort()
    return route.continue()
  })
})

test('F-08 #50 search, pagination, status filter and tracking apply to the owner fixture', async ({ page, context }) => {
  const listRequests: string[] = []
  await page.route(`**${endpoint}**`, async route => {
    const request = route.request()
    const url = new URL(request.url())
    expect(request.method()).toBe('GET')
    expect(await context.cookies(url.origin)).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'session', value: role, httpOnly: true })]))
    if (url.pathname === `${endpoint}/${completedId}`) {
      return route.fulfill({ json: { ...completed, fromCommerceOrderStatusHistoryOrderId: [{ new_status: 'completed', created_at: completed.created_at }] } })
    }
    expect(url.pathname).toBe(endpoint)
    listRequests.push(url.search)
    const filtered = url.searchParams.get('status') === 'completed'
    const pageTwo = url.searchParams.get('page') === '2'
    return route.fulfill({ json: { data: filtered ? [completed] : pageTwo ? [processing] : [completed, processing],
      total: filtered ? 1 : 21, page: pageTwo ? 2 : 1, pageSize: 20 } })
  })
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  const search = page.getByRole('textbox', { name: 'ค้นหาเลขคำสั่งซื้อ', exact: true })
  await search.fill('SO-FIND')
  await search.press('Enter')
  await expect.poll(() => listRequests).toContain('?page=1&pageSize=20&q=SO-FIND')

  const pagination = page.getByRole('navigation', { name: 'หน้าประวัติคำสั่งซื้อ' })
  const next = pagination.getByRole('button', { name: 'ถัดไป' })
  const previous = pagination.getByRole('button', { name: 'ก่อนหน้า' })
  await next.press('Enter')
  await expect(pagination).toContainText('หน้า 2 / 2')
  await expect(page.getByRole('heading', { name: processing.order_number })).toBeVisible()
  await expect(page.getByRole('heading', { name: completed.order_number })).toHaveCount(0)
  await previous.press('Enter')
  await expect(pagination).toContainText('หน้า 1 / 2')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  await next.press('Enter')
  await expect(pagination).toContainText('หน้า 2 / 2')
  await expect(page.getByRole('heading', { name: processing.order_number })).toBeVisible()

  const filter = page.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' })
  await expect(filter).toBeVisible()
  await filter.selectOption('completed')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  await expect(page.getByRole('heading', { name: processing.order_number })).toHaveCount(0)
  await expect(search).toHaveValue('SO-FIND')
  expect(listRequests.at(-1)).toBe('?page=1&pageSize=20&q=SO-FIND&status=completed')
  await filter.selectOption('')
  await expect(page.getByRole('heading', { name: processing.order_number })).toBeVisible()
  expect(listRequests.at(-1)).toBe('?page=1&pageSize=20&q=SO-FIND')
  const tracking = page.getByRole('link', { name: `ติดตามคำสั่งซื้อ ${completed.order_number}` })
  await tracking.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/orders/status/${completedId}$`))
  await expect(page.getByRole('list', { name: 'ลำดับสถานะคำสั่งซื้อ' })).toContainText('ดำเนินการสำเร็จ')
})

test('F-08 #50 failed filtered reads retry the same search and filter', async ({ page, context }) => {
  const filteredRequests: string[] = []
  await page.route(`**${endpoint}**`, async route => {
    const request = route.request()
    const url = new URL(request.url())
    expect(request.method()).toBe('GET')
    expect(await context.cookies(url.origin)).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'session', value: role, httpOnly: true })]))
    if (url.searchParams.has('status')) {
      filteredRequests.push(url.search)
      if (filteredRequests.length === 1) return route.fulfill({ status: 503, json: {} })
    }
    return route.fulfill({ json: { data: [completed], total: 1 } })
  })
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  const search = page.getByRole('textbox', { name: 'ค้นหาเลขคำสั่งซื้อ', exact: true })
  await search.fill('SO-FIND')
  await search.press('Enter')
  const filter = page.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' })
  await filter.selectOption('completed')
  await expect(page.getByRole('alert')).toContainText('โหลดคำสั่งซื้อไม่สำเร็จ')
  await expect(search).toHaveValue('SO-FIND')
  await expect(filter).toHaveValue('completed')
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  expect(filteredRequests).toEqual(Array(2).fill('?page=1&pageSize=20&q=SO-FIND&status=completed'))
})

test('F-08 #50 expired owner filter hides rows and gives an internal sign-in return', async ({ page, context }) => {
  let expiredReads = 0
  await page.route(`**${endpoint}**`, async route => {
    const request = route.request()
    const url = new URL(request.url())
    expect(request.method()).toBe('GET')
    expect(await context.cookies(url.origin)).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'session', value: role, httpOnly: true })]))
    if (url.searchParams.has('status')) {
      expiredReads += 1
      return route.fulfill({ status: 401, json: {} })
    }
    return route.fulfill({ json: { data: [completed], total: 21 } })
  })
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: completed.order_number })).toBeVisible()
  const filter = page.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' })
  await filter.selectOption('completed')
  await expect(page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' })).toHaveAttribute('href', '/auth/login?returnTo=/orders')
  await expect(page.getByRole('heading', { name: completed.order_number })).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'หน้าประวัติคำสั่งซื้อ' })).toHaveCount(0)
  await expect(filter).toHaveCount(0)
  expect(expiredReads).toBe(1)
})
