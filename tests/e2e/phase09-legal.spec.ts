import { expect, test } from './phase09-browser-audit';

async function navigatePolicy(page: import('@playwright/test').Page, path: string) {
  await page.goto('/');
  await page.waitForFunction(() => !!(document.querySelector('#__nuxt') as unknown as { __vue_app__?: unknown })?.__vue_app__);
  await page.evaluate(async target => {
    const root = document.querySelector('#__nuxt') as unknown as {
      __vue_app__: { config: { globalProperties: { $router: { push: (path: string) => Promise<unknown> } } } }
    };
    await root.__vue_app__.config.globalProperties.$router.push(target);
  }, path);
}


test('legal pages display effective published policy text and keep unavailable policy out of the index', async ({ page }) => {
  await page.route('**/v1/content/legal/**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    expect(url.searchParams.get('locale')).toBe('th-TH');
    if (url.pathname.endsWith('/terms')) {
      return route.fulfill({
        status: 200,
        json: {
          title: 'ข้อกำหนดฉบับทดสอบ', version: 'fixture-2026-12', effective_at: '2026-12-25T12:00:00Z',
          body: 'ข้อความนโยบายสำหรับทดสอบ <b>แสดงเป็นข้อความ</b>',
        },
      });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await navigatePolicy(page, '/legal/terms');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await expect(page.getByRole('heading', { level: 1, name: 'ข้อกำหนดฉบับทดสอบ' })).toBeVisible();
  await expect(page).toHaveTitle(/ข้อกำหนดฉบับทดสอบ/u);
  await expect(page.getByText('fixture-2026-12')).toBeVisible();
  await expect(page.locator('main time')).toHaveAttribute('datetime', '2026-12-25T12:00:00.000Z');
  await expect(page.getByText('ข้อความนโยบายสำหรับทดสอบ <b>แสดงเป็นข้อความ</b>', { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'นโยบายความเป็นส่วนตัว', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'นโยบายความเป็นส่วนตัว' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/u);
  await retry.click();
  await expect(page.getByRole('status')).toContainText('เอกสารฉบับเผยแพร่ยังไม่พร้อม');
});

test('English legal aliases preserve locale and retry only the requested translation after a temporary failure', async ({ page }) => {
  const locales: string[] = [];
  await page.route('**/v1/content/legal/privacy?*', async (route) => {
    expect(route.request().method()).toBe('GET');
    const locale = new URL(route.request().url()).searchParams.get('locale') ?? '';
    locales.push(locale);
    if (locales.length === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { locale: 'en-US', title: 'Published privacy policy', body: 'Exact approved English fixture text.' } });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await navigatePolicy(page, '/en/privacy');
  await expect(page).toHaveURL(/\/en\/legal\/privacy$/u);
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeEnabled();
  await expect(page.getByRole('alert')).toContainText('Could not load the policy.');
  await retry.focus();
  await expect(retry).toBeFocused();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/u);
  expect(locales).toEqual(['en-US']);
  await retry.press('Enter');
  const title = page.getByRole('heading', { level: 1, name: 'Published privacy policy' });
  await expect(title).toBeFocused();
  await expect(page.locator('.policy-body')).toHaveAttribute('lang', 'en-US');
  await expect(page.getByText('Exact approved English fixture text.')).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  expect(locales).toEqual(['en-US', 'en-US']);
});

test('an English policy URL identifies the unchanged Thai published fallback and excludes it from indexing', async ({ page }) => {
  const locales: string[] = [];
  await page.route('**/v1/content/legal/terms?*', async (route) => {
    const locale = new URL(route.request().url()).searchParams.get('locale') ?? '';
    locales.push(locale);
    if (locale === 'en-US') return route.fulfill({ status: 404, json: {} });
    return route.fulfill({ json: { locale: 'th-TH', title: 'ข้อกำหนดฉบับภาษาไทย', body: 'ข้อความฉบับเผยแพร่ภาษาไทย' } });
  });
  await navigatePolicy(page, '/en/terms');
  await expect(page).toHaveURL(/\/en\/legal\/terms$/u);
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'ข้อกำหนดฉบับภาษาไทย' })).toHaveAttribute('lang', 'th-TH');
  await expect(page.getByText('The published policy is available in Thai.')).toBeVisible();
  await expect(page.locator('.policy-body')).toHaveAttribute('lang', 'th-TH');
  await expect(page.getByText('ข้อความฉบับเผยแพร่ภาษาไทย')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/u);
  expect(locales).toEqual(['en-US', 'th-TH']);
});
