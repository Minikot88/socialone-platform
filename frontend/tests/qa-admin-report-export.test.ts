import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it, vi, afterEach } from 'vitest'
import { makeI18n } from '../app/i18n'
import AdminCenter from '../app/features/admin/pages/AdminCenter.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount / 100), requestError: vi.fn() }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { section: 'reports' } }),
  useRouter: () => ({ replace: vi.fn() }),
}))

const operations = {
  start_date: '2026-12-01', end_date: '2026-12-12', timezone: 'Asia/Bangkok', market_filter: 'all',
  source_class: 'QA_FIXTURE', metrics_scope: 'order_counts_only', total_orders: 4,
  markets: [{ market: 'game', orders: 4, completed_orders: 3, cancelled_orders: 1,
    popular_items: [{ name: 'Fixture game', completed_orders: 3 }] }],
  comparison: null, status_semantics: 'current_order_state_for_orders_created_in_selected_range',
  unavailable_metrics: ['confirmed_affiliate_conversions'], excluded_sources: ['shop_orders_unclassified'], financial_source: '/api/v1/finance/report',
  affiliate_conversions: 'unavailable_without_provider_receipts',
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('renders the operations contract and exports the last applied market/date/comparison filters', async () => {
  const request = vi.mocked(api)
    .mockResolvedValueOnce({ menus: [{ id: 'reports', bulk: false, editor: null }], review: false, approve: false })
    .mockResolvedValue(operations)
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('period,start_date\ncurrent,2026-12-01', {
    status: 200, headers: { 'content-type': 'text/csv; charset=utf-8' },
  }))
  vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: vi.fn(() => 'blob:analytics'), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

  const wrapper = mount(AdminCenter, { global: { plugins: [await makeI18n('en'), createPinia()] } })
  await flushPromises()
  expect(request).toHaveBeenCalledWith(expect.stringMatching(/^analytics\/operations\?/))
  expect(request).not.toHaveBeenCalledWith(expect.stringMatching(/admin-center\/lists\/reports/))
  expect(wrapper.text()).toContain('QA_FIXTURE')
  expect(wrapper.text()).toContain('Provider-confirmed affiliate conversions')
  expect(wrapper.text()).not.toContain('Fixture game')

  await wrapper.get('[data-testid="market-filter"]').setValue('shop')
  await wrapper.get('[data-testid="compare-enabled"]').setValue(true)
  await wrapper.get('[data-testid="date-range-form"]').trigger('submit')
  await flushPromises()
  expect(request).toHaveBeenLastCalledWith(expect.stringContaining('market=shop'))
  expect(request).toHaveBeenLastCalledWith(expect.stringContaining('compare_start_date='))
  await wrapper.get('[data-testid="export-csv"]').trigger('click')
  await flushPromises()
  const url = String(fetchMock.mock.calls.at(-1)?.[0])
  expect(url).toContain('market=shop')
  expect(url).toContain('compare_start_date=')
  expect(url).toContain('format=csv')
  wrapper.unmount()
})
