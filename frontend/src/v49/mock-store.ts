import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { createV49MockRepositories } from './mock-repositories'

// Repository reads participate in Vue's dependency tracking even when the
// repository keeps its fixture data in private closures.
const mutations = new Set([
  'create', 'update', 'togglePublish', 'remove', 'credit', 'debit', 'addToCart', 'clearCart',
  'checkout', 'advanceStatus', 'requestRefund', 'createTicket', 'reply', 'setStatus', 'login',
  'logout', 'toggleFavorite', 'markNotificationRead', 'claimCoupon', 'checkIn', 'clearAuditLogs', 'reset',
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
  }
}

export const useV49MockStore = defineStore('socialone-v49-mock', () => {
  const revision = shallowRef(0)
  const repositories = shallowRef(trackedRepositories(revision))

  function reset() {
    repositories.value = trackedRepositories(revision)
    revision.value += 1
  }

  return { repositories, revision, reset }
})
