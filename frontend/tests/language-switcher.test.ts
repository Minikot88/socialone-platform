import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { locales } from '../app/i18n'
import LanguageSwitcher from '../app/components/LanguageSwitcher.vue'
import { makeI18n } from '../app/i18n'

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('socialone-display-preferences', 'allow')
})

async function setup(locale = 'en') {
  const page = defineComponent({ template: '<div />' })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:pathMatch(.*)*', component: page }] })
  await router.push(`/${locale}/account`)
  const i18n = await makeI18n(locale)
  router.afterEach(to => { i18n.global.locale.value = String(to.params.locale) })
  const wrapper = mount(LanguageSwitcher, { attachTo: document.body, global: { plugins: [router, createPinia(), i18n] } })
  return { router, wrapper, i18n }
}

it('shows all 14 native labels without search, codes, or repeated preview copy', async () => {
  const { wrapper } = await setup()
  await wrapper.get('.language-control > button').trigger('click')
  const options = wrapper.findAll('[role="menuitemradio"]')
  expect(options).toHaveLength(14)
  expect(options.filter(option => option.attributes('tabindex') === '0')).toHaveLength(1)
  expect(options.filter(option => option.attributes('tabindex') === '-1')).toHaveLength(13)
  expect(options.map(option => option.find('bdi').text())).toEqual(locales.map(item => item.nativeName))
  expect(wrapper.find('input[type="search"]').exists()).toBe(false)
  expect(wrapper.findAll('.language-status')).toHaveLength(1)
  expect(wrapper.get('.language-status').text()).toBe('Some content remains in its source language pending reviewed translation.')
  expect(wrapper.findAll('.language-status').filter(status => status.text() === wrapper.get('.language-status').text())).toHaveLength(1)
  expect(wrapper.find('.language-list small').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('العربية · ar')
  expect(wrapper.find('[aria-checked="true"] bdi').text()).toBe('English')
  expect(wrapper.find('[aria-checked="true"] .language-check').exists()).toBe(true)
  wrapper.unmount()
})

it('keeps native Arabic direction and the compact, touch-sized theme-aware layout contract', async () => {
  const { wrapper } = await setup()
  await wrapper.get('.language-control > button').trigger('click')
  expect(wrapper.get('bdi[lang="ar"]').attributes('dir')).toBe('rtl')
  const styles = readFileSync(resolve(process.cwd(), 'app/assets/css/styles.css'), 'utf8')
  expect(styles).toMatch(/\.language-picker\s*\{[^}]*width:min\(15rem/)
  expect(styles).toMatch(/\.language-list\s*\{[^}]*max-block-size:min\(24rem,calc\(100dvh - 7rem\)\)/)
  expect(styles).toMatch(/\.language-list button\s*\{[^}]*min-block-size:44px/)
  expect(styles).toMatch(/\.language-list button\[aria-checked="true"\]\s*\{[^}]*var\(--surface\)/)
  expect(styles).toMatch(/\.language-list button:hover\s*\{\s*background:var\(--soft\);\s*filter:none;\s*\}/)
  expect(styles).toMatch(/\.store-header:has\(\.language-picker\)\s*\{\s*z-index:31/)
  wrapper.unmount()
})

it.each(['en', 'ar'])('reserves the physical right edge for the only decorative check in %s', async (code) => {
  const { wrapper } = await setup(code)
  try {
    await wrapper.get('.language-control > button').trigger('click')
    const check = wrapper.get('[aria-checked="true"] .language-check')
    expect(wrapper.findAll('.language-check')).toHaveLength(1)
    expect(check.attributes('aria-hidden')).toBe('true')
    const styles = readFileSync(resolve(process.cwd(), 'app/assets/css/styles.css'), 'utf8')
    expect(styles).toMatch(/\.language-list button\s*\{[^}]*position:relative;[^}]*padding-right:2rem;/)
    expect(styles).toMatch(/\.language-check\s*\{[^}]*position:absolute;[^}]*\bright:\.7rem;/)
  } finally {
    wrapper.unmount()
  }
})

it('supports arrow, Home, End, Escape, and outside dismissal', async () => {
  const { wrapper } = await setup()
  const trigger = wrapper.get('.language-control > button')
  await trigger.trigger('click')
  const active = wrapper.get('[aria-checked="true"]')
  expect(document.activeElement).toBe(active.element)
  await active.trigger('keydown', { key: 'ArrowDown' })
  expect(document.activeElement).toBe(wrapper.findAll('[role="menuitemradio"]')[2]!.element)
  expect(wrapper.findAll('[role="menuitemradio"]')[2]!.attributes('tabindex')).toBe('0')
  expect(wrapper.get('[role="menuitemradio"][aria-checked="true"]').attributes('tabindex')).toBe('-1')
  const option = wrapper.findAll('[role="menuitemradio"]')[2]!
  await option.trigger('keydown', { key: 'End' })
  expect(document.activeElement).toBe(wrapper.findAll('[role="menuitemradio"]')[13]!.element)
  await wrapper.get('.language-list').trigger('keydown', { key: 'Home' })
  expect(document.activeElement).toBe(wrapper.findAll('[role="menuitemradio"]')[0]!.element)
  await wrapper.get('.language-control').trigger('keydown', { key: 'Escape' })
  expect(wrapper.find('.language-picker').exists()).toBe(false)
  expect(document.activeElement).toBe(trigger.element)
  await trigger.trigger('click')
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  await flushPromises()
  expect(wrapper.find('.language-picker').exists()).toBe(false)
  wrapper.unmount()
})

it('closes when the trigger is clicked again after the active option has focus', async () => {
  const { wrapper } = await setup()
  const trigger = wrapper.get<HTMLButtonElement>('.language-control > button')
  try {
    await trigger.trigger('click')
    expect(document.activeElement).toBe(wrapper.get('[aria-checked="true"]').element)

    await trigger.trigger('pointerdown')
    trigger.element.focus()
    await trigger.trigger('click')

    expect(wrapper.find('.language-picker').exists()).toBe(false)
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
  } finally {
    wrapper.unmount()
  }
})

it('leaves Tab movement native and closes on forward and reverse focus departure', async () => {
  const { wrapper } = await setup()
  const trigger = wrapper.get('.language-control > button')
  const next = document.createElement('button')
  next.textContent = 'Next control'
  wrapper.element.after(next)

  await trigger.trigger('click')
  const option = wrapper.findAll('[role="menuitemradio"]')[1]!
  const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
  option.element.dispatchEvent(tab)
  expect(tab.defaultPrevented).toBe(false)
  next.focus()
  await flushPromises()
  expect(wrapper.find('.language-picker').exists()).toBe(false)
  expect(document.activeElement).toBe(next)

  await trigger.trigger('click')
  const firstOption = wrapper.findAll('[role="menuitemradio"]')[0]!
  const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
  firstOption.element.dispatchEvent(shiftTab)
  expect(shiftTab.defaultPrevented).toBe(false)
  trigger.element.focus()
  await vi.waitFor(() => expect(wrapper.find('.language-picker').exists()).toBe(false))
  expect(document.activeElement).toBe(trigger.element)
  next.remove()
  wrapper.unmount()
})

it('changes route and active locale immediately, closes, and remembers the selected choice', async () => {
  const { wrapper, router, i18n } = await setup()
  await wrapper.get('.language-control > button').trigger('click')
  await wrapper.get('[role="menuitemradio"] bdi[lang="ar"]').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.fullPath).toBe('/ar/account')
  expect(i18n.global.locale.value).toBe('ar')
  expect(localStorage.getItem('socialone-locale')).toBe('ar')
  expect(wrapper.find('.language-picker').exists()).toBe(false)
  expect(wrapper.get('.language-control > button').text()).toContain('العربية')
  wrapper.unmount()
})

it('remembers an explicit guest language choice without display-preference opt-in', async () => {
  localStorage.removeItem('socialone-display-preferences')
  const { wrapper, router } = await setup()
  try {
    await wrapper.get('.language-control > button').trigger('click')
    await wrapper.get('[role="menuitemradio"] bdi[lang="ar"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/ar/account')
    expect(localStorage.getItem('socialone-locale')).toBe('ar')
  } finally {
    wrapper.unmount()
  }
})

it('shows a retryable error when locale navigation is aborted', async () => {
  const { wrapper, router } = await setup()
  router.beforeEach(to => to.params.locale === 'ar' ? false : true)
  await wrapper.get('.language-control > button').trigger('click')
  await wrapper.get('[role="menuitemradio"] bdi[lang="ar"]').trigger('click')
  await flushPromises()

  expect(router.currentRoute.value.fullPath).toBe('/en/account')
  expect(wrapper.get('[role="alert"]').text()).toBeTruthy()
  expect(wrapper.find('.language-picker').exists()).toBe(true)
  wrapper.unmount()
})
