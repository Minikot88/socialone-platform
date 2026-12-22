<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api, money } from '../../../adapters/http/api'
import type { Catalog } from '../../../services/market'
import { sampleLabel } from '../../../services/sample-label'
import GameTypographyCover from '../../game-topup/components/GameTypographyCover.vue'
import { usePublicData } from '../../../public-data'
import { useSession } from '../../../stores/session'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ page: 'wishlist' | 'followedGames' }>()
const { locale } = useI18n()
const session = useSession()
const publicData = usePublicData()
const customerId = computed(() => session.account?.role === 'customer' ? session.account.id : null)
const products = ref<Catalog['products']>([])
const wishlist = ref<number[]>([])
const followed = ref<string[]>([])
const games = ref<{ id: number; name: string }[]>([])
const selected = ref('')
const busy = ref(false)
const ready = ref(false)
type Change = { route: string; body: { enabled: boolean; game?: string } }
const failure = ref<Change | 'read'>()
let revision = 0
const nameFor = (name: string) => games.value.find(game => game.name.toLowerCase() === name.toLowerCase())
const options = computed(() => games.value.filter(game => !followed.value.includes(game.name.toLowerCase())))
const savedItems = computed(() => {
  const published = new Map(products.value.map(item => [item.id, item]))
  return wishlist.value.map(id => ({ id, product: published.get(id) }))
})
async function update(change?: Change) {
  if (busy.value || customerId.value === null) return
  const current = revision
  busy.value = true
  failure.value = undefined
  try {
    if (change) {
      await api(change.route, { body: change.body, csrf: session.account?.csrf })
      if (current !== revision) return
      // A confirmed write must never be replayed if the following read fails.
      change = undefined
      selected.value = ''
    }
    ready.value = false
    if (props.page === 'wishlist') {
      const items = await api<{ ids: number[]; products: Catalog['products'] }>('shop/wishlist')
      if (current !== revision) return
      wishlist.value = items.ids
      products.value = items.products
    } else {
      const [list, catalog] = await Promise.all([
        api<{ games: string[] }>('market/follows'),
        api<{ games: typeof games.value }>('game-store').catch(() => null),
      ])
      if (current !== revision) return
      followed.value = list.games
      const verifiedSnapshot = publicData.value?.catalog
      if (verifiedSnapshot?.term_sync && verifiedSnapshot.games.length) {
        games.value = verifiedSnapshot.games
      } else if (catalog?.games.length) {
        games.value = catalog.games
      } else {
        const syncedCatalog = await api<{ games: typeof games.value; term_sync?: unknown }>('market/catalog').catch(() => null)
        if (current !== revision) return
        games.value = syncedCatalog?.term_sync ? syncedCatalog.games : []
        if (!syncedCatalog || (!syncedCatalog.term_sync && !catalog)) failure.value = 'read'
      }
    }
    ready.value = true
  } catch {
    if (current === revision) failure.value = change ?? 'read'
  } finally {
    if (current === revision) busy.value = false
  }
}
function changeFollow(game: string, enabled: boolean) {
  if (game) void update({ route: 'market/follows', body: { game, enabled } })
}
function remove(id: number) {
  void update({ route: 'shop/products/' + id + '/wishlist', body: { enabled: false } })
}
function reset() {
  revision++
  failure.value = undefined
  busy.value = false
  ready.value = false
  selected.value = ''
  wishlist.value = []
  products.value = []
  followed.value = []
  games.value = []
  void update()
}
onMounted(reset)
watch([customerId, () => session.account?.csrf, () => props.page], reset, { flush: 'sync' })
watch(selected, () => {
  if (failure.value !== 'read' && failure.value?.body.enabled) failure.value = undefined
})
onBeforeUnmount(() => { revision++ })
</script>

<template>
  <div class="page-heading"><h1>{{ $t('customer.' + page) }}</h1></div>
  <p v-if="customerId === null" role="alert">{{ $t('customer.accountOnly') }}</p>
  <p v-else-if="failure" role="alert">
    {{ $t('customer.requestFailed') }}
    <button :disabled="busy" @click="update(failure === 'read' ? undefined : failure)">{{ $t('customer.retry') }}</button>
  </p>
  <p v-else-if="!ready" role="status">{{ $t('customer.loading') }}</p>
  <section v-if="ready && page === 'wishlist'" class="surface customer-saved-panel" :aria-busy="busy">
    <p v-if="!wishlist.length">{{ $t('customer.empty') }}</p>
    <ul v-else class="customer-list">
      <li v-for="{ id, product } in savedItems" :key="id">
        <div v-if="product" class="customer-saved-product">
          <LocaleLink :to="'/shop/' + product.sku">{{ product.name }}</LocaleLink>
          <span v-if="product.is_sample" class="sample-label">{{ sampleLabel(locale) }}</span>
          <strong>{{ money(product.price) }}</strong>
        </div>
        <span v-else>#{{ id }} · {{ $t('customer.unavailable') }}</span>
        <button :disabled="busy" :aria-label="$t('customer.remove') + ' ' + (product?.name || '#' + id)" @click="remove(id)">{{ $t('customer.remove') }}</button>
      </li>
    </ul>
    <LocaleLink to="/shop">{{ $t('customer.browseShop') }}</LocaleLink>
  </section>
  <section v-if="ready && page === 'followedGames'" class="surface customer-saved-panel" :aria-busy="busy">
    <form class="button-row customer-follow-form" @submit.prevent="changeFollow(selected, true)">
      <label>{{ $t('customer.chooseGame') }}
        <select v-model="selected" :disabled="busy || !options.length" required>
          <option value="">{{ $t('customer.chooseGame') }}</option>
          <option v-for="game in options" :key="game.id" :value="game.name">{{ game.name }}</option>
        </select>
      </label>
      <button :disabled="busy || !selected">{{ $t('customer.follow') }}</button>
    </form>
    <p v-if="!followed.length && failure !== 'read'">{{ $t('customer.empty') }}</p>
    <ul v-else-if="followed.length" class="customer-list"><li v-for="game in followed" :key="game">
      <LocaleLink v-if="nameFor(game)" class="customer-followed-game" :to="{ path: '/games', query: { game: nameFor(game)?.id } }">
        <GameTypographyCover class="customer-followed-cover" :name="nameFor(game)?.name ?? game" compact />
        <span>{{ nameFor(game)?.name }}</span>
      </LocaleLink>
      <span v-else>{{ game }}</span><button :disabled="busy" :aria-label="$t('customer.unfollow') + ' ' + (nameFor(game)?.name || game)" @click="changeFollow(game, false)">{{ $t('customer.unfollow') }}</button>
    </li></ul>
    <LocaleLink to="/games">{{ $t('common.marketTopup') }}</LocaleLink>
  </section>
</template>

<style scoped>
.customer-saved-panel { display: grid; gap: var(--space-grid); overflow-wrap: anywhere; }
.customer-saved-panel > p { margin: 0; }
.customer-saved-panel a { display: inline-flex; align-items: center; min-inline-size: var(--control-min-size); min-block-size: var(--control-min-size); max-inline-size: 100%; }
.customer-saved-panel > a { justify-self: start; }
.customer-saved-panel :is(a, button, select):focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
.customer-saved-panel .customer-list li { gap: .4rem var(--space-grid); padding-block: .5rem; }
.customer-saved-product { display: grid; justify-items: start; flex: 1 1 12rem; min-inline-size: 0; }
.sample-label { color: var(--secondary); font-size: .875rem; }
.customer-follow-form { gap: var(--space-grid); }
.customer-follow-form select { inline-size: 100%; }
.customer-followed-game { gap: .55rem; }
.customer-followed-cover { inline-size: 4.8rem; flex: 0 0 4.8rem; }
</style>
