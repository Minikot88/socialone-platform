import { config } from '@vue/test-utils'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import { affiliateBrowseLocales } from '../app/i18n/affiliate-browse'
import AffiliateMarketplace from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue'
import { PublicKey, type PublicAffiliateOffer } from '../app/public-data'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  api.mockReset()
  sessionStorage.clear()
})
const gearSessionKey = 'socialone:affiliate-browse:v1:gear:th'

const gear: PublicAffiliateOffer = {
  id: 1, type: 'gear', title: 'Alpha', category: 'gear_mouse', brand: 'Orbit', merchant: 'Tokyo',
  price_minor: 1500, currency: 'JPY', region: 'JP', platforms: ['PC', 'Mac'],
  specifications: { connection: 'Bluetooth', dpi: '2400', internal_note: 'hidden-marker' },
  provider_name: '供給社', source_name: 'Partner feed', last_updated: '2026-01-12T10:00:00Z',
  availability: 'limited', destination_url: 'https://merchant.example/alpha',
}
const second = {
  ...gear, id: 2, title: 'Beta', region: 'TH', platforms: ['PC'], merchant: 'Bangkok',
  specifications: { connection: 'USB', dpi: '3200' }, price_minor: 1200, last_updated: '2026-01-14T10:00:00Z',
}
const plan: PublicAffiliateOffer = {
  ...gear, type: 'membership', title: 'Stream', category: 'membership_video', provider_name: 'Studio',
  subscription_period: 'Monthly', renewal_terms: 'Auto renew', cancellation_info: 'Cancel online', features: ['4K'],
}

async function render(offers: PublicAffiliateOffer[], market: 'gear' | 'membership' = 'gear', language = 'th') {
  for (let start = 0; start <= offers.length; start += 200) {
    api.mockResolvedValueOnce({ offers: offers.slice(start, start + 200) })
  }
  const wrapper = mount(AffiliateMarketplace, { attachTo: document.body, props: { market }, global: { plugins: [await makeI18n(language)] } })
  await flushPromises()
  return {
    wrapper,
    titles: () => wrapper.findAll('.affiliate-card h2').map(item => item.text()),
    choose: (value: string, region: Element = wrapper.element) => {
      const select = Array.from(region.querySelectorAll('select')).find(el => Array.from(el.options).some(option => option.value === value))
      if (!select) throw new Error(`Missing filter option ${value}`)
      return new DOMWrapper(select).setValue(value)
    },
  }
}

function filterDialog() {
  const dialog = document.querySelector<HTMLElement>('.affiliate-filter-sheet[role="dialog"]')
  if (!dialog) throw new Error('Missing Affiliate filter dialog')
  return new DOMWrapper(dialog)
}

describe('Public affiliate offer discovery', () => {
  it('keeps search outside the drawer and restores focus on Escape without losing applied filters', async () => {
    const { wrapper, choose, titles } = await render([gear, second])
    const toggle = wrapper.get<HTMLButtonElement>('.affiliate-filter-toggle')
    expect(toggle.attributes('type')).toBe('button')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.text()).toMatch(/หมวดหมู่.*เรียงลำดับ/)
    await toggle.trigger('click')
    await flushPromises()
    const panel = filterDialog()
    expect(panel.find('input[type=search]').exists()).toBe(false)
    expect(panel.findAll('select')).toHaveLength(wrapper.findAll('select').length)
    expect(panel.attributes('aria-modal')).toBe('true')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    await choose('Tokyo', panel.element)
    await choose('connection', panel.element)
    await panel.get('input[type=number]').setValue('0')
    expect(toggle.text()).toContain('เลือกแล้ว 2 รายการ')
    await choose('Bluetooth', panel.element)
    await choose('price-asc', panel.element)
    const field = panel.get('select')
    field.element.focus()
    await field.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(document.activeElement).toBe(toggle.element)
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.text()).toContain('เลือกแล้ว 4 รายการ')
    expect(titles()).toEqual(['Alpha'])
    await wrapper.get('input[type=search]').setValue('Beta')
    expect(titles()).toEqual([])
    await toggle.trigger('click')
    await flushPromises()
    await filterDialog().get('.affiliate-clear').trigger('click')
    expect(toggle.text()).not.toContain('เลือกแล้ว')
    expect(titles()).toEqual(['Beta', 'Alpha'])
  })

  it('allows returning to filtered membership results from the end of the panel', async () => {
    const { wrapper, choose, titles } = await render([plan, { ...plan, id: 2, title: 'Annual', subscription_period: 'Yearly' }], 'membership')
    const toggle = wrapper.get('.affiliate-filter-toggle')
    await toggle.trigger('click')
    await flushPromises()
    const panel = filterDialog()
    await choose('Yearly', panel.element)
    const results = panel.get('.affiliate-filter-results')
    expect(results.text()).toContain('ผลลัพธ์: 1')
    await results.trigger('click')
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.text()).toContain('เลือกแล้ว 1 รายการ')
    expect(titles()).toEqual(['Annual'])
  })

  it('combines translated categories, CJK provider, normalized platform, source, specs and merchant', async () => {
    const { wrapper, titles, choose } = await render([gear, second])
    await wrapper.get('input[type=search]').setValue('เมาส์เกมมิ่ง 供給社 ＰＣ Partner BLUETOOTH JPY 1500')
    expect(titles()).toEqual(['Alpha'])
    await wrapper.get('input[type=search]').setValue('')
    await choose('Tokyo')
    await choose('Mac')
    await choose('connection')
    await choose('Bluetooth')
    expect(titles()).toEqual(['Alpha'])
    expect(wrapper.get('.affiliate-card').text()).toContain('Mac')
    expect(wrapper.get('.affiliate-card').text()).toContain('Bluetooth')
    await choose('dpi')
    expect(titles()).toEqual(['Alpha'])
    await choose('3200')
    expect(titles()).toEqual([])
    await wrapper.get('.affiliate-clear').trigger('click')
    expect(titles()).toEqual(['Beta', 'Alpha'])
  })

  it('keeps unpublished metadata and protected specification values out of facets and search', async () => {
    const { wrapper, titles } = await render([gear, { ...second, state: 'draft', merchant: 'Hidden draft' }, plan])
    expect(wrapper.text()).not.toMatch(/Hidden draft|internal_note|hidden-marker|Studio/)
    for (const term of ['internal_note', 'hidden-marker', 'merchant.example']) {
      await wrapper.get('input[type=search]').setValue(term)
      expect(titles()).toEqual([])
    }
  })

  it('drops obsolete snapshot filters on refresh, retaining the search and matching choices', async () => {
    let refresh!: (value: { offers: PublicAffiliateOffer[] }) => void
    api.mockReturnValueOnce(new Promise(resolve => { refresh = resolve }))
    const snapshot = shallowRef({
      locale: 'th', page: 'offers', affiliate_market: 'gear',
      affiliate_offers: [gear, { ...second, state: 'draft', merchant: 'Draft only' }],
    })
    const wrapper = mount(AffiliateMarketplace, { props: { market: 'gear' },
      global: { plugins: [await makeI18n('th')], provide: { [PublicKey]: snapshot } } })
    expect(wrapper.text()).not.toContain('Draft only')
    await wrapper.get('input[type=search]').setValue('PC')
    for (const value of ['JP', 'Tokyo', 'Orbit', 'connection', 'Bluetooth']) {
      await wrapper.findAll('select').find(el => el.find(`option[value="${value}"]`).exists())!.setValue(value)
    }
    refresh({ offers: [second, { ...second, id: 3, title: 'Other brand', brand: 'Comet' }] })
    await flushPromises()
    expect(wrapper.findAll('.affiliate-card h2').map(item => item.text())).toEqual(['Beta'])
    expect(wrapper.get('input[type=search]').element.value).toBe('PC')
  })

  it('keeps unpriced offers visible until a currency or price constraint is applied', async () => {
    const { wrapper, titles, choose } = await render([gear, { ...second, price_minor: null, currency: null }])
    expect(titles()).toEqual(['Beta', 'Alpha'])
    await choose('price-asc')
    expect(titles()).toEqual(['Alpha', 'Beta'])
    await wrapper.get('input[type=number]').setValue('1500')
    expect(titles()).toEqual(['Alpha'])
    await wrapper.get('.affiliate-clear').trigger('click')
    await choose('JPY')
    expect(titles()).toEqual(['Alpha'])
  })

  it('resets amounts and price sort across currencies, respecting zero and three decimal places', async () => {
    const { wrapper, titles, choose } = await render([gear, { ...second, price_minor: 1234, currency: 'KWD' }])
    await choose('JPY')
    const minimum = wrapper.get('input[type=number]')
    expect(minimum.attributes('step')).toBe('1')
    await minimum.setValue('1500')
    await choose('price-asc')
    await choose('KWD')
    expect(minimum.attributes('step')).toBe('0.001')
    expect(titles()).toEqual(['Beta'])
    await minimum.setValue('1.235')
    expect(titles()).toEqual([])
    await minimum.setValue('1.234')
    expect(titles()).toEqual(['Beta'])
    const currency = wrapper.findAll('select').find(el => el.element.value === 'KWD')!
    await currency.setValue('')
    expect(wrapper.findAll('select').at(-1)!.element.value).toBe('latest')
    expect(titles()).toEqual(['Beta', 'Alpha'])
  })

  it('filters membership plans by region, provider and period and compares source details across selections', async () => {
    const annual = { ...plan, id: 2, title: 'Stream Plus', subscription_period: 'Yearly', provider_name: 'Cinema',
      renewal_terms: 'Manual renewal', cancellation_info: 'Cancel by phone', region: 'TH', currency: 'THB' }
    const { wrapper, titles, choose } = await render([plan, annual], 'membership')
    await choose('Yearly')
    expect(titles()).toEqual(['Stream Plus'])
    await choose('Studio')
    expect(titles()).toEqual([])
    await choose('Cinema')
    await choose('JP')
    expect(titles()).toEqual([])
    await choose('TH')
    await wrapper.get('input[type=search]').setValue('Cinema phone 4K manual')
    expect(titles()).toEqual(['Stream Plus'])
    await wrapper.get('.affiliate-card button').trigger('click')
    await wrapper.get('.affiliate-clear').trigger('click')
    await choose('Monthly')
    await wrapper.get('.affiliate-card button').trigger('click')
    const text = wrapper.get('.affiliate-comparison-table').text()
    for (const value of ['Studio', 'Cinema', 'ตรวจสอบแหล่งข้อมูล', 'มีจำกัด', 'Monthly', 'Yearly', 'Cancel online',
      'Manual renewal', 'JPY', 'THB', 'Tokyo', 'Mac', 'Bluetooth', '4K']) expect(text).toContain(value)
    expect(text).not.toMatch(/hidden-marker|internal_note/)
    expect(wrapper.find('form, a[href*="checkout"]').exists()).toBe(false)
    expect(wrapper.get('.affiliate-outbound').attributes('rel')).toContain('sponsored')
  })

  it('removes a comparison item from its table column even when that offer is filtered out', async () => {
    const { wrapper, titles } = await render([gear, second])
    for (const button of wrapper.findAll('.affiliate-card button')) await button.trigger('click')
    expect(wrapper.findAll('.affiliate-comparison-table thead th')).toHaveLength(3)

    await wrapper.get('input[type=search]').setValue('Beta')
    expect(titles()).toEqual(['Beta'])
    const removeHiddenOffer = wrapper.findAll('.affiliate-comparison-table thead button').find(button => button.attributes('aria-label').endsWith('Alpha'))!
    await removeHiddenOffer.trigger('click')

    expect(wrapper.findAll('.affiliate-comparison-table thead th')).toHaveLength(2)
    expect(wrapper.get('.affiliate-comparison-table').text()).not.toContain('Alpha')
    expect(wrapper.get('.affiliate-comparison-table').text()).toContain('Beta')
  })

  it('filters and sorts by actual check times, including an inclusive UTC day and unknown dates', async () => {
    const { wrapper, choose, titles } = await render([
      gear, second,
      { ...gear, id: 3, title: 'Late check', last_updated: '2026-01-15T00:59:59.999+01:00' },
      { ...gear, id: 4, title: 'Unverified', last_updated: null },
    ])
    await choose('oldest')
    expect(titles()).toEqual(['Alpha', 'Beta', 'Late check', 'Unverified'])
    await wrapper.get('[data-affiliate-filter=updated-after]').setValue('2026-01-14')
    await wrapper.get('[data-affiliate-filter=updated-before]').setValue('2026-01-14')
    expect(titles()).toEqual(['Beta', 'Late check'])
    await wrapper.get('input[type=search]').setValue('2026-01-14 供給社')
    expect(titles()).toEqual(['Beta', 'Late check'])
    await wrapper.get('[data-affiliate-browse-reset]').trigger('click')
    expect(titles()).toEqual(['Late check', 'Beta', 'Alpha', 'Unverified'])
  })

  it('restores facets, sort, page and comparison across the 200-offer API boundary and supports a full reset', async () => {
    const bulk = Array.from({ length: 200 }, (_, index) => ({
      ...gear, id: index + 1, title: `Gear ${index + 1}`,
    }))
    const tail = { ...second, id: 201, title: 'Older exclusive', merchant: 'Exclusive store', last_updated: '2026-01-11T10:00:00Z' }
    const catalog = [...bulk, tail]
    const first = await render(catalog)
    expect(api.mock.calls.map(([path]) => path)).toEqual(['affiliate/offers?type=gear', 'affiliate/offers?type=gear&after=200'])
    await first.choose('Exclusive store')
    expect(first.titles()).toEqual([tail.title])
    await first.wrapper.get('.affiliate-card button').trigger('click')
    await first.wrapper.get('.affiliate-clear').trigger('click')
    for (const value of ['gear_mouse', 'connection', 'Bluetooth', 'oldest']) await first.choose(value)
    await first.wrapper.findAll('.affiliate-pagination button')[1]!.trigger('click')
    await first.wrapper.get('.affiliate-card button').trigger('click')
    expect(first.wrapper.get('.affiliate-pagination bdi').text()).toBe('2 / 17')
    expect(first.wrapper.get('.affiliate-comparison-table').text()).toContain(tail.title)
    const expectedPage = first.titles()
    first.wrapper.unmount()

    const secondLoad = await render(catalog)
    expect(secondLoad.titles()).toEqual(expectedPage)
    expect(secondLoad.wrapper.get('.affiliate-pagination bdi').text()).toBe('2 / 17')
    expect(secondLoad.wrapper.get('.affiliate-comparison-table').text()).toContain(tail.title)
    expect(secondLoad.wrapper.get('.affiliate-comparison-table').text()).toContain(expectedPage[0])
    expect(secondLoad.wrapper.get<HTMLSelectElement>('[data-affiliate-filter=sort]').element.value).toBe('oldest')
    expect(secondLoad.wrapper.get<HTMLSelectElement>('[data-affiliate-filter=category]').element.value).toBe('gear_mouse')
    await secondLoad.wrapper.get('[data-affiliate-browse-reset]').trigger('click')
    expect(secondLoad.wrapper.get('.affiliate-pagination bdi').text()).toBe('1 / 17')
    expect(secondLoad.wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
    expect(sessionStorage.getItem(gearSessionKey)).toBeNull()
  })

  it('retains only currently public choices and never stores free-text searches', async () => {
    sessionStorage.setItem(gearSessionKey, JSON.stringify({
      category: 'gear_mouse', merchant: 'Outdated merchant', specification: 'internal_note',
      specificationValue: 'hidden-marker', sort: 'price-desc', priceCurrency: 'THB', minPrice: 250,
      updatedAfter: '2026-02-30', page: 90, selectedIds: [1, 2, 2, 3],
      query: 'old private free text', csrf: 'old private token',
    }))
    const mixedCatalog = [gear, { ...second, state: 'unpublished', merchant: 'Outdated merchant' }, { ...plan, id: 3 }]
    const { wrapper, titles } = await render(mixedCatalog)
    expect(titles()).toEqual(['Alpha'])
    expect(wrapper.get<HTMLSelectElement>('[data-affiliate-filter=sort]').element.value).toBe('latest')
    expect(wrapper.get<HTMLInputElement>('[data-affiliate-filter=updated-after]').element.value).toBe('')
    expect(wrapper.get('input[type=number]').element.value).toBe('')
    await wrapper.get('input[type=search]').setValue('private-address@example.invalid')
    const saved = sessionStorage.getItem(gearSessionKey)!
    expect(saved).not.toMatch(/private|Outdated merchant|internal_note|hidden-marker/)
    expect(JSON.parse(saved)).toMatchObject({ category: 'gear_mouse', page: 1, selectedIds: [1] })
    wrapper.unmount()

    const otherMarket = await render([plan], 'membership')
    expect(otherMarket.wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
    expect(otherMarket.wrapper.get<HTMLSelectElement>('[data-affiliate-filter=category]').element.value).toBe('')
    otherMarket.wrapper.unmount()
    const otherLanguage = await render([gear], 'gear', 'ja')
    expect(otherLanguage.wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
    expect(otherLanguage.wrapper.get<HTMLSelectElement>('[data-affiliate-filter=category]').element.value).toBe('')
  })

  it('stops a repeated continuation cursor without restoring against a partial catalog', async () => {
    const offers = Array.from({ length: 200 }, (_, index) => ({ ...gear, id: index + 1 }))
    const pendingRecord = JSON.stringify({ selectedIds: [201], page: 2 })
    sessionStorage.setItem(gearSessionKey, pendingRecord)
    api.mockResolvedValue({ offers })
    const wrapper = mount(AffiliateMarketplace, { props: { market: 'gear' }, global: { plugins: [await makeI18n('th')] } })
    await flushPromises()
    expect(api.mock.calls.map(([path]) => path)).toEqual(['affiliate/offers?type=gear', 'affiliate/offers?type=gear&after=200'])
    expect(wrapper.get('[role=alert]').isVisible()).toBe(true)
    expect(wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
    expect(sessionStorage.getItem(gearSessionKey)).toBe(pendingRecord)
  })

  it('opens a fresh detail beyond the list despite saved state and drops missing or wrong-market links', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/offers/gear', component: { template: '<div />' } }] })
    await router.push('/th/offers/gear?offer=201')
    sessionStorage.setItem(gearSessionKey, JSON.stringify({ category: 'gear_mouse', selectedIds: [1], page: 8 }))
    api.mockResolvedValueOnce({ offers: [gear] })
      .mockResolvedValueOnce({ offer: { ...second, id: 201, title: 'Eligible direct result', category: 'gear_chair' } })
      .mockResolvedValueOnce({ offer: { ...plan, id: 202 } })
      .mockRejectedValueOnce(new Error('404'))
    const wrapper = mount(AffiliateMarketplace, {
      attachTo: document.body, props: { market: 'gear' }, global: { plugins: [router, await makeI18n('th')] },
    })
    await flushPromises()
    expect(wrapper.get('[data-affiliate-detail="201"] .affiliate-card h2').text()).toBe('Eligible direct result')
    expect(document.activeElement).toBe(wrapper.get('.affiliate-card h2').element)
    expect(wrapper.find('.affiliate-controls, .affiliate-comparison-table').exists()).toBe(false)
    await router.push('/th/offers/gear?offer=202')
    await flushPromises()
    expect(wrapper.find('[data-affiliate-detail]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Stream')
    await router.push('/th/offers/gear?offer=203')
    await flushPromises()
    expect(wrapper.find('[data-affiliate-detail]').exists()).toBe(false)
    await router.push('/th/offers/gear')
    await flushPromises()
    expect(wrapper.get<HTMLSelectElement>('[data-affiliate-filter=category]').element.value).toBe('gear_mouse')
    expect(wrapper.get('.affiliate-comparison-table').text()).toContain('Alpha')
  })

  it('uses localized general options and stock labels across all locale packs', async () => {
    for (const { code } of locales) {
      expect(affiliateBrowseLocales[code as keyof typeof affiliateBrowseLocales], code)
        .toEqual({ updatedAfter: expect.any(String), updatedBefore: expect.any(String), oldest: expect.any(String), reset: expect.any(String) })
      const messages = await messagesFor(code)
      expect((messages.common as Record<string, string>).all, code).toBeTruthy()
      for (const key of ['available', 'limited', 'unavailable', 'unknown']) {
        expect((messages.affiliateAdmin as Record<string, string>)[key], code).toBeTruthy()
      }
    }
  })
})

// These component tests do not install a router for every mount.
beforeEach(() => { config.global.stubs.RouterLink = true })
afterEach(() => { delete config.global.stubs.RouterLink })
