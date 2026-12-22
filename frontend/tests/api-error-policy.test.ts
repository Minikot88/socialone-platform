import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { messagesFor } from '../app/i18n'
import { api } from '../app/adapters/http/api'

const jsonResponse = (status: number, error: string) => new Response(JSON.stringify({ error }), {
  status, headers: { 'Content-Type': 'application/json' },
})

describe('shared API error privacy policy', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => { document.documentElement.lang = 'th' })

  it('uses localized generic copy for server errors instead of raw exception details', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(500, 'database connection refused; password=secret')))

    await expect(api('customer/history/orders')).rejects.toThrow((await messagesFor('th')).common.loadError)
  })

  it('uses localized generic copy for transport failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('connect ECONNREFUSED database.internal')))

    await expect(api('customer/history/orders')).rejects.toThrow((await messagesFor('th')).common.loadError)
  })

  it('preserves actionable conflict and Thai validation messages', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(jsonResponse(409, 'รายการเปลี่ยนแปลง โปรดลองใหม่'))
      .mockResolvedValueOnce(jsonResponse(422, 'ระบุข้อมูลไม่ถูกต้อง')))

    await expect(api('customer/history/orders')).rejects.toThrow('รายการเปลี่ยนแปลง โปรดลองใหม่')
    await expect(api('customer/history/orders')).rejects.toThrow('ระบุข้อมูลไม่ถูกต้อง')
  })

  it('localizes Thai conflict details for non-Thai storefronts', async () => {
    document.documentElement.lang = 'en'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(409, 'ข้อมูลรายการเปลี่ยนแปลง')))

    await expect(api('customer/history/orders')).rejects.toThrow((await messagesFor('en')).errors.conflict)
    expect((await messagesFor('en')).errors.conflict).not.toContain('ข้อมูลรายการ')
  })
})
