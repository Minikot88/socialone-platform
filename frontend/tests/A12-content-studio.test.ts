import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import ContentStudio from '../app/features/admin/components/ContentStudio.vue'
import { api } from '../app/adapters/http/api'

const state = vi.hoisted(() => ({ api: vi.fn(), account: { id:1, csrf:'test', permissions:['catalog','publish'] as string[] } }))
vi.mock('../app/adapters/http/api', () => ({ api: state.api }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: state.account }) }))
const mockApi = vi.mocked(api)
const item = (status:string, rights_verified=false, author_id=1) => ({ id:4, slug:'cms-item', kind:'news', data_source:'MANUAL', source_evidence:null, title:'CMS item', summary:'summary', body:'body', image_url:null, image_alt:'', source_url:'https://publisher.example/source', source_owner:'Publisher', license_note:'Allowed editorial use', translations:{}, region:'TH', starts_at:null, ends_at:null, publish_at:'2099-01-01T00:00:00Z', status, rights_verified, author_id })

beforeEach(() => {
  state.account={id:1,csrf:'test',permissions:['catalog','publish']}
  mockApi.mockReset().mockResolvedValue({items:[item('draft')]})
})

it('keeps the action order stable and allows only draft editing and review', async () => {
  const page=mount(ContentStudio,{global:{stubs:{LocaleLink:true}}})
  await flushPromises()
  await page.get('.studio-item button').trigger('click')
  const actions=page.findAll('.studio-actions button')
  expect(actions.map(button=>button.text())).toEqual(['บันทึกฉบับร่าง','ดูตัวอย่าง','ส่งตรวจ','รับรองสิทธิ์','เผยแพร่','ตั้งเวลาเผยแพร่','เก็บถาวร','กู้คืนฉบับเผยแพร่'])
  expect(actions[0].attributes('disabled')).toBeUndefined()
  expect(actions[2].attributes('disabled')).toBeUndefined()
  expect(actions[4].attributes('disabled')).toBeDefined()
  page.unmount()
})

it('locks published fields, enables archive, and hides CMS kinds outside the staff permission', async () => {
  mockApi.mockResolvedValueOnce({items:[item('published',true)]})
  const page=mount(ContentStudio,{global:{stubs:{LocaleLink:true}}})
  await flushPromises()
  await page.get('.studio-item button').trigger('click')
  const actions=page.findAll('.studio-actions button')
  expect(actions[0].attributes('disabled')).toBeDefined()
  expect(actions[6].attributes('disabled')).toBeUndefined()
  page.unmount()

  state.account={id:2,csrf:'test',permissions:['support']}
  mockApi.mockResolvedValueOnce({items:[{...item('draft'),id:8,kind:'news'}]})
  const support=mount(ContentStudio,{global:{stubs:{LocaleLink:true}}})
  await flushPromises()
  expect(support.findAll('.studio-item')).toHaveLength(0)
  support.unmount()
})

it('saves the selected source type without leaking internal proof or translation editor fields', async () => {
  mockApi.mockResolvedValueOnce({items:[]}).mockResolvedValueOnce({id:12}).mockResolvedValueOnce({items:[{...item('draft'),id:12,data_source:'SIMULATED'}]})
  const page=mount(ContentStudio,{global:{stubs:{LocaleLink:true}}})
  await flushPromises()
  const form=page.get('.studio-form')
  await form.findAll('select')[1].setValue('SIMULATED')
  const inputs=form.findAll('input')
  await inputs[0].setValue('qa-sample')
  await inputs[1].setValue('Sample title')
  await inputs[4].setValue('https://publisher.com/source')
  await inputs[5].setValue('Publisher')
  const areas=form.findAll('textarea')
  await areas[1].setValue('A clearly labeled synthetic editorial sample.')
  await areas[2].setValue('Synthetic local sample, no external rights implied.')
  await form.trigger('submit')
  await flushPromises()
  const request=mockApi.mock.calls.find(([path,options])=>path==='studio/items' && !!options)
  expect(request?.[1]?.body).toMatchObject({data_source:'SIMULATED',slug:'qa-sample'})
  expect(request?.[1]?.body).not.toHaveProperty('proof')
  expect(request?.[1]?.body).not.toHaveProperty('translations_json')
  expect(form.element.checkValidity()).toBe(true)
  expect(form.find('.studio-promotion input[type="url"]').attributes('required')).toBeUndefined()
  expect(page.text()).toContain('SIMULATED EXAMPLE')
  page.unmount()
})
