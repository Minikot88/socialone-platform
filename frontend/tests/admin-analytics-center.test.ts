import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import { makeI18n } from '../app/i18n'
import AnalyticsCenter from '../app/features/admin/components/AnalyticsCenter.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), requestError: vi.fn(async () => 'Request failed') }))

const report = (overrides: Record<string, unknown> = {}) => ({
  start_date: '2026-12-01', end_date: '2026-12-12', timezone: 'Asia/Bangkok', market_filter: 'all',
  source_class: 'QA_FIXTURE', metrics_scope: 'order_counts_only', total_orders: 4,
  markets: [{ market: 'game', orders: 4, completed_orders: 3, cancelled_orders: 1,
    popular_items: [{ name: 'Fixture game', completed_orders: 3 }] }],
  comparison: null, status_semantics: 'current_order_state_for_orders_created_in_selected_range',
  unavailable_metrics: ['customer_growth', 'confirmed_affiliate_conversions', 'shop_order_metrics'],
  excluded_sources: ['shop_orders_unclassified'],
  financial_source: '/api/v1/finance/report', affiliate_conversions: 'unavailable_without_provider_receipts',
  ...overrides,
})

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('queries only on submit, shows source class and explicitly unavailable metrics, and expands top items', async () => {
  const mock = vi.mocked(api).mockResolvedValue(report())
  const i18n = await makeI18n('en')
  expect(i18n.global.t('adminCenter.analytics.intro')).toBe('Order volume and completed item popularity, based on first-party records.')
  const wrapper = mount(AnalyticsCenter, { global: { plugins: [i18n, createPinia()] } })
  await flushPromises()

  expect(mock).toHaveBeenCalledWith(expect.stringMatching(/^analytics\/operations\?start_date=\d{4}-\d{2}-\d{2}&end_date=\d{4}-\d{2}-\d{2}&market=all/))
  expect(wrapper.get('[data-testid="source-class"]').text()).toContain('QA_FIXTURE')
  expect(wrapper.text()).toContain('Unavailable')
  expect(wrapper.text()).toContain('Provider-confirmed affiliate conversions')
  expect(wrapper.text()).toContain('Digital-shop order metrics')
  expect(wrapper.text()).toContain('Digital-shop orders are excluded')
  expect(wrapper.text()).not.toMatch(/\$0|฿0/)
  expect(wrapper.text()).not.toContain('Revenue')

  await wrapper.get('[data-testid="market-game-details"]').trigger('click')
  expect(wrapper.text()).toContain('Fixture game')
  wrapper.unmount()
})

it('submits market and comparison ranges, and builds the CSV download from applied filters', async () => {
  const current = report({ comparison: { start_date: '2026-11-19', end_date: '2026-11-30', total_orders: 2, markets: [] } })
  const mock = vi.mocked(api).mockResolvedValue(current)
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('period,start_date\ncurrent,2026-12-01', {
    status: 200, headers: { 'content-type': 'text/csv; charset=utf-8' },
  }))
  vi.stubGlobal('URL', Object.assign(class extends URL {}, {
    createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn(),
  }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

  const wrapper = mount(AnalyticsCenter, { global: { plugins: [await makeI18n('en'), createPinia()] } })
  await flushPromises()
  await wrapper.get('[data-testid="compare-enabled"]').setValue(true)
  await wrapper.get('[data-testid="market-filter"]').setValue('game')
  await wrapper.get('[data-testid="date-range-form"]').trigger('submit')
  await flushPromises()

  expect(mock).toHaveBeenLastCalledWith(expect.stringContaining('market=game'))
  expect(mock).toHaveBeenLastCalledWith(expect.stringContaining('compare_start_date='))
  expect(wrapper.get('[data-testid="comparison-total"]').text()).toContain('2')

  await wrapper.get('[data-testid="export-csv"]').trigger('click')
  await flushPromises()
  const url = String(fetchMock.mock.calls.at(-1)?.[0])
  expect(url).toContain('/api/v1/analytics/operations?')
  expect(url).toContain('market=game')
  expect(url).toContain('format=csv')
  expect(url).toContain('compare_start_date=')
  wrapper.unmount()
})

it('announces loading and a safe localized API error', async () => {
  let resolve!: (value: unknown) => void
  vi.mocked(api).mockReturnValueOnce(new Promise(r => { resolve = r }))
  const wrapper = mount(AnalyticsCenter, { global: { plugins: [await makeI18n('en'), createPinia()] } })
  await nextTick()
  expect(wrapper.get('[role="status"]').text()).toContain('Loading')
  resolve(report())
  await flushPromises()
  vi.mocked(api).mockRejectedValueOnce(new Error('Access denied'))
  await wrapper.get('[data-testid="date-range-form"]').trigger('submit')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('Access denied')
  wrapper.unmount()
})
