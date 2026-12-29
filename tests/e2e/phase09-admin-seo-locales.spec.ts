import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const languagesPath = '/v1/system/languages';
const seoPath = '/v1/content/admin/seo';

async function openSeoWithLanguages(page: Page, thaiActive: boolean) {
  const languages = [
    { id: 'fixture-en', locale: 'en-US', name: 'English', native_name: 'English', active: true },
    { id: 'fixture-ja', locale: 'ja-JP', name: 'Japanese', native_name: 'Japanese', active: true },
    { id: 'fixture-th', locale: 'th-TH', name: 'Thai', native_name: 'Thai', active: thaiActive },
  ];
  const drafts: unknown[] = [];
  const deactivations: string[] = [];

  await page.route('**/v1/**', async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === 'GET') {
      if (pathname === languagesPath) return route.fulfill({ json: languages });
      if (pathname === seoPath) return route.fulfill({ json: { data: [], total: 0 } });
      if (pathname === '/v1/content/admin/legal') return route.fulfill({ json: [] });
      return route.fulfill({ status: 401, json: {} });
    }
    if (request.method() === 'POST' && pathname === seoPath) {
      drafts.push(request.postDataJSON());
      return route.fulfill({ status: 201, json: { id: 'fixture-seo-draft' } });
    }
    if (request.method() === 'PATCH' && pathname.startsWith(languagesPath + '/')) {
      const language = languages.find(item => pathname === languagesPath + '/' + item.id);
      expect(language?.active).toBe(true);
      expect(request.postDataJSON()).toEqual({ active: false });
      if (!language) throw new Error('Unexpected language in fixture request');
      language.active = false;
      deactivations.push(language.locale);
      return route.fulfill({ json: language });
    }
    return route.fulfill({ status: 405, json: {} });
  });

  await page.goto('/admin/dashboard');
  // The fixtures intercept browser requests. Wait until the link can navigate client-side.
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.getByRole('button', { name: 'เมนูผู้ดูแล', exact: true }).press('Enter');
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแล' })
    .getByRole('button', { name: 'เนื้อหาและการตั้งค่า' }).click();
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแล' })
    .getByRole('link', { name: 'จัดการภาษาและ SEO', exact: true }).click();
  const form = page.getByRole('heading', { name: 'สร้าง SEO metadata', exact: true }).locator('..');
  const locale = form.getByRole('combobox', { name: 'Locale', exact: true });
  const save = form.getByRole('button', { name: 'บันทึก Metadata', exact: true });

  async function deactivate(code: 'en-US' | 'ja-JP') {
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: new RegExp('^' + code + ' .* · active$') }).click();
    await expect(page.getByRole('button', { name: new RegExp('^' + code + ' .* · inactive$') })).toBeEnabled();
  }

  return { form, locale, save, drafts, deactivations, deactivate };
}

test('SEO draft uses an active locale and recovers when that locale is deactivated', async ({ page }) => {
  const { form, locale, save, drafts, deactivations, deactivate } = await openSeoWithLanguages(page, false);
  await expect(locale).toHaveValue('');
  await expect(save).toBeDisabled();
  await expect(locale).toHaveAttribute('required', '');
  await expect(locale.locator('option')).toHaveText(['เลือกภาษาที่เปิดใช้งาน', 'en-US', 'ja-JP']);

  await locale.selectOption('ja-JP');
  await form.getByLabel('Entity UUID', { exact: true }).fill('00000000-0000-4000-8000-000000000096');
  await form.getByLabel('Path', { exact: true }).fill('/fixture-draft');
  await form.getByLabel('Title', { exact: true }).fill('Synthetic draft');
  await save.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'สร้าง SEO metadata แล้ว' })).toBeVisible();
  expect(drafts).toEqual([expect.objectContaining({
    locale: 'ja-JP', title: 'Synthetic draft', status: 'draft', include_in_sitemap: false,
  })]);

  await deactivate('ja-JP');
  await expect(locale).toHaveValue('');
  await expect(save).toBeDisabled();
  await expect(locale.locator('option').first()).toHaveText('เลือกภาษาที่เปิดใช้งาน');
  await expect(form.getByLabel('Title', { exact: true })).toHaveValue('Synthetic draft');
  await form.evaluate(node => node.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(drafts).toHaveLength(1);
  await locale.selectOption('en-US');
  await expect(save).toBeEnabled();
  await deactivate('en-US');
  await expect(locale).toHaveValue('');
  await expect(locale).toBeDisabled();
  await expect(save).toBeDisabled();
  await expect(locale.locator('option')).toHaveText(['ไม่มีภาษาที่เปิดใช้งาน']);

  await form.evaluate(node => node.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(drafts).toHaveLength(1);
  expect(deactivations).toEqual(['ja-JP', 'en-US']);
});

test('SEO draft still defaults to Thai when it is active', async ({ page }) => {
  const { locale, drafts } = await openSeoWithLanguages(page, true);
  await expect(locale).toHaveValue('th-TH');
  expect(drafts).toHaveLength(0);
});
