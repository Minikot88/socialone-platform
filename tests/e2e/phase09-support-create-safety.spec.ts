import { expect, test } from '@playwright/test'

const ticketId = '00000000-0000-4000-8000-000000000064'
const subject = 'Fixture support subject'
const body = 'Fixture support details'

for (const outcome of ['server error', 'timeout', 'lost response', 'missing receipt'] as const) {
  test(`support creation does not repeat an uncertain ${outcome}`, async ({ page }) => {
    let writes = 0
    await page.route('**/v1/support/ticket-categories', route => route.fulfill({ json: [] }))
    await page.route('**/v1/support/tickets', async route => {
      expect(route.request().method()).toBe('POST')
      expect(route.request().postDataJSON()).toEqual({ subject, body })
      writes++
      if (outcome === 'lost response') return route.abort('failed')
      if (outcome === 'missing receipt') return route.fulfill({ status: 201, json: {} })
      return route.fulfill({ status: outcome === 'timeout' ? 408 : 503, json: {} })
    })
    await page.goto('/support/new')
    await page.getByLabel('หัวข้อ', { exact: true }).fill(subject)
    await page.getByLabel('รายละเอียด', { exact: true }).fill(body)
    await page.getByRole('button', { name: 'ส่งคำร้อง' }).press('Enter')
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('คำร้องอาจถูกส่งแล้ว')
    await expect(alert).toBeFocused()
    await expect(page.getByRole('link', { name: 'ดูคำร้องของฉัน' })).toHaveAttribute('href', '/support')
    await expect(page.getByRole('button', { name: 'ส่งคำร้อง' })).toBeDisabled()
    await expect(page.getByLabel('หัวข้อ', { exact: true })).toHaveValue(subject)
    await expect(page.getByLabel('รายละเอียด', { exact: true })).toHaveValue(body)
    await page.getByLabel('หัวข้อ', { exact: true }).press('Enter')
    expect(writes).toBe(1)
  })
}

test('support creation can retry a rejected validation response', async ({ page }) => {
  let writes = 0
  await page.route('**/v1/support/ticket-categories', route => route.fulfill({ json: [] }))
  await page.route('**/v1/support/tickets', async route => {
    expect(route.request().postDataJSON()).toEqual({ subject, body })
    return ++writes === 1 ? route.fulfill({ status: 422, json: {} }) : route.fulfill({ status: 201, json: { id: ticketId } })
  })
  await page.goto('/support/new')
  await page.getByLabel('หัวข้อ', { exact: true }).fill(subject)
  await page.getByLabel('รายละเอียด', { exact: true }).fill(body)
  const submit = page.getByRole('button', { name: 'ส่งคำร้อง' })
  await submit.press('Enter')
  await expect(page.getByRole('alert')).toBeFocused()
  await submit.press('Enter')
  await expect(page.getByRole('link', { name: 'เปิดบทสนทนา' })).toHaveAttribute('href', '/support/' + ticketId)
  expect(writes).toBe(2)
})
