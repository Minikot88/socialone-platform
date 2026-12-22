import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { createV49MockRepositories } from './mock-repositories'
import { mockStorageKey, type MockAdminRow } from './mock-persistence'

// Repository reads participate in Vue's dependency tracking even when the
// repository keeps its fixture data in private closures.
const mutations = new Set([
  'create', 'update', 'togglePublish', 'remove', 'credit', 'debit', 'addToCart', 'clearCart', 'removeCartItem',
  'checkout', 'advanceStatus', 'requestRefund', 'createTicket', 'reply', 'setStatus', 'login',
  'logout', 'toggleFavorite', 'toggleFollow', 'markNotificationRead', 'claimCoupon', 'checkIn', 'clearAuditLogs', 'reset', 'updateProfile', 'restore',
])

function trackedRepositories(revision: { value: number }) {
  const track = <T extends object>(repository: T): T => new Proxy(repository, {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target, key, receiver)
      if (typeof value !== 'function') return value
      return (...args: unknown[]) => {
        void revision.value
        const result: unknown = Reflect.apply(value, target, args)
        if (mutations.has(String(key))) revision.value += 1
        return result
      }
    },
  })
  const repositories = createV49MockRepositories()
  return {
    catalog: track(repositories.catalog), wallet: track(repositories.wallet), orders: track(repositories.orders),
    support: track(repositories.support), activities: track(repositories.activities), customer: track(repositories.customer),
    admin: track(repositories.admin), reset: track(repositories).reset,
    snapshot: track(repositories).snapshot, restore: track(repositories).restore,
  }
}

export const useV49MockStore = defineStore('socialone-v49-mock', () => {
  const revision = shallowRef(0)
  const repositories = shallowRef(trackedRepositories(revision))
  const adminRows = ref<Record<number, MockAdminRow[]>>({})
  const storageKey = mockStorageKey()
  if (storageKey) {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) adminRows.value = repositories.value.restore(JSON.parse(stored)) ?? {}
    } catch { /* Invalid or unavailable storage starts a fresh local session. */ }
  }
  watch([revision, adminRows], () => {
    if (!storageKey) return
    try { localStorage.setItem(storageKey, JSON.stringify(repositories.value.snapshot(adminRows.value))) }
    catch { /* Storage may be disabled or full. The current session remains usable. */ }
  }, { deep: true, flush: 'sync' })

  function reset() {
    repositories.value = trackedRepositories(revision)
    adminRows.value = {}
    revision.value += 1
  }

  return { repositories, revision, adminRows, reset }
})
