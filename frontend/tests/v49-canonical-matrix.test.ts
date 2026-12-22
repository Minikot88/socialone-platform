import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import V49CanonicalScreen from '../app/features/reference-review/v49/V49CanonicalScreen.vue'
import { v49Screens } from '../app/features/reference-review/v49/screen-registry'

const global = () => ({
  plugins: [createPinia()],
  stubs: {
    PreviewShell: { template: '<div class="preview-shell"><slot /></div>' },
    RouterLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' },
  },
})
const adminScreens = v49Screens.filter(screen => screen.role === 'admin')
const statusIds = [10, 11, 12, 35, 103, 104, 105, 106]
const genericUserScreens = v49Screens.filter(screen => screen.role === 'user' &&
  !['games', 'social', 'accounts', 'gear', 'memberships', 'mobile', 'prepaid'].includes(screen.section) &&
  !statusIds.includes(screen.id) && ![2, 64].includes(screen.id))

describe('V49 canonical action matrix', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('confirm', vi.fn(() => true))
    localStorage.clear()
  })

  it.each(adminScreens)('runs CRUD and publish controls on admin #$id $title', async screen => {
    const page = mount(V49CanonicalScreen, { props: { screenId: screen.id, diagnostics: true }, global: global() })

    await page.get('[data-action="add-record"]').trigger('click')
    await page.get('input[name="record-name"]').setValue(`รายการ ${screen.id}`)
    await page.get('[data-admin-form]').trigger('submit')
    const added = page.get('[data-record="V49-NEW-1"]')
    await added.get('[data-action="publish-record"]').trigger('click')
    expect(added.text()).toContain('เผยแพร่')
    await added.get('[data-action="edit-record"]').trigger('click')
    await page.get('input[name="record-name"]').setValue(`รายการ ${screen.id} แก้ไข`)
    await page.get('[data-admin-form]').trigger('submit')
    expect(page.text()).toContain(`รายการ ${screen.id} แก้ไข`)
    await page.get('[data-record="V49-NEW-1"] [data-action="delete-record"]').trigger('click')
    expect(page.find('[data-record="V49-NEW-1"]').exists()).toBe(false)
  })

  it.each(genericUserScreens)('runs the primary user action on #$id $title', async screen => {
    const page = mount(V49CanonicalScreen, { props: { screenId: screen.id, diagnostics: true }, global: global() })
    const panel = page.get('.v49-user-panel')
    const form = panel.find('form')

    if (form.exists()) await form.trigger('submit')
    else await panel.get('button').trigger('click')

    expect(page.get('[role="status"]').text()).not.toBe('')
  })

  it.each(statusIds)('renders a reachable recovery/navigation action on status #%s', id => {
    const page = mount(V49CanonicalScreen, { props: { screenId: id, diagnostics: true }, global: global() })
    expect(page.get('[role="status"]').text()).not.toBe('')
    expect(page.findAll('[role="status"] a,[role="status"] button').length).toBeGreaterThan(0)
  })

  it('searches the shared canonical registry from screen 2', async () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 2, diagnostics: true }, global: global() })
    await page.get('input[type="search"]').setValue('บัตรเติมเงิน')

    expect(page.findAll('.v49-user-panel li a').map(link => link.attributes('href'))).toContain('/preview/v49/108')
    expect(page.findAll('.v49-user-panel li a').map(link => link.attributes('href'))).not.toContain('/preview/v49/110')
  })
})
