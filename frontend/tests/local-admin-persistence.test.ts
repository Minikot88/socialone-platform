import { beforeEach, describe, expect, it } from 'vitest'
import { localCatalogResponse } from '../app/adapters/mock/local-catalog'
import { localAdminResponse } from '../app/adapters/mock/local-admin'
import { localCustomerResponse } from '../app/adapters/mock/local-customer'
import { localAffiliateResponse } from '../app/adapters/mock/local-affiliate'

beforeEach(() => { localStorage.clear(); sessionStorage.clear() })
describe('isolated local acceptance data', () => {
  it('persists local affiliate sources separately from QA', () => {
    sessionStorage.setItem('socialone-v49:qa-mode', '1')
    localAffiliateResponse('affiliate/staff/networks', { name: 'QA network', enabled: false })
    expect(localAffiliateResponse('affiliate/staff/sources')).toMatchObject({ networks: expect.arrayContaining([expect.objectContaining({ name: 'QA network' })]) })
    sessionStorage.removeItem('socialone-v49:qa-mode')
    expect((localAffiliateResponse('affiliate/staff/sources') as { networks: unknown[] }).networks).toHaveLength(1)
  })
  it('exposes the security audit screen to the isolated local admin fixture', () => {
    const response = localAdminResponse('admin-center/menus') as { menus: { id: string }[] }
    expect(response.menus.map(menu => menu.id)).toContain('security')
    expect(localAdminResponse('admin-center/security/audit')).toMatchObject({ events: [], total: 0, page: 1, size: 25 })
  })
  it('persists a local service review decision', () => {
    expect(localAdminResponse('admin-center/reviews/1')).toMatchObject({ can_decide: true, draft: { id: '1' } })
    localAdminResponse('admin-center/reviews/1/decision', { decision: 'approve' })
    expect(localAdminResponse('admin-center/reviews/1')).toMatchObject({ can_decide: false, draft: { status: 'published' } })
    expect(() => localAdminResponse('admin-center/reviews/1/decision', { decision: 'approve' })).toThrow()
  })
  it('persists admin service drafts and filters them after a reload', () => {
    sessionStorage.setItem('socialone-v49:qa-mode', '1')
    localAdminResponse('admin-center/services', { confirmed: true, id: null, name: 'QA service', price: 100 })
    const result = localAdminResponse('admin-center/lists/services?q=QA%20service') as { rows: { label: string; status: string }[] }
    expect(result.rows).toMatchObject([{ label: 'QA service', status: 'draft' }])
    sessionStorage.removeItem('socialone-v49:qa-mode')
    const normal = localAdminResponse('admin-center/lists/services?q=QA%20service') as { rows: unknown[] }
    expect(normal.rows).toHaveLength(0)
  })
  it('returns matching local search results with typed destinations', () => {
    expect(localCatalogResponse('market/search?q=RoV&locale=th')).toMatchObject({
      total: 4, items: expect.arrayContaining([
        { kind: 'game', name: 'RoV', ref: '1', route: { path: '/games/1', query: { source_ref: '1' } } },
        expect.objectContaining({ kind: 'skin', name: 'Comet Pilot' }),
        expect.objectContaining({ kind: 'news', name: 'กลยุทธ์หลังอัปเดตเกม' }),
      ]),
    })
  })
  it('records one local check-in per day', () => {
    localCustomerResponse('checkin', {})
    localCustomerResponse('checkin', {})
    expect(localCustomerResponse('market/account/benefits')).toMatchObject({ checkin_days: 1, checked_in_today: true, membership: { discount: 0 } })
  })
})
