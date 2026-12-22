import { afterEach, beforeEach } from 'vitest'
import { flushPromises, mount, config } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import AffiliateMarketplace from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue'
import marketplaceSource from '../app/features/gaming-gear/pages/AffiliateMarketplace.vue?raw'
import type { PublicAffiliateOffer } from '../app/public-data'
import { sampleLabel } from '../app/services/sample-label'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

const categories = {
  gear: ['gear_mouse', 'gear_keyboard', 'gear_headset', 'gear_controller', 'gear_monitor', 'gear_chair', 'gear_streaming', 'gear_accessories'],
  membership: ['membership_gaming', 'membership_console', 'membership_cloud', 'membership_community', 'membership_productivity', 'membership_design', 'membership_streaming', 'membership_video'],
} as const

function sampleOffers(market: keyof typeof categories): PublicAffiliateOffer[] {
  return Array.from({ length: 24 }, (_, index) => ({
    id: index + 1,
    type: market,
    category: categories[market][index % 8]!,
    title: `Fixture ${index + 1}`,
    currency: 'THB',
    price_minor: (24 - index) * 100,
    is_sample: true,
    state: 'active',
  }))
}

async function openMarket(market: keyof typeof categories, offers = sampleOffers(market), locale = 'th') {
  api.mockResolvedValueOnce({ offers })
  const view = mount(AffiliateMarketplace, {
    props: { market },
    attachTo: document.body,
    global: { plugins: [await makeI18n(locale)] },
  })
  await flushPromises()
  return view
}

describe('Affiliate marketplace sample offers', () => {
  it('uses theme colors for filter text, offer details, and error messages', () => {
    const styles = marketplaceSource.split('<style scoped>')[1]!

    expect(styles).not.toMatch(/var\(--(?:muted-)?foreground\b/)
    expect(styles).toMatch(/\.affiliate-category :is\(select,\s*input\)\s*\{[^}]*color:\s*var\(--ink\)/)
    expect(styles).toMatch(/\.affiliate-region,\.affiliate-meta\s*\{[^}]*color:\s*var\(--secondary\)/)
    expect(styles).toMatch(/\.affiliate-state--error\s*\{[^}]*color:\s*var\(--danger\)/)
  })

  it.each(['gear', 'membership'] as const)('paginates %s samples and keeps cross-page comparisons when filtering', async market => {
    const view = await openMarket(market)
    try {
      if (market === 'membership') view.get<HTMLDetailsElement>('#membership-directory').element.open = true
      const titles = () => view.findAll('.affiliate-card h2').map(title => title.text())
      const nav = view.get('.affiliate-pagination')
      const [previous, next] = nav.findAll('button')
      expect(titles()).toEqual(Array.from({ length: 12 }, (_, index) => `Fixture ${index + 1}`))
      expect(previous!.attributes('disabled')).toBeDefined()
      expect(next!.text()).toBe('หน้าถัดไป')
      expect(nav.get('[role="status"]').text()).toBe('1 / 2')
      expect(new Set(view.findAll('.affiliate-sample-art svg').map(icon => icon.attributes('class'))).size).toBe(8)
      await view.get('.affiliate-card button').trigger('click')
      await next!.trigger('click')
      expect(nav.get('[role="status"]').text()).toBe('2 / 2')
      expect(document.activeElement).toBe(view.get('.affiliate-results-heading h2').element)
      expect(next!.attributes('disabled')).toBeDefined()
      expect(titles()[0]).toBe('Fixture 13')
      await view.get('.affiliate-card button').trigger('click')
      expect(view.findAll('.affiliate-comparison-table .affiliate-sample-label')).toHaveLength(2)
      expect(view.get('.affiliate-comparison-table').text()).toContain('Fixture 1')
      expect(view.get('.affiliate-comparison-table').text()).toContain('Fixture 13')

      const sort = view.findAll('select').at(-1)!
      await sort.setValue('price-asc')
      expect(nav.get('[role="status"]').text()).toBe('1 / 2')
      expect(titles()[0]).toBe('Fixture 24')
      await next!.trigger('click')
      await view.get('.affiliate-search input').setValue('Fixture 2')
      expect(view.find('.affiliate-pagination').exists()).toBe(false)
      expect(titles()).toContain('Fixture 24')
      await view.get('.affiliate-search input').setValue('')
      expect(view.get('.affiliate-pagination [role="status"]').text()).toBe('1 / 2')
      expect(view.findAll('.affiliate-comparison-table .affiliate-sample-label')).toHaveLength(2)
    } finally { view.unmount() }
  })

  it('suppresses misleading sources and outbound actions for a sample with external fields', async () => {
    const [fixture] = sampleOffers('gear')
    const source = {
      ...fixture!, title: 'Sample device', image_url: 'https://merchant.example/device.webp',
      destination_url: 'https://merchant.example/device', source_url: 'https://merchant.example/feed',
      source_name: 'Claimed source', last_updated: '2026-12-01T10:00:00Z',
    }
    const view = await openMarket('gear', [source, { ...source, id: 30, title: 'Published device', is_sample: false, state: 'published' }])
    try {
      const cards = view.findAll('.affiliate-card')
      const sampleCard = cards.find(card => card.get('h2').text() === 'Sample device')
      const publishedCard = cards.find(card => card.get('h2').text() === 'Published device')
      expect(sampleCard!.get('.affiliate-sample-label').text()).toBe(sampleLabel('th'))
      expect(sampleCard!.get('.affiliate-sample-art').attributes('aria-hidden')).toBe('true')
      expect(sampleCard!.find('a, img').exists()).toBe(false)
      expect(sampleCard!.text()).not.toContain(source.source_name)
      expect(publishedCard!.find('.affiliate-sample-art, .affiliate-sample-label').exists()).toBe(false)
      expect(publishedCard!.get('a').attributes('href')).toBe(source.destination_url)
      expect(publishedCard!.get('img').attributes('src')).toBe(source.image_url)
    } finally { view.unmount() }
  })

  it('renders explicitly labeled active QA samples while keeping inactive real rows hidden', async () => {
    const [fixture] = sampleOffers('gear')
    const view = await openMarket('gear', [
      fixture!,
      { ...fixture!, id: 30, title: 'Archived real offer', is_sample: false, state: 'archived' },
      { ...fixture!, id: 31, title: 'Published real offer', is_sample: false, state: 'published' },
    ])
    try {
      const cards = view.findAll('.affiliate-card')
      expect(cards.map(card => card.get('h2').text())).toEqual(['Fixture 1', 'Published real offer'])
      expect(cards[0]!.get('.affiliate-sample-label').text()).toBe(sampleLabel('th'))
    } finally { view.unmount() }
  })

  it.each(locales.map(({ code }) => code))('uses localized disclosure and pagination labels in %s', async locale => {
    const view = await openMarket('membership', undefined, locale)
    try {
      const buttons = view.get('.affiliate-pagination').findAll('button')
      const common = (await messagesFor(locale)).common as Record<string, string>
      expect(buttons.map(button => button.text())).toEqual([common.gameAccountPreviousPage, common.gameAccountNextPage])
      expect(view.get('.affiliate-sample-label').text()).toBe(sampleLabel(locale))
    } finally { view.unmount() }
  })
})

// These component tests do not install a router for every mount.
beforeEach(() => { config.global.stubs.RouterLink = true })
afterEach(() => { delete config.global.stubs.RouterLink })
