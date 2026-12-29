import { expect, test } from './phase09-browser-audit';

test.use({ locale: 'th-TH' });

test('the header search field and button retain distinct keyboard focus in the rounded form', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/auth/login');
  const banner = page.getByRole('banner');
  const search = banner.getByRole('search');
  const searchToggle = banner.getByRole('button', { name: /ช่องค้นหา/u });
  const input = search.getByRole('searchbox', { name: 'ค้นหาเกมและสินค้า' });
  const submit = search.getByRole('button', { name: 'ค้นหา', exact: true });
  await expect(searchToggle).toBeEnabled();
  await expect(search).toBeHidden();
  await banner.getByRole('link', { name: 'SocialOne หน้าแรก' }).press('Tab');
  await expect(searchToggle).toBeFocused();
  await searchToggle.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'solid');
  await expect(input).toHaveCSS('outline-color', 'rgb(240, 246, 255)');
  await expect(input).toHaveCSS('outline-offset', '-3px');
  await input.press('Tab');
  await expect(submit).toBeFocused();
  await expect(submit).toHaveCSS('outline-style', 'solid');
  await expect(submit).toHaveCSS('outline-offset', '-3px');
  await submit.press('Escape');
  await expect(searchToggle).toBeFocused();
  await expect(searchToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(search).toBeHidden();
});

test('mobile search and navigation close each other and search focuses the results', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const responses = new Set<string>();
  await page.route('**/v1/**', route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(request.method()).toBe('GET');
    expect(url.searchParams.get('q')).toBe('fixture game');
    responses.add(url.pathname);
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto('/auth/login');
  const banner = page.getByRole('banner');
  const searchToggle = banner.getByRole('button', { name: /ช่องค้นหา/u });
  const menuToggle = banner.getByRole('button', { name: /^(เปิด|ปิด)เมนู$/u });
  await expect(searchToggle).toBeEnabled();
  await menuToggle.press('Enter');
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
  await searchToggle.press('Enter');
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(searchToggle).toHaveAttribute('aria-expanded', 'true');
  await menuToggle.press('Enter');
  await expect(searchToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
  await searchToggle.press('Enter');
  const input = banner.getByRole('searchbox', { name: 'ค้นหาเกมและสินค้า' });
  await expect(input).toBeFocused();
  await input.fill('  fixture game  ');
  await input.press('Enter');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'ผลการค้นหา' })).toBeVisible();
  await expect(main).toBeFocused();
  expect(new URL(page.url()).searchParams.get('q')).toBe('fixture game');
  await expect(searchToggle).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => [...responses].sort()).toEqual([
    '/v1/catalog/products', '/v1/digital/memberships', '/v1/digital/mobile/products',
    '/v1/digital/prepaid/cards', '/v1/marketplace/gear', '/v1/marketplace/listings', '/v1/social/services',
  ]);
});

test('the mobile homepage category strip reveals a focused utility link and closes on navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/v1/digital/prepaid/cards?*', route => route.fulfill({ json: { data: [], total: 0 } }));
  await page.route('**/v1/catalog/markets', route => route.fulfill({ json: [] }));
  await page.route('**/v1/catalog/products?*', route => route.fulfill({ json: { data: [], total: 0 } }));
  await page.route('**/v1/content/activities/homepage/slider?*', route => route.fulfill({ json: { data: [] } }));
  await page.goto('/');
  const categories = page.getByRole('navigation', { name: 'หมวดหมู่หน้าร้าน' });
  const menu = page.getByRole('button', { name: 'เปิดเมนู' });
  await expect(menu).toBeEnabled();
  await expect(categories.getByRole('link', { name: 'เติมเกม', exact: true })).toBeVisible();
  await menu.press('Enter');
  await expect(page.getByRole('navigation', { name: 'เปิดเมนู' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  const prepaid = categories.getByRole('link', { name: 'บัตรเติมเงิน', exact: true });
  await prepaid.focus();
  await expect(prepaid).toBeFocused();
  await expect.poll(() => prepaid.evaluate(link => {
    const rect = link.getBoundingClientRect();
    const nav = link.closest('nav')!.getBoundingClientRect();
    return rect.left >= nav.left - 1 && rect.right <= nav.right + 1;
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await prepaid.press('Enter');
  await expect(page).toHaveURL(/\/utility\/prepaid$/);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'บัตรเติมเงิน', exact: true })).toBeVisible();
  await expect(main).toBeFocused();
  await expect(page.getByRole('button', { name: 'เปิดเมนู' })).toHaveAttribute('aria-expanded', 'false');
});

test('activating a mobile header link moves focus to main even on the current route', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/v1/digital/mobile/products?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [], total: 0 } });
  });
  await page.goto('/auth/login');
  const main = page.getByRole('main');
  const menu = page.getByRole('navigation', { name: 'หมวดหมู่หน้าร้าน' });
  const open = page.getByRole('button', { name: 'เปิดเมนู' });
  await expect(open).toBeEnabled();
  const account = page.locator('header details.account-menu > summary');
  await account.press('Enter');
  await page.locator('header details.account-menu').getByRole('link', { name: 'เข้าสู่ระบบ', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/auth\/login$/);
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(main).toBeFocused();

  await open.press('Enter');
  await menu.getByRole('link', { name: 'เติมเงินมือถือ', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/utility\/mobile$/);
  await expect(main.getByRole('heading', { name: 'เติมเงินมือถือ', exact: true })).toBeVisible();
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(main).toBeFocused();
});

test('utility routes appear in desktop primary navigation and footer', async ({ page }) => {
  await page.setViewportSize({ width: 701, height: 900 });
  await page.route('**/v1/digital/prepaid/cards?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [], total: 0 } });
  });
  await page.goto('/auth/login');
  const menu = page.getByRole('navigation', { name: 'เมนูหลัก' });
  const footer = page.getByRole('contentinfo');
  for (const area of [menu, footer]) {
    await expect(area.getByRole('link', { name: 'เติมเงินมือถือ', exact: true })).toHaveAttribute('href', '/utility/mobile');
    await expect(area.getByRole('link', { name: 'บัตรเติมเงิน', exact: true })).toHaveAttribute('href', '/utility/prepaid');
  }
  const prepaid = menu.getByRole('link', { name: 'บัตรเติมเงิน', exact: true });
  await prepaid.focus();
  await expect(prepaid).toBeFocused();
  await expect.poll(() => prepaid.evaluate(link => {
    const item = link.getBoundingClientRect();
    const nav = link.closest('nav')!.getBoundingClientRect();
    return item.left >= nav.left - 1 && item.right <= nav.right + 1;
  })).toBe(true);
  await footer.getByRole('link', { name: 'บัตรเติมเงิน', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/utility\/prepaid$/);
  await expect(page.getByRole('heading', { name: 'บัตรเติมเงิน', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'บัตรเติมเงิน', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(701);
});

test('selected desktop and mobile navigation labels remain readable in dark mode', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nuxt-color-mode', 'dark'));
  await page.route('**/v1/digital/mobile/products?*', route => route.fulfill({ json: { data: [], total: 0 } }));
  await page.route('**/v1/commerce/orders/me?*', route => route.fulfill({ status: 401, json: {} }));

  for (const [width, path, label, nav] of [
    [1024, '/utility/mobile', 'เติมเงินมือถือ', 'เมนูหลัก'],
    [320, '/orders', 'คำสั่งซื้อ', 'เมนูด้านล่าง'],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    const link = page.getByRole('navigation', { name: nav, exact: true }).getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute('aria-current', 'page');
    const contrast = await link.evaluate(element => {
      function luminance(color: string) {
        const rgb = color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
        return rgb.reduce((value, component, index) => {
          const srgb = component / 255;
          const linear = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
          return value + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0);
        }, 0);
      }
      const text = luminance(getComputedStyle(element).color);
      const surface = luminance(getComputedStyle(element.closest('nav')!).backgroundColor);
      return (Math.max(text, surface) + 0.05) / (Math.min(text, surface) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  }
});

test('V49 shared mobile shortcuts match the reference and preserve navigation locale at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/en/social');
  const banner = page.getByRole('banner');
  const cart = banner.getByRole('link', { name: 'Shopping cart' });
  await expect(cart).toBeVisible();
  await expect(cart).toHaveAttribute('href', '/en/cart');
  const account = banner.locator('details.account-menu > summary');
  await expect(account).toHaveAttribute('aria-label', 'My account');
  await account.press('Enter');
  await expect(banner.getByRole('link', { name: 'Account overview' })).toHaveAttribute('href', '/en/account');
  await expect(banner.locator('.account-menu-panel a[href="/en/notifications"]')).toBeVisible();
  await account.press('Enter');
  const categories = banner.getByRole('navigation', { name: 'Store categories' });
  await expect(categories.getByRole('link', { name: 'Social media' })).toHaveAttribute('aria-current', 'page');
  const bottom = page.getByRole('navigation', { name: 'Bottom navigation' });
  await expect(bottom.getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/en/orders');
  await expect(bottom.getByRole('link', { name: 'Favorites' })).toHaveAttribute('href', '/en/favorites');
  const menu = banner.getByRole('button', { name: 'Open menu' });
  await expect(menu).toBeEnabled();
  await menu.press('Enter');
  await expect(banner.getByRole('link', { name: 'Help center' })).toHaveAttribute('href', '/en/help');
  await banner.getByRole('button', { name: 'Close menu' }).press('Escape');
  await expect(menu).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await cart.press('Enter');
  await expect(page).toHaveURL(/\/en\/cart$/u);
  await expect(cart).toHaveAttribute('aria-current', 'page');
});
