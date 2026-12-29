import type { Locator } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

for (const width of [390, 1440]) {
  test(`shared navigation preserves language and keyboard behavior at ${width}px`, async ({ page }) => {
    const mobile = width < 701;
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/v1/**', route => {
      expect(route.request().method()).toBe('GET');
      return route.fulfill({ json: { data: [], total: 0 } });
    });

    const start = '/auth/login?returnTo=%2Faccount';
    await page.goto(start);
    const document = page.locator('html');
    const main = page.getByRole('main');
    await expect(document).toHaveAttribute('lang', 'th');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'ข้ามไปยังเนื้อหาหลัก' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.hash === '#main-content');
    await expect(main).toBeFocused();

    const menu = page.getByRole('button', { name: 'เปิดเมนู', exact: true });
    await expect(menu).toBeEnabled();
    await menu.press('Enter');
    const preferences = page.getByRole('navigation', { name: 'เปิดเมนู', exact: true });
    const english = preferences.getByRole('link', { name: 'Switch language to English', exact: true });
    await expect(english).toHaveAttribute('hreflang', 'en');
    await english.press('Enter');
    await expect(page).toHaveURL(url =>
      url.pathname === '/en/auth/login' && url.searchParams.get('returnTo') === '/account');
    await expect(document).toHaveAttribute('lang', 'en');
    await expect(main).toHaveAttribute('lang', 'th');
    const heading = main.getByRole('heading', { level: 1, name: 'Sign in', exact: true });
    await expect(heading).toBeVisible();
    expect(await heading.evaluate(node => node.closest('[lang]')?.getAttribute('lang'))).toBe('en');

    const search = page.getByRole('searchbox', { name: 'Search games and products' });
    if (mobile) {
      const toggle = page.getByRole('button', { name: /^(Open|Close) search$/u });
      await expect(toggle).toBeEnabled();
      await toggle.press('Enter');
      await expect(search).toBeFocused();
      await search.press('Escape');
      await expect(toggle).toBeFocused();
      await toggle.press('Enter');
    } else {
      const navigation = page.getByRole('navigation', { name: 'Main navigation' });
      await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/en');
    }
    await expect(search).toBeEnabled();
    await search.fill('  fixture game  ');
    await search.press('Enter');
    await expect(page).toHaveURL(url =>
      url.pathname === '/en/search' && url.searchParams.get('q') === 'fixture game');
    if (mobile) await expect(main).toBeFocused();
  });
}

function luminance(color: string) {
  const channels = color.match(/\d+/gu)?.map(Number) ?? [];
  if (channels.length !== 3) throw new Error(`Expected opaque sRGB color, received ${color}`);
  return channels.map(channel => channel / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * ([0.2126, 0.7152, 0.0722][index] ?? 0), 0);
}

function contrastRatio(foreground: string, background: string) {
  const endpoints = [luminance(foreground), luminance(background)];
  return (Math.max(...endpoints) + 0.05) / (Math.min(...endpoints) + 0.05);
}

async function expectTextContrast(locator: Locator, pseudo: '::placeholder' | null = null) {
  await expect(locator).toBeVisible();
  const [foreground, background] = await locator.evaluate((node, part) => {
    const foreground = getComputedStyle(node, part).color;
    for (let current: Element | null = node; current; current = current.parentElement) {
      const background = getComputedStyle(current).backgroundColor;
      if (background.startsWith('rgb(')) return [foreground, background];
      if (background !== 'rgba(0, 0, 0, 0)') throw new Error('Translucent background is outside this contrast check');
    }
    throw new Error('No opaque background found');
  }, pseudo) as [string, string];
  expect(contrastRatio(foreground, background), `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`shared search and primary CTAs meet normal-text contrast in ${colorScheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme });
    await page.goto('/auth/session-expired');
    const document = page.locator('html');
    await expect(document).toHaveClass(/\blight\b/u);
    if (colorScheme === 'dark') {
      const menu = page.getByRole('button', { name: 'เปิดเมนู', exact: true });
      await expect(menu).toBeEnabled();
      await menu.press('Enter');
      const preferences = page.getByRole('navigation', { name: 'เปิดเมนู', exact: true });
      const darkMode = preferences.getByRole('button', { name: 'โหมดมืด', exact: true });
      await expect(darkMode).toHaveAttribute('aria-pressed', 'false');
      await darkMode.press('Enter');
      await expect(darkMode).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'ปิดเมนู', exact: true }).press('Enter');
    }
    const themeClass = new RegExp(`\\b${colorScheme}\\b`);
    await expect(document).toHaveClass(themeClass);
    const main = page.getByRole('main');
    await expectTextContrast(page.getByRole('searchbox', { name: 'ค้นหาเกมและสินค้า' }), '::placeholder');
    await expectTextContrast(main.getByText('เข้าสู่ระบบใหม่เพื่อดำเนินการต่อ', { exact: true }));
    await expectTextContrast(main.getByRole('link', { name: 'เข้าสู่ระบบใหม่', exact: true }));
    await page.goto('/faq');
    await expect(document).toHaveClass(themeClass);
    await expectTextContrast(main.getByRole('link', { name: 'สร้างคำร้อง', exact: true }));
  });
}

test('global search keyboard focus is distinguishable and the English login breadcrumb is in English', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/auth/login');

  const header = page.getByRole('banner');
  const searchInput = header.getByRole('searchbox', { name: 'Search games and products' });
  const submitSearch = header.getByRole('button', { name: 'Search', exact: true });
  await expect(searchInput).toBeEnabled();
  await header.getByRole('link', { name: 'SocialOne home' }).focus();

  for (const [control, label] of [[searchInput, 'search input'], [submitSearch, 'search submit']] as const) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
    const ring = await control.evaluate(node => {
      const style = getComputedStyle(node);
      const background = style.backgroundColor === 'rgba(0, 0, 0, 0)' && node.parentElement
        ? getComputedStyle(node.parentElement).backgroundColor : style.backgroundColor;
      return {
        visible: node.matches(':focus-visible') && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
        foreground: style.outlineColor,
        background,
      };
    });
    expect.soft(ring.visible, `${label} shows a keyboard focus outline`).toBe(true);
    expect.soft(contrastRatio(ring.foreground, ring.background),
      `${label} focus: ${ring.foreground} on ${ring.background}`).toBeGreaterThanOrEqual(3);
  }

  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
  await expect(breadcrumb.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  expect.soft(await breadcrumb.evaluate(node => node.closest('[lang]')?.getAttribute('lang')),
    'English breadcrumb language').toBe('en');
});
