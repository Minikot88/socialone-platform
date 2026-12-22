import { afterEach, expect, it, vi } from 'vitest'
import { api } from '../app/adapters/http/api'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('marks in-flight requests so an app update cannot reload during a transaction', async () => {
  let resolveResponse!: (response: Response) => void
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(resolve => { resolveResponse = resolve })))
  const activity: number[] = []
  const listen = (event: Event) => activity.push((event as CustomEvent<{ pending: number }>).detail.pending)
  window.addEventListener('socialone:api-activity', listen)

  const pending = api<{ ok: boolean }>('shop/checkout', { body: { request_id: 'test' } })
  expect(document.documentElement.dataset.socialOneApiBusy).toBe('true')
  resolveResponse(Response.json({ ok: true }))
  await expect(pending).resolves.toEqual({ ok: true })
  expect(document.documentElement.dataset.socialOneApiBusy).toBe('false')
  expect(activity).toEqual([1, 0])

  window.removeEventListener('socialone:api-activity', listen)
})

it('clears the in-flight marker after network failure', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))
  await expect(api('shop/checkout', { body: { request_id: 'test' } })).rejects.toThrow()
  expect(document.documentElement.dataset.socialOneApiBusy).toBe('false')
})
