import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeI18n } from '../app/i18n'
import PreviewAdmin from '../app/features/reference-review/preview/PreviewAdmin.vue'

describe('Admin Preview records', () => {
  it('keeps draft records in the preview and removes them only after confirmation', async () => {
    const i18n = await makeI18n('en')
    const wrapper = mount(PreviewAdmin, { props: { page: 'catalog' }, global: { plugins: [i18n] } })
    const dialog = wrapper.get<HTMLDialogElement>('dialog')
    Object.defineProperties(dialog.element, {
      showModal: { value: () => { dialog.element.open = true } },
      close: { value: () => { dialog.element.open = false } },
    })

    try {
      await wrapper.get('.preview-admin-title-row button').trigger('click')
      await dialog.get('input').setValue('  Test catalog draft  ')
      await dialog.get('form').trigger('submit')
      expect(dialog.element.open).toBe(false)
      expect(wrapper.get('.preview-admin-current-page').text()).toBe('1 / 2')
      expect(wrapper.get('tbody tr').text()).toContain('DRAFT-01')

      await wrapper.get('.preview-admin-pagination button:last-child').trigger('click')
      expect(wrapper.get('.preview-admin-current-page').text()).toBe('2 / 2')
      expect(wrapper.findAll('tbody tr')).toHaveLength(1)

      await wrapper.setProps({ page: 'orders' })
      await wrapper.setProps({ page: 'catalog' })
      expect(wrapper.get('tbody tr').text()).toContain('Test catalog draft')
      await wrapper.get('.preview-admin-row-name').trigger('click')
      expect(dialog.get('h2').text()).toBe('Test catalog draft')
      await dialog.get('.preview-admin-remove').trigger('click')
      expect(wrapper.get('tbody tr').text()).toContain('DRAFT-01')
      await dialog.get('button[type=button]').trigger('click')
      expect(dialog.element.open).toBe(false)
      expect(wrapper.get('tbody tr').text()).toContain('DRAFT-01')

      await wrapper.get('.preview-admin-row-name').trigger('click')
      await dialog.get('.preview-admin-remove').trigger('click')
      await dialog.get('form').trigger('submit')
      expect(wrapper.text()).not.toContain('Test catalog draft')
      expect(wrapper.get('.preview-admin-current-page').text()).toBe('1 / 1')

      await wrapper.get('.preview-admin-title-row button').trigger('click')
      await dialog.get('input').setValue('Second draft')
      await dialog.get('form').trigger('submit')
      expect(wrapper.get('tbody tr').text()).toContain('DRAFT-02')
    } finally {
      wrapper.unmount()
    }
  })
})
