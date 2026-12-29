import { expect, test } from '@playwright/test'

const orderId = '10000000-0000-4000-8000-000000000051'
const receiptId = '20000000-0000-4000-8000-000000000051'
const owner = 'fixture-order-receipt-owner'
const orderPath = `/v1/commerce/orders/me/${orderId}`
const receiptPath = `/v1/commerce/receipts/me/${receiptId}/download`
const order = { id: orderId, order_number: 'SO-FIXTURE-051', status: 'completed', currency_code: 'THB',
  total_minor: '12500', created_at: '2026-12-25T12:00:00Z' }

test('F-08 #51 an owned historical order opens its exact guarded receipt and keeps history discoverable', async ({ page, context, baseURL }) => {
  const base = new URL(baseURL!).origin
  await context.addCookies([{ name: 'session', value: owner, url: base, httpOnly: true }])
  const reads: string[] = []
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort())
  await context.route(`**${orderPath}`, route => {
    expect(route.request().method()).toBe('GET')
    reads.push(orderPath)
    return route.fulfill({ json: { ...order, fromCommerceReceiptsOrderId: { id: receiptId, receipt_number: 'Older owned receipt' } } })
  })
  await context.route(`**${receiptPath}`, async route => {
    expect(route.request().method()).toBe('GET')
    expect(await context.cookies(base)).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'session', value: owner, httpOnly: true })]))
    reads.push(receiptPath)
    return route.fulfill({ contentType: 'text/html', headers: { 'Cache-Control': 'private, no-store' },
      body: '<!doctype html><html lang="en"><h1>Exact older fixture receipt</h1></html>' })
  })
  await page.goto(`/orders/${orderId}`)
  await expect(page.getByRole('heading', { name: 'คำสั่งซื้อ SO-FIXTURE-051' })).toBeVisible()
  const invoice = page.getByRole('link', { name: 'เปิดใบเสร็จของคำสั่งซื้อนี้ (แท็บใหม่)', exact: true })
  await expect(invoice).toHaveAttribute('href', base + receiptPath)
  await expect(invoice).toHaveAttribute('rel', 'noopener')
  await expect(page.getByRole('link', { name: 'ดูประวัติใบเสร็จ' })).toHaveAttribute('href', '/receipts')
  const [popup] = await Promise.all([page.waitForEvent('popup'), invoice.press('Enter')])
  await expect(popup.getByRole('heading', { name: 'Exact older fixture receipt' })).toBeVisible()
  expect(popup.url()).toBe(base + receiptPath)
  expect(reads).toEqual([orderPath, receiptPath])
  await popup.close()
})

test('F-08 #51 does not create a document link for missing or untrusted receipt IDs or foreign orders', async ({ page, context, baseURL }) => {
  const base = new URL(baseURL!).origin
  await context.addCookies([{ name: 'session', value: owner, url: base, httpOnly: true }])
  let sample: 'missing' | 'malformed' | 'foreign' = 'missing'
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort())
  await context.route(`**${orderPath}`, route => {
    expect(route.request().method()).toBe('GET')
    if (sample === 'foreign') return route.fulfill({ status: 404, json: {} })
    return route.fulfill({ json: { ...order, fromCommerceReceiptsOrderId: sample === 'missing' ? null : { id: '../../orders' } } })
  })
  const invoice = page.getByRole('link', { name: 'เปิดใบเสร็จของคำสั่งซื้อนี้ (แท็บใหม่)', exact: true })
  for (const state of ['missing', 'malformed'] as const) {
    sample = state
    await page.goto(`/orders/${orderId}`)
    await expect(page.getByRole('heading', { name: 'คำสั่งซื้อ SO-FIXTURE-051' })).toBeVisible()
    await expect(invoice).toHaveCount(0)
  }
  await expect(page.getByRole('link', { name: 'ดูประวัติใบเสร็จ' })).toHaveAttribute('href', '/receipts')
  sample = 'foreign'
  await context.addCookies([{ name: 'session', value: 'fixture-foreign-owner', url: base, httpOnly: true }])
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('ไม่พบคำสั่งซื้อ')
  await expect(invoice).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'ดูประวัติใบเสร็จ' })).toHaveCount(0)
})
