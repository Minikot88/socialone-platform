import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CustomerRecovery from '../app/features/auth/pages/CustomerRecovery.vue'
import { makeI18n } from '../app/i18n'

const apiMock = vi.hoisted(() => vi.fn())
const sessionRefresh = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ refresh: sessionRefresh }) }))

const syntheticFragment = 't'.repeat(43)
const passphrase = 'test-reset-phrase'
const placeholder = defineComponent({ template: '<p>Sign in</p>' })

async function showRecovery(fragment = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale/recovery', component: CustomerRecovery },
      { path: '/:locale/login', component: placeholder },
      { path: '/:locale/:pathMatch(.*)*', component: placeholder },
    ],
  })
  await router.push('/en/recovery' + fragment)
  const wrapper = mount(CustomerRecovery, { global: { plugins: [router, await makeI18n('en')] } })
  await flushPromises()
  return { wrapper, router }
}

describe('CustomerRecovery authentication UI', () => {
  beforeEach(() => {
    apiMock.mockReset().mockResolvedValue({ ok: true })
    sessionRefresh.mockReset().mockResolvedValue(undefined)
  })

  it('requests an email with the existing payload and keeps the result account-neutral', async () => {
    const { wrapper } = await showRecovery()
    await wrapper.get('input[type="email"]').setValue('recipient@example.test')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledExactlyOnceWith('customer/recovery/request', {
      body: { email: 'recipient@example.test', language: 'en' },
    })
    expect(wrapper.get('[role="status"]').text()).toContain('If an active account exists')
    await wrapper.get('button.auth-secondary').trigger('click')
    expect(wrapper.get('input[type="email"]').element.value).toBe('recipient@example.test')
    expect(apiMock).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('removes a shaped reset fragment, validates confirmation and returns to sign in after the real contract resolves', async () => {
    const { wrapper, router } = await showRecovery('#' + syntheticFragment)
    expect(router.currentRoute.value.hash).toBe('')
    const [password, confirmation] = wrapper.findAll('input[autocomplete="new-password"]')
    await password!.setValue(passphrase)
    await confirmation!.setValue('different-test-phrase')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('Passwords do not match')
    expect(apiMock).not.toHaveBeenCalled()
    await confirmation!.setValue(passphrase)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledExactlyOnceWith('customer/recovery/reset', { body: { token: syntheticFragment, password: passphrase } })
    expect(sessionRefresh).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.path).toBe('/en/login')
    expect(router.currentRoute.value.query.updated).toBe('1')
    wrapper.unmount()
  })

  it('offers a new link after a rejected token without displaying raw server text', async () => {
    apiMock.mockRejectedValueOnce(Object.assign(new Error('should not display response details'), { status: 400 }))
    const { wrapper } = await showRecovery('#' + syntheticFragment)
    for (const field of wrapper.findAll('input[autocomplete="new-password"]')) await field.setValue(passphrase)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('invalid or expired')
    expect(wrapper.text()).not.toContain('response details')
    expect(wrapper.find('input[autocomplete="new-password"]').exists()).toBe(false)
    expect(wrapper.find('input[type="email"]').exists()).toBe(true)
    expect(sessionRefresh).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
