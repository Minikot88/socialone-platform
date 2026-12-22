import { defineStore } from 'pinia'
import { api } from '../adapters/http/api'
import type { Identity, User } from '../adapters/http/api'
import { useRecentShopViews } from './recent-shop-views'

async function clearPwaSessionCaches() {
  const cacheStorage = window.caches
  if (!cacheStorage) return

  // Keep the worker's public offline fallback and other apps' caches.
  const names = await cacheStorage.keys()
  const sessionCaches = names.filter(name =>
    name.startsWith('socialone-pwa-private-') || name.startsWith('socialone-pwa-session-'),
  )
  await Promise.allSettled(sessionCaches.map(name => cacheStorage.delete(name)))
}

async function notifyPwaWorkers() {
  const serviceWorker = window.navigator.serviceWorker
  if (!serviceWorker) return

  const scope = new URL('/v4/', window.location.origin)
  const registration = await serviceWorker.getRegistration(scope.href)
  if (registration?.scope !== scope.href) return

  const scriptUrl = new URL('sw.js', scope).href
  for (const worker of [registration.active, registration.waiting]) {
    if (worker?.scriptURL !== scriptUrl) continue
    try {
      worker.postMessage({ type: 'CLEAR_SESSION_CACHES' })
    } catch {
      // An update can make a worker redundant before the message is sent.
    }
  }
}

export const useSession = defineStore('session', {
  state: () => ({ account: null as User | null, checked: false, expired: false, unreadNotifications: 0 }),
  actions: {
    syncRecentShopViews() {
      if (import.meta.env.SSR) return
      useRecentShopViews().syncIdentity(this.account?.id, this.account?.role)
    },
    async refreshUnreadNotifications() {
      const account = this.account
      if (!account) { this.unreadNotifications = 0; return }
      const { unread } = await api<{ unread: number }>('market/notifications/unread')
      if (this.account === account) this.unreadNotifications = unread
    },
    async refresh(identity?: Promise<Identity>) {
      const account = this.account
      const result = await (identity ?? api<Identity>('me'))
      if (this.account !== account) return
      this.account = result.user
      this.checked = true
      this.syncRecentShopViews()
    },
    async confirmExpiry(account: User) {
      if (this.account !== account) return
      const result = await api<Identity>('me').catch(() => undefined)
      if (result?.user !== null || this.account !== account) return
      this.account = null
      this.expired = true
      this.unreadNotifications = 0
      this.syncRecentShopViews()
    },
    async login(email: string, password: string) {
      const result = await api<Identity>('login', { body: { email, password } })
      this.account = result.user
      this.checked = true
      this.expired = false
      this.syncRecentShopViews()
    },
    async register(name: string, email: string, password: string, referral: string) {
      const result = await api<Identity>('register', { body: { name, email, password, referral } })
      this.account = result.user
      this.checked = true
      this.expired = false
      this.syncRecentShopViews()
    },
    async logout() {
      await api('logout', { body: {}, csrf: this.account?.csrf })
      this.account = null
      this.expired = false
      this.unreadNotifications = 0
      this.syncRecentShopViews()
      if (!import.meta.env.SSR && typeof window !== 'undefined') {
        await Promise.allSettled([clearPwaSessionCaches(), notifyPwaWorkers()])
      }
    },
  },
})
