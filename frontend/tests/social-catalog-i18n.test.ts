import { readFileSync } from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive, shallowRef } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import SocialCatalog from '../app/features/social-services/pages/SocialCatalog.vue'
import catalogSource from '../app/features/social-services/pages/SocialCatalog.vue?raw'
import { PublicKey, type PublicData } from '../app/public-data'
import type { SocialOffer } from '../app/features/social-services/services/social-catalog'

const apiMock = vi.hoisted(() => vi.fn())
const readSource = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const socialCatalogStyles = readSource('../app/assets/css/social-catalog.css')
const route = reactive<{ query: Record<string, string> }>({ query: {} })
vi.mock('vue-router', async importOriginal => ({ ...await importOriginal<typeof import('vue-router')>(),
  useRoute: () => route, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(),
  api: apiMock,
}))

const offer: SocialOffer = {
  id: 'qa-public-007', service_id: '007', name: 'Synthetic service 007',
  platform: 'Web', category: 'QA catalog', description: 'Synthetic public catalog listing',
  price: 1250, rate_unit: 1000, minimum: 25, maximum: 4000, available: true, source: '24social',
}
const similarOffer = { ...offer, id: 'qa-public-1007', service_id: '1007', name: 'Synthetic service 1007' }

const cases = [
  {
    code: 'th', search: 'ค้นหาบริการ', category: 'หมวดหมู่', platform: 'แพลตฟอร์ม',
    results: 'ผลการค้นหาบริการ', details: 'ดูรายละเอียด', unit: 'หน่วย',
    minimum: 'จำนวนขั้นต่ำ', maximum: 'จำนวนสูงสุด', serviceId: 'รหัสบริการ: 007',
  },
  {
    code: 'en', search: 'Search services', category: 'Category', platform: 'Platform',
    results: 'Service results', details: 'View details', unit: 'units',
    minimum: 'Minimum quantity', maximum: 'Maximum quantity', serviceId: 'Service ID: 007',
  },
  {
    code: 'ar', search: 'البحث عن الخدمات', category: 'الفئة', platform: 'المنصة',
    results: 'نتائج الخدمات', details: 'عرض التفاصيل', unit: 'وحدة',
    minimum: 'الحد الأدنى للكمية', maximum: 'الحد الأقصى للكمية', serviceId: 'معرّف الخدمة: 007',
  },
] as const

async function mountCatalog(code: string, services: SocialOffer[], translatedTitle?: string) {
  const i18n = await makeI18n(code)
  const snapshot = shallowRef<PublicData>({
    locale: code, page: 'services', fixtures: true,
    catalog: { games: [], services }, shop: { products: [], recommended: [] },
    articles: [], faq: [], locales: [],
    translation: translatedTitle ? { title: translatedTitle, description: '', locale: code } : undefined,
  })
  const wrapper = mount(SocialCatalog, {
    attachTo: document.body,
    global: { plugins: [i18n], provide: { [PublicKey]: snapshot } },
  })
  return { wrapper, i18n }
}

describe('Public Social Catalog localization', () => {
  beforeEach(() => {
    route.query = {}
    apiMock.mockReset()
  })

  it.each([
    ['th', 'กำลังตรวจสอบราคา'], ['en', 'Price under review'], ['ar', 'السعر قيد المراجعة'],
  ])('opens details for a service with unverified pricing in %s', async (locale, priceLabel) => {
    const underReview: SocialOffer = { ...offer, price: null, rate_unit: null, service_type: 'Default',
      catalog_visible: true, pricing_verified: false, purchasable: false }
    const { wrapper } = await mountCatalog(locale, [underReview, similarOffer])
    try {
      expect(wrapper.get('.social-offer-price').text()).toBe(priceLabel)
      await wrapper.get('.social-offer button').trigger('click')
      await flushPromises()
      const dialog = document.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain(priceLabel)
      expect(dialog?.textContent).toContain(underReview.description)
      expect(dialog?.textContent).toContain('Default')
      expect(dialog?.querySelector('a, form')).toBeNull()
    } finally {
      wrapper.unmount()
    }
  })

  it('includes an offer exactly equal to the maximum price', async () => {
    const { wrapper } = await mountCatalog('th', [
      { ...offer, price: 29 },
      { ...similarOffer, price: 30 },
    ])
    try {
      await wrapper.get('input[name="maxPrice"]').setValue('0.29')
      expect(wrapper.findAll('.social-offer').map(card => card.get('h3').text())).toEqual([offer.name])
    } finally {
      wrapper.unmount()
    }
  })

  it.each(cases)('renders catalog controls and the localized empty state in $code', async ({ code, search, category, results }) => {
    const { wrapper, i18n } = await mountCatalog(code, [])
    try {
      expect(wrapper.get('h1').text()).toBe(i18n.global.t('socialCatalog.001'))
      expect(wrapper.get('.social-catalog-layout').exists()).toBe(true)
      expect(wrapper.get('.social-filters').exists()).toBe(true)
      expect(wrapper.get('.social-catalog-results').exists()).toBe(true)
      expect(wrapper.get('.social-search .sr-only').text()).toBe(search)
      expect(wrapper.get('input[type="search"]').attributes('placeholder')).toBe(i18n.global.t('socialCatalog.004'))
      expect(wrapper.get('select').attributes('aria-label')).toBe(category)
      expect(wrapper.get('h2').text()).toBe(results)
      expect(wrapper.get('[role="status"]').text()).toBe(
        i18n.global.t('socialCatalog.resultsCount', { count: new Intl.NumberFormat(code).format(0) }),
      )
      expect(wrapper.get('.empty-panel h3').text()).toBe(i18n.global.t('socialCatalog.012'))
      expect(wrapper.get('.empty-panel p').text()).toBe(i18n.global.t('socialCatalog.014'))
      expect(apiMock).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })

  it('opens the canonical Service Detail page state and validates a local sample request', async () => {
    route.query = { service: offer.id }
    const { wrapper } = await mountCatalog('th', [offer])
    try {
      await flushPromises()
      expect(wrapper.get('#social-service-detail-title').text()).toBe('รายละเอียดบริการ')
      expect(wrapper.get('.social-service-summary').text()).toContain(offer.name)
      const form = wrapper.get('.social-service-form')
      await form.get('input[type="url"]').setValue('https://example.test/sample-content')
      await form.get('input[type="number"]').setValue('1500')
      await form.trigger('submit')
      expect(wrapper.get('.social-service-result[role="status"]').text()).toContain('ไม่มีการส่งคำสั่งซื้อ')
      expect(apiMock).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    ['007', '.social-reset'],
    ['absent', '.empty-panel button'],
  ])('returns focus to search when clearing the filter %s removes the reset button', async (query, selector) => {
    const { wrapper } = await mountCatalog('th', [offer])
    try {
      const search = wrapper.get('input[type="search"]')
      await search.setValue(query)
      const reset = wrapper.get<HTMLButtonElement>(selector)
      reset.element.focus()
      expect(document.activeElement).toBe(reset.element)
      await reset.trigger('click')
      expect(wrapper.find(selector).exists()).toBe(false)
      expect(document.activeElement).toBe(search.element)
    } finally {
      wrapper.unmount()
    }
  })

  it.each(cases)('distinguishes detail buttons for identically named services in $code', async ({ code, details }) => {
    const services = [offer, { ...similarOffer, name: offer.name }]
    const { wrapper, i18n } = await mountCatalog(code, services)
    try {
      const buttons = wrapper.findAll('.social-offer button')
      expect(buttons).toHaveLength(2)
      for (const [index, item] of services.entries()) {
        const name = buttons[index].attributes('aria-label')
        expect(name?.startsWith(details)).toBe(true)
        expect(name).toContain(item.name)
        expect(name).toContain(i18n.global.t('socialCatalog.serviceId', { id: item.service_id }))
        expect(buttons[index].attributes('aria-haspopup')).toBe('dialog')
      }
    } finally {
      wrapper.unmount()
    }
  })

  it('does not report a zero-result count before a catalog response exists', async () => {
    const i18n = await makeI18n('th')
    apiMock.mockRejectedValue(new Error('API unavailable'))
    const wrapper = mount(SocialCatalog, {
      attachTo: document.body,
      global: { plugins: [i18n], provide: { [PublicKey]: shallowRef<PublicData | undefined>(undefined) } },
    })
    try {
      await flushPromises()
      expect(wrapper.find('.social-hero-meta').exists()).toBe(false)
      expect(wrapper.find('.section-heading').exists()).toBe(false)
      expect(wrapper.get('[role="alert"]').text()).toBe(i18n.global.t('socialCatalog.loadError'))
      expect(wrapper.text()).not.toContain('API unavailable')
      expect(wrapper.text()).not.toContain(i18n.global.t('socialCatalog.resultsCount', { count: '0' }))
    } finally {
      wrapper.unmount()
    }
  })

  it.each(cases)('keeps exact IDs, price, limits and catalog-only dialog localized in $code', async example => {
    route.query = { q: offer.service_id, exact_id: 'true' }
    const { wrapper, i18n } = await mountCatalog(example.code, [offer, similarOffer], 'Reviewed catalog title')
    try {
      const number = new Intl.NumberFormat(example.code)
      const price = new Intl.NumberFormat(example.code, { style: 'currency', currency: 'THB' }).format(12.5)
      expect(wrapper.get('h1').text()).toBe('Reviewed catalog title')
      expect(wrapper.get('.platform-filters').attributes('aria-label')).toBe(example.platform)
      expect(wrapper.findAll('.social-offer')).toHaveLength(1)
      expect(wrapper.get('.social-offer h3').text()).toBe(offer.name)
      expect(wrapper.get('.social-offer-price strong').text()).toBe(price)
      expect(wrapper.get('.social-offer-price small').text()).toContain(number.format(1000) + ' ' + example.unit)
      const details = wrapper.get('.social-offer button')
      expect(wrapper.get('.social-offer').text()).not.toContain('#007')
      expect(details.attributes('aria-label')).toContain(example.details)
      details.element.focus()
      await details.trigger('click')
      await flushPromises()

      const dialog = document.body.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain(example.serviceId)
      expect(Array.from(dialog?.querySelectorAll('.social-facts dt') ?? [], node => node.textContent)).toEqual([
        i18n.global.t('socialCatalog.016'), example.minimum, example.maximum, i18n.global.t('socialCatalog.017'),
      ])
      expect(Array.from(dialog?.querySelectorAll('.social-facts dd') ?? [], node => node.textContent)).toEqual([
        [price, i18n.global.t('socialCatalog.008'), number.format(1000), example.unit].join(' '),
        number.format(25), number.format(4000), i18n.global.t('socialCatalog.018'),
      ])
      expect(dialog?.querySelector('form')).toBeNull()
      expect(apiMock).not.toHaveBeenCalled()
      const close = dialog?.querySelector<HTMLButtonElement>('[data-slot="dialog-close"]')
      expect(close).toBeTruthy()
      close!.click()
      await vi.waitFor(() => expect(document.activeElement).toBe(details.element))
    } finally {
      wrapper.unmount()
    }
  })

  it('expands every catalog platform and keeps the selected platform when closed', async () => {
    const { wrapper } = await mountCatalog('th', [offer, ...['Discord', 'Instagram', 'LINE', 'Twitch'].map(platform => ({
      ...similarOffer, id: platform, platform, name: platform,
    }))])
    try {
      const rail = wrapper.get('.platform-filters')
      const toggle = wrapper.get('.social-platform-toggle')
      expect(toggle.attributes('aria-controls')).toBe(rail.attributes('id'))
      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(rail.attributes('data-expanded')).toBe('false')
      expect(toggle.text()).toContain('ดูทั้งหมด')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-expanded')).toBe('true')
      expect(rail.attributes('data-expanded')).toBe('true')
      expect(rail.findAll('button')).toHaveLength(6)
      const twitch = rail.get('[data-brand="Twitch"]')
      await twitch.trigger('click')
      expect(twitch.attributes('aria-pressed')).toBe('true')
      expect(wrapper.findAll('.social-offer h3').map(node => node.text())).toEqual(['Twitch'])
      await toggle.trigger('click')
      expect(rail.attributes('data-expanded')).toBe('false')
      expect(twitch.attributes('aria-pressed')).toBe('true')
      await rail.get('button').trigger('click')
      expect(wrapper.findAll('.social-offer')).toHaveLength(5)
    } finally {
      wrapper.unmount()
    }
  })

  it('filters actual catalog offers through platform and service selectors', async () => {
    const other = { ...similarOffer, platform: 'Other platform', name: 'Other synthetic service' }
    const { wrapper } = await mountCatalog('en', [offer, other])
    try {
      const serviceSelect = wrapper.get<HTMLSelectElement>('.social-service-filter select')
      expect(serviceSelect.findAll('option')).toHaveLength(3)
      await serviceSelect.setValue(other.id)
      expect(wrapper.findAll('.social-offer')).toHaveLength(1)
      expect(wrapper.get('.social-offer h3').text()).toBe(other.name)

      const otherPlatform = wrapper.findAll('.platform-filters button').find(button => button.text().includes(other.platform))
      expect(otherPlatform).toBeDefined()
      await otherPlatform!.trigger('click')
      expect(wrapper.get('.social-offer h3').text()).toBe(other.name)
      expect(wrapper.get<HTMLSelectElement>('.social-service-filter select').element.value).toBe('')

      await wrapper.get('.platform-filters button').trigger('click')
      expect(wrapper.findAll('.social-offer')).toHaveLength(2)
      const selected = wrapper.findAll('.platform-filters button').find(button => button.text().includes(offer.platform))
      expect(selected).toBeDefined()
      await selected!.trigger('click')
      expect(wrapper.findAll('.social-offer')).toHaveLength(1)
      expect(wrapper.get('.social-offer h3').text()).toBe(offer.name)
    } finally {
      wrapper.unmount()
    }
  })

  it('places one visible platform row above the desktop sidebar and cards', async () => {
    const { wrapper } = await mountCatalog('en', [offer, similarOffer])
    try {
      const groups = wrapper.findAll('.platform-filters')
      expect(groups).toHaveLength(1)
      expect(groups[0].element.parentElement?.classList.contains('social-catalog-shell')).toBe(true)
      expect(groups[0].element.compareDocumentPosition(wrapper.get('.social-catalog-layout').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(wrapper.findAll('.social-offer-top .platform-icon')).toHaveLength(2)
    } finally {
      wrapper.unmount()
    }
  })

  it('provides every public reference directly in all 14 locale packs', async () => {
    const references = new Set(Array.from(catalogSource.matchAll(/\$t\('([^']+)'/g), match => match[1]))
    const catalogReferences = [...references].filter(key => key.startsWith('socialCatalog.'))
    const sharedReferences = [...references].filter(key => !key.startsWith('socialCatalog.'))
    expect(catalogReferences.length).toBeGreaterThan(0)
    expect(locales).toHaveLength(14)
    for (const { code } of locales) {
      const messages = await messagesFor(code)
      const pack = messages.socialCatalog as Record<string, string>
      expect(Object.keys(pack ?? {}).sort(), code).toEqual(catalogReferences.map(key => key.slice('socialCatalog.'.length)).sort())
      for (const key of sharedReferences) {
        const [group, message] = key.split('.')
        expect((messages[group] as Record<string, string> | undefined)?.[message], code + '/' + key).toBeTruthy()
      }
      for (const [key, value] of Object.entries(pack)) {
        expect(value.trim(), code + '/' + key).not.toBe('')
        const expected = key === 'resultsCount' ? ['{count}'] : key === 'serviceId' ? ['{id}'] : []
        expect(value.match(/\{[^}]+\}/g) ?? [], code + '/' + key).toEqual(expected)
      }
    }
  })

  it('keeps the desktop catalog filters in a sidebar beside the service results', () => {
    expect(catalogSource).toContain('class="social-catalog-layout"')
    expect(catalogSource).toContain('class="social-catalog-shell"')
    expect(catalogSource.indexOf('class="platform-filters"')).toBeLessThan(catalogSource.indexOf('class="social-catalog-layout"'))
    expect(catalogSource).toContain('class="social-catalog-results"')
    expect(socialCatalogStyles).toMatch(/\.social-catalog-layout\s*\{[^}]*grid-template-columns:\s*minmax\(14rem,\s*18rem\)\s+minmax\(0,\s*1fr\)/s)
    expect(socialCatalogStyles).toMatch(/@media\s*\(max-width:\s*540px\)[\s\S]*?\.social-catalog-layout\s*,?\s*\.social-filters[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/)
  })
})
