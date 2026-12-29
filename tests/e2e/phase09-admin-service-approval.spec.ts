import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('service approval keeps the reviewed service name readable at all required widths', async ({ page }) => {
  const name = 'FixtureReviewedService'.repeat(7);
  await page.route('**/v1/social/admin/services?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [{ id: 'fixture-service', name, status: 'draft',
      fromSocialServiceDetailsProductId: { compliance_review: 'pending' },
    }], page: 1, pageSize: 25, total: 1 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/service-approval');
  const cell = page.getByRole('heading', { name, exact: true });
  await expect(cell).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.locator('[data-v49-screen="82"]').getByRole('button', { name: 'ค้นหา', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'ล้าง' })).toBeFocused();
  await verifyPopulatedLayout(page, async label => {
    expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth), label).toBeLessThanOrEqual(1);
  });
});

test('service approval shows stored review results and retries a filtered read', async ({ page }) => {
  const reviews = ['pending', 'approved', 'rejected', null] as const;
  const services = reviews.map((review, index) => ({
    id: 'fixture-service-' + (index + 1),
    slug: 'fixture-service-' + (index + 1),
    name: 'Fixture service ' + (index + 1),
    status: 'draft',
    published_at: null,
    fromSocialServiceDetailsProductId: review ? { compliance_review: review } : null,
  }));
  const reads: Array<[string, string | null, string | null]> = [];
  await page.route('**/v1/social/admin/services?*', route => {
    const request = route.request();
    const target = new URL(request.url());
    const search = target.searchParams.get('q');
    reads.push([request.method(), target.searchParams.get('page'), search]);
    if (reads.length === 1) return route.fulfill({ status: 403, json: {} });
    if (reads.length === 3) return route.fulfill({ status: 503, json: {} });
    const data = search ? services.filter(service => service.name.includes(search)) : services;
    return route.fulfill({ json: { data, page: 1, pageSize: 25, total: data.length } });
  });

  await page.goto('/admin/service-approval');
  const screen = page.locator('[data-v49-screen="82"]');
  await expect(screen.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์จัดการแค็ตตาล็อก');
  await expect(screen.getByRole('heading', { name: 'Fixture service 1' })).toHaveCount(0);
  await expect(screen.getByRole('searchbox', { name: 'ค้นหาบริการ' })).toBeDisabled();
  await page.reload();
  const cards = screen.locator('.service-list article');
  await expect(cards).toHaveCount(4);
  for (const [index, review] of ['รอตรวจ', 'ผ่านการตรวจสอบ', 'ไม่ผ่านการตรวจสอบ', '—'].entries()) {
    await expect(cards.nth(index)).toContainText('Fixture service ' + (index + 1));
    await expect(cards.nth(index)).toContainText(review);
    await expect(cards.nth(index)).toContainText('ฉบับร่าง');
  }

  const search = screen.getByRole('textbox', { name: 'ค้นหาบริการ' });
  await expect(search).toHaveAttribute('maxlength', '120');
  await search.fill('Fixture service 2');
  await screen.getByRole('button', { name: 'ค้นหา', exact: true }).press('Enter');
  await expect(screen.getByRole('alert')).toBeVisible();
  await expect(cards).toHaveCount(0);
  await screen.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(search).toHaveValue('Fixture service 2');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Fixture service 2');
  await expect(cards.first()).toContainText('ผ่านการตรวจสอบ');
  expect(reads).toEqual([
    ['GET', '1', null], ['GET', '1', null],
    ['GET', '1', 'Fixture service 2'], ['GET', '1', 'Fixture service 2'],
  ]);
});
