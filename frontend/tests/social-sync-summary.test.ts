import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n } from '../src/i18n'
import SocialCatalog from '../src/pages/SocialCatalog.vue'
import { PublicKey, type PublicData } from '../src/public-data'
import { api } from '../src/services/api'
import type { SocialOffer } from '../src/services/social-catalog'

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))
vi.mock('../src/services/api', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/services/api')>(),
  api: vi.fn(),
}))

const socialSync = { at: '2026-12-12T06:01:21Z', services: 340, categories: 75 }
const published: SocialOffer = {
  id: '1', service_id: '1', name: 'Policy consultation', platform: 'Web', category: 'Consulting',
  price: 5000, rate_unit: 1, minimum: 1, maximum: 1, description: 'QA fixture', available: true, source: '24social',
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

describe('Public social sync summary', () => {
  beforeEach(() => { vi.mocked(api).mockReset() })

  it('shows the synced totals and zero published services from the Thai snapshot', async () => {
    const wrapper = await renderCatalog('th', { games: [], services: [], social_sync: socialSync })
    const summary = wrapper.get('.social-sync-summary')
    expect(summary.get('h2').text()).toBe('ยังไม่พร้อมให้บริการ')
    expect(summary.text()).toContain('รอตรวจสอบก่อนเผยแพร่')
    expect(summary.text()).toContain('ซิงก์ล่าสุด')
    expect(summary.get('time').attributes('datetime')).toBe(socialSync.at)
    expect(summary.get('time').text()).toContain('13:01')
    expect(summary.findAll('dd').map((item) => item.text())).toEqual(['340', '75', '0'])
    expect(wrapper.find('input[type="search"]').exists()).toBe(false)
    expect(wrapper.find('.social-offer').exists()).toBe(false)
    expect(api).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('uses aggregate metadata from the client API and omits an absent timestamp', async () => {
    vi.mocked(api).mockResolvedValue({
      services: [],
      social_sync: { ...socialSync, at: null, provider_cost: 'PRIVATE_AMOUNT' },
    })
    const wrapper = await renderCatalog('en')
    const summary = wrapper.get('.social-sync-summary')
    expect(api).toHaveBeenCalledWith('market/catalog')
    expect(summary.get('h2').text()).toBe('Not yet available')
    expect(summary.findAll('dt').map((item) => item.text())).toEqual(['Services', 'All categories', 'Published'])
    expect(summary.findAll('dd').map((item) => item.text())).toEqual(['340', '75', '0'])
    expect(summary.find('time').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('PRIVATE_AMOUNT')
    wrapper.unmount()
  })

  it('keeps published rows and search-empty results separate from the sync summary', async () => {
    const wrapper = await renderCatalog('en', { games: [], services: [published], social_sync: socialSync })
    expect(wrapper.get('.social-offer h3').text()).toBe(published.name)
    await wrapper.get('input[type="search"]').setValue('Unmatched search')
    expect(wrapper.get('.empty-panel h3').text()).toBe('No services match your search')
    expect(wrapper.find('.social-sync-summary').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps missing metadata and load errors distinct from a successful sync', async () => {
    const legacy = await renderCatalog('en', { games: [], services: [] })
    expect(legacy.get('.empty-panel h3').text()).toBe('No services have been published')
    expect(legacy.find('.social-sync-summary').exists()).toBe(false)
    legacy.unmount()

    vi.mocked(api).mockRejectedValue(new Error('offline'))
    const failure = await renderCatalog('en')
    expect(failure.get('[role="alert"]').text()).toContain('unavailable right now')
    expect(failure.find('.social-sync-summary').exists()).toBe(false)
    failure.unmount()
  })
})
