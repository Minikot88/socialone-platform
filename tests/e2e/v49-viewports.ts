import { expect, type Page } from '@playwright/test';

export const v49Viewports = [
  [320, 720], [360, 800], [390, 844], [430, 932], [640, 900], [641, 900],
  [768, 1024], [820, 1024], [844, 390], [960, 720], [961, 720], [1024, 768],
  [1180, 820], [1181, 820], [1440, 900], [1920, 1080], [2560, 1440],
] as const;

export async function selectReferenceTheme(page: Page, theme: 'light' | 'dark') {
  await page.setViewportSize({ width: 1440, height: 900 });
  const admin = /^\/(?:en\/)?admin(?:\/|$)/u.test(new URL(page.url()).pathname);
  const menuLabel = /^(?:เปิดเมนู|Open menu)$/u;
  if (!admin) await page.getByRole('button', { name: menuLabel }).click();
  const themeSwitch = admin
    ? page.getByRole('button', { name: 'เปลี่ยนธีม', exact: true })
    : page.getByRole('navigation', { name: menuLabel })
      .getByRole('button', { name: /^(?:โหมดมืด|Dark mode)$/u });
  await expect(themeSwitch).toBeEnabled();
  const pressed = String(theme === 'dark');
  if (await themeSwitch.getAttribute('aria-pressed') !== pressed) await themeSwitch.click();
  await expect(themeSwitch).toHaveAttribute('aria-pressed', pressed);
  await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));
  if (!admin) await page.getByRole('button', { name: /^(?:ปิดเมนู|Close menu)$/u }).click();
}

export async function verifyPopulatedLayout(page: Page, verifyState?: (label: string) => Promise<void>) {
  if (process.env.SOCIALONE_PHASE09_POPULATED_MATRIX !== '1') return;
  const initialViewport = page.viewportSize();
  const initialTheme = await page.locator('html').evaluate(el => el.classList.contains('dark')) ? 'dark' : 'light';
  const path = new URL(page.url()).pathname;
  for (const theme of ['light', 'dark'] as const) {
    await selectReferenceTheme(page, theme);
    for (const [width, height] of v49Viewports) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(() => {
        const controls = [...document.querySelectorAll<HTMLElement>('main a, main button, main input, main select, main textarea')]
          .filter(element => getComputedStyle(element).visibility !== 'hidden' && element.getClientRects().length > 0);
        return {
          scrollWidth: document.documentElement.scrollWidth,
          unnamed: controls.filter(element => {
            const labelled = element.getAttribute('aria-labelledby')?.split(/\s+/).some(id => document.getElementById(id)?.textContent?.trim());
            const labels = element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement
              ? [...(element.labels ?? [])].some(label => label.textContent?.trim())
              : false;
            return !labelled && !labels && !element.getAttribute('aria-label')?.trim() && !element.textContent?.trim();
          }).length,
          outside: controls.filter(element => {
            const bounds = element.getBoundingClientRect();
            return bounds.width > 0 && (bounds.left < -1 || bounds.right > innerWidth + 1);
          }).length,
        };
      });
      const label = `${path} ${theme} ${width}x${height}`;
      expect(result.scrollWidth, label).toBeLessThanOrEqual(width + 1);
      expect(result.unnamed, label).toBe(0);
      expect(result.outside, label).toBe(0);
      if (verifyState) await verifyState(label);
    }
  }
  await selectReferenceTheme(page, initialTheme);
  if (initialViewport) await page.setViewportSize(initialViewport);
}
