import { test, expect } from './phase09-browser-audit';
import type { Page } from '@playwright/test';
import { verifyPopulatedLayout } from './v49-viewports';

const endpoint = '/v1/marketplace/gear';
const productId = '10000000-0000-4000-8000-000000000023';
const categoryId = '10000000-0000-4000-8000-000000000022';
const gear = {
  id: productId,
  name: 'คีย์บอร์ด Mechanical',
  description: 'อุปกรณ์เกมมิ่งสำหรับโต๊ะทำงานและเล่นเกม',
  fromCatalogProductCategoriesProductId: [{ relatedCategoryId: { id: categoryId, name: 'คีย์บอร์ด' } }],
  fromMarketplaceGearDetailsProductId: {
    warranty_months: 0,
    relatedManufacturerBrandId: { name: 'แบรนด์ทดสอบ' },
    specifications: { connection: 'USB-C', wireless: false, featured: true },
  },
  prices: [{ variant: 'Standard', currency_code: 'THB', retail_minor: '129000' }],
};

async function navigateWithinApp(page: Page, path: string) {
  await page.goto('/status/empty');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async (destination) => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(target: string): Promise<unknown> } } } }
    };
    await root.__vue_app__.config.globalProperties.$router.push(destination);
  }, path);
}

test('#22 recovers failed category data while retaining the catalog and uses the same server filter', async ({ page }) => {
  const longTitle = 'CompactKeyboardPro'.repeat(11);
  let categoryReads = 0;
  const productReads: Array<string | null> = [];
  await page.route(`**${endpoint}**`, route => {
    expect(route.request().method()).toBe('GET');
    const url = new URL(route.request().url());
    if (url.pathname === `${endpoint}/categories`) {
      if (++categoryReads === 1) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: [{ id: categoryId, name: 'คีย์บอร์ด' }] });
    }
    if (url.pathname === `${endpoint}/brands`) return route.fulfill({ json: [] });
    expect(url.pathname).toBe(endpoint);
    productReads.push(url.searchParams.get('category_id'));
    return route.fulfill({ json: {
      data: [gear, { ...gear, id: '10000000-0000-4000-8000-000000000024', name: longTitle }],
      page: 1, pageSize: 24, total: 2,
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await navigateWithinApp(page, '/marketplace/gear');
  const title = page.getByRole('heading', { name: gear.name, exact: true });
  await expect(title).toBeVisible();
  const retry = page.getByRole('button', { name: 'ลองโหลดตัวกรองอีกครั้ง' });
  await expect(retry).toBeEnabled();
  await retry.press('Enter');
  const group = page.getByRole('group', { name: 'เลือกหมวดหมู่อุปกรณ์' });
  const category = group.getByRole('button', { name: 'คีย์บอร์ด' });
  await expect(category).toBeEnabled();
  await expect(title).toBeVisible();
  expect(productReads).toEqual([null]);
  expect(categoryReads).toBe(2);
  await category.press('Enter');
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => productReads.at(-1)).toBe(categoryId);
  await page.getByText('ตัวกรอง', { exact: true }).click();
  await expect(page.getByRole('group', { name: 'หมวดหมู่' }).getByRole('checkbox', { name: 'คีย์บอร์ด' })).toBeChecked();
  const longHeading = page.getByRole('heading', { name: longTitle });
  await expect(longHeading).toBeVisible();
  await expect(page.getByText('฿1,290.00', { exact: true }).first()).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    const fits = await longHeading.evaluate(node => node.scrollWidth <= node.clientWidth + 1);
    expect(fits, 'The complete product name wraps: ' + label).toBe(true);
  });
});

test('#23 presents published specs and retries the product and partner-offer reads independently', async ({ page }) => {
  let productReads = 0;
  let offerReads = 0;
  await page.route(`**${endpoint}**`, route => {
    expect(route.request().method()).toBe('GET');
    const { pathname } = new URL(route.request().url());
    if (pathname === `${endpoint}/${productId}`) {
      if (++productReads === 1) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: gear });
    }
    expect(pathname).toBe(`${endpoint}/${productId}/offers`);
    if (++offerReads <= 2) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: [{ id: 'fixture-read-only', relatedProgramId: { name: 'ร้านค้าทดสอบ' } }] });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await navigateWithinApp(page, `/marketplace/gear/${productId}`);
  await expect(page.getByRole('alert')).toContainText('โหลดสินค้าไม่สำเร็จ');
  await page.getByRole('button', { name: 'ลองอีกครั้ง', exact: true }).press('Enter');
  const heading = page.getByRole('heading', { name: 'รายละเอียดสินค้า', level: 1 });
  await expect(heading).toBeFocused();
  await expect(page.getByText(gear.name, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ข้อมูลสเปกที่เผยแพร่' })).toBeVisible();
  await expect(page.getByText('การเชื่อมต่อ', { exact: true })).toBeVisible();
  await expect(page.getByText('USB-C', { exact: true })).toBeVisible();
  await expect(page.getByText('ไม่มีการรับประกัน', { exact: true })).toBeVisible();
  await expect(page.getByText('featured', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('โหลดข้อเสนอไม่สำเร็จ');
  const offerRetry = page.getByRole('button', { name: 'ลองโหลดข้อเสนออีกครั้ง' });
  await offerRetry.press('Enter');
  await expect(offerRetry).toBeFocused();
  await offerRetry.press('Enter');
  await expect(page.getByRole('heading', { name: 'ข้อเสนอจากร้านค้า' })).toBeFocused();
  await expect(page.getByRole('complementary').getByRole('listitem').filter({ hasText: 'ร้านค้าทดสอบ' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ดูข้อเสนอจากร้านค้า' })).toHaveAttribute('href', `/marketplace/gear/${productId}/offers`);
  expect(productReads).toBe(2);
  expect(offerReads).toBe(3);
  await verifyPopulatedLayout(page, async label => {
    await expect(heading, label).toBeVisible();
    await expect(page.getByText('USB-C', { exact: true }), label).toBeVisible();
  });
});

test('#23 identifies an unpublished product without presenting prices or offer actions', async ({ page }) => {
  await page.route(`**${endpoint}/${productId}**`, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ status: 404, json: {} });
  });
  await navigateWithinApp(page, `/marketplace/gear/${productId}`);
  await expect(page.getByRole('status').filter({ hasText: 'ไม่พบสินค้าที่เปิดเผย' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ราคาเผยแพร่' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'ดูข้อเสนอร้านค้า' })).toHaveCount(0);
});
