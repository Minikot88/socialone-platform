import { describe, expect, it } from 'vitest'
import storefront from '../src/pages/Storefront.vue?raw'
import { marketNavigation } from '../src/components/market-navigation'
import routes from '../src/app-factory.ts?raw'

describe('Affiliate marketplace storefront entry points', () => {
  it('links to both real Affiliate routes and keeps account listings explicitly unavailable', () => {
    expect(storefront).toContain('<HomepageMarketCards')
    expect(marketNavigation).toContainEqual(expect.objectContaining({ href: '/offers/gear', group: 'common', label: 'marketGear' }))
    expect(marketNavigation).toContainEqual(expect.objectContaining({ href: '/offers/membership', group: 'common', label: 'marketMembership' }))
    expect(routes).toContain("path: 'offers/gear'")
    expect(routes).toContain("path: 'offers/membership'")
    expect(storefront).not.toMatch(/account-classifieds|game-account-market/i)
  })
})
