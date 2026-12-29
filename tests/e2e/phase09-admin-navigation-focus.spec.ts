import { expect, test } from './phase09-browser-audit';

for (const width of [320, 800, 880, 960]) {
  test(`Admin navigation restores the visible opener on Escape at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/admin/classifieds');
    const opener = width <= 800
      ? page.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' }).getByRole('button')
      : page.getByRole('button', { name: 'เปิดเมนูจัดการระบบ' });
    const nav = page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true });
    await expect(nav).toBeHidden();
    await expect(opener).toBeEnabled();
    await opener.press('Enter');
    await expect(opener).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('searchbox', { name: 'ค้นหาเมนูจัดการ' })).toBeFocused();
    const link = nav.getByRole('link', { name: 'จัดการประกาศไอดีเกม', exact: true });
    await expect(link).toHaveAttribute('aria-current', 'page');
    await link.focus();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(opener).toHaveAttribute('aria-expanded', 'false');
    await expect(opener).toBeFocused();
    await opener.press('Enter');
    await expect(nav).toBeVisible();
    await opener.press('Enter');
    await expect(nav).toBeHidden();
  });
}

test('Desktop navigation remains open when Escape is pressed in the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 961, height: 720 });
  await page.goto('/admin/classifieds');
  const link = page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true })
    .getByRole('link', { name: 'จัดการประกาศไอดีเกม', exact: true });
  await link.focus();
  await link.press('Escape');
  await expect(link).toBeFocused();
  await expect(link).toHaveAttribute('aria-current', 'page');
});
