import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProviderOperations from '../app/features/admin/components/ProviderOperations.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf' } }) }))

const mockApi = vi.mocked(api)
const snapshot = {
  providers: [{ id: '24social', name: '24Social', mode: 'read_only', configured: true, enabled: true,
    live_dispatch: false, local_allowed: true, schedule_enabled: true, interval_minutes: 15,
    next_run_at: '2026-12-12T12:00:00Z', last_attempt_at: '2026-12-12T11:45:00Z', last_outcome: 'ok' }],
  sync: { '24social': [{ provider: '24social', action: 'services', outcome: 'ok', created: '2026-12-12T11:45:00Z' }] },
  price_changes: [{ provider: '24social', item: 3, previous: 500, current: 600, created: '2026-12-12T11:40:00Z' }],
  errors: [], mode: 'QA_FIXTURES', live_calls: false,
}

describe('ProviderOperations', () => {
  beforeEach(() => {
    mockApi.mockReset()
    mockApi.mockImplementation(async path => {
      if (path === 'admin-center/provider-operations') return snapshot
      return { provider: '24social' }
    })
  })

  it('shows configured local state and saves schedule through the existing admin control', async () => {
    const page = mount(ProviderOperations)
    await flushPromises()
    expect(page.text()).toContain('ข้อมูลนี้อ่านจากระบบในเครื่อง ไม่มีการเรียก Provider สด')
    expect(page.text()).toContain('2026-12-12T11:45:00Z')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(mockApi).toHaveBeenCalledWith('admin-center/providers/schedule', expect.objectContaining({
      body: { provider: '24social', enabled: true, interval_minutes: 15 }, csrf: 'fixture-csrf',
    }))
    expect(page.text()).toContain('บันทึกตารางซิงก์แล้ว')
    page.unmount()
  })
})
