import { expect, test } from './phase09-browser-audit';

const actor = 'fixture-order-owner'.padEnd(43, 'x');
const other = 'fixture-other-customer'.padEnd(43, 'y');
const shownAt = '2026-12-27T06:00:00.000Z';
const pathFor = (screen: number) => '10000000-0000-4000-8000-' + String(screen).padStart(12, '0');

for (const scenario of [
  { screen: 10, state: 'processing', label: 'Processing' },
  { screen: 11, state: 'completed', label: 'Completed' },
  { screen: 12, state: 'failed', label: 'Failed' },
]) {
  test(`renders localized owned order status #${scenario.screen} with scoped navigation`, async ({ page, context, baseURL }) => {
    const id = scenario.screen === 11 ? '10000000-abcd-4000-8000-000000000011' : pathFor(scenario.screen);
    const number = 'SO-STATUS-' + scenario.screen + '-' + '0123456789'.repeat(6);
    const reads: string[] = [];
    await context.addCookies([{ name: 'session', value: actor, url: baseURL!, httpOnly: true }]);
    await page.route('**/v1/**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      expect(url.origin).toBe(baseURL);
      expect(request.method()).toBe('GET');
      expect(url.pathname).toBe('/v1/commerce/orders/me/' + id);
      reads.push(url.pathname);
      if (!(await context.cookies(baseURL)).some(cookie => cookie.name === 'session' && cookie.value === actor)) {
        return route.fulfill({ status: 404, json: { message: 'fixture-private-foreign-reason' } });
      }
      return route.fulfill({ json: {
        id, order_number: number, status: scenario.state,
        currency_code: 'THB', total_minor: '5500', created_at: shownAt,
        fromCommerceOrderStatusHistoryOrderId: [{ new_status: scenario.state, created_at: shownAt, reason: 'fixture-internal-history-note' }],
      } });
    });
    const orderPath = '/en/orders/status/' + (scenario.screen === 11 ? id.toUpperCase() : id);
    await page.goto(orderPath);
    const screen = page.locator('[data-v49-screen-id="' + scenario.screen + '"]');
    await expect(screen.getByRole('heading', { level: 1, name: scenario.label + ' status' })).toBeVisible();
    const timeline = screen.getByRole('list', { name: 'Order status history' });
    const numberText = screen.getByText(number + ' · Current status', { exact: true });
    const actions = screen.getByRole('navigation', { name: 'Order', exact: true });
    const details = actions.getByRole('link', { name: 'Order details' });
    await expect(numberText).toBeVisible();
    await expect(timeline).toContainText(scenario.label);
    await expect(timeline.locator('time')).toHaveAttribute('datetime', shownAt);
    await expect(timeline.locator('time')).toContainText('Dec');
    await expect(details).toHaveAttribute('href', '/en/orders/' + id);
    await expect(actions.getByRole('link', { name: 'Order history', exact: true })).toHaveAttribute('href', '/en/orders');
    await expect(actions.getByRole('link', { name: 'Get help' })).toHaveAttribute('href', '/en/support/new');
    await expect(page.locator('main')).not.toContainText('fixture-internal-history-note');

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
      expect(await numberText.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    }

    await context.addCookies([{ name: 'session', value: other, url: baseURL!, httpOnly: true }]);
    await page.reload();
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Order not found.');
    await expect(page.getByRole('link', { name: 'Order details' })).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Order status history' })).toHaveCount(0);
    await expect(alert.getByRole('link', { name: 'Get help' })).toHaveAttribute('href', '/en/support/new');
    await expect(page.locator('main')).not.toContainText(number);
    await expect(alert).not.toContainText('fixture-private-foreign-reason');
    expect(reads).toEqual(Array(2).fill('/v1/commerce/orders/me/' + id));
  });
}

test('repeated status read failure restores focus and an expired session keeps the locale return path', async ({ page, context, baseURL }) => {
  const id = pathFor(10);
  const orderPath = '/en/orders/status/' + id;
  await context.addCookies([{ name: 'session', value: actor, url: baseURL!, httpOnly: true }]);
  let reads = 0;
  await page.route('**/v1/**', async route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).pathname).toBe('/v1/commerce/orders/me/' + id);
    if (!(await context.cookies(baseURL)).some(cookie => cookie.name === 'session' && cookie.value === actor)) {
      return route.fulfill({ status: 401, json: {} });
    }
    if (++reads < 3) return route.fulfill({ status: 503, json: { message: 'fixture-private-outage' } });
    return route.fulfill({ json: { id, order_number: 'SO-RECOVER-10', status: 'processing' } });
  });
  await page.goto(orderPath);
  const heading = page.getByRole('main').getByRole('heading', { level: 1 });
  const alert = page.getByRole('alert');
  const retry = alert.getByRole('button', { name: 'Try again' });
  await expect(alert).toContainText('Could not load the order status.');
  await expect(heading).toHaveText('Track order status');
  await expect(retry).toBeEnabled();
  await retry.press('Enter');
  await expect.poll(() => reads).toBe(2);
  await expect(alert).toBeFocused();
  await expect(alert).not.toContainText('fixture-private-outage');
  await retry.press('Enter');
  await expect(page.getByText('SO-RECOVER-10 · Current status', { exact: true })).toBeVisible();
  await expect(heading).toHaveText('Processing status');
  await expect(heading).toBeFocused();
  expect(reads).toBe(3);

  await context.clearCookies({ name: 'session' });
  await page.reload();
  const login = alert.getByRole('link', { name: 'Sign in', exact: true });
  await expect(login).toBeVisible();
  const target = new URL((await login.getAttribute('href'))!, baseURL);
  expect(target.origin).toBe(baseURL);
  expect(target.pathname).toBe('/en/auth/login');
  expect(target.searchParams.get('returnTo')).toBe(orderPath);
  await expect(page.locator('main')).not.toContainText('SO-RECOVER-10');
});

test('a response for a different order never opens that order or displays its history', async ({ page, baseURL }) => {
  const requested = pathFor(10);
  const incorrect = pathFor(11);
  await page.route('**/v1/**', route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).origin).toBe(baseURL);
    expect(new URL(route.request().url()).pathname).toBe('/v1/commerce/orders/me/' + requested);
    return route.fulfill({ json: { id: incorrect, order_number: 'SO-FIXTURE-OTHER-ORDER', status: 'completed' } });
  });
  await page.goto('/orders/status/' + requested);
  await expect(page.getByRole('alert')).toContainText('ไม่พบคำสั่งซื้อ');
  await expect(page.locator('main')).not.toContainText('SO-FIXTURE-OTHER-ORDER');
  await expect(page.getByRole('link', { name: 'รายละเอียดคำสั่งซื้อ' })).toHaveCount(0);
});
