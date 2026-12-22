import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { locales, makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'
import FinancialReport from '../app/features/admin/components/FinancialReport.vue'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))

const report = {
  first_day: '2026-12-07', next_day: '2026-12-14', currency: 'THB', test_sales: '0', test_refunds: '0',
  test_revenue: '0', inventory_cost: '0', estimated_test_cost: '0', test_gross_profit: '0', actual_payments: '0',
  actual_refunds: '0', actual_provider_cost: '0', reserved_test_wallet: '0', ledger_differences: 0, review_count: 0,
  journal_count: 0, journal: [], provider_balances: {}, stock_reservations: {}, anomalies: [],
}
const fullReport = {
  ...report,
  actuals_included: true,
  test_sales: '12.34',
  actual_provider_cost: '25.01',
  provider_balances: { '24term': { currency: 'THB', amount: '100.25', checked: '2026-12-07T05:00:00Z' } },
  stock_reservations: { reserve: 1, capture: 2, release: 3, expire: 4 },
  anomalies: [{ severity: 'review', issue: 'provider_cost_changed', reference: '24term:QA-REF', user_id: 42 }],
  journal_count: 101,
  journal: [{
    book: 'test_wallet', source_table: 'ledger', source_id: 'qa-source-7', kind: 'payment', reference: 'QA-REF',
    currency: 'THB', amount: '12.34', debit_account: 'cash', credit_account: 'wallet_liability',
    occurred_at: '2026-12-07T05:00:00Z',
  }],
}
const financeReportPacks = import.meta.glob<Record<string, unknown>>('../i18n/locales/*/financeReport.json', {
  eager: true, import: 'default',
})

function flattenStrings(value: unknown, prefix = '', result: Record<string, string> = {}) {
  if (typeof value === 'string') result[prefix] = value
  else if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) flattenStrings(nested, prefix ? `${prefix}.${key}` : key, result)
  }
  return result
}

describe('Finance report localization', () => {
  it('keeps every locale pack key and interpolation placeholder aligned', () => {
    const packs = Object.entries(financeReportPacks)
    const thai = flattenStrings(financeReportPacks['../i18n/locales/th/financeReport.json'])
    const thaiKeys = Object.keys(thai).sort()
    expect(packs).toHaveLength(14)
    for (const [path, pack] of packs) {
      const strings = flattenStrings(pack)
      expect(Object.keys(strings).sort(), path).toEqual(thaiKeys)
      for (const key of thaiKeys) {
        const placeholders = (value: string) => [...value.matchAll(/\{[^}]+\}/g)].map(match => match[0]).sort()
        expect(placeholders(strings[key]), `${path}:${key}`).toEqual(placeholders(thai[key]))
        expect(strings[key].trim(), `${path}:${key}`).not.toBe('')
      }
    }
  })

  it.each(locales)('loads the report controls and date bounds in $htmlLang', async ({ code, htmlLang }) => {
    const request = vi.mocked(api).mockResolvedValue(report)
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n(code)] } })
    await flushPromises()

    expect(page.text()).not.toContain('financeReport.')
    expect(page.get('select option[value="week"]').text()).toBe(page.vm.$t('financeReport.period.week'))
    expect(page.get('select option[value="custom"]').text()).toBe(page.vm.$t('financeReport.period.custom'))
    expect(page.get('form').text()).toContain(page.vm.$t('financeReport.date.label'))
    expect(page.get('form').text()).toContain(page.vm.$t('financeReport.submit'))
    expect(page.text()).toContain(new Intl.DateTimeFormat(htmlLang, {
      timeZone: 'Asia/Bangkok', dateStyle: 'medium',
    }).format(new Date('2026-12-07T12:00:00+07:00')))
    expect(page.text()).not.toContain('{first}')
    expect(page.text()).not.toContain('{next}')
    expect(page.find('.report-table').exists()).toBe(false)
    expect(page.find('.report-pagination').exists()).toBe(false)

    await page.get('select').setValue('week')
    await page.get('input[type="date"]').setValue('2026-12-09')
    await page.get('form').trigger('submit')
    await flushPromises()

    expect(request).toHaveBeenLastCalledWith('finance/report?period=week&offset=0&as_of=2026-12-09')
    expect(page.get('select option[value="week"]').text()).toBe(page.vm.$t('financeReport.period.week'))
    page.unmount()
  })

  it('submits inclusive custom dates without preset date filters', async () => {
    const request = vi.mocked(api).mockResolvedValue(report)
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()
    await page.get('select').setValue('custom')
    const dates = page.findAll('input[type="date"]')
    expect(dates).toHaveLength(2)
    await dates[0].setValue('2024-02-29')
    await dates[1].setValue('2024-03-01')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(
      'finance/report?period=custom&offset=0&start_date=2024-02-29&end_date=2024-03-01',
    )
    page.unmount()
  })

  it('rejects reversed or overlong ranges before requesting the API', async () => {
    const request = vi.mocked(api).mockResolvedValue(report)
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()
    await page.get('select').setValue('custom')
    let dates = page.findAll('input[type="date"]')
    await dates[0].setValue('2026-04-03')
    await dates[1].setValue('2026-04-02')
    await page.get('form').trigger('submit')
    expect(page.get('[role="alert"]').text()).toBe(page.vm.$t('financeReport.range.invalid'))
    expect(request).toHaveBeenCalledTimes(1)

    dates = page.findAll('input[type="date"]')
    await dates[0].setValue('2026-01-01')
    await dates[1].setValue('2027-01-02')
    await page.get('form').trigger('submit')
    expect(page.get('[role="alert"]').text()).toBe(page.vm.$t('financeReport.range.tooLong'))
    expect(request).toHaveBeenCalledTimes(1)
    page.unmount()
  })

  it('keeps custom range pagination on the applied filters and disables it after edits', async () => {
    const request = vi.mocked(api)
      .mockResolvedValueOnce({ ...report, journal_count: 201 })
      .mockResolvedValue({ ...report, journal_count: 201 })
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()
    await page.get('select').setValue('custom')
    let dates = page.findAll('input[type="date"]')
    await dates[0].setValue('2024-02-29')
    await dates[1].setValue('2024-03-01')
    await page.get('form').trigger('submit')
    await flushPromises()
    await page.findAll('button').at(-1)?.trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith(
      'finance/report?period=custom&offset=100&start_date=2024-02-29&end_date=2024-03-01',
    )

    dates = page.findAll('input[type="date"]')
    await dates[0].setValue('2024-03-01')
    expect(page.findAll('button').at(-1)?.attributes('disabled')).toBeDefined()
    await page.findAll('button').at(-1)?.trigger('click')
    expect(request).toHaveBeenCalledTimes(3)
    page.unmount()
  })

  it('keeps both directions of journal pagination on the original Bangkok date until refresh', async () => {
    const previousDay = { ...fullReport, first_day: '2026-12-07', next_day: '2026-12-08' }
    const currentDay = { ...report, first_day: '2026-12-08', next_day: '2026-12-09' }
    let defaultDay = previousDay
    const request = vi.mocked(api).mockImplementation(async path => {
      const params = new URLSearchParams(path.split('?')[1])
      return params.get('as_of') === previousDay.first_day ? previousDay : defaultDay
    })
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('finance/report?period=day&offset=0')
    expect(page.text()).toContain('12.34 THB')

    defaultDay = currentDay
    await page.findAll('.report-pagination button')[1].trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('finance/report?period=day&offset=100&as_of=2026-12-07')
    expect(page.text()).toContain('12.34 THB')

    await page.findAll('.report-pagination button')[0].trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('finance/report?period=day&offset=0&as_of=2026-12-07')
    expect(page.text()).toContain('12.34 THB')

    await page.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('finance/report?period=day&offset=0')
    expect(page.text()).not.toContain('12.34 THB')
    expect(page.find('.report-pagination').exists()).toBe(false)
    page.unmount()
  })

  it('suppresses duplicate page requests and keeps the last journal page after a timeout', async () => {
    let failPage!: (error: Error) => void
    const pendingPage = new Promise<never>((_, reject) => { failPage = reject })
    const request = vi.mocked(api).mockReset().mockResolvedValueOnce(fullReport)
      .mockReturnValueOnce(pendingPage)
      .mockResolvedValueOnce({ ...fullReport, journal: [{ ...fullReport.journal[0], reference: 'SECOND-PAGE' }] })
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()

    const [previous, next] = page.findAll('.report-pagination button')
    await Promise.all([next.trigger('click'), next.trigger('click')])
    expect(page.get('section').attributes('aria-busy')).toBe('true')
    expect(next.attributes('disabled')).toBeDefined()
    expect(request).toHaveBeenCalledTimes(2)

    failPage(new Error('Request timed out'))
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('Request timed out')
    expect(page.get('tbody').text()).toContain('QA-REF')
    expect(previous.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeUndefined()

    await next.trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.get('tbody').text()).toContain('SECOND-PAGE')
    expect(request).toHaveBeenLastCalledWith('finance/report?period=day&offset=100&as_of=2026-12-07')
    page.unmount()
  })

  it.each(['th', 'en', 'ar'])('localizes report content in %s and preserves amounts and source identifiers', async code => {
    vi.mocked(api).mockResolvedValue(fullReport)
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n(code)] } })
    await flushPromises()
    const t = page.vm.$t
    expect(page.get('h2').text()).toBe(t('financeReport.title'))
    expect(page.findAll('dt').map(item => item.text())).toEqual([
      t('financeReport.metrics.testSales'), t('financeReport.metrics.testRefunds'),
      t('financeReport.metrics.testRevenue'), t('financeReport.metrics.inventoryCost'),
      t('financeReport.metrics.estimatedTestCost'), t('financeReport.metrics.estimatedTestGrossProfit'),
      t('financeReport.metrics.reservedWallet'), t('financeReport.metrics.actualPayments'),
      t('financeReport.metrics.actualRefunds'), t('financeReport.metrics.actualProviderCost'),
    ])
    expect(page.text()).toContain(t('financeReport.provider.balance', { provider: '24term' }))
    expect(page.text()).toContain(t('financeReport.provider.empty'))
    for (const [key, count] of [['reserve', 1], ['capture', 2], ['release', 3], ['expire', 4]]) {
      expect(page.text()).toContain(`${t(`financeReport.stock.${key}`)} ${count}`)
    }
    expect(page.text()).toContain(t('financeReport.anomalies.title'))
    expect(page.text()).toContain(`${t('financeReport.anomalies.differences')} 0`)
    expect(page.text()).toContain(`${t('financeReport.anomalies.review')} 0`)
    expect(page.text()).toContain('provider_cost_changed · 24term:QA-REF')
    expect(page.text()).toContain(t('financeReport.anomalies.account', { id: 42 }))
    expect(page.findAll('h3').map(item => item.text())).toContain(t('financeReport.journal.title', { count: 101 }))
    for (const key of ['time', 'accountReference', 'debit', 'credit', 'amount']) {
      expect(page.text()).toContain(t(`financeReport.journal.${key}`))
    }
    expect(page.text()).toContain('12.34 THB')
    expect(page.text()).toContain('25.01 THB')
    expect(page.text()).toContain('test_wallet · payment · QA-REF')
    expect(page.findAll('button').at(-1)?.text()).toBe(t('financeReport.pagination.next'))
    expect(page.findAll('button').at(-2)?.text()).toBe(t('financeReport.pagination.previous'))
    page.unmount()
  })

  it.each([false, undefined])('omits actual totals when actuals_included is %s', async actualsIncluded => {
    vi.mocked(api).mockResolvedValue({
      ...fullReport, actuals_included: actualsIncluded,
      actual_payments: '0', actual_refunds: '0', actual_provider_cost: '0',
    })
    const page = mount(FinancialReport, { global: { plugins: [await makeI18n('en')] } })
    await flushPromises()

    const labels = page.findAll('dt').map(item => item.text())
    expect(labels).toContain(page.vm.$t('financeReport.metrics.testSales'))
    for (const key of ['actualPayments', 'actualRefunds', 'actualProviderCost']) {
      expect(labels).not.toContain(page.vm.$t(`financeReport.metrics.${key}`))
    }
    expect(page.text()).toContain('12.34 THB')
    expect(page.text()).toContain('100.25 THB')
    page.unmount()
  })

  it('reacts to locale changes for computed metric labels', async () => {
    const i18n = await makeI18n('en')
    vi.mocked(api).mockResolvedValue(fullReport)
    const page = mount(FinancialReport, { global: { plugins: [i18n] } })
    await flushPromises()
    expect(page.find('dt').text()).toBe(i18n.global.t('financeReport.metrics.testSales'))
    i18n.global.locale.value = 'th'
    await flushPromises()
    expect(page.find('dt').text()).toBe(i18n.global.t('financeReport.metrics.testSales'))
    page.unmount()
  })
})
