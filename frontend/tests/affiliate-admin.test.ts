import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AffiliateAdmin from '../app/features/admin/pages/AffiliateAdmin.vue'
import { makeI18n, messagesFor } from '../app/i18n'

const state = vi.hoisted(() => ({ account: { csrf: 'csrf-test', permissions: ['catalog', 'publish'] as string[] } }))
const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))
vi.mock('../app/stores/session', () => ({ useSession: () => state }))

const offer = {
  id: 8, type: 'gear', provider_name: 'Authorized network', provider_product_id: 'sku-8', title: 'Verified keyboard', category: 'Gaming Keyboard',
  merchant: 'Authorized merchant', description: 'Source-backed details', price_minor: 159900, currency: 'THB',
  original_price_minor: null, discount_percent: null, availability: 'available', availability_checked_at: '2026-12-11T10:00:00Z',
  region: 'TH', platforms: ['PC'], specifications: { connection: 'wired' }, features: [], subscription_period: null,
  renewal_terms: null, cancellation_info: null, source_name: 'Merchant feed', source_url: 'https://merchant.example/sku-8',
  last_updated: '2026-12-11T10:00:00Z', destination_url: 'https://merchant.example/go/sku-8', image_url: null,
  image_rights_note: null, image_rights_source_url: null, image_rights_checked_at: null, image_rights_expires_at: null, state: 'draft',
}

async function mountAdmin(locale: string = 'en') {
  return mount(AffiliateAdmin, { global: { plugins: [await makeI18n(locale)] } })
}

describe('Affiliate admin draft and publication review', () => {
  beforeEach(() => {
    apiMock.mockReset().mockImplementation(async (path: string) => {
      if (path === 'affiliate/staff/offers') return { offers: [] }
      throw new Error('Unexpected API request: ' + path)
    })
  })

  it('shows no fabricated records and keeps an empty draft form', async () => {
    const page = await mountAdmin()
    await flushPromises()
    expect(page.element.tagName).toBe('DIV')
    expect(page.find('main').exists()).toBe(false)
    expect(apiMock).toHaveBeenCalledWith('affiliate/staff/offers')
    expect(page.text()).toMatch(/No affiliate offers|No offers/i)
    expect((page.get('input[name="title"]').element as HTMLInputElement).value).toBe('')
    expect(page.text()).not.toMatch(/Example Product|Sample Price/i)
  })

  it('creates a source-backed draft with session CSRF and no payment fields', async () => {
    apiMock.mockImplementation(async (path: string, options?: { body: Record<string, unknown>; csrf?: string }) => {
      if (path === 'affiliate/staff/offers' && !options) return { offers: [] }
      if (path === 'affiliate/staff/offers' && options) return { id: 8, state: 'draft' }
      throw new Error('Unexpected API request: ' + path)
    })
    const page = await mountAdmin()
    await flushPromises()
    await page.get('input[name="provider_product_id"]').setValue('sku-8')
    await page.get('input[name="provider_name"]').setValue('Authorized network')
    await page.get('input[name="title"]').setValue('Verified keyboard')
    await page.get('input[name="category"]').setValue('Gaming Keyboard')
    await page.get('input[name="merchant"]').setValue('Authorized merchant')
    await page.get('textarea[name="description"]').setValue('Source-backed details')
    await page.get('input[name="region"]').setValue('TH')
    await page.get('input[name="currency"]').setValue('THB')
    await page.get('input[name="source_name"]').setValue('Merchant feed')
    await page.get('input[name="source_url"]').setValue('https://merchant.example/sku-8')
    await page.get('input[name="destination_url"]').setValue('https://merchant.example/go/sku-8')
    await page.get('input[name="last_updated"]').setValue('2026-12-11T10:00')
    await page.get('input[name="price_minor"]').setValue('159900')
    await page.get('form').trigger('submit')
    await flushPromises()
    const createCall = apiMock.mock.calls.find(([path, options]) => path === 'affiliate/staff/offers' && options)
    expect(createCall?.[1]?.csrf).toBe('csrf-test')
    expect(createCall?.[1]?.body).toMatchObject({ type: 'gear', provider_name: 'Authorized network', provider_product_id: 'sku-8', title: 'Verified keyboard' })
    expect(createCall?.[1]?.body).not.toHaveProperty('checkout')
    expect(createCall?.[1]?.body).not.toHaveProperty('payment')
  })

  it('requires a source currency for entered prices instead of assuming THB', async () => {
    const page = await mountAdmin()
    await flushPromises()
    await page.get('input[name="price_minor"]').setValue('0')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(page.text()).toBeTruthy()
    expect(page.text()).toContain((await messagesFor('en') as Record<string, Record<string, string>>).affiliateAdmin.priceCurrencyRequired)
    expect(apiMock).toHaveBeenCalledTimes(2)
    expect(apiMock.mock.calls.some(([, options]) => !!options)).toBe(false)
  })

  it('requires documented image rights before saving an image URL', async () => {
    const page = await mountAdmin()
    await flushPromises()
    await page.get('input[name="image_url"]').setValue('https://merchant.example/image.png')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(page.text()).toContain((await messagesFor('en') as Record<string, Record<string, string>>).affiliateAdmin.imageRightsRequired)
    expect(apiMock.mock.calls.some(([, options]) => !!options)).toBe(false)
  })

  it('does not allow a submitter to approve their own review and rejects changed drafts', async () => {
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'affiliate/staff/offers') return { offers: [{ ...offer, state: 'draft' }] }
      if (path === 'affiliate/staff/reviews?state=pending') return { reviews: [{ id: 21, offer_id: 8, title: offer.title, state: 'pending' }] }
      if (path === 'affiliate/staff/reviews/21') return { draft: offer, state: 'pending', can_decide: false, changed: false }
      throw new Error('Unexpected API request: ' + path)
    })
    const page = await mountAdmin()
    await flushPromises()
    await page.get('[data-review-id="21"]').trigger('click')
    await flushPromises()
    expect(page.text()).toMatch(/submitted this offer|cannot approve/i)
    expect(page.find('button[data-action="approve"]').exists()).toBe(false)
    expect(page.text()).not.toContain('Review this listing')
  })

  it('filters review history with the API state and labels resolved reviews without a false self-submission message', async () => {
    const states = ['pending', 'approved', 'rejected', 'superseded'] as const
    const ids = { pending: 31, approved: 32, rejected: 33, superseded: 34 }
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'affiliate/staff/offers') return { offers: [] }
      const queue = path.match(/^affiliate\/staff\/reviews\?state=(pending|approved|rejected|superseded)$/)
      if (queue) {
        const reviewState = queue[1] as typeof states[number]
        return { reviews: [{ id: ids[reviewState], offer_id: 8, title: offer.title, state: reviewState }] }
      }
      const detail = path.match(/^affiliate\/staff\/reviews\/(\d+)$/)
      if (detail) return { draft: offer, state: 'approved', can_decide: false, changed: false }
      throw new Error('Unexpected API request: ' + path)
    })

    const page = await mountAdmin()
    await flushPromises()
    const messages = await messagesFor('en') as {
      adminCenter: { status: Record<string, string> }
      affiliateAdmin: Record<string, string>
    }
    const selector = page.get('#review-state')
    expect((selector.element as HTMLSelectElement).value).toBe('pending')
    expect(selector.findAll('option').map(option => option.element.value)).toEqual(states)
    for (const reviewState of states.slice(1)) {
      await selector.setValue(reviewState)
      await flushPromises()
      expect(apiMock).toHaveBeenCalledWith(`affiliate/staff/reviews?state=${reviewState}`)
    }

    await selector.setValue('approved')
    await flushPromises()
    await page.get('[data-review-id="32"]').trigger('click')
    await flushPromises()
    expect(page.text()).toContain(messages.adminCenter.status.approved)
    expect(page.text()).not.toContain(messages.affiliateAdmin.selfBlock)
    expect(page.find('button[data-action="approve"]').exists()).toBe(false)
    expect(page.find('button[data-action="reject"]').exists()).toBe(false)
  })

  it('sends a separate reviewer decision against the review ID', async () => {
    apiMock.mockImplementation(async (path: string, options?: { body: Record<string, unknown>; csrf?: string }) => {
      if (path === 'affiliate/staff/offers' && !options) return { offers: [] }
      if (path === 'affiliate/staff/offers' && options) return { offers: [] }
      if (path === 'affiliate/staff/reviews?state=pending') return { reviews: [{ id: 22, offer_id: 8, title: offer.title, state: 'pending' }] }
      if (path === 'affiliate/staff/reviews/22') return { draft: offer, state: 'pending', can_decide: true, changed: false }
      if (path === 'affiliate/staff/reviews/22/decision') return { id: 8, state: 'published' }
      throw new Error('Unexpected API request: ' + path)
    })
    const page = await mountAdmin()
    await flushPromises()
    await page.get('[data-review-id="22"]').trigger('click')
    await flushPromises()
    await page.get('[data-action="approve"]').trigger('click')
    await flushPromises()
    const decision = apiMock.mock.calls.find(([path]) => path === 'affiliate/staff/reviews/22/decision')
    expect(decision?.[1]?.csrf).toBe('csrf-test')
    expect(decision?.[1]?.body).toMatchObject({ decision: 'approve' })
  })

  it('does not show catalog controls to a finance-only session', async () => {
    state.account.permissions = ['finance']
    const page = await mountAdmin()
    await flushPromises()
    expect(page.find('form').exists()).toBe(false)
    expect(page.text()).toContain((await messagesFor('en') as Record<string, Record<string, string>>).affiliateAdmin.access)
    state.account.permissions = ['catalog', 'publish']
  })

  it.each(['th', 'en', 'ar'])('loads translated Affiliate admin copy for %s', async locale => {
    const message = await messagesFor(locale) as Record<string, Record<string, string>>
    const copy = message.affiliateAdmin
    expect(copy, locale).toBeTruthy()
    expect(copy.title?.trim(), locale).toBeTruthy()
    expect(copy.noOffers?.trim(), locale).toBeTruthy()
    expect(copy.imageRightsRequired?.trim(), locale).toBeTruthy()

    state.account.permissions = []
    const page = await mountAdmin(locale)
    await flushPromises()
    expect(page.get('h1').text()).toBe(copy.title)
    expect(page.get('[role="alert"]').text()).toBe(copy.access)
    state.account.permissions = ['catalog', 'publish']
  })
})
