import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const receipt = {
  id: 'f1200000-0000-4000-8000-000000000051',
  order_id: 'fixture-order',
  receipt_number: 'SO-RECEIPT-051',
  currency_code: 'THB',
  amount_minor: '8900',
  issued_at: '2026-12-27T05:00:00Z',
};

test('owned receipt retry keeps keyboard focus and opens the authenticated document', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'R'.repeat(43), url: new URL(baseURL!).origin }]);
  const listReads: string[] = [];
  let documentReads = 0;
  const older = { ...receipt, id: 'f1200000-0000-4000-8000-000000000052', receipt_number: 'SO-RECEIPT-052' };
  const downloadPath = `/v1/commerce/receipts/me/${receipt.id}/download`;
  await page.route('**/v1/commerce/receipts/me?*', route => {
    expect(route.request().method()).toBe('GET');
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('pageSize')).toBe('50');
    const requested = params.get('page')!;
    const prior = listReads.includes(requested);
    listReads.push(requested);
    if (!prior) return route.fulfill({ status: 503, json: {} });
    const data = requested === '1' ? [receipt, ...Array.from({ length: 49 }, (_, index) => ({
      ...receipt, id: `fixture-${index + 1}`, receipt_number: `Fixture receipt ${index + 1}`,
    }))] : [older];
    return route.fulfill({ status: 200, json: { data, total: 51 } });
  });
  await context.route(`**${downloadPath}`, route => {
    expect(route.request().method()).toBe('GET');
    documentReads += 1;
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><h1>SocialOne fixture receipt</h1></html>' });
  });
  await page.goto('/status/empty');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async () => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
    };
    await root.__vue_app__.config.globalProperties.$router.push('/receipts');
  });
  const error = page.getByRole('alert');
  await expect(error).toContainText('โหลดใบเสร็จไม่สำเร็จ');
  await error.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'ใบเสร็จของฉัน' })).toBeFocused();
  const link = page.getByRole('link', { name: 'เปิด / ดาวน์โหลดใบเสร็จ SO-RECEIPT-051 ในแท็บใหม่' });
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.press('Enter')]);
  await expect(popup.getByRole('heading')).toHaveText('SocialOne fixture receipt');
  expect(new URL(popup.url()).pathname).toBe(downloadPath);
  expect(documentReads).toBe(1);
  await popup.close();
  const pager = page.getByRole('navigation', { name: 'หน้าใบเสร็จ' });
  await pager.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect(error).toBeFocused();
  await expect(pager).toContainText('หน้า 2');
  await error.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.getByRole('link', { name: 'เปิด / ดาวน์โหลดใบเสร็จ SO-RECEIPT-052 ในแท็บใหม่' })).toBeVisible();
  await expect(pager.getByRole('button', { name: 'ถัดไป' })).toBeDisabled();
  expect(listReads).toEqual(['1', '1', '2', '2']);
  await verifyPopulatedLayout(page, async () => {
    await expect(page.getByRole('link', { name: 'เปิด / ดาวน์โหลดใบเสร็จ SO-RECEIPT-052 ในแท็บใหม่' })).toBeVisible();
  });
});

test('signed-out receipt history preserves the sign-in return destination', async ({ page }) => {
  await page.goto('/receipts');
  const alert = page.getByRole('alert');
  const signIn = alert.getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeVisible();
  expect(new URL((await signIn.getAttribute('href'))!, page.url()).searchParams.get('returnTo')).toBe('/receipts');
  await expect(alert.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
});
