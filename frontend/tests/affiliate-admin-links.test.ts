import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import AffiliateAdmin from '../app/features/admin/pages/AffiliateAdmin.vue'

const api = vi.hoisted(() => vi.fn())
const session = vi.hoisted(() => ({ account: { permissions: ['catalog'], csrf: 'csrf-test' } }))
vi.mock('../app/adapters/http/api', () => ({ api }))
vi.mock('../app/stores/session', () => ({ useSession: () => session }))

const draft = {
  id: 1, title: 'Headset', type: 'gear', state: 'draft', merchant: 'Audio shop',
  provider_name: 'Audio network', provider_product_id: 'HS-001', availability: 'unknown',
  source_url: 'https://catalog.example/item/1', destination_url: 'https://shop.example/go?ref=private-ref',
  source_allowed: true, destination_allowed: false,
}
const published = { ...draft, id: 2, title: 'Screen', provider_name: 'Display network', state: 'published', destination_allowed: true }
const legacy = { ...draft, id: 3, title: 'Mouse', state: 'archived', source_allowed: undefined, destination_allowed: undefined }

async function render() {
  const page = mount(AffiliateAdmin, { global: { plugins: [await makeI18n('en')] } })
  await flushPromises()
  return page
}

describe('Affiliate staff domain policy and catalog management', () => {
  beforeEach(() => {
    session.account.permissions = ['catalog']
    api.mockReset().mockResolvedValue({ offers: [draft, published, legacy] })
  })

  it('shows the API policy for each hostname without links, URL parameters or invented verification', async () => {
    const page = await render()
    const row = page.get('[data-offer-id="1"]')
    expect(row.text()).toContain('Audio network')
    expect(row.get('[data-policy="allowed"]').text()).toContain('catalog.example')
    expect(row.get('[data-policy="blocked"]').text()).toContain('shop.example')
    expect(row.get('[data-policy="blocked"]').text()).toContain('Blocked')
    expect(page.text()).toContain('Domain policy does not confirm website availability.')
    expect(page.get('[data-offer-id="3"]').findAll('[data-policy="unchecked"]')).toHaveLength(2)
    expect(page.html()).not.toContain('private-ref')
    expect(page.findAll('a, img')).toHaveLength(0)
    expect(api.mock.calls).toEqual([['affiliate/staff/offers']])
  })

  it('filters loaded offers by partner, state, domain policy and search, and clears an empty result locally', async () => {
    const page = await render()
    const titles = () => page.findAll('.offer-row strong').map(el => el.text())
    await page.get('#offer-provider').setValue('Audio network')
    expect(titles()).toEqual(['Headset', 'Mouse'])
    await page.get('#offer-policy').setValue('unchecked')
    expect(titles()).toEqual(['Mouse'])
    await page.get('#offer-state').setValue('draft')
    expect(page.text()).toContain('No offers match these filters.')
    await page.get('[data-action="clear-filters"]').trigger('click')
    expect(titles()).toEqual(['Headset', 'Screen', 'Mouse'])
    await page.get('#offer-search').setValue('  scrEEn ')
    expect(titles()).toEqual(['Screen'])
    await page.get('#offer-search').setValue('SHOP.example')
    await page.get('#offer-policy').setValue('blocked')
    expect(titles()).toEqual(['Headset'])
    expect(api).toHaveBeenCalledTimes(1)
  })

  it('pages the loaded rows and resets to the first page on filter changes', async () => {
    api.mockResolvedValue({ offers: Array.from({ length: 12 }, (_, i) => ({ ...draft, id: i + 1, title: `Offer #${i + 1}` })) })
    const page = await render()
    expect(page.findAll('.offer-row')).toHaveLength(10)
    await page.get('[data-action="next-offers"]').trigger('click')
    expect(page.findAll('.offer-row')).toHaveLength(2)
    await page.get('#offer-search').setValue('#3')
    expect(page.get('.offer-row strong').text()).toBe('Offer #3')
  })

  it('blocks review submission on disallowed domains, but still lets staff correct the draft', async () => {
    const page = await render()
    const row = page.get('[data-offer-id="1"]')
    expect(row.get('[data-action="submit"]').attributes('disabled')).toBeDefined()
    await row.get('[data-action="edit"]').trigger('click')
    expect((page.get('input[name="destination_url"]').element as HTMLInputElement).value).toBe(draft.destination_url)
    expect(page.get('[data-offer-id="2"]').find('[data-action="edit"]').exists()).toBe(false)
    expect(page.get('[data-offer-id="3"]').find('button').exists()).toBe(false)
    expect(api).toHaveBeenCalledTimes(1)
  })

  it('submits only the selected allowed draft using the existing CSRF-protected review action', async () => {
    api.mockResolvedValue({ offers: [{ ...draft, destination_allowed: true }] })
    const page = await render()
    await page.get('[data-offer-id="1"] [data-action="submit"]').trigger('click')
    await flushPromises()
    expect(api.mock.calls).toEqual([
      ['affiliate/staff/offers'],
      ['affiliate/staff/offers/1/review', { body: {}, csrf: 'csrf-test' }],
      ['affiliate/staff/offers'],
    ])
  })

  it('archives a blocked published offer after confirmation, then refreshes the filtered rows', async () => {
    const blocked = { ...published, source_allowed: false }
    api.mockResolvedValueOnce({ offers: [blocked, legacy] })
      .mockResolvedValueOnce({ id: blocked.id, state: 'archived' })
      .mockResolvedValueOnce({ offers: [{ ...blocked, state: 'archived' }, legacy] })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    try {
      const page = await render()
      await page.get('#offer-state').setValue('published')
      await page.get('#offer-policy').setValue('blocked')
      const archive = page.get('[data-offer-id="2"] button.danger')
      await archive.trigger('click')
      expect(api).toHaveBeenCalledTimes(1)
      await archive.trigger('click')
      await flushPromises()
      expect(api.mock.calls).toEqual([
        ['affiliate/staff/offers'],
        ['affiliate/staff/offers/2/archive', { body: {}, csrf: 'csrf-test' }],
        ['affiliate/staff/offers'],
      ])
      expect(page.find('.offer-row').exists()).toBe(false)
    } finally { confirm.mockRestore() }
  })

  it('keeps a late allowed review response from overriding a newer blocked review', async () => {
    session.account.permissions = ['publish']
    let finishFirst!: (value: object) => void
    const first = new Promise(resolve => { finishFirst = resolve })
    api.mockResolvedValueOnce({ reviews: [
      { id: 8, title: 'First', state: 'pending' },
      { id: 9, title: 'Second', state: 'pending' },
    ] }).mockReturnValueOnce(first)
      .mockResolvedValueOnce({ draft, state: 'pending', can_decide: true, changed: false })
    const page = await render()
    await page.get('[data-review-id="8"]').trigger('click')
    await page.get('[data-review-id="9"]').trigger('click')
    await flushPromises()
    finishFirst({ draft: published, state: 'pending', can_decide: true, changed: false })
    await flushPromises()
    expect(page.get('.review-detail h3').text()).toBe(draft.title)
    expect(page.get('[data-action="approve"]').attributes('disabled')).toBeDefined()
  })

  it('keeps blocked reviews rejectable without exposing the catalog or linking to blocked sources', async () => {
    session.account.permissions = ['publish']
    api.mockResolvedValueOnce({ reviews: [{ id: 9, title: draft.title, state: 'pending' }] })
      .mockResolvedValueOnce({ draft: { ...draft, source_allowed: false, destination_allowed: true }, state: 'pending', can_decide: true, changed: false })
    const page = await render()
    expect(page.find('#offer-provider').exists()).toBe(false)
    await page.get('[data-review-id="9"]').trigger('click')
    await flushPromises()
    expect(page.get('.review-detail [data-policy="blocked"]').text()).toContain('catalog.example')
    expect(page.find('.review-detail a').exists()).toBe(false)
    expect(page.get('[data-action="approve"]').attributes('disabled')).toBeDefined()
    await page.get('.review-detail textarea').setValue('Source no longer authorized')
    expect(page.get('[data-action="reject"]').attributes('disabled')).toBeUndefined()
    expect(api.mock.calls).toEqual([['affiliate/staff/reviews?state=pending'], ['affiliate/staff/reviews/9']])
  })
})
