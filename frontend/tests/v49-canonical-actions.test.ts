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

describe('V49 canonical actions', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('renders all 110 canonical IDs with a named reachable action', () => {
    for (const screen of v49Screens) {
      const page = mount(V49CanonicalScreen, { props: { screenId: screen.id, diagnostics: true }, global: global() })
      expect(page.get('[data-canonical-screen]').attributes('data-canonical-screen')).toBe(String(screen.id))
      expect(page.get('h1').text()).toContain(screen.title)
      expect(page.get('[data-action="open-workflow"]').attributes('href')).toBe(`/preview/${screen.section}/${screen.page}`)
      expect(page.findAll('a[href],button,input,select,textarea').length, `screen ${screen.id}`).toBeGreaterThan(0)
      page.unmount()
    }
  })

  it('supports add, publish, edit, and confirmed delete in an admin catalog', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    const page = mount(V49CanonicalScreen, { props: { screenId: 79, diagnostics: true }, global: global() })

    await page.get('[data-action="add-record"]').trigger('click')
    await page.get('input[name="record-name"]').setValue('เกมตัวอย่าง V49')
    await page.get('form[data-admin-form]').trigger('submit')
    expect(page.text()).toContain('เกมตัวอย่าง V49')

    const added = page.get('[data-record="V49-NEW-1"]')
    await added.get('[data-action="publish-record"]').trigger('click')
    expect(added.text()).toContain('เผยแพร่')
    await added.get('[data-action="edit-record"]').trigger('click')
    await page.get('input[name="record-name"]').setValue('เกมตัวอย่าง V49 แก้ไข')
    await page.get('form[data-admin-form]').trigger('submit')
    expect(page.text()).toContain('เกมตัวอย่าง V49 แก้ไข')
    await page.get('[data-record="V49-NEW-1"] [data-action="delete-record"]').trigger('click')
    expect(page.find('[data-record="V49-NEW-1"]').exists()).toBe(false)
  })

  it('creates a support ticket and keeps the selected attachment basename visible', async () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 64, diagnostics: true }, global: global() })
    await page.get('input[name="subject"]').setValue('ตรวจสอบคำสั่งซื้อตัวอย่าง')
    await page.get('textarea[name="detail"]').setValue('รายละเอียดสำหรับทดสอบ V49')
    const file = new File(['proof'], 'หลักฐาน V49.png', { type: 'image/png' })
    Object.defineProperty(page.get('input[type="file"]').element, 'files', { value: [file] })
    await page.get('input[type="file"]').trigger('change')
    await page.get('form').trigger('submit')

    expect(page.get('[role="status"]').text()).toContain('แนบแล้ว')
    expect(page.text()).toContain('หลักฐาน V49.png')
  })

  it('keeps status screens distinct and gives offline users a retry action', async () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 105, diagnostics: true }, global: global() })
    expect(page.get('[role="status"]').text()).toContain('ไม่มีอินเทอร์เน็ต')
    await page.get('[data-action="retry-status"]').trigger('click')
    expect(page.get('[role="status"]').text()).toContain('ลองเชื่อมต่อแล้ว')
  })

  it('fails closed for a canonical id outside the handoff', () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 111 }, global: global() })
    expect(page.get('[role="alert"]').text()).toContain('ไม่พบหน้าจอ')
    expect(page.get('a').attributes('href')).toContain('/preview/v49')
  })

  it('renders the production canonical screen inside the shared shell without the diagnostic chrome', () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 1 }, global: global() })

    expect(page.get('.preview-shell').attributes('data-canonical-screen')).toBe('1')
    expect(page.find('.v49-canonical__rail').exists()).toBe(false)
    expect(page.find('.v49-canonical__heading').exists()).toBe(false)
    expect(page.get('.v49-home').exists()).toBe(true)
  })
})
