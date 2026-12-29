import { expect, test, type BrowserContext } from '@playwright/test'

const id = '00000000-0000-4000-8000-000000000301'
type Review = 'pending' | 'approved' | 'rejected'
type Item = { id: string; name: string; status: 'draft' | 'published'; row_version?: number;
  fromSocialServiceDetailsProductId: { compliance_review: Review } }
const item = (status: Item['status'], review: Review, version: number): Item => ({ id, name: 'Example service', status,
  row_version: version, fromSocialServiceDetailsProductId: { compliance_review: review } })

async function fixture(context: BrowserContext, baseURL: string, options: { initial?: Item; listStatus?: number;
  patchStatus?: number; stale?: boolean; outcome?: 'lost' | 'serverError' | 'laterVersion' | 'wrongReview' | 'wrongStatus' } = {}) {
  let current = options.initial ?? item('draft', 'pending', 3), writes = 0
  const calls: { method: string; path: string; query: string; body: unknown }[] = []
  const apiOrigin = new URL(process.env.NUXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:55569').origin
  await context.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url())
    const isServiceFixture = url.pathname === '/v1/social/admin/services' || url.pathname === '/v1/social/admin/services/' + id
    if (!isServiceFixture) return url.origin === baseURL && req.method() === 'GET' ? route.continue() : route.abort()
    if (url.origin !== apiOrigin && url.origin !== baseURL) return route.abort()
    const headers = { 'access-control-allow-origin': baseURL, 'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET,PATCH,OPTIONS', 'access-control-allow-headers': 'content-type,x-csrf-token' }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = req.postDataJSON()
    calls.push({ method: req.method(), path: url.pathname, query: url.search, body })
    if (url.pathname === '/v1/social/admin/services' && req.method() === 'GET') {
      return route.fulfill({ status: options.listStatus ?? 200, headers,
        json: { data: [current], total: 1, page: 1, pageSize: 25 } })
    }
    if (url.pathname !== '/v1/social/admin/services/' + id) return route.abort()
    if (req.method() === 'GET') return route.fulfill({ status: 200, headers, json: current })
    if (req.method() !== 'PATCH') return route.abort()
    writes++
    if (options.patchStatus) return route.fulfill({ status: options.patchStatus, headers, json: {} })
    if (options.stale && writes === 1) {
      current = item('draft', 'rejected', 4)
      return route.fulfill({ status: 409, headers, json: {} })
    }
    if (body.expected_version !== current.row_version) return route.fulfill({ status: 409, headers, json: {} })
    if (body.compliance_review) current = item('draft', body.compliance_review, current.row_version! + 1)
    else if (body.status === 'published' && current.fromSocialServiceDetailsProductId.compliance_review === 'approved') {
      current = item('published', 'approved', current.row_version! + 1)
    } else return route.fulfill({ status: 400, headers, json: {} })
    if (options.outcome === 'lost') return route.abort('failed')
    if (options.outcome === 'serverError') return route.fulfill({ status: 503, headers, json: {} })
    if (options.outcome === 'laterVersion') current = item('draft', 'rejected', current.row_version! + 1)
    if (options.outcome === 'wrongReview') current = item('draft', 'rejected', current.row_version!)
    if (options.outcome === 'wrongStatus') current = item('published', 'approved', current.row_version!)
    return route.fulfill({ status: 200, headers, json: current })
  })
  return calls
}

test('review demotes published and publication is a separate confirmed versioned action', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { initial: item('published', 'approved', 7) })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  await expect(editor.getByRole('heading', { name: 'Example service' })).toBeFocused()
  await expect(editor).toContainText('Changing a published review returns the service to draft.')
  await editor.getByLabel('Compliance review').selectOption('rejected')
  await editor.getByRole('button', { name: 'Save review' }).click()
  await expect(editor).toContainText('Status · Draft')
  await expect(editor.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0)
  await editor.getByLabel('Compliance review').selectOption('approved')
  await editor.getByRole('button', { name: 'Save review' }).click()
  const publish = editor.getByRole('button', { name: 'Publish', exact: true })
  await expect(publish).toBeVisible()
  await publish.focus()
  await page.keyboard.press('Enter')
  await expect(editor.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(publish).toBeFocused()
  await page.keyboard.press('Enter')
  await editor.getByRole('button', { name: 'Confirm publication' }).click()
  await expect(editor).toContainText('Status · Published')
  expect(calls.filter(call => call.method === 'PATCH').map(call => call.body)).toEqual([
    { compliance_review: 'rejected', expected_version: 7 }, { compliance_review: 'approved', expected_version: 8 },
    { status: 'published', expected_version: 9 },
  ])
})

test('stale version requires explicit reload before another write', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { stale: true })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  const select = editor.getByLabel('Compliance review'), save = editor.getByRole('button', { name: 'Save review' })
  await select.selectOption('approved')
  await save.click()
  await expect(editor.getByRole('alert')).toBeFocused()
  await expect(editor.getByRole('alert')).toContainText('This service changed')
  await expect(select).toBeDisabled()
  await expect(save).toBeDisabled()
  await editor.getByRole('button', { name: 'Reload service' }).click()
  await expect(select).toHaveValue('rejected')
  await select.selectOption('approved')
  await save.click()
  await expect(editor.getByRole('status')).toContainText('Service updated')
  expect(calls.filter(call => call.method === 'PATCH').map(call => call.body)).toEqual([
    { compliance_review: 'approved', expected_version: 3 }, { compliance_review: 'approved', expected_version: 4 },
  ])
  expect(calls.filter(call => call.method === 'GET' && call.path.endsWith('/' + id))).toHaveLength(2)
})

test('denied list exposes no review controls', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { listStatus: 403 })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main')
  await expect(main.getByRole('alert')).toContainText('Your account cannot manage this catalog')
  await expect(main.getByRole('button', { name: /Review Example service/ })).toHaveCount(0)
  expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(0)
})

test('write permission loss clears the service and focuses access feedback', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { patchStatus: 403 })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  await editor.getByLabel('Compliance review').selectOption('approved')
  await editor.getByRole('button', { name: 'Save review' }).click()
  await expect(main.getByRole('alert')).toBeFocused()
  await expect(main.getByRole('alert')).toContainText('Your account cannot manage this catalog')
  await expect(editor).toHaveCount(0)
  await expect(main.getByText('Example service', { exact: true })).toHaveCount(0)
  expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(1)
})

test('missing version prevents writes and offers reload', async ({ page, context, baseURL }) => {
  const initial = item('draft', 'approved', 3)
  delete initial.row_version
  const calls = await fixture(context, baseURL!, { initial })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  await expect(editor.getByRole('alert')).toContainText('no valid review or version')
  await expect(editor.getByLabel('Compliance review')).toBeDisabled()
  await expect(editor.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0)
  await expect(editor.getByRole('button', { name: 'Reload service' })).toBeVisible()
  expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(0)
})

test('unsaved review prevents publishing an apparently rejected draft', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { initial: item('draft', 'approved', 6) })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  await expect(editor.getByRole('button', { name: 'Publish', exact: true })).toBeVisible()
  await editor.getByLabel('Compliance review').selectOption('rejected')
  await expect(editor.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0)
  expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(0)
})

for (const outcome of ['lost', 'serverError', 'laterVersion', 'wrongReview', 'wrongStatus'] as const) {
  test('unconfirmed ' + outcome + ' locks writes until an explicit reload', async ({ page, context, baseURL }) => {
    const calls = await fixture(context, baseURL!, { outcome })
    await page.goto('/en/admin/service-approval')
    const main = page.getByRole('main'), editor = main.locator('.editor')
    await main.getByRole('button', { name: 'Review Example service' }).click()
    const select = editor.getByLabel('Compliance review'), save = editor.getByRole('button', { name: 'Save review' })
    await select.selectOption('approved')
    await save.click()
    await expect(editor.getByRole('alert')).toContainText('Could not confirm the update')
    await expect(editor.getByRole('alert')).toBeFocused()
    await expect(select).toBeDisabled()
    await expect(save).toBeDisabled()
    await expect(editor.getByRole('status')).toHaveCount(0)
    expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(1)
    await editor.getByRole('button', { name: 'Reload service' }).click()
    await expect(editor.getByRole('heading', { name: 'Example service' })).toBeFocused()
    await expect(select).toBeEnabled()
    await expect(select).toHaveValue(outcome === 'laterVersion' || outcome === 'wrongReview' ? 'rejected' : 'approved')
    expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(1)
    expect(calls.filter(call => call.method === 'GET' && call.path.endsWith('/' + id))).toHaveLength(2)
  })
}

test('write 401 removes service controls and offers localized sign-in', async ({ page, context, baseURL }) => {
  const calls = await fixture(context, baseURL!, { patchStatus: 401 })
  await page.goto('/en/admin/service-approval')
  const main = page.getByRole('main'), editor = main.locator('.editor')
  await main.getByRole('button', { name: 'Review Example service' }).click()
  await editor.getByLabel('Compliance review').selectOption('approved')
  await editor.getByRole('button', { name: 'Save review' }).click()
  const alert = main.getByRole('alert')
  await expect(alert).toBeFocused()
  const link = alert.getByRole('link', { name: 'Sign in' })
  const url = new URL((await link.getAttribute('href'))!, page.url())
  expect(url.pathname).toBe('/en/auth/login')
  expect(url.searchParams.get('returnTo')).toBe('/en/admin/service-approval')
  await expect(editor).toHaveCount(0)
  await expect(main.getByText('Example service', { exact: true })).toHaveCount(0)
  expect(calls.filter(call => call.method === 'PATCH')).toHaveLength(1)
})
