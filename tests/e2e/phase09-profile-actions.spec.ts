import { expect, test } from '@playwright/test'

const csrf = 'fixture-profile-csrf'
const session = 'fixture-profile-customer'
const me = '/v1/users/me'
const user = {
  email_normalized: 'owned-profile@example.test',
  username_normalized: 'fixture-profile-owner',
  fromIdentityUserProfilesUserId: { display_name: 'Fixture Original', phone_e164: null },
  fromIdentityUserPreferencesUserId: { locale: 'th-TH', theme: 'light', timezone: 'Asia/Bangkok' },
}

test('F-08 #37 resets profile and preference drafts and retries the same saved data', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await context.addCookies([{ name: 'session', value: session, url: origin, httpOnly: true }, { name: 'csrf_token', value: csrf, url: origin }])
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const profileSubmissions: unknown[] = []
  const preferenceSubmissions: unknown[] = []
  await page.route(`**${me}**`, async route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    expect(await context.cookies(origin)).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'session', value: session, httpOnly: true })]))
    if (path === me) {
      expect(request.method()).toBe('GET')
      return route.fulfill({ json: user })
    }
    expect(request.method()).toBe('PATCH')
    expect(await request.headerValue('x-csrf-token')).toBe(csrf)
    const payload = request.postDataJSON()
    if (path === `${me}/profile`) {
      profileSubmissions.push(payload)
      if (profileSubmissions.length === 1) return route.fulfill({ status: 503, json: {} })
      return route.fulfill({ json: { display_name: payload.displayName, phone_e164: payload.phoneE164 } })
    }
    expect(path).toBe(`${me}/preferences`)
    preferenceSubmissions.push(payload)
    return route.fulfill({ json: payload })
  })
  await page.goto('/account/profile')
  const name = page.getByRole('textbox', { name: 'ชื่อที่แสดง' })
  const phone = page.getByRole('textbox', { name: 'เบอร์โทรศัพท์' })
  const saveProfile = page.getByRole('button', { name: 'บันทึกข้อมูลส่วนตัว' })
  const theme = page.getByRole('combobox', { name: 'ธีม', exact: true })
  const zone = page.getByRole('textbox', { name: 'เขตเวลา' })
  await expect(name).toHaveValue('Fixture Original')
  await name.fill('Discard me')
  await page.getByRole('button', { name: 'คืนค่าข้อมูลส่วนตัว' }).press('Enter')
  await expect(name).toHaveValue('Fixture Original')
  await page.getByRole('button', { name: 'ตั้งค่า โหมดการแสดงผล' }).press('Enter')
  await theme.selectOption('dark')
  await page.getByRole('button', { name: 'ตั้งค่า ภาษาและภูมิภาค' }).press('Enter')
  await zone.fill('Asia/Tokyo')
  await page.getByRole('button', { name: 'คืนค่าการตั้งค่า' }).press('Enter')
  await expect(zone).toHaveValue('Asia/Bangkok')
  await page.getByRole('button', { name: 'ตั้งค่า โหมดการแสดงผล' }).press('Enter')
  await expect(theme).toHaveValue('light')
  expect(profileSubmissions).toEqual([])
  expect(preferenceSubmissions).toEqual([])

  await name.fill('Fixture Updated')
  await phone.fill('invalid')
  await saveProfile.press('Enter')
  expect(await phone.evaluate((input: HTMLInputElement) => input.validity.patternMismatch)).toBe(true)
  expect(profileSubmissions).toEqual([])
  await phone.fill('+66812345678')
  await saveProfile.press('Enter')
  const failure = page.getByRole('alert')
  await expect(failure).toContainText('บันทึกไม่สำเร็จ')
  await expect(failure).toBeFocused()
  await expect(name).toHaveValue('Fixture Updated')
  await expect(phone).toHaveValue('+66812345678')
  await saveProfile.press('Enter')
  await expect(page.getByRole('status')).toContainText('บันทึกข้อมูลส่วนตัวแล้ว')
  expect(profileSubmissions).toEqual(Array(2).fill({ displayName: 'Fixture Updated', phoneE164: '+66812345678' }))

  await theme.selectOption('dark')
  await page.getByRole('button', { name: 'ตั้งค่า ภาษาและภูมิภาค' }).press('Enter')
  await zone.fill('Asia/Tokyo')
  await page.getByRole('button', { name: 'บันทึกการตั้งค่า' }).press('Enter')
  await expect(page.getByRole('status')).toContainText('บันทึกการตั้งค่าแล้ว')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  expect(preferenceSubmissions).toEqual([{ locale: 'th-TH', theme: 'dark', timezone: 'Asia/Tokyo' }])
})

for (const operation of ['profile', 'preferences'] as const) {
  test(`F-08 #37 expired ${operation} write preserves draft and ends both write forms`, async ({ page, context, baseURL }) => {
    const origin = new URL(baseURL!).origin
    await context.addCookies([{ name: 'session', value: session, url: origin, httpOnly: true }, { name: 'csrf_token', value: csrf, url: origin }])
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    const requests: string[] = []
    await page.route(`**${me}**`, async route => {
      const request = route.request()
      const path = new URL(request.url()).pathname
      if (path === me) {
        expect(request.method()).toBe('GET')
        return route.fulfill({ json: user })
      }
      expect(request.method()).toBe('PATCH')
      expect(await request.headerValue('x-csrf-token')).toBe(csrf)
      requests.push(path)
      return route.fulfill({ status: 401, json: {} })
    })
    await page.goto('/account/profile')
    const name = page.getByRole('textbox', { name: 'ชื่อที่แสดง' })
    const timezone = page.getByRole('textbox', { name: 'เขตเวลา' })
    const profile = page.getByRole('button', { name: 'บันทึกข้อมูลส่วนตัว' })
    const preferences = page.getByRole('button', { name: 'บันทึกการตั้งค่า' })
    await name.fill('Fixture Unsaved')
    await page.getByRole('button', { name: 'ตั้งค่า ภาษาและภูมิภาค' }).press('Enter')
    await timezone.fill('Asia/Tokyo')
    await (operation === 'profile' ? profile : preferences).press('Enter')
    const signIn = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' })
    await expect(signIn).toBeFocused()
    const target = new URL((await signIn.getAttribute('href'))!, origin)
    expect(target.origin).toBe(origin)
    expect(target.pathname).toBe('/auth/login')
    expect(target.searchParams.get('returnTo')).toBe('/account/profile')
    await expect(page.getByText(user.email_normalized)).toHaveCount(0)
    await expect(name).toHaveValue('Fixture Unsaved')
    await expect(timezone).toHaveValue('Asia/Tokyo')
    await expect(profile).toBeDisabled()
    await expect(preferences).toBeDisabled()
    expect(requests).toEqual([`${me}/${operation}`])
  })
}
