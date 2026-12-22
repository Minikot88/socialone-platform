import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import PreviewShell from '../app/features/reference-review/preview/PreviewShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'

const sections = [
  { id: 'home', label: 'หน้าหลัก', pages: [{ id: 'overview', label: 'ภาพรวม' }] },
  { id: 'games', label: 'เติมเกม', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'social', label: 'บริการโซเชียล', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'accounts', label: 'ตลาดไอดีเกม', pages: [{ id: 'listings', label: 'ประกาศ' }] },
  { id: 'gear', label: 'อุปกรณ์เกมมิ่ง', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'memberships', label: 'สมาชิกดิจิทัล', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'mobile', label: 'เติมเงินมือถือ', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'prepaid', label: 'บัตรเติมเงิน', pages: [{ id: 'catalog', label: 'แค็ตตาล็อก' }] },
  { id: 'stories', label: 'ข่าวและกิจกรรม', pages: [{ id: 'events', label: 'กิจกรรม' }] },
  { id: 'customer', label: 'บัญชี', pages: [{ id: 'profile', label: 'โปรไฟล์' }] },
  { id: 'admin', label: 'ศูนย์จัดการ', pages: [{ id: 'overview', label: 'Dashboard' }, { id: 'orders', label: 'คำสั่งซื้อ' }] },
] as const

async function render(section = 'home', page = 'overview') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/preview/:section?/:page?', component: { template: '<div />' } }],
  })
  await router.push(`/preview/${section}/${page}`)
  await router.isReady()
  const wrapper = mount(PreviewShell, {
    attachTo: document.body,
    props: { section, page, sections },
    slots: { default: '<h1>เนื้อหาทดสอบ</h1>' },
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
  })
  return { wrapper, router }
}

describe('V49 preview shell fidelity', () => {
  beforeEach(() => localStorage.clear())

  it('uses the delivered wordmark, ink app bar, search, and exact nine-item marketplace navigation', async () => {
    const { wrapper } = await render()
    expect(wrapper.get('.preview-brand-logo').attributes('src')).toContain('socialone-logo-dark')
    expect(wrapper.get('form[role="search"] input').attributes('placeholder')).toBe('ค้นหาเกม บริการ และสินค้า')
    expect(wrapper.findAll('.preview-market-navigation a').map(link => link.text())).toEqual([
      'หน้าแรก', 'เติมเกม', 'โซเชียลมีเดีย', 'ตลาดไอดีเกม', 'อุปกรณ์เกมมิ่ง', 'สมาชิกดิจิทัล', 'เติมเงินมือถือ', 'บัตรเติมเงิน', 'กิจกรรม',
    ])
    expect(wrapper.find('.preview-context').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps admin in a dedicated dense shell without the storefront market dock', async () => {
    const { wrapper } = await render('admin', 'overview')
    expect(wrapper.classes()).toContain('preview-shell--admin')
    expect(wrapper.find('.preview-market-navigation').exists()).toBe(false)
    expect(wrapper.get('.preview-admin-name').text()).toBe('ศูนย์จัดการ')
    expect(wrapper.get('.preview-sidebar').text()).toContain('Dashboard')
    wrapper.unmount()
  })

  it('persists theme selection and preserves the five-item mobile navigation contract', async () => {
    const { wrapper } = await render()
    await wrapper.get('.preview-theme-button').trigger('click')
    expect(localStorage.getItem('socialone-preview-dark')).toBe('dark')
    expect(wrapper.classes()).toContain('preview-shell--dark')
    expect(wrapper.findAll('.preview-mobile-nav > *')).toHaveLength(5)
    wrapper.unmount()
  })

  it('defines the published shell colors, width, responsive breakpoint, focus, and touch targets', () => {
    const css = readFileSync(resolve(process.cwd(), 'app/features/reference-review/preview/preview.css'), 'utf8').toLowerCase()
    expect(css).toContain('#122741')
    expect(css).toContain('#ff7b2c')
    expect(css).toContain('1470px')
    expect(css).toContain('@media (max-width: 640px)')
    expect(css).toContain(':focus-visible')
    expect(css).toMatch(/min-block-size:\s*4[34]px/)
  })
})
