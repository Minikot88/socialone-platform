import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import V49Review from '../app/features/reference-review/v49/V49Review.vue'
import { v49Screen, v49Screens } from '../app/features/reference-review/v49/screen-registry'

describe('SocialOne V49 canonical screen registry', () => {
  it('keeps every canonical id from 1 through 110 exactly once', () => {
    expect(v49Screens).toHaveLength(110)
    expect(v49Screens.map(screen => screen.id)).toEqual(Array.from({ length: 110 }, (_, index) => index + 1))
  })

  it('keeps the handoff user and admin boundary', () => {
    expect(v49Screens.filter(screen => screen.role === 'user')).toHaveLength(77)
    expect(v49Screens.filter(screen => screen.role === 'admin')).toHaveLength(33)
    expect(v49Screen(71)?.role).toBe('user')
    expect(v49Screen(72)?.role).toBe('admin')
    expect(v49Screen(103)?.role).toBe('user')
    expect(v49Screen(109)?.role).toBe('admin')
  })

  it('provides one stable deep link and a concrete renderer target per screen', () => {
    const paths = v49Screens.map(screen => screen.path)
    expect(new Set(paths).size).toBe(110)
    expect(paths[0]).toBe('/preview/v49/1')
    expect(paths[109]).toBe('/preview/v49/110')
    expect(v49Screens.every(screen => screen.section.length > 0 && screen.page.length > 0)).toBe(true)
  })

  it('returns undefined for an invalid screen id instead of falling through', () => {
    expect(v49Screen(0)).toBeUndefined()
    expect(v49Screen(111)).toBeUndefined()
    expect(v49Screen(Number.NaN)).toBeUndefined()
  })

  it('renders an accessible review link for every canonical screen', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/preview/v49', component: V49Review },
      { path: '/preview/v49/:screenId', component: { template: '<div />' } },
    ] })
    await router.push('/preview/v49')
    await router.isReady()
    const page = mount(V49Review, { global: { plugins: [router] } })

    expect(page.get('h1').text()).toContain('110')
    expect(page.findAll('a[href^="/preview/v49/"]')).toHaveLength(110)
    expect(page.get('a[href="/preview/v49/107"]').text()).toContain('เติมเงินมือถือ')
    expect(page.get('a[href="/preview/v49/110"]').text()).toContain('จัดการบัตรเติมเงิน')
  })
})
