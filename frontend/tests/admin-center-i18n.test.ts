import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'
import { locales, makeI18n } from '../app/i18n'
import AdminCenter from '../app/features/admin/pages/AdminCenter.vue'

const apiMock = vi.hoisted(() => vi.fn())
const moneyMock = vi.hoisted(() => vi.fn((value: number) => String(value)))
let routeQuery = { section: 'providers' }
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: moneyMock }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery }),
  useRouter: () => ({ replace: vi.fn() }),
}))

describe('AdminCenter localization', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    routeQuery = { section: 'providers' }
    apiMock.mockReset()
    moneyMock.mockClear()
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'providers', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/')) return { rows: [], total: 0, page: 1, size: 25 }
      throw new Error('Unexpected API request')
    })
  })

  it('does not show full success when a completed admin action cannot refresh its listing', async () => {
    routeQuery = { section: 'notifications' }
    let listRequests = 0
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'notifications', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/notifications?')) {
        listRequests++
        if (listRequests === 2) throw new Error('refresh unavailable')
        return { rows: [{ id: 'notice-1', label: 'Notice', status: 'failed' }], total: 1, page: 1, size: 25 }
      }
      if (path === 'market/staff/notifications/notice-1/retry') return {}
      throw new Error('Unexpected API request: ' + path)
    })

    const i18n = await makeI18n('en')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()], stubs: { LocaleLink: true, AdminRecordForm: true } } })
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.get('tbody button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('The change was saved, but the list could not be refreshed.')
    expect(wrapper.text()).not.toContain('Delivery queued again')
    await wrapper.get('[data-test="retry-refresh"]').trigger('click')
    await flushPromises()
    expect(listRequests).toBe(3)
    expect(apiMock.mock.calls.filter(([path]) => path === 'market/staff/notifications/notice-1/retry')).toHaveLength(1)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toBe('Delivery queued again')
    wrapper.unmount()
  })

  it('clears a previous form success when the next completed save cannot refresh', async () => {
    routeQuery = { section: 'promotions' }
    let refreshes = 0
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [
        { id: 'promotions', bulk: false, editor: null }, { id: 'providers', bulk: false, editor: null },
      ], review: false, approve: false }
      if (path.startsWith('admin-center/lists/promotions?')) {
        if (++refreshes === 3) throw new Error('refresh unavailable')
        return { rows: [], total: 0, page: 1, size: 25 }
      }
      if (path.startsWith('admin-center/lists/providers?')) return { rows: [], total: 0, page: 1, size: 25 }
      throw new Error('Unexpected API request: ' + path)
    })

    const form = defineComponent({
      emits: ['saved'],
      template: '<button type="button" data-test="save-form" @click="$emit(\'saved\')">Save form</button>',
    })
    const i18n = await makeI18n('en')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()], stubs: { LocaleLink: true, AdminRecordForm: form } } })
    await flushPromises()

    const saveForm = async () => {
      await wrapper.get('.section-heading .button-row button').trigger('click')
      await wrapper.get('[data-test="save-form"]').trigger('click')
      await flushPromises()
    }

    await saveForm()
    expect(wrapper.get('[role="status"]').text()).toBe('Saved')
    await saveForm()
    expect(wrapper.get('[role="alert"]').text()).toContain('The change was saved, but the list could not be refreshed.')
    expect(wrapper.get('[role="alert"]').text()).toContain('refresh unavailable')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    await wrapper.findAll('nav button').find(button => button.text() === 'Providers')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="retry-refresh"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders localized headings, menu and filters in Thai, English and Arabic', async () => {
    const expected = [
      { code: 'th', title: 'ศูนย์ผู้ดูแล SocialOne', menu: 'ผู้ให้บริการ', search: 'ค้นหา' },
      { code: 'en', title: 'SocialOne Admin Center', menu: 'Providers', search: 'Search' },
      { code: 'ar', title: 'مركز إدارة SocialOne', menu: 'المزوّدون', search: 'بحث' },
    ]
    for (const locale of expected) {
      const i18n = await makeI18n(locale.code)
      const wrapper = mount(AdminCenter, {
        global: {
          plugins: [i18n, createPinia()],
          stubs: {
            LocaleLink: defineComponent({ template: '<a><slot /></a>' }),
            AdminRecordForm: true,
          },
        },
      })
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(wrapper.text()).toContain(locale.title)
      expect(wrapper.text()).toContain(locale.menu)
      expect(wrapper.text()).toContain(locale.search)
      if (locale.code === 'ar') expect(locales.find(item => item.code === 'ar')?.dir).toBe('rtl')
      wrapper.unmount()
    }
  })

  it.each([
    { code: 'th', controls: ['จัดการเว็บไซต์', 'จัดการตลาด', 'สตูดิโอเนื้อหา', 'ตั้งค่าธุรกิจ', 'ระบบผู้ให้บริการ', 'แหล่งข้อมูล'] },
    { code: 'en', controls: ['Website management', 'Market management', 'Content studio', 'Business settings', 'Provider operations', 'Data sources'] },
    { code: 'ja', controls: ['ウェブサイト管理', 'マーケット管理', 'コンテンツスタジオ', 'ビジネス設定', 'プロバイダー運用', 'データソース'] },
  ])('localizes nested management controls in $code', async ({ code, controls: expected }) => {
    const controlIds = ['website', 'merchandising', 'studio', 'business', 'operations', 'sources']
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [], controls: controlIds, review: false, approve: false }
      if (path.startsWith('admin-center/lists/')) return { rows: [], total: 0, page: 1, size: 25 }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n(code)
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    expect(wrapper.findAll('.business-admin-nav > button').map(button => button.text())).toEqual(expected)
    wrapper.unmount()
  })

  it.each([
    { code: 'th', captions: ['คำสั่งซื้อ', 'รายการชำระเงินใน Sandbox', 'ยอดขายสุทธิของร้านสินค้าดิจิทัล (ทดสอบ)'] },
    { code: 'en', captions: ['Orders', 'Sandbox payments', 'Net digital-shop test sales'] },
    { code: 'ar', captions: ['الطلبات', 'مدفوعات بيئة الاختبار', 'صافي مبيعات متجر المنتجات الرقمية (اختبار)'] },
  ])('renders only supplied dashboard metrics with localized labels in $code', async ({ code, captions }) => {
    routeQuery = { section: 'dashboard' }
    const ownerMetrics = code === 'en' ? [
      { id: 'audit', status: 'records', total: 21, caption: 'System activity' },
      { id: 'customers', status: 'active', total: 15, caption: 'Active customers' },
      { id: 'catalog', status: 'published', total: 7, caption: 'Published products' },
      { id: 'support', status: 'open', total: 2, caption: 'Open support tickets' },
    ] : []
    const rows = [
      ...ownerMetrics.map(({ id, status, total }) => ({ id, status, total, label: 'Raw ' + id, unit: 'count' })),
      { id: 'orders', label: 'Raw orders', status: 'all', total: 42, unit: 'count' },
      { id: 'payments', label: 'Raw payments', status: 'paid', total: 5, unit: 'count' },
      { id: 'sales', label: 'Raw sales', status: 'net', total: 123456, unit: 'satang' },
      { id: 'toString', label: 'Unrecognized metric', status: 'records', total: 3, unit: 'count' },
    ]
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'dashboard', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/dashboard?')) return { rows, total: rows.length, page: 1, size: 25 }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n(code)
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    const cards = wrapper.findAll('.admin-metric')
    expect(cards.map(card => card.get('span').text())).toEqual([
      ...ownerMetrics.map(metric => metric.caption), ...captions, 'Unrecognized metric',
    ])
    expect(cards.map(card => card.get('strong').text())).toEqual([
      ...ownerMetrics.map(metric => String(metric.total)), '42', '5', '123456', '3',
    ])
    expect(moneyMock).toHaveBeenCalledExactlyOnceWith(123456)
    wrapper.unmount()
  })

  it('keeps non-dashboard record labels supplied by the API', async () => {
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'providers', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/providers?')) {
        return { rows: [{ id: 'catalog', label: 'Provider catalogue connection', status: 'active' }], total: 1, page: 1, size: 25 }
      }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n('th')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    expect(wrapper.get('tbody').text()).toContain('Provider catalogue connection')
    wrapper.unmount()
  })

  it('shows system loading, degradation, safe error, retry and empty data independently of the audit log', async () => {
    routeQuery = { section: 'system' }
    let resolveFirst!: (data: unknown) => void
    const first = new Promise(resolve => { resolveFirst = resolve })
    const observed_at = '2026-12-13T00:00:00Z'
    const common = { observed_at, database: 'postgresql', mode: 'LOCAL_TEST', imported: true, revision: 'test-revision' }
    let requests = 0
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'system', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/system?')) return {
        rows: [{ id: '1', label: 'Audit row', status: 'recorded' }], total: 1, page: 1, size: 25,
      }
      if (path === 'admin-center/system/status') {
        if (++requests === 1) return first
        if (requests === 2) throw new Error('private error')
        return { ...common, checks: [] }
      }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n('en')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    const monitor = wrapper.get('[data-test="system-monitor"]')
    const refresh = monitor.get('button')
    expect(monitor.get('[role="status"]').text()).toBe(i18n.global.t('adminCenter.monitor.loading'))
    expect(refresh.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Audit row')

    resolveFirst({ ...common, checks: [
      { component: 'redis', status: 'UNAVAILABLE', source: 'redis_ping', checked_at: observed_at, latency_ms: 500, reason: 'probe_failed', counts: {} },
      { component: 'celery_worker', status: 'NOT_CHECKED', source: null, checked_at: null, latency_ms: null, reason: 'not_observable', counts: {} },
      { component: 'notification_outbox', status: 'OK', source: 'market_outbox', checked_at: observed_at, latency_ms: 0, reason: null, counts: { pending: 0, failed: 0 } },
    ] })
    await flushPromises()
    expect(monitor.get('[role="status"]').text()).toBe(i18n.global.t('adminCenter.monitor.degraded'))
    expect(monitor.text()).toContain('test-revision')
    expect(monitor.text()).toContain(i18n.global.t('adminCenter.monitor.status.NOT_CHECKED'))
    expect(monitor.text()).toContain('Redis PING')
    expect(monitor.text()).toContain('0 ms')

    await refresh.trigger('click')
    await flushPromises()
    expect(monitor.get('[role="alert"]').text()).toBe(i18n.global.t('adminCenter.monitor.error'))
    expect(monitor.text()).not.toContain('private error')
    expect(monitor.text()).not.toContain('test-revision')
    expect(wrapper.text()).toContain('Audit row')
    await refresh.trigger('click')
    await flushPromises()
    expect(monitor.get('[role="status"]').text()).toBe(i18n.global.t('adminCenter.monitor.empty'))
    expect(apiMock.mock.calls.filter(([path]) => path.startsWith('admin-center/lists/system?'))).toHaveLength(1)
    wrapper.unmount()
  })

  it.each(['th', 'ar'])('localizes successful observed checks and keeps an audit request failure separate in %s', async (code) => {
    routeQuery = { section: 'system' }
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'system', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/system?')) throw new Error('audit unavailable')
      if (path === 'admin-center/system/status') return {
        checks: [{ component: 'fastapi', status: 'OK', source: 'api_request', checked_at: '2026-12-13T00:00:00Z', latency_ms: null, counts: {} }],
      }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n(code)
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()
    const monitor = wrapper.get('[data-test="system-monitor"]')
    expect(monitor.get('[role="status"]').text()).toBe(i18n.global.t('adminCenter.monitor.success'))
    expect(monitor.text()).toContain(i18n.global.t('adminCenter.monitor.status.OK'))
    expect(wrapper.get('[role="alert"]').text()).toBe('audit unavailable')
    wrapper.unmount()
  })

  it('removes system refresh after the server rejects monitor access', async () => {
    routeQuery = { section: 'system' }
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'system', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/system?')) return { rows: [], total: 0, page: 1, size: 25 }
      if (path === 'admin-center/system/status') throw Object.assign(new Error('permission denied'), { status: 403 })
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n('en')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()
    const monitor = wrapper.get('[data-test="system-monitor"]')
    expect(monitor.get('[role="alert"]').text()).toBe(i18n.global.t('adminCenter.monitor.denied'))
    expect(monitor.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each(['en', 'th'])('formats admin timestamps using the selected %s locale', async (code) => {
    const timestamp = '2026-12-12T01:00:00.000Z'
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'providers', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('admin-center/lists/providers?')) {
        return { rows: [{ id: 'catalog', label: 'Provider catalogue connection', status: 'active', updated_at: timestamp }], total: 1, page: 1, size: 25 }
      }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n(code)
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    const expected = new Intl.DateTimeFormat(code, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp))
    expect(wrapper.get('tbody').text()).toContain(expected)
    wrapper.unmount()
  })

  it('announces an empty analytics report result to assistive technology', async () => {
    routeQuery = { section: 'reports' }
    apiMock.mockImplementation(async (path: string) => {
      if (path === 'admin-center/menus') return { menus: [{ id: 'reports', bulk: false, editor: null }], review: false, approve: false }
      if (path.startsWith('analytics/operations?')) return {
        start_date: '2026-12-01', end_date: '2026-12-12', timezone: 'Asia/Bangkok', market_filter: 'all',
        source_class: 'QA_FIXTURE', metrics_scope: 'order_counts_only', total_orders: 0, markets: [], comparison: null,
        status_semantics: 'current_order_state_for_orders_created_in_selected_range', unavailable_metrics: [], excluded_sources: [],
        financial_source: '/api/v1/finance/report', affiliate_conversions: 'unavailable_without_provider_receipts',
      }
      throw new Error('Unexpected API request: ' + path)
    })
    const i18n = await makeI18n('en')
    const wrapper = mount(AdminCenter, { global: { plugins: [i18n, createPinia()] } })
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toBe(i18n.global.t('adminCenter.analytics.empty'))
    wrapper.unmount()
  })

  it('provides a nonempty AdminCenter resource with identical keys for all 14 locales', async () => {
    const packs = await Promise.all(locales.map(async locale => {
      const messages = await (await import('../app/i18n')).messagesFor(locale.code)
      return { code: locale.code, resource: messages.adminCenter as Record<string, unknown> }
    }))
    const keys = Object.keys(packs[0].resource).sort()
    expect(keys.length).toBeGreaterThan(0)
    const leafKeys = (resource: Record<string, unknown>, prefix = ''): string[] => Object.entries(resource).flatMap(([key, value]) => {
      const path = prefix + key
      if (value && typeof value === 'object') return leafKeys(value as Record<string, unknown>, path + '.')
      expect(typeof value).toBe('string')
      expect((value as string).trim(), path).toBeTruthy()
      return [path]
    }).sort()
    const monitorKeys = leafKeys(packs[0].resource.monitor as Record<string, unknown>)
    expect(monitorKeys).toContain('components.provider_schedules')
    for (const pack of packs) {
      expect(pack.resource, pack.code).toBeTruthy()
      expect(Object.keys(pack.resource).sort(), pack.code).toEqual(keys)
      expect(pack.resource.menu).toBeTruthy()
      expect(Object.keys(pack.resource.menu as object)).toHaveLength(24)
      const metrics = pack.resource.metrics as Record<string, string>
      expect(metrics, pack.code).toBeTruthy()
      expect(Object.keys(metrics).sort(), pack.code).toEqual(['audit', 'catalog', 'customers', 'payments', 'sales', 'support'])
      for (const caption of Object.values(metrics)) expect(caption.trim(), pack.code).toBeTruthy()
      expect(leafKeys(pack.resource.monitor as Record<string, unknown>), pack.code).toEqual(monitorKeys)
    }
  })
})

