import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import MediaCover from '../src/components/MediaCover.vue'
import MediaGallery from '../src/components/MediaGallery.vue'
const global = { mocks: { $t: (key: string) => key } }
it('replaces a failed image with an explicit unavailable state and retries a changed URL', async () => {
  const wrapper=mount(MediaCover,{props:{src:'https://cdn.24term.in.th/isolated-fixture.webp',title:'Local fixture',credit:'Fixture owner'},global})
  expect(wrapper.text()).toContain('Fixture owner')
  await wrapper.get('img').trigger('error')
  expect(wrapper.find('img').exists()).toBe(false)
  const status = wrapper.get('[data-image-status="unavailable"]')
  expect(status.attributes('role')).toBe('img')
  expect(status.attributes('aria-live')).toBeUndefined()
  expect(status.attributes('aria-label')).toContain('Local fixture: realContent.imageUnavailable')
  expect(status.text()).toContain('realContent.imageUnavailable')
  expect(wrapper.text()).not.toContain('Fixture owner')
  await wrapper.setProps({src:'https://cdn.24term.in.th/changed-fixture.webp'})
  expect(wrapper.find('img').exists()).toBe(true)
})
it('creates no gallery or fictional artwork when approved assets are absent', () => {
  const gallery=mount(MediaGallery,{props:{assets:[],title:'Local fixture'},global})
  expect(gallery.find('img').exists()).toBe(false)
  const placeholder=mount(MediaCover,{props:{title:'Local fixture'},global})
  const status = placeholder.get('[data-image-status="pending"]')
  expect(status.attributes('role')).toBe('img')
  expect(status.attributes('aria-live')).toBeUndefined()
  expect(status.attributes('aria-label')).toContain('Local fixture: realContent.imagePending')
  expect(status.text()).toContain('realContent.imagePending')
  expect(status.find('span, i').exists()).toBe(false)
})
