import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import GameTypographyCover from '../app/features/game-topup/components/GameTypographyCover.vue'

describe('the shared game typography cover', () => {
  it.each([
    ['RoV', 'short'],
    ['Whiteout Survival', 'regular'],
    ['GODDESS OF VICTORY: NIKKE', 'long'],
    ['ชื่อเกมที่ยาวมากสำหรับทดสอบการแสดงผล 🕹️', 'extended'],
  ])('renders %s with the shared decorative design', (name, size) => {
    const cover = mount(GameTypographyCover, { props: { name } })
    expect(cover.get('.game-typography-name').text()).toBe(name)
    expect(cover.attributes('data-title-size')).toBe(size)
    expect(cover.attributes('aria-hidden')).toBe('true')
    expect(cover.findAll('svg')).toHaveLength(3)
    expect(cover.find('img, image, [data-image-status]').exists()).toBe(false)
  })

  it('keeps the shared decoration when a small placement changes its catalog name', async () => {
    const cover = mount(GameTypographyCover, { props: { name: 'EOS RED', compact: true } })
    const decoration = cover.get('.game-typography-controller').element
    await cover.setProps({ name: 'Mobile Legends: Bang Bang' })
    expect(cover.classes()).toContain('game-typography-cover--compact')
    expect(cover.get('.game-typography-controller').element).toBe(decoration)
    expect(cover.get('.game-typography-name').text()).toBe('Mobile Legends: Bang Bang')
  })
})
