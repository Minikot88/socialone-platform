import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import OfficialGameLogo from '../app/features/game-topup/components/OfficialGameLogo.vue'
import type { GameArtAsset } from '../app/features/game-topup/services/game-art'

const logo: GameArtAsset = {
  alt: 'Title logo', background: 'dark', gameId: 17, role: 'logo', scope: 'localReview', url: '/game-logo.webp',
}

it('only paints official logo roles and keeps a neutral slot for other art', async () => {
  const wrapper = mount(OfficialGameLogo, { props: { name: 'Reviewed game', logo, decorative: true, eager: true } })
  const image = wrapper.get('img')
  expect(image.attributes()).toMatchObject({
    alt: '', src: logo.url, 'data-game-art-role': 'logo', 'data-game-art-scope': 'localReview', 'data-game-id': '17', loading: 'eager',
  })
  await wrapper.setProps({ logo: { ...logo, role: 'cover' } })
  expect(wrapper.find('img').exists()).toBe(false)
  expect(wrapper.get('.official-game-logo [data-image-status="pending"]').attributes('aria-hidden')).toBe('true')
})

it('replaces a failed mark with a fixed slot and tries a new matching logo', async () => {
  const wrapper = mount(OfficialGameLogo, { props: { name: 'Reviewed game', logo }, global: { mocks: { $t: (key: string) => key } } })
  await wrapper.get('img').trigger('error')
  expect(wrapper.emitted('unavailable')).toEqual([[logo.url]])
  expect(wrapper.find('img').exists()).toBe(false)
  expect(wrapper.get('.official-game-logo [data-image-status="unavailable"]').attributes('role')).toBe('img')
  await wrapper.setProps({ logo: { ...logo, url: '/new-game-logo.webp' } })
  expect(wrapper.get('img').attributes('src')).toBe('/new-game-logo.webp')
})
