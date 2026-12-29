import { expect, test } from './phase09-browser-audit';
import type { Page } from '@playwright/test';
import { verifyPopulatedLayout } from './v49-viewports';

async function openGameReview(page: Page, id: string) {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async (path) => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
    };
    await root.__vue_app__.config.globalProperties.$router.push(path);
  }, `/games/${id}/review?variant=fixture-package`);
  return page.locator('[data-v49-screen="9"]');
}

test('game review distinguishes an unpublished game from a retryable error', async ({ page }) => {
  await page.route('**/v1/games/fixture-unavailable-game', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ status: 404, json: {} });
  });
  const screen = await openGameReview(page, 'fixture-unavailable-game');
  await expect(screen.getByRole('alert')).toContainText('ไม่พบเกมที่เผยแพร่');
  await expect(screen.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
  await expect(screen.getByRole('link', { name: 'กลับไปยังรายการเกม' })).toHaveAttribute('href', '/catalog/game-topup');
});

test('game review keeps keyboard focus through retry and shows the exact published package', async ({ page }) => {
  const name = 'FixturePackageName'.repeat(7);
  let attempts = 0;
  await page.route('**/v1/games/fixture-review-game', route => {
    expect(route.request().method()).toBe('GET');
    if (++attempts < 3) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { id: 'fixture-review-game', name: 'Fixture game',
      fromCatalogProductVariantsProductId: [{ id: 'fixture-package', name,
        fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '9007199254740993' }] }],
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  const screen = await openGameReview(page, 'fixture-review-game');
  const retry = screen.getByRole('button', { name: 'ลองอีกครั้ง' });
  await retry.press('Enter');
  await expect.poll(() => attempts).toBe(2);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(screen.getByRole('heading', { name: 'ตรวจสอบรายการเติมเกม' })).toBeFocused();
  await expect(screen.getByText(name, { exact: true })).toBeVisible();
  await expect(screen.locator('.review-product').getByText(/90,071,992,547,409\.93/)).toBeVisible();
  await expect(screen.locator('.review-main').getByRole('link', { name: 'กลับไปแก้ไขข้อมูล' })).toHaveAttribute('href', '/games/fixture-review-game');
  expect(attempts).toBe(3);
  await verifyPopulatedLayout(page);
});

test('uses game-specific server validation before reviewing the published package', async ({ page }, testInfo) => {
  const product = {
    id: 'fixture-game', name: 'เกมทดสอบ', slug: 'fixture-game',
    fromCatalogProductVariantsProductId: [
      { id: 'fixture-package', name: 'แพ็กเกจทดสอบ', fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: '1599' }] },
    ],
  };
  const fields = [
    { field_key: 'player_id', label: 'UID ผู้เล่น', value_type: 'text', required: true },
    { field_key: 'server_id', label: 'รหัสเซิร์ฟเวอร์', value_type: 'text', required: true },
  ];
  let attempts = 0;
  await page.route('**/v1/catalog/variants/fixture-package/availability', route => route.fulfill({ json: { available: true, stock_available: null } }));
  await page.route('**/v1/games/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (request.method() === 'GET' && path.endsWith('/games/fixture-game')) return send(200, product);
    if (request.method() === 'GET' && path.endsWith('/fixture-game/packages/fixture-package/input-requirements')) return send(200, { fields });
    if (request.method() === 'POST' && path.endsWith('/fixture-game/packages/fixture-package/input-validation')) {
      const input = request.postDataJSON();
      expect(input).toEqual({ player_id: '00123', server_id: attempts === 0 ? 'invalid' : '001' });
      attempts++;
      if (attempts === 1) return send(200, { valid: false, errors: { server_id: 'ไม่พบเซิร์ฟเวอร์ที่เปิดใช้' } });
      if (attempts === 2) return send(503, {});
      return send(200, { valid: true, errors: {} });
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/games/fixture-game');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  const uid = page.getByLabel('UID ผู้เล่น');
  const server = page.getByLabel('รหัสเซิร์ฟเวอร์');
  const reviewLink = page.getByRole('link', { name: 'ตรวจสอบรายการเติมเกม' });
  const submit = page.getByRole('button', { name: 'ตรวจสอบข้อมูล' });
  await expect(uid).toBeEnabled();
  await uid.fill('00123');
  await server.fill('invalid');
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('ไม่พบเซิร์ฟเวอร์ที่เปิดใช้');
  await expect(server).toBeFocused();
  await expect(server).toHaveAttribute('aria-invalid', 'true');
  await expect(server).toHaveAccessibleDescription(/ไม่พบเซิร์ฟเวอร์ที่เปิดใช้/u);
  await expect(uid).not.toHaveAttribute('aria-invalid', 'true');
  await expect(reviewLink).toHaveCount(0);
  await server.fill('001');
  await expect(server).not.toHaveAttribute('aria-invalid', 'true');
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบข้อมูลไม่สำเร็จ');
  await expect(uid).toHaveValue('00123');
  await expect(server).toHaveValue('001');
  await submit.click();
  await expect(reviewLink).toBeVisible();
  await expect(reviewLink).toHaveAttribute('href', '/games/fixture-game/review?variant=fixture-package');
  await verifyPopulatedLayout(page, async label => {
    await expect(uid, label).toBeVisible();
    await expect(reviewLink, label).toBeVisible();
  });
  await reviewLink.click();
  await expect(page.getByRole('heading', { name: 'ตรวจสอบรายการเติมเกม' })).toBeVisible();
  await expect(page.locator('.review-product').getByText(/15\.99/u)).toBeVisible();
  await expect(page.getByText('00123', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  if (testInfo.project.name === 'chromium' && process.env.SOCIALONE_CAPTURE_VISUAL === '1') {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: testInfo.outputPath('light-390-9.png'), fullPage: true });
  }
  await page.locator('.review-main').getByRole('link', { name: 'กลับไปแก้ไขข้อมูล' }).click();
  await expect(uid).toHaveValue('00123');
  await expect(server).toHaveValue('001');
  expect(attempts).toBe(3);
});

test('opens the published UID guide and shows real order-state fields from fixtures', async ({ page }) => {
  const game = { id: '10000000-0000-4000-8000-000000000009', slug: 'fixture-guided-game', product_type: 'game', name: 'เกมคู่มือทดสอบ' };
  const longGuideTitle = 'FindUIDInYourGameProfile'.repeat(7);
  let guideReads = 0;
  await page.route('**/v1/games/**', route => route.fulfill({ status: 200, json: { ...game, fromCatalogProductVariantsProductId: [] } }));
  await page.route('**/v1/catalog/products/' + game.id, route => route.fulfill({ status: 200, json: game }));
  await page.route('**/v1/content/activities/games/**', route => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    expect(url.pathname).toBe(`/v1/content/activities/games/${game.id}`);
    expect(url.searchParams.get('type')).toBe('guide');
    expect(url.searchParams.get('category')).toBe('uid');
    if (++guideReads === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ status: 200, json: { data: [
      { id: 'fixture-guide', body: { title: 'UID ในโปรไฟล์', content: 'เปิดโปรไฟล์ในเกมทดสอบ' } },
      { id: 'fixture-long-title', body: { title: longGuideTitle, content: 'ตรวจสอบ UID ให้ตรงกับบัญชีก่อนยืนยัน' } },
    ] } });
  });
  await page.route('**/v1/commerce/orders/me/**', route => {
    expect(route.request().method()).toBe('GET');
    const status = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({ status: 200, json: { id: status, order_number: 'SO-GAME-FIXTURE', status, currency_code: 'THB', total_minor: '500', created_at: '2026-12-25T12:00:00Z' } });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/games/' + game.id);
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByRole('link', { name: 'วิธีค้นหา UID' }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดคู่มือไม่สำเร็จ');
  await retry.click();
  await expect(page.getByRole('heading', { name: 'UID ในโปรไฟล์' })).toBeVisible();
  const longHeading = page.getByRole('heading', { name: longGuideTitle });
  await expect(longHeading).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    const fits = await longHeading.evaluate(element => element.scrollWidth <= element.clientWidth + 1);
    expect(fits, 'The long published guide title wraps: ' + label).toBe(true);
  });
  await expect(page.getByText('เปิดโปรไฟล์ในเกมทดสอบ')).toBeVisible();
  await expect(page.getByRole('link', { name: 'กลับไปหน้ารายละเอียดเกม' })).toHaveAttribute('href', `/games/${game.id}`);
  for (const [status, label] of [['processing', 'กำลังตรวจสอบรายการ'], ['completed', 'ดำเนินการสำเร็จ'], ['failed', 'ไม่สามารถดำเนินการรายการ']]) {
    await page.goto('/orders/status/' + status);
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'ขอความช่วยเหลือ' })).toHaveAttribute('href', '/support/new');
});
