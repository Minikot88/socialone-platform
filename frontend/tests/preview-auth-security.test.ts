import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { locales, makeI18n } from '../app/i18n'
import PreviewAuthSecurity from '../app/features/reference-review/preview/PreviewAuthSecurity.vue'
import { getPreviewAuthSecurityCopy } from '../app/features/reference-review/preview/preview-auth-security-copy'

it('validates only the active example code, including Arabic digits, without making requests', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const preview = mount(PreviewAuthSecurity, { global: { plugins: [await makeI18n('ar')] } })
  try {
    const form = preview.get('form')
    const input = preview.get('input')
    const exampleCode = () => preview.get('.auth-security-code code').text()
    const initial = exampleCode()
    expect(input.attributes('autocomplete')).toBe('off')
    expect(input.attributes('name')).toBeUndefined()
    expect(input.attributes('dir')).toBe('ltr')

    await preview.get('[data-method="phone"]').trigger('click')
    expect(preview.get('.auth-security-contact').text()).toBe('+0 (000) 000-0000')
    const phoneCode = exampleCode()
    expect(phoneCode).not.toBe(initial)
    await input.setValue(initial)
    await form.trigger('submit')
    expect(preview.get('[role="alert"]').attributes('data-state')).toBe('invalid')

    await preview.get('[data-action="expire"]').trigger('click')
    expect(preview.get('[role="alert"]').attributes('data-state')).toBe('expired')
    expect((input.element as HTMLInputElement).disabled).toBe(true)
    await preview.get('[data-action="resend"]').trigger('click')
    expect(preview.get('[data-state="resent"]').exists()).toBe(true)
    await input.setValue(phoneCode)
    await form.trigger('submit')
    expect(preview.get('[role="alert"]').attributes('data-state')).toBe('invalid')

    await preview.get('[data-method="twoFactor"]').trigger('click')
    expect(preview.find('.auth-security-contact').exists()).toBe(false)
    const arabic = [...exampleCode()].map(digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]).join('')
    await input.setValue(arabic)
    await form.trigger('submit')
    expect(preview.get('[data-state="verified"]').exists()).toBe(true)
    expect((input.element as HTMLInputElement).value).toBe('')
    expect(request).not.toHaveBeenCalled()
  } finally {
    preview.unmount()
    vi.unstubAllGlobals()
  }
})

it('can inspect a security notification and sign out from the example only after confirmation', async () => {
  const preview = mount(PreviewAuthSecurity, { attachTo: document.body, global: { plugins: [await makeI18n('en')] } })
  try {
    const dialog = preview.get('dialog').element as HTMLDialogElement
    // jsdom does not implement native modal dialog methods.
    dialog.showModal = () => { dialog.open = true }
    dialog.close = () => { dialog.open = false }
    await preview.get('[data-scenario="locked"]').trigger('click')
    expect(preview.get('[data-scenario-result="locked"]').text()).toContain('temporarily locked')
    await preview.get('[data-scenario="sessionExpired"]').trigger('click')
    expect(preview.get('[data-scenario-result="sessionExpired"]').text()).toContain('expired')
    await preview.get('[data-scenario="notification"]').trigger('click')
    expect(preview.get('[data-scenario-result="notification"]').text()).toContain('new device')

    await preview.get('.auth-security-logout').trigger('click')
    expect(dialog.open).toBe(true)
    expect(preview.find('[data-scenario-result="signedOut"]').exists()).toBe(false)
    await preview.get('dialog button[autofocus]').trigger('click')
    expect(dialog.open).toBe(false)
    expect(preview.get('[data-scenario-result="notification"]').exists()).toBe(true)
    await preview.get('.auth-security-logout').trigger('click')
    await preview.get('[data-action="confirm-logout"]').trigger('click')
    expect(dialog.open).toBe(false)
    expect(preview.get('[data-scenario-result="signedOut"]').text()).toContain('example')
  } finally {
    preview.unmount()
  }
})

it('provides all security preview copy keys for every supported locale', () => {
  const fields = Object.keys(getPreviewAuthSecurityCopy('th'))
  for (const { code } of locales) {
    const labels = getPreviewAuthSecurityCopy(code)
    expect(Object.keys(labels)).toEqual(fields)
    expect(Object.values(labels).every(label => typeof label === 'string' && label.length > 0)).toBe(true)
  }
})
