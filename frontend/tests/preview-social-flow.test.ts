import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { locales, makeI18n } from '../app/i18n'
import PreviewSocial from '../app/features/reference-review/preview/PreviewSocial.vue'

async function openSocial(locale: string, route: string) {
  const router = createRouter({
    history: createMemoryHistory('/v4'),
    routes: [
      { path: '/:locale/preview/social/:page', component: PreviewSocial, props: true },
      { path: '/:locale/preview/:section/:page', component: { template: '<div />' } },
    ],
  })
  await router.push(`/${locale}/preview/social/${route}`)
  const wrapper = mount(RouterView, { global: { plugins: [router, await makeI18n(locale)] } })
  const visit = async (page: string) => {
    await router.push(`/${locale}/preview/social/${page}`)
    await flushPromises()
  }
  return { router, wrapper, visit }
}

it('filters the requested platform, switches to a table, and keeps favorites across Social routes', async () => {
  const { wrapper, visit } = await openSocial('en', 'catalog?platform=youtube')
  try {
    expect(wrapper.get('.social-center-platforms [aria-pressed="true"]').text()).toBe('YouTube')
    expect(wrapper.findAll('.social-center-card')).toHaveLength(2)
    await wrapper.get('.social-center-card .social-center-favorite').trigger('click')
    await wrapper.findAll('.social-center-segment button').find(button => button.text() === 'Table')!.trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    await visit('catalog?view=favorites')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.get('tbody').text()).toContain('YouTube')
  } finally {
    wrapper.unmount()
  }
})

it('rejects an invalid batch atomically, then adds valid orders to local history without a network call', async () => {
  const transport = vi.spyOn(globalThis, 'fetch')
  const { router, wrapper, visit } = await openSocial('en', 'order?mode=batch')
  try {
    await wrapper.get('textarea').setValue('SOC-01, 2\nSOC-99, 1')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('textarea').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('[role="alert"]').text()).toContain('preview service code')
    expect(router.currentRoute.value.query.mode).toBe('batch')
    await visit('history')
    expect(wrapper.get('tbody').text()).not.toContain('SO-PREVIEW-1008')

    await visit('order?mode=batch')
    await wrapper.get('textarea').setValue('SOC-01, 1\nSOC-02, 2')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.href).toBe('/v4/en/preview/social/history')
    expect(wrapper.get('[role="status"]').text()).toBe('Preview orders created')
    expect(wrapper.get('tbody').text()).toContain('SO-PREVIEW-1008')
    expect(wrapper.get('tbody').text()).toContain('SO-PREVIEW-1009')
    const dateFields = wrapper.findAll('input[type="date"]')
    await dateFields[0]!.setValue('2026-12-12')
    await dateFields[1]!.setValue('2026-12-10')
    expect(wrapper.get('[role="alert"]').text()).toBe('Choose a valid date range.')
    await visit('history?view=refunds')
    await dateFields[0]!.setValue('')
    await dateFields[1]!.setValue('')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(transport).not.toHaveBeenCalled()
  } finally {
    wrapper.unmount()
  }
})

it.each(locales.map(({ code }) => code))('renders authored Preview copy and controls in %s', async code => {
  const { wrapper } = await openSocial(code, 'catalog?platform=tiktok')
  try {
    expect(wrapper.get('.social-center-platforms [aria-pressed="true"]').text()).toBe('TikTok')
    expect(wrapper.get('.social-center-info').text()).toBeTruthy()
    expect(wrapper.get('.social-center-disclosure').text()).toContain('24Social')
    expect(wrapper.get('.social-center-segment').text()).not.toContain('undefined')
    expect(wrapper.text()).not.toMatch(/(?:customer|socialCatalog|adminCenter)\.[\da-zA-Z]+/)
    if (code === 'ar') expect(wrapper.get('.social-center-info').text()).toMatch(/\p{Script=Arabic}/u)
  } finally {
    wrapper.unmount()
  }
})
