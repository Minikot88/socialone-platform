<script setup lang="ts">
import { useDuplicateGameNames } from '../services/game-name-index'
import { matchesGameQuery } from '../services/game-catalog-search'
import './topup-selector.css'
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Check, ChevronRight, CircleAlert, Gamepad2, PackageOpen, Search, ShieldCheck, UserRound, Zap } from 'lucide-vue-next'

import { api, money } from '../services/api'
import type { Game } from '../services/api'
import { revealFocusedGame } from '../services/game-rail'
import PublicCatalog from './PublicCatalog.vue'
import { usePublicData, type PublicData } from '../public-data'
import { useSession } from '../stores/session'
import MediaCover from '../components/MediaCover.vue'
import MarketHero from '../components/MarketHero.vue'

const session = useSession()
const snapshot = usePublicData()
const catalogFallback = shallowRef<PublicData['catalog']>()
const termSync = computed(() => (snapshot.value?.catalog ?? catalogFallback.value)?.term_sync)
const games = ref<Game[]>([])
const expanded = ref(false)
const checkout = ref<HTMLElement>()
const route = useRoute()
const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
const picked = ref<Game>()
const packageId = ref<number | ''>('')
const uid = ref('')
const coupon = ref('')
const status = ref('')
const error = ref('')
const pending = ref(false)
const loading = ref(true)
const fixtureMode = ref(false)
const review = ref<{ package_id: number; uid: string; coupon: string; total: number; reference: string }>()
const checkoutStep = computed(() => pending.value || review.value ? 3 : uid.value.trim() ? 2 : 1)
const banner = computed(() => picked.value?.assets?.find(asset => asset.role === 'banner'))
let selectionRevision = 0
const filtered = computed(() => games.value.filter(game => matchesGameQuery(game.name, search.value)))
const isDuplicateGame = useDuplicateGameNames(games)
const mockCheckoutAvailable = computed(() => typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  && location.port === '18015' && fixtureMode.value && !termSync.value)

onMounted(async () => {
  try {
    if (!snapshot.value) catalogFallback.value = await api<PublicData['catalog']>('market/catalog').catch(() => undefined)
    if (termSync.value) return
    games.value = (await api<{ games: Game[] }>('game-store')).games
    fixtureMode.value = document.documentElement.dataset.fixtures === 'true'
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    loading.value = false
  }
})

watch([picked, packageId, uid, coupon], () => {
  selectionRevision++
  review.value = undefined
}, { flush: 'sync' })
const requestedGame = computed(() => typeof route.query.game === 'string' ? route.query.game : '')
const requestedPackage = computed(() => requestedGame.value ? /^#package-(\d+)$/.exec(route.hash)?.[1] : undefined)
watch([games, requestedGame, requestedPackage], ([catalog, id, linkedPackage]) => {
  if (!id) {
    const first = filtered.value.find(item => item.packages.length)
    if (first && !picked.value) pick(first)
    return
  }
  const game = catalog.find(item => String(item.id) === id && item.packages.length)
  if (game) {
    pick(game, linkedPackage)
  } else {
    picked.value = undefined
    packageId.value = ''
    review.value = undefined
  }
})

function selectGame(game: Game) {
  if (picked.value?.id !== game.id) pick(game)
  if (expanded.value) {
    expanded.value = false
    void nextTick(() => checkout.value?.focus())
  }
}

function pick(game: Game, linkedPackage?: string) {
  if (picked.value?.id !== game.id) uid.value = ''
  picked.value = game
  const selectedPackage = linkedPackage
    ? game.packages.find(item => String(item.id) === linkedPackage)
    : game.packages[0]
  packageId.value = selectedPackage?.id ?? ''
  review.value = undefined
  status.value = ''
  error.value = ''
}

async function quote() {
  if (!mockCheckoutAvailable.value) return
  if (!packageId.value || pending.value) return
  const revision = selectionRevision
  error.value = ''
  status.value = ''
  pending.value = true
  try {
    const requested = { package_id: packageId.value, coupon: coupon.value.trim(), uid: uid.value }
    const price = await api<{ total: number }>('game-quote', {
      body: requested,
      csrf: session.account?.csrf,
    })
    if (revision !== selectionRevision) return
    review.value = { ...requested, total: price.total, reference: crypto.randomUUID() }
  } catch (failure) {
    if (revision === selectionRevision) error.value = (failure as Error).message
  } finally {
    pending.value = false
  }
}

async function confirmOrder() {
  if (!mockCheckoutAvailable.value) return
  if (!review.value || pending.value) return
  pending.value = true
  error.value = ''
  try {
    const { total, ...confirmed } = review.value
    const order = await api<{ id: number }>('game-order', {
      body: { ...confirmed, expected_total: total, mode: 'MOCK' },
      csrf: session.account?.csrf,
    })
    status.value = 'บันทึกรายการเติมเกมจำลอง #' + order.id
    review.value = undefined
    uid.value = ''
    await session.refresh()
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <MarketHero class="topup-hero" market="games" :title="$t('common.games')"
    :description="mockCheckoutAvailable ? $t('games.001') : undefined"
    :trust="mockCheckoutAvailable ? [{ icon: Zap, label: $t('games.002') }, { icon: ShieldCheck, label: $t('games.003') }]
      : termSync ? [{ icon: CircleAlert, label: $t('games.010') }] : undefined" />
  <PublicCatalog v-if="termSync" domain="games" signed-in :catalog-fallback="catalogFallback" />
  <p v-else-if="loading" role="status">{{ $t('ui.loadingGames') }}</p>
  <template v-else-if="!mockCheckoutAvailable">
    <div class="topup-unavailable" role="status"><CircleAlert :size="21" aria-hidden="true" /><p>{{ $t('games.010') }}</p></div>
    <PublicCatalog v-if="!fixtureMode && snapshot?.fixtures === false && snapshot.catalog.games.some(game => game.source === 'live')" domain="games" signed-in />
  </template>
  <template v-else>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="requestedGame && !picked && !error" role="status">{{ $t('games.004') }}</p>
    <p v-if="status" role="status">{{ status }} · <LocaleLink to="/game-history">{{ $t('games.005') }}</LocaleLink></p>
    <div v-if="games.length" class="topup-chooser">
      <div class="catalog-tools">
        <label><Search :size="18" aria-hidden="true" /><span class="sr-only">{{ $t('ui.searchGames') }}</span><input v-model="search" type="search" :placeholder="$t('ui.searchGames')"></label>
      </div>
      <div class="section-heading topup-game-heading">
        <h2><Gamepad2 aria-hidden="true" />{{ $t('common.cta') }}</h2>
        <button v-if="filtered.length > 1" type="button" :aria-expanded="expanded" aria-controls="fixture-games" @click="expanded = !expanded">
          {{ expanded ? $t('common.close') : $t('ui.viewAll') }} <ChevronRight :size="17" aria-hidden="true" />
        </button>
      </div>
      <p v-if="!filtered.length" role="status">{{ $t('ui.noGames') }}</p>
      <section v-else id="fixture-games" class="game-options" :class="{ expanded }" :aria-label="$t('common.games')" @focusin="revealFocusedGame">
        <article v-for="game in filtered" :key="game.id" class="topup-game-card">
          <button type="button" :disabled="pending || !game.packages.length" :aria-pressed="picked?.id === game.id" @click="selectGame(game)">
            <div class="topup-game-icon">
              <MediaCover class="topup-game-cover" :src="game.image" :alt="game.image_alt" :title="game.name"
                :credit="game.image_credit" variant="game" :sizes="expanded ? 'auto, (max-width: 540px) 46vw, 11rem' : 'auto, (max-width: 680px) 4rem, 7rem'" compact-missing />
              <Gamepad2 class="topup-cover-fallback" aria-hidden="true" />
              <Check v-if="picked?.id === game.id" class="chosen" aria-hidden="true" />
            </div>
            <strong dir="auto">{{ game.name }}</strong>
            <small v-if="isDuplicateGame(game.name)" dir="auto">#{{ game.id }}<template v-if="game.category"> · {{ game.category }}</template></small>
            <small v-if="game.packages.length">{{ $t('common.fromPrice') }} {{ money(Math.min(...game.packages.map(item => item.retail))) }}</small>
            <small v-else>{{ $t('gameDetail.001') }}</small>
          </button>
        </article>
      </section>
    </div>
    <p v-else-if="!error">{{ $t('gameDetail.001') }}</p>
    <div v-if="picked && mockCheckoutAvailable" class="topup-flow">
      <ol class="topup-steps" role="list" :aria-label="$t('common.guides')">
        <li :aria-current="checkoutStep === 1 ? 'step' : undefined"><span class="topup-step-number" aria-hidden="true">1</span><UserRound aria-hidden="true" />{{ $t('ui.playerUid') }}</li>
        <li :aria-current="checkoutStep === 2 ? 'step' : undefined"><span class="topup-step-number" aria-hidden="true">2</span><PackageOpen aria-hidden="true" />{{ $t('storefront.014') }}</li>
        <li :aria-current="checkoutStep === 3 ? 'step' : undefined"><span class="topup-step-number" aria-hidden="true">3</span><Zap aria-hidden="true" />{{ $t('games.007') }}</li>
      </ol>
      <section ref="checkout" class="surface checkout-panel topup-panel" tabindex="-1" aria-labelledby="selected-game">
        <header class="topup-game-summary" :class="{ 'has-summary-banner': banner }">
          <MediaCover v-if="picked.image || !banner" class="mini-cover topup-summary-cover" :src="picked.image" :alt="picked.image_alt" :title="picked.name"
            :credit="picked.image_credit" variant="game" sizes="auto, 6rem" compact-missing />
          <div class="topup-summary-copy">
            <h2 id="selected-game" dir="auto">{{ picked.name }}</h2>
            <small v-if="isDuplicateGame(picked.name)" dir="auto">#{{ picked.id }}<template v-if="picked.category"> · {{ picked.category }}</template></small>
            <p v-if="picked.description" dir="auto">{{ picked.description }}</p>
          </div>
          <MediaCover v-if="banner" class="topup-summary-banner" :src="banner.url" :alt="banner.alt" :title="picked.name"
            :credit="banner.owner_name" variant="banner" sizes="auto, (max-width: 680px) 85vw, 22rem" compact-missing />
        </header>
        <form @submit.prevent="quote">
          <fieldset :disabled="pending" class="checkout-fields topup-fieldset">
            <div class="player-fields">
              <label>
                <span class="topup-step-label"><span class="topup-step-number" aria-hidden="true">1</span>{{ $t('ui.playerUid') }}</span>
                <span class="player-uid-control">
                  <UserRound :size="17" aria-hidden="true" />
                  <input v-model="uid" required maxlength="50" autocomplete="off">
                </span>
              </label>
              <label>{{ $t('ui.coupon') }}<input v-model="coupon" maxlength="40" autocomplete="off"></label>
            </div>
            <fieldset class="topup-fieldset">
              <legend class="topup-step-label"><span class="topup-step-number" aria-hidden="true">2</span>{{ $t('storefront.014') }}</legend>
              <div id="topup-package-options" class="package-options">
                <div v-for="item in picked.packages" :key="item.id" class="topup-package">
                  <input :id="'topup-package-' + item.id" v-model="packageId" class="sr-only" type="radio" name="topup-package" :value="item.id" required>
                  <div class="topup-package-media">
                    <MediaCover v-if="item.image" :src="item.image" :alt="item.image_alt" :title="item.name" :credit="item.image_credit"
                      sizes="auto, (max-width: 540px) 45vw, 12rem" contain compact-missing />
                    <PackageOpen v-else :size="26" aria-hidden="true" />
                    <span class="topup-package-mark" aria-hidden="true"><Check :size="13" /></span>
                  </div>
                  <label :for="'topup-package-' + item.id">
                    <span dir="auto">{{ item.name }}</span>
                    <strong dir="auto">{{ money(item.retail) }}</strong>
                  </label>
                </div>
              </div>
            </fieldset>
            <label class="package-summary">{{ $t('ui.package') }}
              <select v-model="packageId" required>
                <option value="" disabled>{{ $t('storefront.014') }}</option>
                <option v-for="item in picked.packages" :key="item.id" :value="item.id">{{ item.name }} · {{ money(item.retail) }}</option>
              </select>
            </label>
            <div class="topup-actions">
              <button class="primary topup-primary-action" type="submit" :disabled="!packageId"><Zap :size="19" aria-hidden="true" />{{ $t('games.007') }}</button>
            </div>
          </fieldset>
        </form>
        <div v-if="review" class="topup-review" aria-live="polite">
          <h3>{{ $t('games.008') }}</h3>
          <p>{{ picked.packages.find(item => item.id === review?.package_id)?.name }} · UID {{ review.uid }} · {{ money(review.total) }}</p>
          <button type="button" class="primary" :disabled="pending" @click="confirmOrder">{{ $t('games.009') }}</button>
        </div>
      </section>
    </div>
  </template>
</template>

<style scoped>
.topup-unavailable { display: flex; align-items: center; gap: .75rem; margin-top: 1.25rem; border: 1px solid var(--border); border-radius: 1rem; padding: 1rem 1.15rem; color: var(--secondary); background: var(--surface-raised); box-shadow: var(--shadow-card); }
.topup-unavailable :deep(svg) { flex: 0 0 auto; color: var(--electric-strong); }
.topup-unavailable p { margin: 0; }
.checkout-fields { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
.player-fields { display: grid; gap: var(--space-grid); grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); align-items: end; }
.player-fields label, .package-summary { min-inline-size: 0; font-weight: 650; }
.player-fields label { display: grid; gap: .2rem; }
.player-uid-control { position: relative; display: grid; align-items: center; }
.player-uid-control svg { position: absolute; inset-inline-start: .75rem; color: var(--electric-strong); pointer-events: none; }
.player-uid-control input { inline-size: 100%; padding-inline-start: 2.3rem; }
.package-summary { display: flex; flex-wrap: wrap; align-items: center; }
.package-summary select { flex: 1 1 min(100%, 12rem); }
.catalog-tools input, .checkout-panel input:not([type="radio"]), .package-summary select { min-inline-size: 0; max-inline-size: 100%; }
.catalog-tools svg { flex: none; color: var(--electric-strong); }
.topup-review { display: grid; justify-items: start; gap: .5rem; padding: .75rem; border-radius: var(--radius-control); background: var(--surface-sunken); }
.topup-review :is(h3, p) { margin: 0; }
</style>
