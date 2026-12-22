import { defineStore } from 'pinia'

const MAX_RECENT_SHOP_VIEWS = 6

export const useRecentShopViews = defineStore('recentShopViews', {
  state: () => ({
    customerId: null as number | null,
    productIds: [] as number[],
  }),
  actions: {
    syncIdentity(userId: number | null | undefined, role: string | null | undefined) {
      const nextCustomerId = role === 'customer' && Number.isSafeInteger(userId) && (userId ?? 0) > 0
        ? userId as number
        : null

      if (this.customerId !== nextCustomerId) {
        this.customerId = nextCustomerId
        this.productIds = []
      }
    },

    record(productId: number) {
      if (this.customerId === null || !Number.isSafeInteger(productId) || productId <= 0) return
      this.productIds = [productId, ...this.productIds.filter(id => id !== productId)]
        .slice(0, MAX_RECENT_SHOP_VIEWS)
    },

    clear() {
      this.customerId = null
      this.productIds = []
    },
  },
})
