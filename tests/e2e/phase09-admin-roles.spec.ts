import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const permission = { id: 'fixture-read', key: 'catalog.read' };
test('role permission changes respect scoped choices and recover from a failed save', async ({ page, context, baseURL }) => {
  let assigned = false, grants = 0, revokes = 0
  await page.setViewportSize({ width: 320, height: 800 })
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-role-csrf', url: new URL(baseURL ?? 'http://127.0.0.1:3000').origin }])
  await page.route('**/v1/admin/roles**', async route => {
    const request = route.request(), path = new URL(request.url()).pathname, method = request.method()
    if (path === '/v1/admin/roles' && method === 'GET') return route.fulfill({ json: [
      { id: 'fixture-editor', code: 'EDITOR', name: 'Fixture Editor', status: 'active' },
    ] })
    if (path === '/v1/admin/roles/fixture-editor/permissions' && method === 'GET') return route.fulfill({ json: {
      id: 'fixture-editor', name: 'Fixture Editor', assigned: assigned ? [permission] : [], editable: [permission],
    } })
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-role-csrf')
    if (method === 'POST' && path.endsWith('/fixture-editor/permissions')) {
      expect(request.postDataJSON()).toEqual({ permissionId: permission.id })
      if (++grants === 1) return route.fulfill({ status: 503, json: {} })
      assigned = true
      return route.fulfill({ status: 201, json: {} })
    }
    if (method === 'DELETE' && path.endsWith('/permissions/' + permission.id)) {
      if (++revokes === 1) return route.fulfill({ status: 503, json: {} })
      assigned = false
      return route.fulfill({ json: { revoked: true } })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  await page.goto('/admin/roles/fixture-editor')
  await expect(page.getByRole('heading', { name: 'Fixture Editor' })).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' }).getByRole('button', { name: 'ตั้งค่า' })
  await menu.click()
  const group = page.getByRole('button', { name: 'การขายและลูกค้า' })
  if (await group.getAttribute('aria-expanded') !== 'true') await group.click()
  await page.getByRole('link', { name: 'จัดการบทบาทและสิทธิ์', exact: true }).click()
  await page.getByRole('link', { name: 'Fixture Editor' }).click()
  const chooser = page.getByLabel('สิทธิ์ที่จะเพิ่ม')
  await expect(chooser).toBeVisible()
  await verifyPopulatedLayout(page)
  await chooser.selectOption(permission.id)
  await page.getByRole('button', { name: 'เพิ่มสิทธิ์' }).click()
  await expect(page.getByRole('alert')).toContainText('ยังยืนยันผล')
  expect(grants).toBe(1)
  await page.getByRole('button', { name: 'ตรวจสอบสิทธิ์ล่าสุด' }).click()
  await chooser.selectOption(permission.id)
  await page.getByRole('button', { name: 'เพิ่มสิทธิ์' }).click()
  const revoke = page.getByRole('button', { name: 'ถอนสิทธิ์ catalog.read' })
  await revoke.press('Enter')
  await expect(page.getByText('ถอนสิทธิ์ catalog.read จากบทบาทนี้', { exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'ยกเลิก' }).click()
  await expect(revoke).toBeFocused()
  expect(revokes).toBe(0)
  await revoke.press('Enter')
  await page.getByRole('button', { name: 'ยืนยันถอนสิทธิ์' }).click()
  await expect(page.getByRole('alert')).toContainText('ยังยืนยันผล')
  expect(revokes).toBe(1)
  await page.getByRole('button', { name: 'ตรวจสอบสิทธิ์ล่าสุด' }).click()
  await revoke.click()
  await page.getByRole('button', { name: 'ยืนยันถอนสิทธิ์' }).click()
  await expect(page.getByText('ยังไม่มีสิทธิ์ที่ได้รับ')).toBeVisible()
  await expect(page.getByText('ถอนสิทธิ์แล้ว', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fixture Editor' })).toBeFocused()
  expect({ grants, revokes }).toEqual({ grants: 2, revokes: 2 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
