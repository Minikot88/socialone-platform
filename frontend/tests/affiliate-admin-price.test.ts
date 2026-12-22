import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { locales, makeI18n } from '../app/i18n'
import { affiliatePriceLocales } from '../app/i18n/affiliate-price'
import AffiliateAdmin from '../app/features/admin/pages/AffiliateAdmin.vue'

const api = vi.hoisted(() => vi.fn())
const session = vi.hoisted(() => ({ account: { permissions: ['catalog'] as string[], csrf: 'csrf-test' } }))
vi.mock('../app/adapters/http/api', () => ({ api }))
vi.mock('../app/stores/session', () => ({ useSession: () => session }))

const published = {
  id: 3, title: 'Fixture keyboard', type: 'gear', state: 'published', category: 'Accessories',
  merchant: 'Fixture merchant', provider_name: 'Fixture network', provider_product_id: 'example-3',
  description: 'Synthetic verification record', price_minor: 159900, currency: 'USD',
  original_price_minor: 179900, discount_percent: 11.12,
  source_url: 'https://catalog.example/sku-3', destination_url: 'https://merchant.example/sku-3',
  source_allowed: true, destination_allowed: true,
}
const unpriced = { ...published, id: 4, price_minor: null, currency: null }
const draft = { ...published, id: 5, state: 'draft' }
const archived = { ...published, id: 6, state: 'archived' }
const free = { ...published, id: 7, price_minor: 0, original_price_minor: null, discount_percent: null }
const summary = { id: 8, offer_id: published.id, title: published.title, state: 'pending' }
const formSelector = '#affiliate-price-form-3'
const actionSelector = '[data-offer-id="3"] [data-action="price-review"]'

async function render(locale = 'en') {
  const page = mount(AffiliateAdmin, {
    attachTo: document.body,
    global: { plugins: [await makeI18n(locale)], stubs: { AffiliateSources: true } },
  })
  await flushPromises()
  return page
}

enableAutoUnmount(afterEach)

beforeEach(() => {
  session.account.permissions = ['catalog']
  api.mockReset().mockImplementation(async (path: string) => {
    if (path === 'affiliate/staff/offers') return { offers: [published, unpriced, draft, archived, free] }
    if (path === 'affiliate/staff/offers/3/price-review') return { id: 8, state: 'pending' }
    throw new Error(`Unexpected request: ${path}`)
  })
})

it('lets catalog staff propose a different price only for published, priced offers', async () => {
  const page = await render()
  expect(page.findAll('[data-action="price-review"]').map(control => control.element.id)).toEqual([
    'affiliate-price-action-3', 'affiliate-price-action-7',
  ])
  const action = page.get(actionSelector)
  expect(action.attributes('aria-expanded')).toBe('false')
  await action.trigger('click')
  const form = page.get(formSelector)
  const input = form.get('input')
  expect(document.activeElement).toBe(input.element)
  expect(action.attributes('aria-expanded')).toBe('true')
  expect(action.attributes('aria-controls')).toBe(form.element.id)
  expect(form.text()).toContain('Approval clears the existing comparison price and discount.')

  for (const invalid of ['', '0', '-100', '159900', '5.5', '1000000000001']) {
    await input.setValue(invalid)
    expect(form.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await form.trigger('submit')
  }
  expect(api.mock.calls).toEqual([['affiliate/staff/offers']])

  await input.setValue('139900')
  expect(form.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  await form.trigger('submit')
  await flushPromises()
  expect(api.mock.calls).toEqual([
    ['affiliate/staff/offers'],
    ['affiliate/staff/offers/3/price-review', {
      body: { price_minor: 139900, expected_price_minor: 159900, currency: 'USD' }, csrf: 'csrf-test',
    }],
    ['affiliate/staff/offers'],
  ])
  expect(page.get('[data-offer-id="3"] [data-current-price]').text()).toBe('159,900 USD')
  expect(page.get('.state.success[role="status"]').text()).toContain('The storefront price is unchanged.')
  expect(page.find(formSelector).exists()).toBe(false)
  expect(document.activeElement).toBe(page.get(actionSelector).element)
})

it('keeps the form and current price after a rejected stale request', async () => {
  api.mockResolvedValueOnce({ offers: [published] }).mockRejectedValueOnce(new Error('Price changed. Refresh and try again.'))
  const page = await render()
  await page.get(actionSelector).trigger('click')
  const form = page.get(formSelector)
  await form.get('input').setValue('139900')
  await form.trigger('submit')
  await flushPromises()
  expect(page.get('.state.error[role="alert"]').text()).toBe('Price changed. Refresh and try again.')
  expect(page.get('[data-current-price]').text()).toBe('159,900 USD')
  expect((form.get('input').element as HTMLInputElement).value).toBe('139900')
  expect(page.find('.state.success').exists()).toBe(false)
})

it('shows both current and proposed values to a separate publisher', async () => {
  session.account.permissions = ['publish']
  api.mockImplementation(async (path: string) => {
    if (path === 'affiliate/staff/reviews?state=pending') return { reviews: [summary] }
    if (path === 'affiliate/staff/reviews/8') return {
      draft: published, state: 'pending', can_decide: true, changed: false,
      proposed_price_minor: 139900, previous_price_minor: 159900,
    }
    if (path === 'affiliate/staff/reviews/8/decision') return { id: published.id, state: 'published' }
    throw new Error(`Unexpected request: ${path}`)
  })
  const page = await render()
  expect(page.find('[data-action="price-review"]').exists()).toBe(false)
  await page.get('[data-review-id="8"]').trigger('click')
  await flushPromises()
  const detail = page.get('.review-detail')
  expect(detail.get('[data-current-price]').text()).toBe('159,900 USD')
  expect(detail.get('[data-proposed-price]').text()).toBe('139,900 USD')
  expect(detail.text()).toContain('Current price (minor units)')
  expect(detail.text()).toContain('Proposed price (minor units)')
  expect(detail.get('[data-action="approve"]').attributes('disabled')).toBeUndefined()
  await detail.get('[data-action="approve"]').trigger('click')
  await flushPromises()
  expect(api.mock.calls).toEqual([
    ['affiliate/staff/reviews?state=pending'], ['affiliate/staff/reviews/8'],
    ['affiliate/staff/reviews/8/decision', { body: { decision: 'approve', reason: '' }, csrf: 'csrf-test' }],
    ['affiliate/staff/reviews?state=pending'],
  ])
})

it('distinguishes a changed current amount from the price when the review was submitted', async () => {
  session.account.permissions = ['publish']
  api.mockResolvedValueOnce({ reviews: [summary] }).mockResolvedValueOnce({
    draft: { ...published, price_minor: 169900 }, state: 'pending', can_decide: true, changed: true,
    proposed_price_minor: 139900, previous_price_minor: 159900,
  })
  const page = await render()
  await page.get('[data-review-id="8"]').trigger('click')
  await flushPromises()
  const detail = page.get('.review-detail')
  expect(detail.get('[data-current-price]').text()).toBe('169,900 USD')
  expect(detail.text()).toContain('Price at submission (minor units)')
  expect(detail.text()).toContain('159,900 USD')
  expect(detail.find('[data-action="approve"]').exists()).toBe(false)
})

it('keeps the self-approval controls and uses Thai copy for a price review', async () => {
  session.account.permissions = ['catalog', 'publish']
  api.mockImplementation(async (path: string) => {
    if (path === 'affiliate/staff/offers') return { offers: [published] }
    if (path === 'affiliate/staff/reviews?state=pending') return { reviews: [summary] }
    if (path === 'affiliate/staff/reviews/8') return {
      draft: published, state: 'pending', can_decide: false, changed: false,
      proposed_price_minor: 139900, previous_price_minor: 159900,
    }
    throw new Error(`Unexpected request: ${path}`)
  })
  const page = await render('th')
  expect(page.get(actionSelector).text()).toBe('เสนอเปลี่ยนราคา')
  await page.get('[data-review-id="8"]').trigger('click')
  await flushPromises()
  const detail = page.get('.review-detail')
  expect(detail.text()).toContain('ราคาที่เสนอ (หน่วยย่อย)')
  expect(detail.find('[data-action="approve"]').exists()).toBe(false)
  expect(detail.find('[data-action="reject"]').exists()).toBe(false)
})

it('provides complete price-review copy for every supported locale', () => {
  expect(Object.keys(affiliatePriceLocales).sort()).toEqual(locales.map(locale => locale.code).sort())
  for (const copy of Object.values(affiliatePriceLocales)) {
    expect(Object.keys(copy).sort()).toEqual(Object.keys(affiliatePriceLocales.en).sort())
    expect(Object.values(copy).every(message => message.trim())).toBe(true)
  }
})
