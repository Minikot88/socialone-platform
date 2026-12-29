import { expect, test } from './phase09-browser-audit';

test('English sign-in hands off to English MFA and returns to the requested page', async ({ page }) => {
  let signIns = 0;
  let verifications = 0;
  await page.route('**/v1/auth/login', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({
      identifier: 'fixture-account', password: 'fixture-password', rememberMe: true,
    });
    signIns++;
    return route.fulfill({ json: { mfaRequired: true, challengeToken: 'fixture-mfa-challenge' } });
  });
  await page.route('**/v1/auth/mfa/login', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ challengeToken: 'fixture-mfa-challenge', code: '123456' });
    verifications++;
    return route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/auth/login?returnTo=%2Fen%2Fhelp');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/en/auth/recovery');
  await main.getByLabel('Username or email').fill('fixture-account');
  await main.getByLabel('Password', { exact: true }).fill('fixture-password');
  await main.getByLabel('Remember me').check();
  const submit = main.getByRole('button', { name: 'Sign in', exact: true });
  await expect(submit).toBeEnabled();
  await submit.press('Enter');
  await expect(page).toHaveURL(/\/en\/auth\/mfa$/u);
  await main.getByLabel('Verification code').fill('123456');
  await main.getByRole('button', { name: 'Verify and sign in' }).press('Enter');
  await expect(page).toHaveURL(/\/en\/help$/u);
  expect(signIns).toBe(1);
  expect(verifications).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem('socialone.mfa.challenge'))).toBeNull();
});
