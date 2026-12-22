import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import AffiliateAdmin from '../app/features/admin/pages/AffiliateAdmin.vue'

const api = vi.hoisted(() => vi.fn())
const session = vi.hoisted(() => ({ account: { permissions: ['catalog'] } }))
vi.mock('../app/adapters/http/api', () => ({ api }))
vi.mock('../app/stores/session', () => ({ useSession: () => session }))

const offer = {
  id: 1, type: 'gear', state: 'published', title: 'Keyboard', provider_name: 'Accessories',
  merchant: 'Store', provider_product_id: 'K1', source_url: 'https://catalog.example/key',
  destination_url: 'https://store.example/key?ref=private-ref', source_allowed: true, destination_allowed: true,
}
const offers = [
  ...Array.from({ length: 10 }, (_, i) => ({ ...offer, id: i + 1 })),
  { ...offer, id: 11, type: 'membership', state: 'draft', source_allowed: false, destination_allowed: undefined },
  { ...offer, id: 12, type: 'membership', state: 'archived', destination_allowed: undefined },
  { ...offer, id: 13, state: 'draft', provider_name: 'Other', destination_url: 'http://store.example' },
]

async function render(locale = 'en') {
  const page = mount(AffiliateAdmin, { global: { plugins: [await makeI18n(locale)] } })
  await flushPromises()
  return page
}

describe('Affiliate catalog statistics', () => {
  beforeEach(() => {
    session.account.permissions = ['catalog']
    api.mockReset().mockResolvedValue({ offers })
  })

  it('counts each matching offer once per group before pagination and reuses the row domain policy', async () => {
    const page = await render()
    const counts = () => Object.fromEntries(page.get('.offer-stats').findAll('dd').map(item => [item.attributes('data-stat'), Number(item.text())]))
    const totals = { gear: 11, membership: 2, draft: 2, published: 10, archived: 1, allowed: 10, blocked: 2, unchecked: 1 }
    expect(counts()).toEqual(totals)
    expect(page.get('.offer-stats').text()).not.toMatch(/private-ref|store\.example|click|conversion|commission|revenue/i)
    await page.get('[data-action="next-offers"]').trigger('click')
    expect(counts()).toEqual(totals)
    await page.get('#offer-provider').setValue('Accessories')
    await page.get('#offer-policy').setValue('blocked')
    expect(counts()).toEqual({ gear: 0, membership: 1, draft: 1, published: 0, archived: 0, allowed: 0, blocked: 1, unchecked: 0 })
    await page.get('#offer-search').setValue('no match')
    expect(Object.values(counts())).toEqual(Array(8).fill(0))
    await page.get('[data-action="clear-filters"]').trigger('click')
    expect(counts()).toEqual(totals)
    expect(api.mock.calls).toEqual([['affiliate/staff/offers']])
  })

  it('shows zeroes for a confirmed empty response and hides stale totals during a failed refresh', async () => {
    const page = await render()
    expect(page.get('[data-stat="published"]').text()).toBe('10')
    let fail!: (error: Error) => void
    api.mockReturnValueOnce(new Promise((_, reject) => { fail = reject }))
    await page.get('.admin-heading button').trigger('click')
    expect(page.find('.offer-stats').exists()).toBe(false)
    fail(new Error('Catalog unavailable'))
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Catalog unavailable')
    expect(page.find('.offer-stats').exists()).toBe(false)
    expect(page.find('.section-title [role="status"]').exists()).toBe(false)
    api.mockResolvedValueOnce({ offers: [] })
    await page.get('.admin-heading button').trigger('click')
    await flushPromises()
    expect(page.get('.offer-stats').findAll('dd').map(item => item.text())).toEqual(Array(8).fill('0'))
  })

  it('does not expose inventory to a reviewer without catalog access', async () => {
    session.account.permissions = ['publish']
    api.mockResolvedValueOnce({ reviews: [] })
    const page = await render()
    expect(page.find('.offer-stats').exists()).toBe(false)
    expect(api.mock.calls).toEqual([['affiliate/staff/reviews?state=pending']])
  })

  it('ignores late inventory from an older load when a review error enabled an earlier retry', async () => {
    session.account.permissions = ['catalog', 'publish']
    let finish!: (response: object) => void
    api.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
      .mockRejectedValueOnce(new Error('Review queue unavailable'))
      .mockResolvedValueOnce({ offers: [offer] })
      .mockResolvedValueOnce({ reviews: [] })
    const page = await render()
    expect(page.find('.offer-stats').exists()).toBe(false)
    await page.get('.admin-heading button').trigger('click')
    await flushPromises()
    expect(page.get('[data-stat="published"]').text()).toBe('1')
    finish({ offers })
    await flushPromises()
    expect(page.get('[data-stat="published"]').text()).toBe('1')
  })

  it.each(locales)('uses the existing $code labels and explains the loaded offer limit', async ({ code }) => {
    const page = await render(code)
    const { affiliateAdmin: copy } = await messagesFor(code) as Record<string, Record<string, string>>
    const stats = page.get('.offer-stats')
    expect(page.text()).toContain(copy.linkScope)
    for (const key of ['type', 'gear', 'membership', 'status', 'stateDraft', 'statePublished', 'stateArchived',
      'linkPolicy', 'linkAllowed', 'linkBlocked', 'linkUnchecked']) {
      expect(stats.text()).toContain(copy[key])
    }
    page.unmount()
  })
})
