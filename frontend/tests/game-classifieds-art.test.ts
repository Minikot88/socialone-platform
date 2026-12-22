import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import GameAccountClassifieds from '../app/features/game-accounts/components/GameAccountClassifieds.vue'
import { makeI18n } from '../app/i18n'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

async function openMarket(path: string, previewPage?: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale/game-accounts', component: GameAccountClassifieds },
      { path: '/:locale/preview/accounts/:page', component: GameAccountClassifieds },
    ],
  })
  await router.push(path)
  const view = mount(GameAccountClassifieds, { props: { previewPage }, global: { plugins: [router, await makeI18n('th')] } })
  await flushPromises()
  return { view, router }
}

describe('shared classifieds game covers', () => {
  it.each([undefined, 'listings'])('renders exact game titles on rail and listing covers in view %s', async previewPage => {
    api.mockClear()
    const { view } = await openMarket(previewPage ? '/th/preview/accounts/listings' : '/th/game-accounts', previewPage)
    try {
      for (const container of ['.class-game-card', '.class-card']) {
        for (const game of [{ id: 'valorant', name: 'Valorant' }, { id: 'genshin-impact', name: 'Genshin Impact' }]) {
          const card = view.get(`${container}[data-game="${game.id}"]`)
          expect(card.get('.game-typography-name').text()).toBe(game.name)
          expect(card.find('img, [data-image-status]').exists()).toBe(false)
        }
      }
      expect(api).not.toHaveBeenCalled()
      expect(view.get('.class-hero-art').attributes('src')).toContain('m03-hero')
      const card = view.get('.class-card[data-game="valorant"]')
      expect(card.get('.class-card-head .class-card-label').text()).toBe('ประกาศตัวอย่าง')
      expect(card.get('.class-card-head .class-favorite').attributes('aria-pressed')).toBe('false')
      expect(card.find('.class-card-image .class-favorite, .class-card-body .class-favorite').exists()).toBe(false)
    } finally {
      view.unmount()
    }
  })

  it('keeps the selected game title in the detail, zoom dialog and related listings', async () => {
    const { view } = await openMarket('/th/preview/accounts/details?listing=sample-genshin-impact-01', 'details')
    try {
      const gallery = view.get('.class-gallery-stage')
      expect(gallery.get('.game-typography-name').text()).toBe('Genshin Impact')
      const dialog = view.get('dialog')
      const showModal = vi.fn()
      Object.defineProperty(dialog.element, 'showModal', { value: showModal })
      await gallery.trigger('click')
      await flushPromises()
      expect(showModal).toHaveBeenCalledOnce()
      expect(dialog.get('.game-typography-name').text()).toBe('Genshin Impact')
      expect(view.get('.class-related .game-typography-name').text()).toBe('Genshin Impact')
    } finally {
      view.unmount()
    }
  })

  it('keeps the same title cover when moving a listing to favorites', async () => {
    const key = 'socialone-classifieds-favorites'
    const { view, router } = await openMarket('/th/game-accounts')
    try {
      await view.get('.class-card[data-game="valorant"] .class-favorite').trigger('click')
      await router.push('/th/game-accounts?tab=saved')
      await flushPromises()
      expect(view.findAll('.class-card')).toHaveLength(1)
      expect(view.get('.class-card .game-typography-name').text()).toBe('Valorant')
    } finally {
      sessionStorage.removeItem(key)
      view.unmount()
    }
  })
})
