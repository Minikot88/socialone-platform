import { mount } from '@vue/test-utils'
import { reactive, shallowRef } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import SocialCatalog from '../app/features/social-services/pages/SocialCatalog.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { SocialOffer } from '../app/features/social-services/services/social-catalog'

const route = reactive<{ query: Record<string, string> }>({ query: {} })
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))

function service(id: string, price: number, platform = 'Web', category = 'Design'): SocialOffer {
  return {
    id, service_id: id, name: `Artwork ${id}`, platform, category, price,
    description: 'QA fixture', rate_unit: 1, minimum: 1, maximum: 10, available: true, source: '24social',
  }
}

async function renderCatalog(locale = 'th') {
  const services = [
    { ...service('007', 2000), rate_unit: 10 },
    service('1007', 1001), service('008', 1002, 'LINE'), service('009', 1001, 'Web', 'Photo'),
  ]
  const snapshot = shallowRef<PublicData>({
    locale, page: 'services', fixtures: true, catalog: { games: [], services },
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  })
  const wrapper = mount(SocialCatalog, {
    global: { plugins: [await makeI18n(locale)], provide: { [PublicKey]: snapshot } },
  })
  const names = () => wrapper.findAll('.social-offer h3').map(node => node.text())
  return { wrapper, names, services }
}

describe('Public catalog retail price controls', () => {
  beforeEach(() => { route.query = {} })

  it('sorts the displayed selling price stably without changing source order or rate units', async () => {
    const { wrapper, names, services } = await renderCatalog()
    const sort = wrapper.get('select[name="priceSort"]')
    expect(sort.text()).toContain('ราคาต่ำไปสูง')
    await sort.setValue('asc')
    expect(names()).toEqual(['Artwork 1007', 'Artwork 009', 'Artwork 008', 'Artwork 007'])
    await sort.setValue('desc')
    expect(names()).toEqual(['Artwork 007', 'Artwork 008', 'Artwork 1007', 'Artwork 009'])
    expect(wrapper.get('.social-offer-price small').text()).toContain('10 หน่วย')
    expect(services.map(item => item.id)).toEqual(['007', '1007', '008', '009'])
    await sort.setValue('')
    expect(names()).toEqual(['Artwork 007', 'Artwork 1007', 'Artwork 008', 'Artwork 009'])
    wrapper.unmount()
  })

  it('combines an inclusive THB ceiling with platform, category and text and resets every filter', async () => {
    const { wrapper, names } = await renderCatalog('en')
    const ceiling = wrapper.get('input[name="maxPrice"]')
    expect(ceiling.attributes('inputmode')).toBe('decimal')
    const ceilingLabel = wrapper.findAll('.social-price-filter').find(label => label.find('input[name="maxPrice"]').exists())
    expect(ceilingLabel?.text()).toContain('Maximum price')
    await ceiling.setValue('10.01')
    expect(names()).toEqual(['Artwork 1007', 'Artwork 009'])
    await wrapper.get('select[name="priceSort"]').setValue('asc')
    await wrapper.findAll('.platform-filters button').find(button => button.text() === 'Web')!.trigger('click')
    await wrapper.get('.social-category select').setValue('Design')
    await wrapper.get('input[type="search"]').setValue('Artwork 10')
    expect(names()).toEqual(['Artwork 1007'])
    await wrapper.get('.social-filters .social-reset').trigger('click')
    expect(names()).toEqual(['Artwork 007', 'Artwork 1007', 'Artwork 008', 'Artwork 009'])
    expect((ceiling.element as HTMLInputElement).value).toBe('')
    expect(wrapper.find('.social-reset').exists()).toBe(false)
    wrapper.unmount()
  })

  it('respects zero and clears stale limits when navigating to an exact service ID', async () => {
    const { wrapper, names } = await renderCatalog()
    await wrapper.get('input[name="maxPrice"]').setValue('0')
    expect(names()).toEqual([])
    await wrapper.get('.empty-panel button').trigger('click')
    expect(names()).toHaveLength(4)
    await wrapper.get('input[name="maxPrice"]').setValue('11')
    route.query = { q: '007', exact_id: 'true' }
    await wrapper.vm.$nextTick()
    expect(names()).toEqual(['Artwork 007'])
    wrapper.unmount()
  })

  it('flags invalid prices and recovers when a valid ceiling is entered', async () => {
    const { wrapper, names } = await renderCatalog('ar')
    const ceiling = wrapper.get('input[name="maxPrice"]')
    for (const invalid of ['-1', '10.001']) {
      await ceiling.setValue(invalid)
      expect(ceiling.attributes('aria-invalid')).toBe('true')
      expect(ceiling.attributes('aria-describedby')).toBe(wrapper.get('[role="alert"]').attributes('id'))
      expect(names()).toHaveLength(4)
    }
    await ceiling.setValue('10.02')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(names()).toEqual(['Artwork 1007', 'Artwork 008', 'Artwork 009'])
    wrapper.unmount()
  })

  it('has native price control labels in every storefront locale', async () => {
    for (const { code } of locales) {
      const messages = await messagesFor(code)
      const common = messages.common as Record<string, string>
      const { filters } = messages.affiliateMarketplace as { filters: Record<string, string> }
      for (const label of [common.gameAccountMaximumPrice, filters.sort, filters.priceAsc, filters.priceDesc]) {
        expect(label?.trim(), code).toBeTruthy()
      }
    }
  })
})
