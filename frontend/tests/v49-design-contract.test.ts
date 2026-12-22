import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import V49CanonicalScreen from '../app/features/reference-review/v49/V49CanonicalScreen.vue'
import V49Review from '../app/features/reference-review/v49/V49Review.vue'

const themeKey = 'socialone-preview-dark'
const global = () => ({
  plugins: [createPinia()],
  stubs: {
    PreviewShell: { template: '<div class="preview-shell"><slot /></div>' },
    RouterLink: { props: ['to'], template: '<a :href="String(to)"><slot /></a>' },
  },
})

describe('V49 design contract', () => {
  beforeEach(() => localStorage.clear())

  it('offers an explicit theme control and persists the selected theme', async () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 1, diagnostics: true }, global: global() })

    expect(page.get('[data-v49-theme]').attributes('data-v49-theme')).toBe('light')
    await page.get('[data-action="toggle-theme"]').trigger('click')

    expect(page.get('[data-v49-theme]').attributes('data-v49-theme')).toBe('dark')
    expect(localStorage.getItem(themeKey)).toBe('dark')
  })

  it('restores the saved theme on a fresh screen mount', () => {
    localStorage.setItem(themeKey, 'dark')
    const page = mount(V49CanonicalScreen, { props: { screenId: 110, diagnostics: true }, global: global() })

    expect(page.get('[data-v49-theme]').attributes('data-v49-theme')).toBe('dark')
    expect(page.get('[data-action="toggle-theme"]').attributes('aria-pressed')).toBe('true')
  })

  it('keeps the canonical navigation and primary actions keyboard reachable', () => {
    const page = mount(V49CanonicalScreen, { props: { screenId: 79, diagnostics: true }, global: global() })

    expect(page.get('nav').attributes('aria-label')).toBeTruthy()
    expect(page.get('[data-action="toggle-theme"]').element.tagName).toBe('BUTTON')
    expect(page.get('[data-action="add-record"]').element.tagName).toBe('BUTTON')
  })

  it('exposes all 110 deep links and filters the 33 admin screens', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/preview/v49', component: V49Review }],
    })
    await router.push('/preview/v49')
    await router.isReady()
    const page = mount(V49Review, { global: { plugins: [router] } })

    expect(page.findAll('.v49-review__grid li')).toHaveLength(110)
    await page.get('select').setValue('admin')
    expect(page.findAll('.v49-review__grid li')).toHaveLength(33)
    expect(page.get('[role="status"]').text()).toContain('33 จาก 110')
  })

  it('defines responsive, focus-visible, touch-target, dark, and reduced-motion contracts', () => {
    const css = readFileSync(resolve(process.cwd(), 'app/features/reference-review/v49/v49.css'), 'utf8')

    expect(css).toContain("[data-v49-theme='dark']")
    expect(css).toContain('.preview-shell--dark .v49-canonical')
    expect(css).toContain(':focus-visible')
    expect(css).toContain('min-block-size: 2.75rem')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })
})
