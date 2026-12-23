import { afterEach, beforeEach } from 'vitest'
import { flushPromises, mount, config } from '@vue/test-utils'
import { shallowRef, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import AffiliateMarketplace from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue'
import componentSource from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue?raw'
import routesSource from '../legacy/application.ts?raw'
import { PublicKey, type PublicData } from '../app/public-data'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))

const offer = {
  id: 7, type: 'gear', title: 'Source verified device', category: 'Gaming Mouse', brand: 'Example Brand',
  merchant: 'Example Merchant', description: 'Verified source details', price_minor: 129900, currency: 'THB',
  region: 'TH', platforms: ['PC'], specifications: { connectivity: 'wireless', credential_note: 'private marker' }, features: [],
  subscription_period: null, renewal_terms: null, cancellation_info: null, source_name: 'Authorized Feed',
  provider_name: 'Example Provider', source_url: 'https://merchant.example/item/7', last_updated: '2026-12-10T10:00:00Z',
  destination_url: 'https://merchant.example/track/7',
  image_url: 'https://merchant.example/images/7.webp',
  availability: 'available',
}

function publicSnapshot(market: 'gear' | 'membership', affiliate_offers: typeof offer[], locale = 'th'): PublicData {
  return {
    locale, page: 'offers', fixtures: false, affiliate_market: market, affiliate_offers,
    catalog: { games: [], services: [] }, shop: { products: [], recommended: [] },
    articles: [], faq: [], locales: [],
  }
}

async function mountPage(market: 'gear' | 'membership', snapshot?: PublicData) {
  const i18n = await makeI18n('th')
  return mount(AffiliateMarketplace, { props: { market }, global: { plugins: [i18n], provide: { [PublicKey]: shallowRef(snapshot) } } })
}

describe('Affiliate marketplace pages', () => {
  it('registers distinct locale-prefixed routes for gear and digital membership', () => {
    expect(routesSource).toContain("path: 'offers/gear'")
    expect(routesSource).toContain("path: 'offers/membership'")
  })

  it.each(['gear', 'membership'] as const)('loads only published offers for the %s market and explains an empty catalog', async market => {
    apiMock.mockResolvedValueOnce({ offers: [] })
    const wrapper = await mountPage(market)
    try {
      await flushPromises()
      expect(apiMock).toHaveBeenCalledWith(`affiliate/offers?type=${market}`)
      expect(wrapper.get('h1').text()).toMatch(market === 'gear' ? /อุปกรณ์เกมมิ่ง/i : /บริการแพลตฟอร์ม.*สมาชิกดิจิทัล/i)
      if (market === 'membership') {
        expect(wrapper.get('#membership-directory .affiliate-hero h2').text()).toContain('สมาชิกและบริการดิจิทัล')
        expect(wrapper.get('#membership-directory summary').text()).toContain('แค็ตตาล็อก')
      }
      expect(wrapper.get('.affiliate-empty h2').text()).toMatch(/ยังไม่มี/i)
      expect(wrapper.text()).toMatch(/การเปิดเผยลิงก์แนะนำ/i)
      expect(wrapper.find('form').exists()).toBe(false)
      expect(wrapper.find('a[href*="merchant.example"]').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('shows source-backed offer fields and only links to secure provider destinations', async () => {
    apiMock.mockResolvedValueOnce({ offers: [offer, { ...offer, id: 8, title: 'Unsafe destination', destination_url: 'javascript:alert(1)', image_url: 'javascript:alert(2)' }] })
    const wrapper = await mountPage('gear')
    try {
      await flushPromises()
      expect(wrapper.text()).toContain('Source verified device')
      expect(wrapper.text()).toContain('Authorized Feed')
      expect(wrapper.text()).toContain('Example Provider')
      expect(wrapper.text()).toContain('฿1,299.00')
      expect(wrapper.get('.affiliate-card__image').attributes('src')).toBe('https://merchant.example/images/7.webp')
      expect(wrapper.findAll('.affiliate-card__image')).toHaveLength(1)
      const links = wrapper.findAll('.affiliate-card a[href]')
      expect(links.map(link => link.attributes('href'))).toEqual(['https://merchant.example/track/7'])
      expect(links[0].attributes('target')).toBe('_blank')
      expect(links[0].attributes('rel')).toContain('noopener')
      expect(wrapper.text()).not.toMatch(/Add to cart|Checkout|ซื้อใน SocialOne/i)
    } finally { wrapper.unmount() }
  })

  it('renders the V49 Store Offers state separately from product detail and comparison', async () => {
    const target = { ...offer, id: 101, merchant: undefined, destination_url: undefined, image_url: undefined, is_sample: true }
    apiMock.mockImplementation(async (endpoint: string) => endpoint === 'affiliate/offers/101'
      ? { offer: target } : { offers: [target] })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/offers/gear', component: AffiliateMarketplace, props: { market: 'gear' } }],
    })
    await router.push('/th/offers/gear?offer=101')
    await router.isReady()
    const wrapper = mount(AffiliateMarketplace, { props: { market: 'gear' }, global: {
      plugins: [await makeI18n('th'), router],
      provide: { [PublicKey]: shallowRef(publicSnapshot('gear', [target])) },
    } })
    try {
      await flushPromises()
      const storesLink = wrapper.get('.affiliate-store-offers-link')
      await storesLink.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.query.view).toBe('stores')
      expect(wrapper.get('#affiliate-store-offers-title').text()).toContain('เปรียบเทียบข้อเสนอจากร้านค้า')
      expect(wrapper.get('.affiliate-store-offer h2').text()).toContain('Source verified device')
      expect(wrapper.get('.affiliate-store-offer dd').text()).toContain('฿1,299.00')
      expect(wrapper.text()).toContain('ยังไม่กำหนด')
      expect(wrapper.find('.affiliate-comparison-table').exists()).toBe(false)
      expect(wrapper.find('.affiliate-directory').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('uses an unavailable-destination message for a displayed offer without a safe link', async () => {
    apiMock.mockResolvedValueOnce({ offers: [{ ...offer, destination_url: 'javascript:alert(1)' }] })
    const wrapper = await mountPage('gear')
    try {
      await flushPromises()
      expect(wrapper.get('.affiliate-card h2').text()).toBe('Source verified device')
      expect(wrapper.get('.affiliate-link-pending').text()).not.toMatch(/ยังไม่มีข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว/i)
      expect(wrapper.find('.affiliate-card a[href]').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('fails closed when the catalog API cannot be reached', async () => {
    apiMock.mockRejectedValueOnce(new Error('request unavailable'))
    const wrapper = await mountPage('membership')
    try {
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toMatch(/โหลดข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้วไม่สำเร็จ/i)
      expect(wrapper.find('.affiliate-empty').exists()).toBe(false)
      expect(wrapper.find('.affiliate-results-heading').exists()).toBe(false)
      expect(wrapper.find('#membership-directory a[href]').exists()).toBe(false)
      expect(wrapper.get('[data-membership-provider]').attributes('href')).toBe('https://www.hbomax.com/th/th')
    } finally { wrapper.unmount() }
  })

  it('shows a catalog-specific message when the API route returns a not-found error', async () => {
    apiMock.mockRejectedValueOnce(new Error('ไม่พบหน้า'))
    const wrapper = await mountPage('gear')
    try {
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toMatch(/โหลดข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้วไม่สำเร็จ/i)
      expect(wrapper.get('[role="alert"]').text()).not.toBe('ไม่พบหน้า')
      expect(wrapper.find('.affiliate-empty').exists()).toBe(false)
      expect(wrapper.find('.affiliate-results-heading').exists()).toBe(false)
      expect(wrapper.find('a[href]').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('renders matching empty and offer snapshots without replacing them with a loading state during refresh', async () => {
    apiMock.mockReturnValueOnce(new Promise(() => undefined))
    const empty = await mountPage('gear', publicSnapshot('gear', []))
    try {
      await nextTick()
      expect(empty.get('.affiliate-empty h2').text()).toMatch(/ยังไม่มี/i)
      expect(empty.find('.affiliate-state').exists()).toBe(false)
    } finally { empty.unmount() }

    apiMock.mockReturnValueOnce(new Promise(() => undefined))
    const data = await mountPage('gear', publicSnapshot('gear', [offer]))
    try {
      await nextTick()
      expect(data.get('.affiliate-card h2').text()).toBe('Source verified device')
      expect(data.find('.affiliate-state').exists()).toBe(false)
    } finally { data.unmount() }
  })

  it.each([
    { snapshotLocale: 'en', snapshotMarket: 'gear' as const },
    { snapshotLocale: 'th', snapshotMarket: 'membership' as const },
  ])('does not render snapshot data when locale or market differs', async ({ snapshotLocale, snapshotMarket }) => {
    apiMock.mockResolvedValueOnce({ offers: [] })
    const wrapper = await mountPage('gear', publicSnapshot(snapshotMarket, [offer], snapshotLocale))
    try {
      await flushPromises()
      expect(wrapper.find('.affiliate-card').exists()).toBe(false)
      expect(wrapper.get('.affiliate-empty h2').text()).toMatch(/ยังไม่มี/i)
    } finally { wrapper.unmount() }
  })

  it('wires source-derived filters, currency-safe price range, availability and bounded comparison', async () => {
    const second = { ...offer, id: 8, title: 'Second source device', brand: 'Another Brand', merchant: 'Another Merchant', category: 'Gaming Headset', price_minor: 80000, platforms: ['PS5'], specifications: { connection: 'wired' }, availability: 'limited' }
    const third = { ...offer, id: 9, title: 'Third source device', brand: 'Third Brand', merchant: 'Third Merchant', category: 'Gaming Keyboard', price_minor: 90000 }
    const fourth = { ...offer, id: 10, title: 'Fourth source device', price_minor: 100000 }
    const fifth = { ...offer, id: 11, title: 'Fifth source device', price_minor: 110000 }
    apiMock.mockResolvedValueOnce({ offers: [offer, second, third, fourth, fifth] })
    const wrapper = await mountPage('gear')
    try {
      await flushPromises()
      const selects = wrapper.findAll('select')
      await selects[0].setValue('Gaming Mouse')
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(3)
      await selects[1].setValue('Example Brand')
      await selects[2].setValue('Example Merchant')
      await selects[4].setValue('PC')
      await selects[5].setValue('connection')
      await selects[6].setValue('wireless')
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(3)
      await wrapper.find('input[type="number"]').setValue('1300')
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(0)
      await wrapper.get('button.affiliate-clear').trigger('click')
      await flushPromises()
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(5)

      const sort = wrapper.findAll('select').at(-1)!
      await sort.setValue('price-asc')
      expect(wrapper.findAll('.affiliate-card h2').map(item => item.text())).toEqual([
        'Second source device', 'Third source device', 'Fourth source device', 'Fifth source device', 'Source verified device',
      ])
      await sort.setValue('latest')

      const availability = wrapper.find('input[type="checkbox"]')
      await availability.setValue(true)
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(4)
      await availability.setValue(false)
      const compareButtons = wrapper.findAll('.affiliate-card button')
      for (const button of compareButtons) await button.trigger('click')
      expect(wrapper.findAll('.affiliate-comparison-table thead th')).toHaveLength(5)
      expect(wrapper.get('.affiliate-comparison').text()).toContain('เลือกแล้ว 4 รายการ')
      expect(wrapper.get('.affiliate-comparison').text()).toContain('เปรียบเทียบได้สูงสุด 4 รายการ')
      expect(wrapper.get('.affiliate-comparison').text()).not.toContain('credential_note')
    } finally { wrapper.unmount() }
  })

  it('requires a currency choice before applying price range across mixed currencies', async () => {
    apiMock.mockResolvedValueOnce({ offers: [offer, { ...offer, id: 12, title: 'Euro listed offer', currency: 'EUR', price_minor: 2000 }] })
    const wrapper = await mountPage('gear')
    try {
      await flushPromises()
      expect(wrapper.get('.affiliate-currency-hint').text()).toContain('เลือกสกุลเงินก่อนกรองหรือเรียงตามราคา')
      expect(wrapper.findAll('input[type="number"]').every(input => input.attributes('disabled') !== undefined)).toBe(true)
      expect(wrapper.findAll('select').at(-1)!.find('option[value="price-asc"]').attributes('disabled')).toBeDefined()
      await wrapper.findAll('select')[3].setValue('THB')
      expect(wrapper.find('.affiliate-currency-hint').exists()).toBe(false)
      expect(wrapper.findAll('input[type="number"]').every(input => input.attributes('disabled') === undefined)).toBe(true)
      await wrapper.find('input[type="number"]').setValue('1300')
      expect(wrapper.findAll('.affiliate-card')).toHaveLength(0)
    } finally { wrapper.unmount() }
  })

  it('keeps every referenced Affiliate translation present in all 14 locale packs', async () => {
    expect(locales).toHaveLength(14)
    const directKeys = [...componentSource.matchAll(/affiliateMarketplace\.([A-Za-z0-9_]+)(?:\.([A-Za-z0-9_]+))?/g)]
    for (const { code } of locales) {
      const messages = await messagesFor(code)
      const pack = messages.affiliateMarketplace as Record<string, unknown>
      expect(pack.titleGear, code).toBeTruthy()
      expect(pack.filters, code).toBeTruthy()
      expect(pack.comparison, code).toBeTruthy()
      expect(Object.keys(pack.categories as object), code).toHaveLength(21)
      for (const [, root, nested] of directKeys) {
        const group = pack[root] as Record<string, string> | string
        expect(nested ? (group as Record<string, string>)[nested] : group, `${code}/${root}.${nested ?? ''}`).toBeTruthy()
      }
    }
  })
})

// These component tests do not install a router for every mount.
beforeEach(() => { config.global.stubs.RouterLink = true })
afterEach(() => { delete config.global.stubs.RouterLink })
