import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MembershipWorkspace from '../app/features/admin/components/MembershipWorkspace.vue'
import { makeI18n } from '../app/i18n'
import { safeWorkspaceDestination, workspaceCategories, workspacePlatforms } from '../app/features/memberships/services/membership-workspace'

describe('M05 membership workspace', () => {
  it('exposes deliberate official endpoints and example listings in all required categories', () => {
    expect(new Set(workspacePlatforms.map(platform => platform.category))).toEqual(new Set(workspaceCategories.map(category => category.id)))
    for (const platform of workspacePlatforms) {
      expect(platform.logo).toBeTruthy()
      expect(safeWorkspaceDestination(platform.destination)).toBe(platform.destination)
      expect(platform.plans.length).toBeGreaterThan(0)
    }
    expect(safeWorkspaceDestination('javascript:alert(1)')).toBeUndefined()
    expect(safeWorkspaceDestination('https://www.hbomax.com.evil.example/th/th')).toBeUndefined()
    expect(safeWorkspaceDestination('https://www.hbomax.com/th/th?affiliate=unknown')).toBeUndefined()
  })

  it('selects and compares illustrated sample plans without a purchase action', async () => {
    const wrapper = mount(MembershipWorkspace, { global: { plugins: [await makeI18n('th')] } })
    try {
      expect(wrapper.findAll('.mw-columns > .mw-panel')).toHaveLength(3)
      expect(wrapper.get('.mw-summary-panel').text()).toContain('ราคาตัวอย่าง')
      expect(wrapper.get('.mw-summary-panel').text()).toContain('99.00')
      await wrapper.get('[data-membership-plan="hbo-hd"]').trigger('click')
      expect(wrapper.get('.mw-summary-panel').text()).toContain('59.00')
      await wrapper.get('[data-membership-compare="hbo-hd"]').trigger('click')
      await wrapper.get('[data-membership-category="ai"]').trigger('click')
      expect(wrapper.find('[data-membership-platform="hbo-max"]').exists()).toBe(false)
      await wrapper.get('[data-membership-platform="chatgpt"]').trigger('click')
      await wrapper.get('[data-membership-compare="chatgpt-plus"]').trigger('click')
      const table = wrapper.get('[data-membership-table]')
      expect(table.text()).toContain('HBO Max HD')
      expect(table.text()).toContain('ChatGPT Plus')
      const provider = wrapper.get('[data-membership-provider]')
      expect(provider.attributes('href')).toBe('https://chatgpt.com/pricing/')
      expect(provider.attributes('rel')).toContain('noopener')
      expect(wrapper.find('a[href*="checkout"], form[action]').exists()).toBe(false)
      await wrapper.get('[data-membership-clear]').trigger('click')
      expect(wrapper.find('[data-membership-table]').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })
})
