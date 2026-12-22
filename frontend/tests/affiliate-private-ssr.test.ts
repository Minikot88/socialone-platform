import { expect, it, vi } from 'vitest'
import { render } from '../legacy/entry-server'
import type { PublicData } from '../app/public-data'

const apiCall = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiCall }))

const privateAccountId = 'private-account-id-ssr-sentinel-918273'

function snapshot(market: 'gear' | 'membership'): PublicData {
  return {
    locale: 'th', page: 'offers', fixtures: false,
    catalog: { games: [], services: [] }, shop: { products: [] } as unknown as PublicData['shop'],
    articles: [], faq: [], locales: [], affiliate_market: market,
    affiliate_offers: [{ id: 417, type: market, category: market === 'gear' ? 'gear_mouse' : 'membership_gaming', title: 'Published offer', state: 'published' }],
    canonical_path: `offers/${market}`,
  }
}

it.each(['gear', 'membership'] as const)('keeps guest %s SSR free of private collection state and calls', async market => {
  apiCall.mockClear()
  const html = await render(`/th/offers/${market}`, snapshot(market))
  const doc = new DOMParser().parseFromString(html, 'text/html')

  expect(doc.querySelector('main')).not.toBeNull()
  expect(doc.querySelector('.affiliate-collection, .affiliate-collection-actions')).toBeNull()
  expect(html).not.toContain('affiliate/collection')
  expect(html).not.toContain(privateAccountId)
  expect(html).not.toMatch(/(?:favorite_ids|recent_ids|alert_ids|private-account-id)/i)
  expect(apiCall).not.toHaveBeenCalled()
})
