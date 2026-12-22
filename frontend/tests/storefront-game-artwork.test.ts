import { mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import MediaCover from '../app/components/MediaCover.vue'
import { makeI18n } from '../app/i18n'
import Storefront from '../app/features/catalog/pages/Storefront.vue'
import { PublicKey, type PublicData } from '../app/public-data'

const localPrefix = `/v4/assets/game-media/${'a'.repeat(64)}`
const localCover = `${localPrefix}-960.webp`
const responsiveSizes = 'auto, 50vw'
const expectedSrcset = `${localPrefix}-160.webp 160w, ${localPrefix}-320.webp 320w, ${localPrefix}-640.webp 640w, ${localCover} 960w`

describe('approved game artwork', () => {
  it('makes the locally optimized WebP responsive and retries the normal source on image failure', async () => {
    const wrapper = mount(MediaCover, {
      props: { src: localCover, title: 'Test game', alt: 'Test artwork', credit: 'Artwork owner', variant: 'game', sizes: responsiveSizes, compactMissing: true },
      global: { plugins: [await makeI18n('en')] },
    })
    try {
      const image = wrapper.get('img')
      expect(wrapper.classes()).toContain('media-cover--game')
      expect(image.attributes()).toMatchObject({
        src: localCover, srcset: expectedSrcset, sizes: responsiveSizes,
        alt: 'Test artwork', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer',
      })
      expect(wrapper.get('.media-cover-credit').text()).toBe('Artwork owner')
      expect(wrapper.find('.media-cover-frame .media-cover-credit').exists()).toBe(false)

      await image.trigger('error')
      expect(wrapper.get('img').attributes('src')).toBe(localCover)
      expect(wrapper.get('img').attributes('srcset')).toBeUndefined()
      await wrapper.get('img').trigger('error')
      expect(wrapper.find('img').exists()).toBe(false)
      expect(wrapper.get('[data-image-status="unavailable"]').attributes('role')).toBe('img')
      expect(wrapper.classes()).toContain('media-cover--compact')
      expect(wrapper.text()).not.toContain('Artwork owner')

      const lowerResolution = `/v4/assets/game-media/${'b'.repeat(64)}`
      await wrapper.setProps({ src: `${lowerResolution}-512.webp` })
      expect(wrapper.get('img').attributes('srcset')).toBe(`${lowerResolution}-160.webp 160w, ${lowerResolution}-320.webp 320w, ${lowerResolution}-512.webp 512w`)
      expect(wrapper.classes()).not.toContain('media-cover--compact')
      await wrapper.setProps({ src: `${lowerResolution}-120.webp` })
      expect(wrapper.get('img').attributes('src')).toBe(`${lowerResolution}-120.webp`)
      expect(wrapper.get('img').attributes('srcset')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('avoids inferring variants for a provider image and distinguishes missing from failed artwork', async () => {
    const providerImage = `https://images.example.invalid${localCover}`
    const wrapper = mount(MediaCover, {
      props: { src: providerImage, title: 'Test game', variant: 'banner', sizes: responsiveSizes },
      global: { plugins: [await makeI18n('en')] },
    })
    try {
      expect(wrapper.classes()).toContain('media-cover--banner')
      expect(wrapper.get('img').attributes('src')).toBe(providerImage)
      expect(wrapper.get('img').attributes('srcset')).toBeUndefined()
      expect(wrapper.get('img').attributes('sizes')).toBeUndefined()
      await wrapper.get('img').trigger('error')
      expect(wrapper.find('[data-image-status="unavailable"]').exists()).toBe(true)
      await wrapper.setProps({ src: null })
      expect(wrapper.find('[data-image-status="pending"]').exists()).toBe(true)
    } finally {
      wrapper.unmount()
    }
  })

  it('uses the same hand-drawn cover in both homepage grids regardless of catalog media', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Storefront }] })
    await router.push('/en/')
    const logoURL = '/v4/assets/official-game-logo.webp'
    const featured = { id: 17, name: 'Game with artwork', category: 'Live', source: 'live', price: 3900, popular: 1,
      image: localCover, image_alt: 'Game artwork', image_credit: 'Rights holder',
      assets: [{ role: 'logo', url: logoURL, alt: 'Game logo' }] }
    const coverOnly = { id: 18, name: 'Game without a logo', category: 'Live', source: 'live', price: null, popular: true,
      image: localCover }
    const duplicateGame = { ...featured, id: 19, popular: true }
    const wrapper = mount(Storefront, { global: {
      plugins: [router, await makeI18n('en')],
      components: { LocaleLink },
      provide: { [PublicKey]: shallowRef({ page: 'home', locale: 'en', fixtures: false,
        catalog: { games: [coverOnly, featured, duplicateGame], services: [] },
        shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
      }) },
    } })
    try {
      const disclosure = wrapper.get<HTMLDetailsElement>('.all-games-disclosure')
      expect(disclosure.find('.game-typography-cover').exists()).toBe(false)
      expect(disclosure.findAll('.category-tabs button')).toHaveLength(2)
      disclosure.element.open = true
      await disclosure.trigger('toggle')
      for (const section of ['.featured-games-section', '.all-games-section']) {
        const grid = wrapper.get(section)
        expect(grid.get('.game-typography-cover').attributes('aria-hidden')).toBe('true')
        expect(grid.find('img').exists()).toBe(false)
        expect(grid.find('[data-image-status]').exists()).toBe(false)
      }
      expect(wrapper.findAll('.featured-game-card .game-typography-name').map(node => node.text())).toEqual([coverOnly.name, featured.name])
      expect(wrapper.findAll('.storefront-game-card .game-typography-name').map(node => node.text())).toEqual([coverOnly.name, featured.name, duplicateGame.name])
      expect(wrapper.get('a.storefront-game-card[href="/en/games/19?source_ref=1"]').text()).toContain('#19')
    } finally {
      wrapper.unmount()
    }
  })

  it('does not render an inactive category filter when the catalog has no categories', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Storefront }] })
    await router.push('/en/')
    const wrapper = mount(Storefront, { global: {
      plugins: [router, await makeI18n('en')],
      components: { LocaleLink },
      provide: { [PublicKey]: shallowRef({ page: 'home', locale: 'en', fixtures: false,
        catalog: { games: [{ id: 101, name: 'Uncategorized game', category: null, source: 'live', price: 2500 }], services: [] },
        shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
      }) },
    } })
    try {
      const disclosure = wrapper.get<HTMLDetailsElement>('.all-games-disclosure')
      disclosure.element.open = true
      await disclosure.trigger('toggle')
      expect(disclosure.find('.category-tabs').exists()).toBe(false)
      expect(disclosure.findAll('.storefront-game-card')).toHaveLength(1)
    } finally {
      wrapper.unmount()
    }
  })

  it('clears a selected category when a refresh removes that category', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Storefront }] })
    await router.push('/en/')
    const snapshot = shallowRef<PublicData>({
      page: 'home', locale: 'en', fixtures: false,
      catalog: { games: [{ id: 101, name: 'Categorized game', category: 'Live', source: 'live', price: 2500 }], services: [] },
      shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
    })
    const wrapper = mount(Storefront, { global: {
      plugins: [router, await makeI18n('en')],
      components: { LocaleLink },
      provide: { [PublicKey]: snapshot },
    } })
    try {
      const disclosure = wrapper.get<HTMLDetailsElement>('.all-games-disclosure')
      disclosure.element.open = true
      await disclosure.trigger('toggle')
      await disclosure.get('.category-tabs button:nth-child(2)').trigger('click')
      expect(disclosure.findAll('.storefront-game-card')).toHaveLength(1)

      snapshot.value = { ...snapshot.value, catalog: { ...snapshot.value.catalog, games: [
        { id: 102, name: 'Uncategorized after refresh', category: null, source: 'live', price: 2500 },
      ] } }
      await wrapper.vm.$nextTick()
      expect(disclosure.find('.category-tabs').exists()).toBe(false)
      expect(disclosure.findAll('.storefront-game-card')).toHaveLength(1)
      expect(disclosure.text()).toContain('Uncategorized after refresh')
    } finally {
      wrapper.unmount()
    }
  })
})
