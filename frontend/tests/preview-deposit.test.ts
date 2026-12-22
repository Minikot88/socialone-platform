import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { makeI18n } from '../app/i18n'
import PreviewDeposit from '../app/features/reference-review/preview/PreviewDeposit.vue'

it('credits only successful test deposits once and records every attempt', async () => {
  const i18n = await makeI18n('en')
  const deposit = mount(PreviewDeposit, { props: { balance: 250 }, global: { plugins: [i18n] } })

  try {
    const form = deposit.get('form')
    const amount = deposit.get('input[type="number"]')
    const presetButtons = form.findAll('.deposit-quick button')
    expect(presetButtons.map(button => button.text())).toEqual(['THB 50', 'THB 100', 'THB 300', 'THB 500', 'THB 1,000'])
    expect(deposit.get('figcaption').text()).toContain('cannot be scanned or used to pay')
    expect(deposit.find('img, canvas, a').exists()).toBe(false)

    for (const invalidAmount of ['', '0', '50.5', '100001']) {
      await amount.setValue(invalidAmount)
      await form.trigger('submit')
      expect(deposit.get('[role="alert"]').text()).toBe(i18n.global.t('validation.invalid'))
      expect(deposit.find('.deposit-history li').exists()).toBe(false)
    }

    await presetButtons[2]!.trigger('click')
    await form.trigger('submit')
    await form.trigger('submit')
    expect(deposit.get('[role="status"]').text()).toContain('Pending')
    expect(deposit.findAll('.deposit-history li')).toHaveLength(1)
    const success = deposit.findAll('.deposit-result button').find(button => button.text() === 'Successful')!
    success.element.click()
    success.element.click()
    await deposit.vm.$nextTick()

    await deposit.get('input[value="bank"]').setValue()
    for (const [presetIndex, outcome] of [[1, 'Failed'], [3, 'Expired']] as const) {
      await presetButtons[presetIndex]!.trigger('click')
      await form.trigger('submit')
      expect(deposit.find('figure').exists()).toBe(false)
      const result = deposit.findAll('.deposit-result button').find(button => button.text() === outcome)!
      await result.trigger('click')
      expect(deposit.get('[role="status"]').text()).toContain(outcome)
    }

    expect(deposit.emitted('credit')).toEqual([[300]])
    expect(deposit.findAll('.deposit-history .deposit-state').map(status => status.text())).toEqual([
      'Expired', 'Failed', 'Successful',
    ])
    expect(deposit.get('.deposit-totals div:nth-child(2) dd').text()).toBe('THB 300.00')
  } finally {
    deposit.unmount()
  }
})
