import { expect, test } from './phase09-browser-audit';
import { selectReferenceTheme, v49Viewports } from './v49-viewports';

for (const locale of ['th', 'en'] as const) {
  test(`notification preferences shell fits and keyboard navigation stays visible in ${locale}`, async ({ page, baseURL }) => {
    test.setTimeout(45_000);
    const origin = new URL(baseURL!).origin;
    let reads = 0;
    await page.route('**/v1/notifications/preferences', async route => {
      const request = route.request();
      expect(request.method()).toBe('GET');
      reads++;
      return route.fulfill({
        status: 200,
        headers: { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' },
        json: [{ channel: 'in_app', notification_type: 'order.updated', enabled: true }],
      });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${locale === 'en' ? '/en' : ''}/account/notifications/preferences`);
    const toggle = page.getByRole('main').getByRole('button', {
      name: locale === 'en' ? 'Notification: order.updated' : 'การแจ้งเตือน: order.updated',
    });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    const menu = page.getByRole('button', { name: /^(?:เปิดเมนู|ปิดเมนู|Open menu|Close menu)$/u });
    const moreMenu = page.locator('#storefront-more-menu');
    const mainNav = page.getByRole('navigation', { name: locale === 'en' ? 'Main navigation' : 'เมนูหลัก', exact: true });
    const storeNav = page.getByRole('navigation', { name: locale === 'en' ? 'Store categories' : 'หมวดหมู่หน้าร้าน', exact: true });

    for (const theme of ['light', 'dark'] as const) {
      await selectReferenceTheme(page, theme);

      for (const [width, height] of v49Viewports) {
        const label = `${locale} ${theme} ${width}x${height}`;
        await page.setViewportSize({ width, height });
        const dimensions = await page.evaluate(() => {
          const controls = [...document.querySelectorAll<HTMLElement>('main a, main button, main input, main select, main textarea')]
            .filter(el => getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length);
          return {
            scrollWidth: document.documentElement.scrollWidth,
            outside: controls.filter(el => {
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1);
            }).length,
          };
        });
        expect(dimensions.scrollWidth, label).toBeLessThanOrEqual(width + 1);
        expect(dimensions.outside, label).toBe(0);
        const mobile = width <= 700;
        const nav = mobile ? storeNav : mainNav;
        const last = nav.locator('a[href$="/activities"]');
        await expect(last, label).toBeVisible();
        await last.focus();
        await expect(last, label).toBeFocused();
        const visible = await last.evaluate(el => {
          const link = el.getBoundingClientRect();
          const nav = el.closest('nav')!.getBoundingClientRect();
          return link.left >= nav.left - 1 && link.right <= nav.right + 1;
        });
        expect(visible, label).toBe(true);
        if (mobile) {
          await expect(menu, label).toBeEnabled();
          await expect(menu).toHaveAttribute('aria-controls', 'storefront-more-menu');
          await menu.press('Enter');
          await expect(menu).toHaveAttribute('aria-expanded', 'true');
          const help = moreMenu.getByRole('link', { name: locale === 'en' ? 'Help center' : 'ศูนย์ช่วยเหลือ' });
          await expect(help, label).toBeVisible();
          await help.focus();
          await expect(help, label).toBeFocused();
          await page.keyboard.press('Escape');
          await expect(menu).toHaveAttribute('aria-expanded', 'false');
          await expect(menu).toBeFocused();
        }
      }
    }
    expect(reads).toBe(1);
  });
}
