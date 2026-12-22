import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import SocialCatalog from '../app/features/social-services/pages/SocialCatalog.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import { api } from '../app/adapters/http/api'
import type { SocialOffer } from '../app/features/social-services/services/social-catalog'

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
vi.mock('../app/adapters/http/api', async (importOriginal) => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(),
  api: vi.fn(),
}))

const importOnlyMetadata = { at: '2026-12-12T06:01:21Z', services: 340, categories: 75 }
const catalogOnlyOffer: SocialOffer = {
  id: '1', service_id: '1', name: 'Policy consultation', platform: 'Web', category: 'Consulting',
  price: 5000, rate_unit: 1, minimum: 1, maximum: 1, description: 'Public catalog entry', available: true,
  source: '24social', catalog_visible: true, pricing_verified: false, purchasable: false,
}

async function renderCatalog(locale: string, catalog?: PublicData['catalog']) {
  const snapshot = catalog ? shallowRef<PublicData>({
    locale, page: 'services', fixtures: false, catalog,
    shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  }) : undefined
  const wrapper = mount(SocialCatalog, {
    global: { plugins: [await makeI18n(locale)], provide: { [PublicKey]: snapshot ?? shallowRef() } },
  })
  await flushPromises()
  return wrapper
}

describe('Public social catalog', () => {
  beforeEach(() => { vi.mocked(api).mockReset() })

  it('keeps search and a safe empty state when there are no published services', async () => {
    const wrapper = await renderCatalog('th', { games: [], services: [], social_sync: importOnlyMetadata })
    expect(wrapper.get('input[type="search"]').exists()).toBe(true)
    expect(wrapper.get('.social-search').text()).toContain('ค้นหาบริการ')
    expect(wrapper.get('.empty-panel h3').text()).toBe('ยังไม่มีบริการที่เผยแพร่')
    expect(wrapper.get('.empty-panel').text()).toContain('ผ่านการตรวจข้อกำหนด')
    expect(wrapper.find('.social-offer').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('340')
    expect(wrapper.text()).not.toContain('75')
    expect(wrapper.text()).not.toContain('ซิงก์ล่าสุด')
    expect(wrapper.find('.social-sync-summary').exists()).toBe(false)
    expect(api).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not expose import totals or timestamps from the public catalog API', async () => {
    vi.mocked(api).mockResolvedValue({
      services: [],
      social_sync: { ...importOnlyMetadata, provider_cost: 'PRIVATE_AMOUNT' },
    })
    const wrapper = await renderCatalog('en')
    expect(api).toHaveBeenCalledWith('market/catalog')
    expect(wrapper.get('input[type="search"]').exists()).toBe(true)
    expect(wrapper.get('.empty-panel h3').text()).toBe('No services have been published')
    expect(wrapper.text()).not.toContain('340')
    expect(wrapper.text()).not.toContain('75')
    expect(wrapper.text()).not.toContain('PRIVATE_AMOUNT')
    expect(wrapper.find('time').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('PRIVATE_AMOUNT')
    wrapper.unmount()
  })

  it('separates catalog visibility, price review and disabled transactions', async () => {
    const wrapper = await renderCatalog('en', { games: [], services: [catalogOnlyOffer], social_sync: importOnlyMetadata })
    expect(wrapper.get('.social-offer h3').text()).toBe(catalogOnlyOffer.name)
    expect(wrapper.get('.social-offer-price').text()).toContain('Price under review')
    expect(wrapper.get('.social-offer-price').text()).not.toContain('50.00')
    expect(wrapper.get('.social-offer').text()).toContain('In catalog')
    expect(wrapper.get('.social-offer').text()).toContain('Catalog information only. Orders are not available.')
    expect(wrapper.get('.social-offer .social-transaction-state.is-available').exists()).toBe(true)
    expect(wrapper.get('.social-offer .social-transaction-state.is-disabled').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('340')
    expect(wrapper.find('.social-sync-summary').exists()).toBe(false)
    await wrapper.get('input[type="search"]').setValue('Unmatched search')
    expect(wrapper.get('.empty-panel h3').text()).toBe('No services match your search')
    wrapper.unmount()
  })

  it('keeps load errors distinct from an empty public catalog', async () => {
    vi.mocked(api).mockRejectedValue(new Error('offline'))
    const failure = await renderCatalog('en')
    expect(failure.get('[role="alert"]').text()).toContain('unavailable right now')
    expect(failure.find('.social-sync-summary').exists()).toBe(false)
    expect(failure.find('.empty-panel').exists()).toBe(false)
    failure.unmount()
  })
})
