import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../app/adapters/http/api'
import { useSession } from '../app/stores/session'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))

const account: User = {
  id: 1, name: 'Test Customer', email: 'customer@example.test', role: 'customer',
  membership: '', balance: 0, csrf: 'test-csrf', permissions: [],
}

function stubCacheStorage(names: string[]) {
  const remaining = new Set(names)
  const storage = {
    keys: vi.fn(async () => [...remaining]),
    delete: vi.fn(async (name: string) => remaining.delete(name)),
  }
  vi.stubGlobal('caches', storage)
  return { storage, remaining }
}

function stubWorkers(scopePath = '/v4/', scriptPath = '/v4/sw.js') {
  const scope = new URL(scopePath, window.location.origin).href
  const scriptURL = new URL(scriptPath, window.location.origin).href
  const active = { scriptURL, postMessage: vi.fn() }
  const waiting = { scriptURL, postMessage: vi.fn() }
  const getRegistration = vi.fn().mockResolvedValue({ scope, active, waiting })
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })
  return { active, waiting, getRegistration }
}

describe('PWA session cleanup on logout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiMock.mockReset().mockResolvedValue({})
    vi.stubGlobal('caches', undefined)
    vi.stubGlobal('navigator', {})
    const session = useSession()
    session.account = account
    session.expired = true
    session.unreadNotifications = 3
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('purges only the app session caches and notifies both SocialOne workers after server logout', async () => {
    const session = useSession()
    const { storage, remaining } = stubCacheStorage([
      'socialone-pwa-private-v2', 'socialone-pwa-session-v1', 'socialone-pwa-public-v1',
      'unrelated-session-v1', 'socialone-pwa-privateish-v1', 'other-socialone-pwa-session-v1',
    ])
    const { active, waiting, getRegistration } = stubWorkers()
    const inspectAccountAtCleanup = vi.fn()
    storage.keys.mockImplementation(async () => {
      inspectAccountAtCleanup(session.account)
      return [...remaining]
    })

    await session.logout()

    expect(apiMock).toHaveBeenCalledExactlyOnceWith('logout', { body: {}, csrf: 'test-csrf' })
    expect(inspectAccountAtCleanup).toHaveBeenCalledExactlyOnceWith(null)
    expect(session.expired).toBe(false)
    expect(session.unreadNotifications).toBe(0)
    expect([...remaining]).toEqual([
      'socialone-pwa-public-v1', 'unrelated-session-v1',
      'socialone-pwa-privateish-v1', 'other-socialone-pwa-session-v1',
    ])
    expect(getRegistration).toHaveBeenCalledWith(new URL('/v4/', window.location.origin).href)
    expect(active.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'CLEAR_SESSION_CACHES' })
    expect(waiting.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'CLEAR_SESSION_CACHES' })
  })

  it('leaves the current session and caches in place when the logout POST fails offline', async () => {
    const session = useSession()
    const { storage } = stubCacheStorage(['socialone-pwa-session-v1'])
    const { getRegistration } = stubWorkers()
    apiMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(session.logout()).rejects.toThrow('Failed to fetch')

    expect(session.account).toEqual(account)
    expect(session.expired).toBe(true)
    expect(session.unreadNotifications).toBe(3)
    expect(storage.keys).not.toHaveBeenCalled()
    expect(getRegistration).not.toHaveBeenCalled()
  })

  it.each([false, true])('clears the session without PWA APIs (no window: %s)', async (noWindow) => {
    if (noWindow) vi.stubGlobal('window', undefined)
    const session = useSession()

    await expect(session.logout()).resolves.toBeUndefined()

    expect(session.account).toBeNull()
    expect(session.unreadNotifications).toBe(0)
  })

  it('clears the session and attempts other deletions and notifications if one fails', async () => {
    const session = useSession()
    const { storage, remaining } = stubCacheStorage(['socialone-pwa-session-v1', 'socialone-pwa-private-v1'])
    const { active, waiting } = stubWorkers()
    storage.delete.mockRejectedValueOnce(new Error('Storage unavailable'))
    active.postMessage.mockImplementation(() => { throw new Error('Worker replaced') })

    await expect(session.logout()).resolves.toBeUndefined()

    expect(session.account).toBeNull()
    expect([...remaining]).toEqual(['socialone-pwa-session-v1'])
    expect(waiting.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'CLEAR_SESSION_CACHES' })
  })

  it('notifies the workers even when page CacheStorage is blocked', async () => {
    const { storage } = stubCacheStorage([])
    const { active, waiting } = stubWorkers()
    storage.keys.mockRejectedValueOnce(new DOMException('Storage unavailable', 'SecurityError'))

    await expect(useSession().logout()).resolves.toBeUndefined()

    expect(active.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'CLEAR_SESSION_CACHES' })
    expect(waiting.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'CLEAR_SESSION_CACHES' })
  })

  it.each([
    ['/', '/v4/sw.js'],
    ['/v4/', '/v4/other-app-sw.js'],
  ])('does not message workers outside the app registration (%s, %s)', async (scope, script) => {
    const { active, waiting } = stubWorkers(scope, script)

    await expect(useSession().logout()).resolves.toBeUndefined()

    expect(active.postMessage).not.toHaveBeenCalled()
    expect(waiting.postMessage).not.toHaveBeenCalled()
  })
})
