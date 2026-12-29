import { expect, test } from './phase09-browser-audit';
import { selectReferenceTheme, verifyPopulatedLayout } from './v49-viewports';

test('populated cart restores keyboard focus after cancelling or removing an item', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000048';
  const product = 'FixtureCartProduct'.repeat(7);
  const origin = new URL(baseURL!).origin;
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-cart-keyboard', url: origin }]);
  let removals = 0;
  await page.route('**/v1/commerce/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      expect(path).toBe('/v1/commerce/cart');
      return route.fulfill({ json: {
        cart_id: id, currency_code: 'THB', items: removals ? [] : [
          { id, product_name: product, variant_name: 'Fixture standard', quantity: '1', line_total_minor: '5000', available: true },
        ],
      } });
    }
    expect(request.method()).toBe('DELETE');
    expect(path).toBe(`/v1/commerce/cart/${id}/items/${id}`);
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-cart-keyboard');
    removals++;
    return route.fulfill({ json: { removed: true } });
  });

  await page.goto('/cart');
  const steps = page.getByRole('list', { name: 'ขั้นตอนสั่งซื้อ' });
  await expect(steps.locator('[aria-current="step"]')).toHaveText('ตะกร้าสินค้า');
  await expect(steps.getByRole('link')).toHaveCount(0);
  const quantityAction = page.getByRole('button', { name: `แก้จำนวน ${product}` });
  const removeAction = page.getByRole('button', { name: `นำออก ${product}` });
  const cancel = page.getByRole('button', { name: 'ยกเลิก' });
  await expect(page.getByText(product, { exact: true })).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    await quantityAction.scrollIntoViewIfNeeded();
    await expect(quantityAction, label).toBeInViewport();
    await removeAction.scrollIntoViewIfNeeded();
    await expect(removeAction, label).toBeInViewport();
  });
  await quantityAction.press('Enter');
  await expect(page.getByLabel('จำนวนสินค้า')).toBeFocused();
  await cancel.press('Enter');
  await expect(quantityAction).toBeFocused();

  await removeAction.press('Enter');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(removeAction).toBeFocused();
  expect(removals).toBe(0);

  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'ยืนยันนำออก' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'ตะกร้าของคุณว่าง' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ตะกร้าสินค้า' })).toBeFocused();
  expect(removals).toBe(1);
});

test('cart edit session expiry stops writes and returns to the cart after sign-in', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000045';
  const origin = new URL(baseURL!).origin;
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-cart-session-csrf', url: origin }]);
  let attempts = 0;
  await page.route('**/v1/commerce/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET' && path === '/v1/commerce/cart') {
      return route.fulfill({ json: { cart_id: id, currency_code: 'THB',
        items: [{ id, product_name: 'Fixture card', variant_name: 'Standard', quantity: '1', line_total_minor: '5000', available: true }] } });
    }
    expect(request.method()).toBe('PATCH');
    expect(path).toBe(`/v1/commerce/cart/${id}/items/${id}`);
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-cart-session-csrf');
    expect(request.postDataJSON()).toEqual({ quantity: '2' });
    attempts += 1;
    return route.fulfill({ status: attempts === 1 ? 503 : 401, json: {} });
  });
  await page.goto('/cart');
  await page.getByRole('button', { name: 'แก้จำนวน Fixture card' }).press('Enter');
  const input = page.getByLabel('จำนวนสินค้า');
  const save = page.getByRole('button', { name: 'บันทึกจำนวน' });
  await input.fill('2');
  await save.press('Enter');
  await expect(page.getByRole('alert')).toContainText('อัปเดตตะกร้าไม่สำเร็จ');
  await expect(input).toHaveValue('2');
  await save.press('Enter');
  const signIn = page.getByRole('status').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeFocused();
  const destination = new URL((await signIn.getAttribute('href'))!, origin);
  expect(destination.origin).toBe(origin);
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe('/cart');
  await expect(save).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'ตรวจสอบคำสั่งซื้อ' })).toHaveCount(0);
  expect(attempts).toBe(2);
});

test('cart changes, cancellation and quote retry keep checkout read-only', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000001';
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-cart-csrf', url: new URL(baseURL!).origin }]);
  let quantity = '1';
  let updateAttempts = 0;
  let promoAttempts = 0;
  const requestedCodes: string[] = [];
  let removals = 0;
  let removed = false;
  let cartAvailable = true;
  await page.route('**/v1/commerce/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    const total = BigInt(quantity) * 5000n;
    const summary = {
      cart_id: id, market_id: id, currency_code: 'THB',
      subtotal_minor: total.toString(), discount_minor: '0', total_minor: total.toString(),
      items: removed ? [] : [{ id, product_name: 'Fixture card', variant_name: 'Standard', quantity, line_total_minor: total.toString(), available: cartAvailable }],
    };
    if (request.method() === 'GET' && url.pathname.endsWith('/cart')) return send(200, summary);
    if (request.method() === 'GET' && url.pathname.endsWith('/preview')) {
      expect(url.searchParams.get('cartId')).toBe(id);
      // Availability can change between the cart read and the checkout quote.
      const quote = { ...summary, items: summary.items.map(item => ({ ...item, available: false })) };
      const promo = url.searchParams.get('promotionCode');
      if (!promo) return send(200, { ...quote, promotion: null });
      requestedCodes.push(promo);
      if (promo === 'SAVE10' && ++promoAttempts === 1) return send(503, {});
      if (promo !== 'SAVE10') return send(200, { ...quote, promotion: { eligible: false, reason: 'promotion_unavailable' } });
      return send(200, { ...quote, promotion: { eligible: true, reason: 'eligible' }, discount_minor: '1000', total_minor: (total - 1000n).toString() });
    }
    expect(url.pathname).toBe(`/v1/commerce/cart/${id}/items/${id}`);
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-cart-csrf');
    if (request.method() === 'PATCH') {
      expect(request.postDataJSON()).toEqual({ quantity: '2' });
      if (++updateAttempts === 1) return send(503, {});
      quantity = '2';
      return send(200, { id, quantity });
    }
    expect(request.method()).toBe('DELETE');
    removals++;
    removed = true;
    return send(200, { removed: true });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/cart');
  await page.getByRole('button', { name: 'แก้จำนวน Fixture card' }).click();
  const input = page.getByLabel('จำนวนสินค้า');
  await input.fill('0');
  await page.getByRole('button', { name: 'บันทึกจำนวน' }).click();
  await expect(page.getByRole('alert')).toContainText('กรอกจำนวนมากกว่า 0');
  expect(updateAttempts).toBe(0);
  await input.fill('2');
  const save = page.getByRole('button', { name: 'บันทึกจำนวน' });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('อัปเดตตะกร้าไม่สำเร็จ');
  await expect(input).toHaveValue('2');
  await save.click();
  await expect(page.getByText('Standard · จำนวน 2')).toBeVisible();
  await page.getByRole('button', { name: 'นำออก Fixture card' }).click();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  expect(removals).toBe(0);
  const review = page.getByRole('link', { name: 'ตรวจสอบคำสั่งซื้อ' });
  cartAvailable = false;
  await page.reload();
  await expect(page.getByText('แก้ไขหรือนำสินค้าที่ไม่พร้อมจำหน่ายออกก่อนตรวจสอบคำสั่งซื้อ')).toBeVisible();
  await expect(review).toHaveCount(0);
  cartAvailable = true;
  await page.reload();
  await review.click();
  const steps = page.getByRole('list', { name: 'ขั้นตอนสั่งซื้อ' });
  await expect(steps.locator('[aria-current="step"]')).toHaveText('ชำระเงิน');
  await expect(steps.getByRole('link')).toHaveCount(0);
  const amount = page.locator('dl div').filter({ hasText: 'ยอดสุทธิ' });
  await expect(amount).toContainText('100.00');
  const promo = page.getByLabel('รหัสโปรโมชั่น (ถ้ามี)');
  await promo.fill('SAVE10');
  await page.getByRole('button', { name: 'ตรวจสอบรหัส' }).click();
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบยอดไม่ได้');
  await expect(promo).toHaveValue('SAVE10');
  await promo.fill('OTHER99');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect.poll(() => requestedCodes).toEqual(['SAVE10', 'SAVE10']);
  await expect(amount).toContainText('90.00');
  await expect(promo).toHaveValue('OTHER99');
  await expect(page.getByText('สินค้าในตะกร้าบางรายการไม่พร้อมจำหน่าย')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ชำระเงินยังไม่พร้อม' })).toBeDisabled();
  await verifyPopulatedLayout(page);
  await page.getByRole('button', { name: 'ล้างรหัส' }).click();
  await expect(amount).toContainText('100.00');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'ตะกร้าสินค้า', exact: true }).click();
  await page.getByRole('button', { name: 'นำออก Fixture card' }).click();
  await page.getByRole('button', { name: 'ยืนยันนำออก' }).click();
  await expect(page.getByRole('heading', { name: 'ตะกร้าของคุณว่าง' })).toBeVisible();
  expect(removals).toBe(1);
});

test('cart and checkout prompt a signed-out customer without requesting a quote', async ({ page }) => {
  let previews = 0;
  await page.route('**/v1/commerce/**', (route) => {
    if (route.request().url().includes('/checkout/preview')) previews++;
    return route.fulfill({ status: 401, json: {} });
  });
  for (const path of ['/cart', '/checkout']) {
    await page.goto(path);
    const link = page.getByRole('status').getByRole('link', { name: 'เข้าสู่ระบบ' });
    const target = new URL(await link.getAttribute('href') ?? '', page.url());
    expect(target.origin).toBe(new URL(page.url()).origin);
    expect(target.pathname).toBe('/auth/login');
    expect(target.searchParams.get('returnTo')).toBe(path);
  }
  expect(previews).toBe(0);
});

test('empty cart and review show the current step at the reference widths and themes', async ({ page, browserName }, testInfo) => {
  await page.route('**/v1/commerce/**', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    expect(new URL(request.url()).pathname).toBe('/v1/commerce/cart');
    return route.fulfill({ json: { cart_id: null, items: [] } });
  });
  const screens = [
    { id: 48, path: '/cart', label: 'ตะกร้าสินค้า', empty: 'ตะกร้าของคุณว่าง' },
    { id: 49, path: '/checkout', label: 'ชำระเงิน', empty: 'ยังไม่มีสินค้าให้ชำระ' },
  ];
  for (const screen of screens) {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { name: screen.empty, exact: true })).toBeVisible();
    const steps = page.getByRole('list', { name: 'ขั้นตอนสั่งซื้อ' });
    await expect(steps.locator('[aria-current="step"]')).toHaveText(screen.label);
    await expect(steps.getByRole('listitem')).toHaveCount(3);
    if (process.env.SOCIALONE_PHASE09_POPULATED_MATRIX !== '1') continue;
    for (const theme of ['light', 'dark'] as const) {
      await selectReferenceTheme(page, theme);
      for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
        await page.setViewportSize(viewport);
        await expect(steps).toBeInViewport();
        expect(await steps.evaluate(list => list.scrollWidth - list.clientWidth)).toBeLessThanOrEqual(1);
        if (browserName === 'chromium') {
          await page.screenshot({ path: testInfo.outputPath(`${screen.id}-${viewport.width}-${theme}-local.png`) });
        }
      }
    }
  }
});

test('an expired quote focuses sign-in and stops promo actions', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000001';
  const read = { cart_id: id, market_id: id, currency_code: 'THB', subtotal_minor: '5000', discount_minor: '0', total_minor: '5000',
    items: [{ id, product_name: 'Fixture card', variant_name: 'Standard', quantity: '1', line_total_minor: '5000', available: true }] };
  const requests: Array<string | null> = [];
  await page.route('**/v1/commerce/**', route => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/cart')) return route.fulfill({ json: read });
    expect(url.pathname).toBe('/v1/commerce/checkout/preview');
    const promo = url.searchParams.get('promotionCode');
    requests.push(promo);
    return promo ? route.fulfill({ status: 401, json: {} }) : route.fulfill({ json: { ...read, promotion: null } });
  });
  await page.goto('/checkout');
  await expect(page.getByText('ยอดสุทธิ')).toBeVisible();
  await page.getByLabel('รหัสโปรโมชั่น (ถ้ามี)').fill('SAVE10');
  await page.getByRole('button', { name: 'ตรวจสอบรหัส' }).press('Enter');
  const signIn = page.getByRole('status').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeFocused();
  await expect(page.getByRole('button', { name: 'ตรวจสอบรหัส' })).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/auth\/login\?returnTo=(?:%2F|\/)checkout$/u);
  expect(requests).toEqual([null, 'SAVE10']);
});
