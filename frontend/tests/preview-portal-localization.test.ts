import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { locales, makeI18n } from '../app/i18n'
import PreviewAdmin from '../app/features/reference-review/preview/PreviewAdmin.vue'
import PreviewCustomer from '../app/features/reference-review/preview/PreviewCustomer.vue'
import PreviewDeposit from '../app/features/reference-review/preview/PreviewDeposit.vue'
import { adminSections } from '../app/features/reference-review/preview/admin-data'
import { customerSections } from '../app/features/reference-review/preview/customer-data'

const thaiScript = /[\u0e01-\u0e3a\u0e40-\u0e5b]/u

describe('preview portal locale coverage', () => {
  it.each(locales)('renders static controls and wallet feedback in $code', async ({ code }) => {
    const i18n = await makeI18n(code)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/preview/:section/:page', component: { template: '<div />' } }],
    })
    await router.push('/' + code + '/preview/customer/wallet')
    const admin = mount(PreviewAdmin, { props: { page: 'overview' }, global: { plugins: [i18n, router] } })
    const customer = mount(PreviewCustomer, { props: { page: 'wallet' }, global: { plugins: [i18n, router] } })
    try {
      // jsdom exposes the dialog element without implementing close().
      const dialog = admin.get<HTMLDialogElement>('dialog').element
      if (typeof dialog.close !== 'function') Object.defineProperty(dialog, 'close', { value: () => dialog.removeAttribute('open') })
      const adminAdd = admin.get('.preview-admin-title-row > button').text()
      const customerAdd = customer.get('.customer-preview__wallet .preview-actions a')
      const walletAction = customerAdd.text()
      expect(adminAdd.length).toBeGreaterThan(2)
      expect(walletAction).toBe(code === 'th' ? 'เติมเครดิต TEST' : i18n.global.t('customer.deposit'))
      expect(customerAdd.attributes('href')).toBe('/' + code + '/preview/customer/deposit')
      await customer.setProps({ page: 'deposit' })
      const deposit = customer.getComponent(PreviewDeposit)
      const walletBalance = deposit.props('balance')
      await deposit.get('form').trigger('submit')
      const success = deposit.findAll('.deposit-result button').find(button => button.text() === i18n.global.t('customer.success'))
      expect(success).toBeDefined()
      await success!.trigger('click')
      expect(deposit.props('balance')).toBe(walletBalance + 50)
      const confirmation = customer.get('.customer-preview__notice').text()
      await customer.setProps({ page: 'wallet' })
      await customer.setProps({ page: 'deposit' })
      const resumedDeposit = customer.getComponent(PreviewDeposit)
      expect(resumedDeposit.get('.deposit-history .deposit-state').text()).toBe(i18n.global.t('customer.success'))
      expect(resumedDeposit.props('balance')).toBe(walletBalance + 50)
      if (code === 'th') {
        expect(adminAdd).toBe('เพิ่มรายการ')
        expect(confirmation).toContain('50 บาท')
      } else {
        const staticAdminText = [
          adminAdd,
          admin.get('.preview-admin-table-wrap thead').text(),
          admin.get('.preview-admin-dialog h2').text(),
          admin.get('.preview-admin-status').text(),
        ].join(' ')
        expect(staticAdminText + walletAction + confirmation).not.toMatch(thaiScript)
        if (code === 'fr') expect(walletAction).toContain('Ajouter')
        if (code === 'ar') expect(adminAdd).toBe('إضافة سجل')
      }

      await customer.setProps({ page: 'support' })
      const answer = customer.get('.customer-preview__topic p').text()
      expect(answer.length).toBeGreaterThan(8)
      if (code !== 'th') {
        expect(answer).not.toMatch(thaiScript)
        expect(customer.get('#preview-ticket-title').text()).not.toMatch(thaiScript)
      }

      for (const page of customerSections[0]!.pages) {
        await customer.setProps({ page: page.id })
        const heading = customer.get('h1').text()
        expect(heading, page.id).toBeTruthy()
        if (code !== 'th') expect(heading, page.id).not.toMatch(thaiScript)
      }
      for (const page of adminSections[0].pages) {
        await admin.setProps({ page: page.id })
        const heading = admin.get('h1').text()
        expect(heading, page.id).toBeTruthy()
        if (code !== 'th') expect(heading, page.id).not.toMatch(thaiScript)
      }
    } finally {
      customer.unmount()
      admin.unmount()
    }
  })
})

