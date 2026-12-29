import { expect, test } from '@playwright/test'

const ticket = '00000000-0000-4000-8000-000000000064'
const path = `/v1/support/tickets/me/${ticket}`
const draft = 'Fixture reply text'

for (const outcome of ['server error', 'timeout', 'lost response', 'missing receipt', 'invalid receipt'] as const) {
  test(`support reply does not repeat an uncertain ${outcome}`, async ({ page }) => {
    let reads = 0
    let writes = 0
    await page.route(`**${path}`, route => {
      reads++
      return route.fulfill({ json: {
        id: ticket, subject: 'Fixture ticket', status: 'open',
        fromSupportTicketMessagesTicketId: reads > 1
          ? [{ id: 'fixture-message', body: draft, author_type: 'customer', created_at: '2026-12-28T00:00:00Z' }]
          : [],
      } })
    })
    await page.route(`**${path}/messages`, async route => {
      expect(route.request().method()).toBe('POST')
      expect(route.request().postDataJSON()).toEqual({ body: draft, attachmentAssetIds: [] })
      writes++
      if (outcome === 'lost response') return route.abort('failed')
      if (outcome === 'missing receipt') return route.fulfill({ status: 201, json: {} })
      if (outcome === 'invalid receipt') return route.fulfill({ status: 201, json: { id: 'invalid' } })
      return route.fulfill({ status: outcome === 'timeout' ? 408 : 503, json: {} })
    })
    await page.goto('/support/' + ticket)
    const field = page.getByLabel('ข้อความตอบกลับ')
    const submit = page.getByRole('button', { name: 'ส่งข้อความ' })
    await field.fill(draft)
    await submit.press('Enter')
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('อาจส่งข้อความแล้ว')
    await expect(alert).toBeFocused()
    await expect(field).toHaveValue(draft)
    await expect(submit).toBeDisabled()
    await page.getByRole('button', { name: 'ตรวจสอบบทสนทนา' }).click()
    await expect(page.getByText(draft, { exact: true })).toBeVisible()
    await expect(field).toHaveValue(draft)
    await expect(submit).toBeDisabled()
    expect(reads).toBe(2)
    expect(writes).toBe(1)
    await page.getByRole('button', { name: 'เริ่มข้อความใหม่' }).click()
    await expect(field).toHaveValue('')
    await expect(field).toBeEditable()
    expect(writes).toBe(1)
  })
}
