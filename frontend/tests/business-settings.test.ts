import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import BusinessSettings from '../app/features/admin/components/BusinessSettings.vue'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'test-csrf', permissions: ['finance'] } }) }))

const initial = {
  minimum_markup_bps: 0, checkout_fee_bps: 0, checkin_points: 1, referral_points: 1,
  refund_window_hours: 72, notify_restock: true, notify_new_products: true,
  notify_price_changes: true, notify_promotions: true, notify_game_updates: true,
  affiliate_enabled: true,
}

it('previews then confirms financial settings and reloads audited revision', async () => {
  let settingReads = 0
  vi.mocked(api).mockImplementation(async (path: string) => {
    if (path === 'admin-center/business-settings') {
      settingReads += 1
      return { settings: { ...initial, checkout_fee_bps: 125 }, revision: settingReads === 1 ? 2 : 3, audit: [] }
    }
    if (path === 'admin-center/business-settings/preview') return {
      preview_id: '8abca0b2-b707-44b5-b043-53d941f777a0', expected_revision: 2,
      changes: [{ field: 'checkout_fee_bps', before: 0, after: 125 }],
    }
    return { settings: initial, revision: 2, audit: [] }
  })
  const page = mount(BusinessSettings)
  await flushPromises()
  expect(page.text()).toContain('Revision 2')
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(api).toHaveBeenCalledWith('admin-center/business-settings/preview', expect.objectContaining({
    body: expect.objectContaining({ expected_revision: 2, settings: expect.objectContaining({ checkout_fee_bps: 125 }) }),
  }))
  const save = page.get('section[aria-label="Business settings preview"] button.primary')
  expect((save.element as HTMLButtonElement).disabled).toBe(true)
  await page.get('section[aria-label="Business settings preview"] input[type="checkbox"]').setValue(true)
  await save.trigger('click')
  await flushPromises()
  expect(api).toHaveBeenCalledWith('admin-center/business-settings', {
    body: { preview_id: '8abca0b2-b707-44b5-b043-53d941f777a0', confirm: true }, csrf: 'test-csrf',
  })
  expect(page.text()).toContain('Revision 3')
  page.unmount()
})
