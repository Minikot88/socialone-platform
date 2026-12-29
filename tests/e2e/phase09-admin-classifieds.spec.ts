import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('Admin Classifieds #83 keeps content visible while the mobile menu is closed and restores keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.route('**/v1/marketplace/admin/listings?*', route => route.fulfill({ json: { data: [{
    id: '10000000-0000-4000-8000-000000000083', title: 'Fixture listing', game_name: 'Fixture game', status: 'review',
  }], total: 1, page: 1, pageSize: 25 } }));
  await page.route('**/v1/marketplace/admin/listing-reports?*', route => route.fulfill({ json: { data: [], total: 0 } }));
  await page.goto('/admin/classifieds');
  const main = page.getByRole('main');
  const toggle = main.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' }).getByRole('button');
  const nav = main.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true });
  await expect(nav).toBeHidden();
  await expect(main.getByRole('link', { name: 'Fixture listing' })).toBeInViewport();
  const search = main.getByRole('searchbox', { name: 'ค้นหา', exact: true });
  const status = main.getByRole('combobox', { name: 'สถานะประกาศ' });
  const searchBounds = (await search.boundingBox())!;
  expect((await status.boundingBox())!.y).toBeGreaterThan(searchBounds.y + searchBounds.height);
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('searchbox', { name: 'ค้นหาเมนูจัดการ' }).fill('รายงานประกาศ');
  const reports = nav.getByRole('link', { name: 'รายงานประกาศ', exact: true });
  await reports.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(nav).toBeHidden();
  await toggle.press('Enter');
  await reports.press('Enter');
  await expect(page).toHaveURL(/\/admin\/listing-reports$/);
  await expect(main.getByRole('heading', { name: 'รายงานประกาศ', exact: true })).toBeVisible();
  await expect(main).toBeFocused();
  await expect(nav).toBeHidden();
});

test('Admin Classifieds #83 desktop sidebar keeps the active section in view without moving page focus', async ({ page }) => {
  await page.setViewportSize({ width: 961, height: 720 });
  await page.route('**/v1/marketplace/admin/listings?*', route => route.fulfill({ json: { data: [{
    id: '10000000-0000-4000-8000-000000000083', title: 'Fixture listing', game_name: 'Fixture game', status: 'review',
  }], total: 1, page: 1, pageSize: 25 } }));
  await page.goto('/admin/classifieds');
  const nav = page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true });
  const active = nav.getByRole('link', { name: 'จัดการประกาศไอดีเกม', exact: true });
  await expect(active).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('button', { name: 'แค็ตตาล็อกและราคา' })).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('button', { name: 'แค็ตตาล็อกและราคา' })).toBeVisible();
  await expect(page.getByRole('table').getByRole('link', { name: 'Fixture listing' })).toBeVisible();
  await expect.poll(() => active.evaluate(link => {
    const item = link.getBoundingClientRect();
    const nav = link.closest('aside')!;
    const top = nav.getBoundingClientRect().top + nav.clientTop;
    return item.top >= top - 1 && item.bottom <= top + nav.clientHeight + 1;
  })).toBe(true);
  const layout = await nav.evaluate(element => ({
    sidebar: element.getBoundingClientRect().right,
    content: document.querySelector('[data-v49-screen-id="83"] table')?.getBoundingClientRect().left,
    width: document.documentElement.scrollWidth,
    scrollY,
    bodyFocused: document.activeElement === document.body,
  }));
  expect(layout.content).toBeGreaterThan(layout.sidebar);
  expect(layout.width).toBeLessThanOrEqual(961);
  expect(layout.scrollY).toBe(0);
  expect(layout.bodyFocused).toBe(true);
});

test('Admin Classifieds #83 shows only the scoped listing, game and seller reference after recovery', async ({ page }) => {
  const game = 'FixtureGameName'.repeat(8);
  const seller = '10000000-0000-4000-8000-000000000083';
  const title = 'Fixture listing';
  const reads: Array<string | null> = [];
  await page.route('**/v1/marketplace/admin/listings?*', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const query = new URL(request.url()).searchParams;
    expect(query.get('page')).toBe('1');
    reads.push(query.get('q'));
    if (reads.length === 1) return route.fulfill({ status: 403, json: {} });
    if (reads.length === 3) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { data: [{
      id: 'fixture-listing', title, game_name: game, seller_id: seller, status: 'draft', created_at: '2026-12-27T05:00:00Z',
    }], total: 1, page: 1, pageSize: 25 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/classifieds');
  const screen = page.locator('[data-v49-screen-id="83"]');
  const table = screen.getByRole('table');
  await expect(screen.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(table.getByRole('row')).toHaveCount(2);
  const reload = screen.getByRole('button', { name: 'โหลดใหม่' });
  await reload.press('Enter');
  const cell = table.getByRole('cell', { name: game, exact: true });
  await expect(cell).toBeVisible();
  await expect(table.getByRole('cell', { name: seller, exact: true })).toBeVisible();
  const search = screen.getByRole('searchbox', { name: 'ค้นหา' });
  await search.fill(title);
  await expect(screen.getByRole('alert')).toContainText('โหลดข้อมูลไม่ได้');
  await expect(table).toHaveCount(0);
  await reload.press('Enter');
  await expect(search).toHaveValue(title);
  await expect(cell).toBeVisible();
  expect(reads).toEqual([null, null, title, title]);
  await reload.focus();
  await page.keyboard.press('Tab');
  await expect(screen.getByRole('region', { name: 'จัดการประกาศไอดีเกม' })).toBeFocused();
  await verifyPopulatedLayout(page, async label => {
    expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth), label).toBeLessThanOrEqual(1);
  });
});

test('Admin Classifieds #83 filters the first page by status and preserves search through retry', async ({ page }) => {
  const reads: Array<[string | null, string | null, string | null]> = [];
  let filterAttempts = 0;
  await page.route('**/v1/marketplace/admin/listings?*', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const query = new URL(request.url()).searchParams;
    const pageNumber = query.get('page');
    const status = query.get('status');
    reads.push([pageNumber, query.get('q'), status]);
    if (status && ++filterAttempts === 1) return route.fulfill({ status: 503, json: {} });
    const data = Array.from({ length: 25 }, (_, index) => ({
      id: `${index}`, title: `Fixture ${pageNumber}-${index}`, game_name: 'Fixture game', status: status ?? 'draft',
    }));
    return route.fulfill({ json: { data, total: 50, page: Number(pageNumber), pageSize: 25 } });
  });
  await page.goto('/admin/classifieds');
  const screen = page.locator('[data-v49-screen-id="83"]');
  await expect(screen.getByRole('link', { name: 'Fixture 1-0', exact: true })).toBeVisible();
  const search = screen.getByRole('searchbox', { name: 'ค้นหา', exact: true });
  await search.fill('Fixture');
  await expect.poll(() => reads.at(-1)).toEqual(['1', 'Fixture', null]);
  await screen.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect(screen.getByRole('link', { name: 'Fixture 2-0', exact: true })).toBeVisible();
  const statusPicker = screen.getByRole('combobox', { name: 'สถานะประกาศ' });
  await statusPicker.selectOption('review');
  await expect(screen.getByRole('alert')).toBeVisible();
  await screen.getByRole('button', { name: 'โหลดใหม่' }).press('Enter');
  await expect(statusPicker).toHaveValue('review');
  await expect(search).toHaveValue('Fixture');
  await expect(screen.getByRole('link', { name: 'Fixture 1-0', exact: true })).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'รอตรวจสอบ', exact: true }).first()).toBeVisible();
  expect(reads.slice(-2)).toEqual(Array(2).fill(['1', 'Fixture', 'review']));
});
