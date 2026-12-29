import { expect, test } from './phase09-browser-audit';

const challengeKey = 'socialone.mfa.challenge';
const returnKey = 'socialone.mfa.returnTo';
const challenge = 'fixture-mfa-sign-in-challenge';
const recoveryCode = '0123456789abcdef0123';

for (const locale of ['th', 'en'] as const) {
  const en = locale === 'en';
  const prefix = en ? '/en' : '';
  const strings = en ? {
    title: 'Two-factor authentication', code: 'Verification code', submit: 'Verify and sign in',
    login: 'Back to sign in', expired: 'This sign-in challenge is unavailable or has expired.',
    invalid: 'The code is invalid or has expired.', retry: 'Could not connect. Try again.',
    complete: 'Verification complete', next: 'Continue',
  } : {
    title: 'ยืนยันตัวตนสองขั้นตอน', code: 'รหัสยืนยัน', submit: 'ยืนยันและเข้าสู่ระบบ',
    login: 'กลับไปเข้าสู่ระบบ', expired: 'ขั้นตอนยืนยันหมดอายุ กรุณาเข้าสู่ระบบใหม่',
    invalid: 'รหัสไม่ถูกต้องหรือหมดอายุ', retry: 'เชื่อมต่อระบบไม่ได้ กรุณาลองอีกครั้ง',
    complete: 'ยืนยันตัวตนสำเร็จ', next: 'ดำเนินการต่อ',
  };

  for (const width of [320, 390, 1440]) {
    test(`#34 ${locale} ${width}px rejects, retries and completes MFA with localized keyboard navigation`, async ({ page, context, baseURL }, testInfo) => {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light', reducedMotion: 'reduce' });
      await context.addCookies([{ name: 'csrf_token', value: 'fixture-csrf', url: new URL(baseURL!).origin }]);
      await page.addInitScript(([tokenKey, returnToKey, value]) => {
        if (location.pathname.endsWith('/auth/mfa')) {
          sessionStorage.setItem(tokenKey, value);
          sessionStorage.setItem(returnToKey, '/help?from=fixture#support');
        }
      }, [challengeKey, returnKey, challenge]);
      const submitted: unknown[] = [];
      let releaseFirst = () => {};
      const firstResponse = new Promise<void>(resolve => { releaseFirst = resolve; });
      await page.route('**/v1/auth/mfa/login', async route => {
        const request = route.request();
        expect(request.method()).toBe('POST');
        expect(await request.headerValue('x-csrf-token')).toBe('fixture-csrf');
        submitted.push(request.postDataJSON());
        const status = [401, 503, 200][submitted.length - 1] ?? 409;
        if (status === 401) await firstResponse;
        await route.fulfill({ status, json: {} });
      });

      await page.goto(`${prefix}/auth/mfa`);
      const main = page.getByRole('main');
      const title = main.getByRole('heading', { name: strings.title, level: 1 });
      const code = main.getByRole('textbox', { name: strings.code });
      if (!en && width === 390 && process.env.PHASE09_MFA_CAPTURE && testInfo.project.name === 'chromium') {
        await expect(code).toBeEnabled();
        await page.screenshot({ path: testInfo.outputPath('screen-34-th-390-light.png') });
      }
      await expect(title).toBeVisible();
      await expect(main.locator('[data-v49-screen="34"]')).toHaveAttribute('lang', locale);
      await expect(code).toBeEnabled();
      await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
      await expect(main.getByRole('link', { name: strings.login, exact: true })).toHaveAttribute('href', `${prefix}/auth/login`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await code.fill(' 123456 ');
      await code.press('Enter');
      try {
        await expect.poll(() => submitted.length).toBe(1);
        await expect(main.getByRole('form', { name: strings.title })).toHaveAttribute('aria-busy', 'true');
        await code.press('Enter');
      } finally {
        releaseFirst();
      }
      await expect(main.getByRole('alert')).toContainText(strings.invalid);
      await expect(code).toBeFocused();
      await expect(code).toHaveAttribute('aria-invalid', 'true');
      await expect(code).toHaveAccessibleDescription(new RegExp(strings.invalid.replace(/[.]/g, '\\.'), 'u'));

      await code.fill(recoveryCode);
      await code.press('Enter');
      await expect(main.getByRole('alert')).toContainText(strings.retry);
      await expect(code).toBeFocused();
      await expect(code).toHaveValue(recoveryCode);
      await expect(code).not.toHaveAttribute('aria-invalid', 'true');

      await code.press('Enter');
      await expect(page).toHaveURL(`${prefix}/help?from=fixture#support`);
      expect(submitted).toEqual([
        { challengeToken: challenge, code: '123456' },
        { challengeToken: challenge, code: recoveryCode },
        { challengeToken: challenge, code: recoveryCode },
      ]);
      expect(await page.evaluate(keys => keys.map(key => sessionStorage.getItem(key)), [challengeKey, returnKey])).toEqual([null, null]);
    });
  }

  test(`#34 ${locale} missing challenge provides a sign-in path without a submit`, async ({ page }) => {
    let requests = 0;
    await page.route('**/v1/auth/mfa/login', async route => {
      requests++;
      await route.fulfill({ status: 401, json: {} });
    });
    await page.goto(`${prefix}/auth/mfa`);
    const main = page.getByRole('main');
    const notice = main.getByText(strings.expired, { exact: true });
    await expect(notice).toBeFocused();
    await expect(main.getByRole('button', { name: strings.submit })).toHaveCount(0);
    await main.getByRole('link', { name: strings.login, exact: true }).press('Enter');
    await expect(page).toHaveURL(`${prefix}/auth/login`);
    expect(requests).toBe(0);
  });

  test(`#34 ${locale} verified challenge keeps a manual path if navigation is cancelled`, async ({ page }) => {
    await page.addInitScript(([tokenKey, returnToKey, value]) => {
      if (location.pathname.endsWith('/auth/mfa')) {
        sessionStorage.setItem(tokenKey, value);
        sessionStorage.setItem(returnToKey, '/help');
      }
    }, [challengeKey, returnKey, challenge]);
    let requests = 0;
    await page.route('**/v1/auth/mfa/login', async route => {
      requests++;
      await route.fulfill({ status: 200, json: {} });
    });
    await page.goto(`${prefix}/auth/mfa`);
    const code = page.getByRole('main').getByRole('textbox', { name: strings.code });
    await expect(code).toBeEnabled();
    const allowNavigation = await page.evaluateHandle(target => {
      const root = document.querySelector('#__nuxt') as (Element & {
        __vue_app__: { config: { globalProperties: { $router: {
          beforeEach: (guard: (to: { path: string }) => boolean) => () => void;
        } } } };
      });
      return root.__vue_app__.config.globalProperties.$router.beforeEach(to => to.path !== target);
    }, `${prefix}/help`);
    await code.fill('123456');
    await code.press('Enter');
    const complete = page.getByRole('heading', { name: strings.complete });
    await expect(complete).toBeFocused();
    await expect(code).toHaveCount(0);
    expect(requests).toBe(1);
    await allowNavigation.evaluate(remove => remove());
    await page.getByRole('main').getByRole('link', { name: strings.next, exact: true }).press('Enter');
    await expect(page).toHaveURL(`${prefix}/help`);
    expect(requests).toBe(1);
  });
}
