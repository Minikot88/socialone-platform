import { expect, test } from './phase09-browser-audit';

test.use({ locale: 'th-TH' });

test('mobile primary navigation works by keyboard and theme persists across layouts', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('main')).toHaveCount(1);
  const menuButton = page.getByRole('button', { name: 'เปิดเมนู' });
  await expect(menuButton).toBeEnabled();
  await menuButton.press('Enter');
  const primary = page.getByRole('navigation', { name: 'เมนูหลัก' });
  await expect(primary).toBeVisible();
  const news = primary.getByRole('link', { name: 'ข่าวสาร' });
  await news.press('Escape');
  await expect(primary).toBeHidden();
  await expect(menuButton).toBeFocused();
  await menuButton.press('Enter');
  const mobileTheme = primary.getByRole('button', { name: 'ธีมมืด' });
  await mobileTheme.press('Enter');
  await expect(mobileTheme).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/u);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/u);
  await expect(menuButton).toBeEnabled();
  await menuButton.press('Enter');
  await news.press('Enter');
  await expect(page).toHaveURL(/\/news$/u);
  await expect(primary).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktopTheme = page.getByRole('button', { name: 'สลับธีม' });
  await expect(desktopTheme).toHaveAttribute('aria-pressed', 'true');
  await desktopTheme.click();
  await expect(page.locator('html')).toHaveClass(/\blight\b/u);
});

test('the admin support menu can be expanded vertically without clipping controls at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/admin/support');
  const open = page.getByRole('button', { name: 'เมนูผู้ดูแล', exact: true });
  const navigation = page.getByRole('navigation', { name: 'เมนูผู้ดูแล' });
  await expect(navigation).toBeHidden();
  await expect(open).toBeEnabled();
  await open.press('Enter');
  await expect(navigation).toBeVisible();
  const bounds = await navigation.getByRole('link').evaluateAll(links => links.map(link => {
    const { left, right } = link.getBoundingClientRect();
    return { left, right };
  }));
  expect(bounds.length).toBeGreaterThan(10);
  expect(bounds.every(({ left, right }) => left >= 0 && right <= 320)).toBe(true);
  await open.press('Enter');
  await expect(navigation).toBeHidden();
  await expect(open).toBeFocused();
});
