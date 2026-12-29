import { expect, test } from './phase09-browser-audit';

test('role confirmation closes when navigating to another role', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const permission = { id: 'fixture-shared', key: 'catalog.read' };
  const reads: string[] = [];
  const writes: string[] = [];
  await page.route('**/v1/admin/roles/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() !== 'GET') {
      writes.push(request.method() + ' ' + path);
      return route.fulfill({ status: 405, headers, json: {} });
    }
    const match = path.match(/^\/v1\/admin\/roles\/(fixture-role-[ab])\/permissions$/);
    if (!match) return route.fulfill({ status: 404, headers, json: {} });
    const id = match[1]!;
    reads.push(id);
    return route.fulfill({
      status: 200, headers,
      json: { id, name: id === 'fixture-role-a' ? 'Fixture Role A' : 'Fixture Role B',
        assigned: [permission], editable: [permission] },
    });
  });

  await page.goto('/admin/roles/fixture-role-a');
  await expect(page.getByRole('heading', { name: 'Fixture Role A' })).toBeVisible();
  const open = page.getByRole('button', { name: 'ถอนสิทธิ์ catalog.read', exact: true });
  const prompt = page.getByText('ถอนสิทธิ์ catalog.read จากบทบาทนี้', { exact: true });
  await open.press('Enter');
  await expect(prompt).toBeFocused();

  // Navigate through the running Nuxt router to preserve the document.
  await page.evaluate(async () => {
    const host = window as unknown as { useNuxtApp: () => { $router: { push: (path: string) => Promise<unknown> } } };
    document.documentElement.dataset.qaNavigation = 'same-document';
    await host.useNuxtApp().$router.push('/admin/roles/fixture-role-b');
  });
  await expect(page.getByRole('heading', { name: 'Fixture Role B' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-qa-navigation', 'same-document');
  await expect(prompt).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ยืนยันถอนสิทธิ์' })).toHaveCount(0);
  await open.press('Enter');
  await expect(prompt).toBeFocused();
  await page.getByRole('button', { name: 'ยกเลิก', exact: true }).press('Enter');
  await expect(prompt).toHaveCount(0);
  expect(reads).toContain('fixture-role-a');
  expect(reads).toContain('fixture-role-b');
  expect(writes).toEqual([]);
});
