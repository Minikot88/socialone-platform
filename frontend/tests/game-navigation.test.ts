import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApplication } from '../legacy/application'
import type { PublicData } from '../app/public-data'
import { locales } from '../app/i18n'

const game = { id: 17, name: 'Navigation fixture', source: 'live', category: null, price: 500,
  packages: [{ id: 23, name: 'Test package', retail: 500 }, { id: 27, name: 'Second package', retail: 900 }] }
const snapshot: PublicData = {
  locale: 'th', page: 'games', fixtures: true, catalog: { games: [game], services: [] },
  shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [], detail: game,
}
const customer = { id: 8, name: 'Local test', role: 'customer', csrf: 'test', balance: 0, permissions: [] }
let app: App | undefined
let account: typeof customer | null
let quoteBody: unknown
let gameStore: (typeof game)[]
let pendingQuote: Promise<Response> | undefined
let fixtureMode = true
let runtimePort = '18015'

beforeEach(() => {
  account = null
  quoteBody = undefined
  gameStore = [game]
  pendingQuote = undefined
  fixtureMode = true
  runtimePort = '18015'
  localStorage.clear()
  document.body.innerHTML = '<div id="app"></div>'
  vi.stubGlobal('fetch', async (input: string, request?: RequestInit) => {
    const url = new URL(input, location.origin)
    const endpoint = url.pathname.replace('/api/v1/', '')
    if (endpoint === 'login') account = customer
    if (endpoint === 'me' || endpoint === 'login') return Response.json({ user: account })
    if (endpoint === 'game-store') return new Response(JSON.stringify({ games: gameStore }), {
      headers: { 'Content-Type': 'application/json', 'X-SocialOne-Fixtures': fixtureMode ? '1' : '0' },
    })
    if (endpoint === 'game-quote') {
      const payload = JSON.parse(String(request?.body)) as { package_id: number }
      quoteBody = payload
      return pendingQuote ?? Response.json({ total: payload.package_id === 27 ? 900 : 500, coupon: '' })
    }
    if (endpoint === 'market/render-snapshot') {
      const path = url.searchParams.get('path') || ''
      return Response.json(path === 'shop' ? { ...snapshot, page: 'shop', detail: null }
        : path === 'games' ? { ...snapshot, page: 'games', detail: null } : snapshot)
    }
    if (endpoint === 'market/account/locale') return Response.json({ locale: 'th', configured: false })
    if (endpoint === 'shop/cart') return Response.json({ items: [{ id: 42, name: 'Test SKU', stock: 3, price: 1000, quantity: 2 }] })
    if (endpoint === 'shop/wishlist') return Response.json({ ids: [] })
    if (endpoint === 'market/notifications/unread') return Response.json({ unread: 0 })
    throw new Error('Unexpected fixture endpoint: ' + endpoint)
  })
})
afterEach(() => {
  app?.unmount()
  app = undefined
  vi.unstubAllGlobals()
})

async function open(path: string) {
  history.replaceState({}, '', '/v4' + path)
  const application = await createApplication(path)
  vi.stubGlobal('location', { hostname: '127.0.0.1', port: runtimePort, origin: 'http://127.0.0.1:' + runtimePort })
  app = application.app
  app.mount('#app')
  await flushPromises()
  return application.router
}

it('returns a guest to the selected game after signing in', async () => {
  const router = await open('/en/games/17')
  const link = document.querySelector<HTMLAnchorElement>('main a[href*="/login"]')!
  expect(link.getAttribute('href')).toBe('/v4/en/login?game=17')
  await router.push(link.getAttribute('href')!.slice(3))
  await flushPromises()
  document.querySelector('main form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/en/games?game=17'))
  await vi.waitFor(() => expect(document.querySelector('main select')?.textContent).toContain('Test package'))
})

it.each([
  ['#package-27', '#package-27', '27'],
  ['#package-999', '#package-999', ''],
  ['#package-invalid', '#package-0', ''],
  ['#package-2147483648', '#package-0', ''],
  ['#details', '', '23'],
])('handles the guest package fragment %s through sign-in', async (detailHash, returnHash, packageId) => {
  const router = await open('/en/games/17' + detailHash)
  const link = document.querySelector<HTMLAnchorElement>('main a[href*="/login"]')!
  const loginHash = detailHash.startsWith('#package-') ? detailHash : ''
  expect(link.getAttribute('href')).toBe('/v4/en/login?game=17' + loginHash)
  await router.push(link.getAttribute('href')!.slice(3))
  await flushPromises()
  document.querySelector('main form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/en/games?game=17' + returnHash))
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe(packageId))
  expect(document.querySelector<HTMLButtonElement>('main .checkout-panel button[type="submit"]')?.disabled).toBe(!packageId)
  const uid = document.querySelector<HTMLInputElement>('main input[maxlength="50"]')!
  uid.value = '000012'
  uid.dispatchEvent(new Event('input', { bubbles: true }))
  uid.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  if (packageId) {
    await vi.waitFor(() => expect(quoteBody).toMatchObject({ package_id: Number(packageId), uid: '000012' }))
  } else {
    await flushPromises()
    expect(quoteBody).toBeUndefined()
  }
})

it('takes a signed-in customer from detail to the linked package', async () => {
  account = customer
  const router = await open('/th/games/17#package-27')
  const link = document.querySelector<HTMLAnchorElement>('main a[href*="?game=17"]')
  expect(link?.getAttribute('href')).toBe('/v4/th/games?game=17#package-27')
  await router.push(link!.getAttribute('href')!.slice(3))
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('27'))
})

it('uses the deep-linked package for review and requires a new choice when a link no longer matches', async () => {
  account = customer
  const router = await open('/th/games?game=17#package-27')
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('27'))
  const uid = document.querySelector<HTMLInputElement>('main input[maxlength="50"]')!
  uid.value = '000012'
  uid.dispatchEvent(new Event('input', { bubbles: true }))
  uid.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(quoteBody).toMatchObject({ package_id: 27, uid: '000012' }))
  await vi.waitFor(() => expect(document.querySelector('main .topup-review')?.textContent).toContain('Second package'))
  expect(Array.from(document.querySelectorAll('main .topup-review dd')).map(el => el.textContent)).toContain('000012')

  await router.push('/th/games?game=17#package-23')
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('23'))
  expect(document.querySelector('main .topup-review')).toBeNull()

  await router.push('/th/games?game=17#package-999')
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe(''))
  expect(document.querySelector<HTMLButtonElement>('main .checkout-panel button[type="submit"]')?.disabled).toBe(true)
  quoteBody = undefined
  uid.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  await flushPromises()
  expect(quoteBody).toBeUndefined()

  const available = document.querySelector<HTMLInputElement>('main #topup-package-23')!
  available.click()
  await vi.waitFor(() => expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('23'))
  uid.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(quoteBody).toMatchObject({ package_id: 23, uid: '000012' }))
})

it('does not open a checkout form when the selected game is unavailable', async () => {
  account = customer
  await open('/th/games?game=500')
  await vi.waitFor(() => expect(document.querySelector('main')?.textContent).toContain('เกมที่เลือกไม่มีแพ็กเกจ'))
  expect(document.querySelector('main form')).toBeNull()
})

it('hides mock checkout when the runtime does not report fixture mode', async () => {
  account = customer
  fixtureMode = false
  await open('/th/games?game=17')
  await vi.waitFor(() => expect(document.querySelector('main')?.textContent).toContain('ขณะนี้ยังไม่สามารถเติมเงินเกมผ่านเว็บไซต์ได้'))
  expect(document.querySelector('main .checkout-panel')).toBeNull()
  expect(document.querySelectorAll('main .topup-unavailable')).toHaveLength(1)
  expect(document.querySelector('main .topup-hero p')).toBeNull()
  expect(document.querySelector('main')?.textContent).not.toContain('Navigation fixture')
  expect(document.querySelector('main')?.textContent).not.toContain('Test package')
  expect(document.querySelector('main .game-card-grid')).toBeNull()
  expect(quoteBody).toBeUndefined()
})

it('hides the mock catalog and labels on storefront port 18014 even if fixtures are reported', async () => {
  account = customer
  runtimePort = '18014'
  await open('/th/games?game=17')
  await vi.waitFor(() => expect(document.querySelector('main')?.textContent).toContain('ขณะนี้ยังไม่สามารถเติมเงินเกมผ่านเว็บไซต์ได้'))
  expect(document.querySelectorAll('main .topup-unavailable')).toHaveLength(1)
  expect(document.querySelector('main .topup-hero p')).toBeNull()
  expect(document.querySelector('main')?.textContent).not.toContain('TEST WALLET')
  expect(document.querySelector('main')?.textContent).not.toContain('Navigation fixture')
  expect(document.querySelector('main')?.textContent).not.toContain('Test package')
  expect(document.querySelector('main .game-card-grid')).toBeNull()
  expect(quoteBody).toBeUndefined()
})

it('retains the game and package catalog on fixture-enabled QA port 18015', async () => {
  account = customer
  await open('/th/games?game=17')
  await vi.waitFor(() => expect(document.querySelector('main')?.textContent).toContain('Navigation fixture'))
  expect(document.documentElement.dataset.fixtures).toBe('true')
  expect(document.querySelector('main')?.textContent).toContain('ระบบทดลอง')
  expect(document.querySelector('main')?.textContent).toContain('Test package')
})

it('sends the exact player UID when requesting a review', async () => {
  account = customer
  await open('/th/games?game=17')
  const input = await vi.waitFor(() => {
    const uid = document.querySelector<HTMLInputElement>('main input[maxlength="50"]')
    expect(uid).not.toBeNull()
    return uid!
  })
  input.value = '000012'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(quoteBody).toEqual({ package_id: 23, uid: '000012', coupon: '' }))
  await vi.waitFor(() => expect(document.querySelector('main .topup-review')?.textContent ?? '').toContain('000012'))
})

it.each([200, 409])('ignores a pending quote (HTTP %i) when the router selects another game', async (status) => {
  account = customer
  gameStore.push({ ...game, id: 18, name: 'Another game', packages: [{ id: 24, name: 'Another package', retail: 700 }] })
  let finishQuote!: (response: Response) => void
  pendingQuote = new Promise(resolve => { finishQuote = resolve })
  const router = await open('/th/games?game=17')
  const uid = await vi.waitFor(() => {
    const input = document.querySelector<HTMLInputElement>('main input[maxlength="50"]')
    expect(input).not.toBeNull()
    return input!
  })
  uid.value = '000012'
  uid.dispatchEvent(new Event('input', { bubbles: true }))
  uid.form!.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(quoteBody).toMatchObject({ package_id: 23 }))

  await router.push('/th/games?game=18')
  await vi.waitFor(() => expect(document.querySelector('main select')?.textContent).toContain('Another package'))
  const body = status === 200 ? { total: 500, coupon: '' } : { error: 'Old game quote failed' }
  finishQuote(Response.json(body, { status }))
  await flushPromises()

  expect(document.querySelector('main .checkout-panel [aria-live="polite"]')).toBeNull()
  expect(document.querySelector<HTMLInputElement>('main input[maxlength="50"]')?.value).toBe('')
  expect(document.querySelector('main')?.textContent).not.toContain('Old game quote failed')
})

it('keeps the same signed-in cart and its form state through all 14 language selections', async () => {
  account = customer
  localStorage.setItem('socialone-display-preferences', 'allow')
  const router = await open('/th/shop?q=SKU#cart-title')
  const cartInput = await vi.waitFor(() => {
    const input = document.querySelector<HTMLInputElement>('[aria-labelledby="cart-title"] input')
    expect(input).not.toBeNull()
    return input!
  })
  cartInput.value = 'TEST-COUPON'
  cartInput.dispatchEvent(new Event('input', { bubbles: true }))
  for (const item of [...locales.slice(1), locales[0]!]) {
    document.querySelector<HTMLButtonElement>('.language-control > button')!.click()
    await flushPromises()
    const choices = [...document.querySelectorAll<HTMLButtonElement>('.language-list button')]
    choices.find(button => button.querySelector('bdi')?.lang === item.htmlLang)!.click()
    await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/' + item.code + '/shop?q=SKU#cart-title'))
    await flushPromises()
    expect(document.documentElement.lang).toBe(item.htmlLang)
    expect(document.documentElement.dir).toBe(item.dir)
    expect(localStorage.getItem('socialone-locale')).toBe(item.code)
    expect(document.querySelector('[aria-labelledby="cart-title"] input')).toBe(cartInput)
    expect(cartInput.value).toBe('TEST-COUPON')
    expect(document.querySelector('[aria-labelledby="cart-title"]')?.textContent).toContain('Test SKU')
    expect(document.querySelector('.account-nav')?.textContent).toContain(customer.name)
  }
})

it('uses saved locale on a bare route and keeps explicit deep links authoritative', async () => {
  localStorage.setItem('socialone-display-preferences', 'allow')
  localStorage.setItem('socialone-locale', 'ar')
  const router = await open('/shop?q=SKU')
  expect(router.currentRoute.value.fullPath).toBe('/ar/shop?q=SKU')
  await router.push('/zh-Hant/shop')
  expect(router.currentRoute.value.fullPath).toBe('/zh-hant/shop')
  expect(document.documentElement.lang).toBe('zh-Hant')
})
