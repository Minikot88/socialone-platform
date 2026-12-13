import { describe, expect, it, vi } from 'vitest'
import { createPwaReloadGate, pwaRegistrationOptions } from '../src/services/pwa-registration'

describe('PWA scope and secure-context registration', () => {
  it('registers under the V4 path for Main and QA localhost targets only', () => {
    expect(pwaRegistrationOptions({ protocol: 'http:', hostname: 'localhost', port: '8000', origin: 'http://localhost:8000' }, '/v4/'))
      .toEqual({ script: 'http://localhost:8000/v4/sw.js', scope: '/v4/', updateViaCache: 'none' })
    expect(pwaRegistrationOptions({ protocol: 'http:', hostname: '127.0.0.1', port: '18015', origin: 'http://127.0.0.1:18015' }, '/v4/'))
      .toEqual({ script: 'http://127.0.0.1:18015/v4/sw.js', scope: '/v4/', updateViaCache: 'none' })
  })

  it('does not register on arbitrary HTTP hosts, the Vite development port, or an HTTPS base path mismatch', () => {
    expect(pwaRegistrationOptions({ protocol: 'http:', hostname: 'localhost', port: '5173', origin: 'http://localhost:5173' }, '/v4/')).toBeUndefined()
    expect(pwaRegistrationOptions({ protocol: 'http:', hostname: 'socialone.example', port: '', origin: 'http://socialone.example' }, '/v4/')).toBeUndefined()
    expect(pwaRegistrationOptions({ protocol: 'https:', hostname: 'socialone.example', port: '', origin: 'https://socialone.example' }, '/v4/'))
      .toEqual({ script: 'https://socialone.example/v4/sw.js', scope: '/v4/', updateViaCache: 'none' })
    expect(pwaRegistrationOptions({ protocol: 'https:', hostname: 'socialone.example', port: '', origin: 'https://socialone.example' }, '/'))
      .toBeUndefined()
    expect(pwaRegistrationOptions({ protocol: 'https:', hostname: 'socialone.example', port: '', origin: 'https://socialone.example' }, '//other/'))
      .toBeUndefined()
  })

  it('waits for a transaction to finish if the approved worker takes control while an API call is active', () => {
    const oldWorker = {} as ServiceWorker
    const nextWorker = {} as ServiceWorker
    let controller: ServiceWorker | null = oldWorker
    let busy = false
    const reload = vi.fn()
    const gate = createPwaReloadGate({
      controller: () => controller,
      busy: () => busy,
      reload,
    })

    gate.approve(nextWorker)
    busy = true
    controller = nextWorker
    gate.onControllerChange()
    expect(reload).not.toHaveBeenCalled()

    busy = false
    gate.onApiActivity()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('does not reload for an unapproved or non-current worker', () => {
    const worker = {} as ServiceWorker
    const anotherWorker = {} as ServiceWorker
    const reload = vi.fn()
    const gate = createPwaReloadGate({ controller: () => anotherWorker, busy: () => false, reload })

    gate.onControllerChange()
    gate.approve(worker)
    gate.onControllerChange()
    gate.onApiActivity()
    expect(reload).not.toHaveBeenCalled()
  })
})
