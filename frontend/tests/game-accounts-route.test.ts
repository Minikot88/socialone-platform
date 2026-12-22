import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import GameAccounts from '../app/features/game-accounts/pages/GameAccounts.vue'

vi.mock('../app/features/game-accounts/components/GameAccountClassifieds.vue', () => ({
  default: { template: '<div data-view="sample-classifieds" />' },
}))
vi.mock('../app/features/game-accounts/pages/PublishedGameAccounts.vue', () => ({
  __esModule: true,
  default: { template: '<div data-view="published-classifieds" />' },
}))

describe('game accounts route selection', () => {
  it.each([
    ['', 'sample-classifieds'],
    ['?listing=sample-valorant-01', 'sample-classifieds'],
    ['?view=published', 'published-classifieds'],
    ['?listing=35', 'published-classifieds'],
  ])('resolves /game-accounts%s to %s', async (suffix, view) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/game-accounts', component: GameAccounts }],
    })
    await router.push('/th/game-accounts' + suffix)
    const wrapper = mount(GameAccounts, { global: { plugins: [router] } })
    try {
      await vi.dynamicImportSettled()
      await flushPromises()
      expect(wrapper.get('[data-view]').attributes('data-view')).toBe(view)
    } finally {
      wrapper.unmount()
    }
  })
})
