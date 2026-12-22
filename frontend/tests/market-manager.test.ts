import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MarketManager from '../app/features/admin/components/MarketManager.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf' } }) }))

const mockApi = vi.mocked(api)
const eligible = { id: 'game-1', name: 'Fixture game', category: 'Action', gate: 'eligible', visible: true,
  override_category: null, sort_order: 0, featured: false, visible_from: null, version: 0 }
const held = { ...eligible, id: 'game-2', name: 'Held game', gate: 'held', visible: false }

describe('market management controls', () => {
  beforeEach(() => { mockApi.mockReset(); vi.stubGlobal('confirm', vi.fn(() => true)) })

  it('loads a page of records and keeps publication-held rows disabled', async () => {
    mockApi.mockResolvedValueOnce({ items: [eligible, held], total: 2 })
    const page = mount(MarketManager)
    await flushPromises()
    expect(mockApi).toHaveBeenCalledWith(expect.stringContaining('merchandising/items?entity_type=game'))
    expect(page.text()).toContain('Fixture game')
    expect(page.text()).toContain('Held game')
    const heldCard = page.find('[data-item="game-2"]')
    expect((heldCard.find('button').element as HTMLButtonElement).disabled).toBe(true)
    page.unmount()
  })

  it('sends CSRF, confirmation, reason, and expected version once, then updates version', async () => {
    mockApi.mockResolvedValueOnce({ items: [eligible], total: 1 }).mockResolvedValueOnce({ version: 1 })
    const page = mount(MarketManager)
    await flushPromises()
    await page.get('input[placeholder]').setValue('Verified merchandising correction')
    await page.get('[data-item="game-1"] button').trigger('click')
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('merchandising/items', expect.objectContaining({
      csrf: 'fixture-csrf', body: expect.objectContaining({ entity_type: 'game', entity_id: 'game-1',
        expected_version: 0, confirm: true, reason: 'Verified merchandising correction' }),
    }))
    expect(page.text()).toContain('บันทึก Fixture game แล้ว')
    page.unmount()
  })

  it('shows API errors without claiming the change succeeded', async () => {
    mockApi.mockResolvedValueOnce({ items: [eligible], total: 1 }).mockRejectedValueOnce(new Error('version conflict'))
    const page = mount(MarketManager)
    await flushPromises()
    await page.get('input[placeholder]').setValue('Verified merchandising correction')
    await page.get('[data-item="game-1"] button').trigger('click')
    await flushPromises()
    expect(page.get('[role="alert"]').text()).toBe('version conflict')
    expect(page.find('[role="status"]').exists()).toBe(false)
    page.unmount()
  })

  it('preserves the exact elapsed schedule timestamp when saving another field', async () => {
    const elapsed = '2026-12-12T11:15:30.123456+00:00'
    mockApi.mockResolvedValueOnce({ items: [{ ...eligible, visible_from: elapsed }], total: 1 })
      .mockResolvedValueOnce({ version: 2 })
    const page = mount(MarketManager)
    await flushPromises()
    await page.get('input[placeholder]').setValue('Correct category after schedule elapsed')
    await page.get('[data-item="game-1"] button').trigger('click')
    await flushPromises()
    expect(mockApi).toHaveBeenLastCalledWith('merchandising/items', expect.objectContaining({
      body: expect.objectContaining({ visible_from: elapsed }),
    }))
    expect(page.text()).toContain('บันทึก Fixture game แล้ว')
    page.unmount()
  })
})
