import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const games = Array.from({ length: 8 }, (_, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, slug: `fixture-home-game-${index + 1}`, name: `เกมทดสอบ ${index + 1}`,
  description: 'แพ็กเกจเกมสำหรับทดสอบหน้าร้าน', product_type: 'game',
  fromCatalogProductVariantsProductId: index === 0 ? [{
    id: 'fixture-home-package', name: 'แพ็กเกจทดสอบ', fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '1999' }],
  }] : [],
}));

async function openHome(page: Page, count: number) {
  await page.route('**/v1/catalog/markets', route => route.fulfill({ json: [] }));
  await page.route('**/v1/content/activities/homepage/slider?*', route => route.fulfill({ json: { data: [] } }));
  await page.route('**/v1/games/featured?*', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const params = new URL(request.url()).searchParams;
    expect(params.get('sort')).toBe('newest');
    return route.fulfill({ json: { data: games.slice(0, count), page: 1, pageSize: 10, total: count } });
  });
  await page.goto('/help');
  await page.getByRole('banner').getByRole('link', { name: 'SocialOne หน้าแรก', exact: true }).click();
  await expect(page).toHaveURL(/\/$/u);
  return page.getByRole('region', { name: 'เติมเกมแนะนำ', exact: true });
}

async function setDarkTheme(page: Page) {
  await page.locator('button[aria-controls="storefront-more-menu"]:visible').click();
  await page.getByRole('button', { name: 'โหมดมืด', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/u);
}

test('Homepage featured games fit a single navigable row and keep real product navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(`**/v1/games/${games[0].id}`, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: games[0] });
  });
  const section = await openHome(page, games.length);
  const rail = section.getByRole('region', { name: 'รายการเกมแนะนำ' });
  const previous = section.getByRole('button', { name: 'เกมก่อนหน้า' });
  const next = section.getByRole('button', { name: 'เกมถัดไป' });
  await expect(rail.getByRole('link')).toHaveCount(games.length);
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await section.scrollIntoViewIfNeeded();

  const layout = await rail.evaluate(element => {
    const cards = Array.from(element.querySelectorAll('a'));
    const art = cards[0]?.querySelector('.product-art')?.getBoundingClientRect();
    return {
      rows: new Set(cards.map(card => Math.round(card.getBoundingClientRect().top))).size,
      artRatio: art ? art.width / art.height : 0,
      overflow: element.scrollWidth - element.clientWidth,
      pageWidth: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
      behavior: getComputedStyle(element).scrollBehavior,
    };
  });
  expect(layout.rows).toBe(1);
  expect(layout.artRatio).toBeCloseTo(1.63, 2);
  expect(layout.overflow).toBeGreaterThan(0);
  expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewport);
  expect(layout.behavior).toBe('auto');

  await next.press('Enter');
  await expect(previous).toBeEnabled();
  await rail.press('End');
  await expect(next).toBeDisabled();
  await rail.press('Home');
  await expect(previous).toBeDisabled();
  await rail.press('ArrowRight');
  await expect(previous).toBeEnabled();
  await rail.press('ArrowLeft');
  await expect(previous).toBeDisabled();

  const card = rail.getByRole('link', { name: /เกมทดสอบ 1/u });
  await expect(card).toContainText('฿19.99');
  await expect(card).toHaveAttribute('href', `/games/${games[0].id}`);
  await card.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/games/${games[0].id}$`, 'u'));
  await expect(page.getByRole('heading', { name: games[0].name })).toBeVisible();
});

test('Homepage hides game rail controls when a single real item fits', async ({ page }) => {
  const section = await openHome(page, 1);
  const rail = section.getByRole('region', { name: 'รายการเกมแนะนำ' });
  await expect(rail.getByRole('link', { name: /เกมทดสอบ 1/u })).toBeVisible();
  await expect(section.getByRole('button', { name: 'เกมก่อนหน้า' })).toHaveCount(0);
  await expect(section.getByRole('button', { name: 'เกมถัดไป' })).toHaveCount(0);
  await expect(rail).not.toHaveAttribute('tabindex', '0');
  await expect(section.getByRole('link', { name: /ดูเกมทั้งหมด/u })).toHaveAttribute('href', '/catalog/game-topup');
  await verifyPopulatedLayout(page);
});

test('Homepage featured price and section label use the V49 dark-theme colour', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const section = await openHome(page, 1);
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/u);
  await setDarkTheme(page);
  await expect(section.getByText('฿19.99')).toHaveCSS('color', 'rgb(167, 204, 245)');
  await expect(section.getByRole('heading', { name: 'เติมเกมแนะนำ', exact: true })).toHaveCSS('color', 'rgb(237, 244, 252)');
});

test('Homepage uses the navy palette for primary actions and readable section cues in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openHome(page, 1);
  await setDarkTheme(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'เริ่มเติมเกม' })).toHaveCSS('background-color', 'rgb(32, 91, 156)');
  const search = main.getByLabel('ค้นหาเกม บริการ หรือกิจกรรม', { exact: true });
  await search.fill('Fixture game');
  await expect(main.getByRole('button', { name: 'ค้นหา', exact: true })).toHaveCSS('background-color', 'rgb(32, 91, 156)');
  await expect(search).toHaveCSS('outline-style', 'solid');
  await expect(search).toHaveCSS('outline-color', 'rgb(167, 204, 245)');
  await expect(main.getByRole('heading', { name: 'เลือกบริการที่ต้องการ' })).toHaveCSS('color', 'rgb(237, 244, 252)');
});
