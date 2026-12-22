import { computed, getCurrentInstance, onMounted, onScopeDispose, ref, watch, type Ref } from 'vue'
import type { Pinia } from 'pinia'
import type { PublicAffiliateOffer } from '../../../public-data'
import { useSession } from '../../../stores/session'
import { api } from '../../../adapters/http/api'
import { filterAffiliateOffers, type AffiliateMarket } from './affiliate-search'

interface AffiliateCollection {
  favorite_ids: number[]
  recent_ids: number[]
  alert_ids: number[]
  offers?: PublicAffiliateOffer[]
}

type OfferAction = 'save' | 'unsave' | 'view' | 'subscribe' | 'unsubscribe'
type CollectionAction = { action: 'clear' } | { action: OfferAction; offer_id: number }

const emptyCollection = (): AffiliateCollection => ({ favorite_ids: [], recent_ids: [], alert_ids: [] })

export function isCollectableAffiliateOffer(offer: PublicAffiliateOffer, market: AffiliateMarket): offer is PublicAffiliateOffer & { id: number } {
  return !offer.is_sample && offer.type === market && (offer.state === undefined || offer.state === 'published')
    && typeof offer.id === 'number' && Number.isSafeInteger(offer.id) && offer.id > 0
}

export function groupRelatedOffers(offers: PublicAffiliateOffer[], market: AffiliateMarket, categoryKey: (category: string) => string) {
  const groups = new Map<string, PublicAffiliateOffer[]>()
  for (const offer of filterAffiliateOffers(offers)) {
    if (!isCollectableAffiliateOffer(offer, market)) continue
    const key = categoryKey(offer.category)
    if (!key) continue
    const group = groups.get(key) ?? []
    // Each card needs at most four neighbors even if its own ID is among the first five.
    if (group.length < 5) group.push(offer)
    groups.set(key, group)
  }
  return groups
}

export function useAffiliateCollection(market: Readonly<Ref<AffiliateMarket>>) {
  const pinia: Pinia | undefined = getCurrentInstance()?.appContext.config.globalProperties.$pinia
  const session = pinia ? useSession(pinia) : undefined
  const mounted = ref(false)
  const customer = computed(() => mounted.value && session?.account?.role === 'customer' ? session.account : null)
  const collection = ref(emptyCollection())
  const ready = ref(false)
  const failed = ref(false)
  const queued = ref(0)
  const busy = computed(() => queued.value > 0)
  let version = 0
  let queue = Promise.resolve()

  function request(change?: CollectionAction) {
    const account = customer.value
    if (!account) return
    const type = market.value
    const csrf = account.csrf
    const requestVersion = version
    queued.value += 1
    queue = queue.then(async () => {
      if (version !== requestVersion) return
      try {
        const current = change
          ? await api<AffiliateCollection>('affiliate/collection', { body: { type, ...change }, csrf })
          : await api<AffiliateCollection>(`affiliate/collection?type=${type}`)
        if (version !== requestVersion) return
        collection.value = current
        ready.value = true
        failed.value = false
      } catch {
        if (version === requestVersion) failed.value = true
      } finally {
        if (version === requestVersion) queued.value -= 1
      }
    })
    return queue
  }

  function act(action: OfferAction, offer: PublicAffiliateOffer) {
    if (!isCollectableAffiliateOffer(offer, market.value)) return
    if (action !== 'view' && (!ready.value || busy.value || failed.value)) return
    if (action === 'subscribe' && !collection.value.favorite_ids.includes(offer.id)) return
    return request({ action, offer_id: offer.id })
  }

  watch([() => customer.value?.id, () => customer.value?.csrf, market], () => {
    version += 1
    queue = Promise.resolve()
    queued.value = 0
    collection.value = emptyCollection()
    ready.value = false
    failed.value = false
    request()
  }, { flush: 'sync' })
  onMounted(() => { mounted.value = true })
  onScopeDispose(() => { version += 1 })

  return {
    customer, collection, ready, busy, failed, act,
    reload: () => { if (!busy.value) request() },
    clear: () => {
      if (ready.value && !busy.value && !failed.value && collection.value.recent_ids.length) request({ action: 'clear' })
    },
  }
}
