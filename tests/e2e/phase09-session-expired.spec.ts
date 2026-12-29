import { expect, test } from '@playwright/test'
import { verifyPopulatedLayout, selectReferenceTheme } from './v49-viewports'

test('V49 #35 Thai session expiry keeps the requested local destination at every required layout', async ({ page, browserName }, testInfo) => {
  const to = '/orders?page=2#history'
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(`/auth/session-expired?returnTo=${encodeURIComponent(to)}`)
  const heading = page.getByRole('heading', { name: 'เซสชันหมดอายุ', exact: true })
  const card = page.getByRole('region', { name: 'เซสชันหมดอายุ' })
  const signIn = card.getByRole('link', { name: 'เข้าสู่ระบบ', exact: true })
  const storefront = card.getByRole('link', { name: 'กลับหน้าร้าน', exact: true })
  await expect(heading).toBeVisible()
  await expect(storefront).toHaveAttribute('href', '/')
  const target = new URL((await signIn.getAttribute('href'))!, page.url())
  expect(target.origin).toBe(new URL(page.url()).origin)
  expect(target.pathname).toBe('/auth/login')
  expect(target.searchParams.get('returnTo')).toBe(to)
  await verifyPopulatedLayout(page, async label => {
    await expect(signIn, label).toBeVisible()
    await expect(storefront, label).toBeVisible()
  })
  if (browserName === 'chromium' && process.env.SOCIALONE_PHASE09_POPULATED_MATRIX === '1') {
    await page.screenshot({ path: testInfo.outputPath('35-390-light-local.png') })
  }
})

test('V49 #35 English session expiry retains keyboard-localized navigation', async ({ page }) => {
  const to = '/en/orders?tab=history'
  await page.goto(`/en/auth/session-expired?returnTo=${encodeURIComponent(to)}`)
  const heading = page.getByRole('heading', { name: 'Session expired', exact: true })
  const card = page.getByRole('region', { name: 'Session expired' })
  await expect(heading).toBeVisible()
  await expect(card).toHaveAttribute('lang', 'en')
  const signIn = card.getByRole('link', { name: 'Sign in', exact: true })
  const storefront = new URL((await card.getByRole('link', { name: 'Back to the storefront' }).getAttribute('href'))!, page.url())
  expect(storefront.origin).toBe(new URL(page.url()).origin)
  expect(storefront.pathname.replace(/\/$/u, '')).toBe('/en')
  for (const theme of ['light', 'dark']) {
    await selectReferenceTheme(page, theme as 'light' | 'dark')
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
    await expect(signIn).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(signIn).toBeInViewport()
  }
  await signIn.press('Enter')
  await expect(page).toHaveURL(url => url.pathname === '/en/auth/login' && url.searchParams.get('returnTo') === to)
})

test('V49 #35 missing and off-site destinations fall back to the localized account', async ({ page }) => {
  for (const params of ['', '?returnTo=https%3A%2F%2Fexample.test%2Fabout']) {
    await page.goto(`/en/auth/session-expired${params}`)
    const card = page.getByRole('region', { name: 'Session expired' })
    const signIn = card.getByRole('link', { name: 'Sign in', exact: true })
    const target = new URL((await signIn.getAttribute('href'))!, page.url())
    expect(target.origin).toBe(new URL(page.url()).origin)
    expect(target.pathname).toBe('/en/auth/login')
    expect(target.searchParams.get('returnTo')).toBe('/en/account')
  }
})
