<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ChevronRight, Clock3 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { usePublicData } from '../../../public-data'
import { api, type Game } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import { syncLabel, syncedPackagesLabel, unavailableLabel } from '../../../services/sample-label'
import { useSession } from '../../../stores/session'
import GameDetailWorkspace from '../../reference-review/preview/PreviewGameDetail.vue'

const session = useSession()
const snapshot = usePublicData()
const route = useRoute()
const { locale } = useI18n()
const termSync = computed(() => snapshot.value?.catalog.term_sync)
const detail = computed(() => snapshot.value?.detail as (Pick<Game, 'id' | 'name' | 'description' | 'packages'> & { synced_packages?: number | null }) | undefined)
const relatedOffers = computed(() => snapshot.value?.catalog.games ?? [])
const selection = ref<number | null>(null)
const packageFromHash = computed(() => {
  const packageId = /^#package-(\d+)$/.exec(route.hash)?.[1]
  return detail.value?.packages.find(item => String(item.id) === packageId)?.id
})
watch([detail, packageFromHash], ([current, anchored]) => {
  selection.value = anchored ?? current?.packages[0]?.id ?? null
}, { immediate: true })
const follows = ref<string[] | null>(null)
const followPending = ref(false)
const followError = ref('')
const following = computed(() => follows.value?.includes(detail.value?.name.toLowerCase() ?? '') ?? false)

async function focusPackageAnchor() {
  if (!route.hash || !detail.value) return
  const currentHash = route.hash
  const packageId = packageFromHash.value
  if (packageId === undefined) return
  await nextTick()
  if (route.hash !== currentHash || packageFromHash.value !== packageId) return
  const list = document.getElementById('game-package-list')
  const target = document.getElementById(`package-${packageId}`)
  if (list?.contains(target) && target instanceof HTMLElement) target.focus()
}

async function loadFollows() {
  const account = session.account
  follows.value = null; followError.value = ''
  if (account?.role !== 'customer') return
  try {
    const result = await api<{ games: string[] }>('market/follows')
    if (session.account === account) follows.value = result.games
  } catch (failure) {
    if (session.account === account) followError.value = (failure as Error).message
  }
}
async function toggleFollow() {
  const account = session.account
  if (!detail.value || !account || followPending.value) return
  followPending.value = true; followError.value = ''
  try {
    await api('market/follows', { body: { game: detail.value.name, enabled: !following.value }, csrf: account.csrf })
    if (session.account === account) await loadFollows()
  } catch (failure) { followError.value = (failure as Error).message }
  finally { followPending.value = false }
}
onMounted(loadFollows)
onMounted(() => watch([() => route.hash, detail], () => { void focusPackageAnchor() }, { immediate: true }))
watch(() => session.account?.id, loadFollows)
</script>

<template>
  <section class="game-detail-page" :data-game-id="detail?.id">
    <GameDetailWorkspace v-if="detail" storefront :show-preview-link="!!termSync && !!detail.packages.length"
      :game="{ id: detail.id, name: detail.name, price: null }" :detail="detail" :games="relatedOffers" packages-state="ready"
      uid="" payment="test-wallet" v-model:package-id="selection">
      <template #banner-actions>
        <button v-if="follows" type="button" class="detail-follow" :aria-pressed="following" :disabled="followPending" @click="toggleFollow">
          {{ $t(following ? 'notifications.unfollow' : 'notifications.follow') }}
        </button>
      </template>
      <template #game-metadata>
        <p v-if="termSync?.at" class="detail-sync">
          <Clock3 :size="15" aria-hidden="true" />
          {{ syncLabel(locale) }} <time :datetime="termSync.at">{{ thaiDate(termSync.at) }}</time>
        </p>
        <p v-if="followError" role="alert">{{ followError }}</p>
      </template>
      <template #no-packages>
        <p role="status" :class="{ 'synced-package-status': (detail.synced_packages ?? 0) > 0 }">{{ (detail.synced_packages ?? 0) > 0 ? syncedPackagesLabel(locale, detail.synced_packages!) : termSync ? unavailableLabel(locale) : $t('gameDetail.001') }}</p>
      </template>
      <template #summary-actions>
        <LocaleLink v-if="termSync && detail.packages.length" class="detail-package-return"
          :to="{ path: '/games', query: { game: detail.id }, hash: route.hash }">
          {{ $t('storefront.014') }} <ChevronRight :size="17" aria-hidden="true" />
        </LocaleLink>
        <LocaleLink v-if="!termSync && detail.packages.length && session.account?.role === 'customer'"
          class="detail-package-return" :to="{ path: '/games', query: { game: detail.id }, hash: route.hash }">{{ $t('common.cta') }} · {{ $t('common.testWallet') }}</LocaleLink>
        <LocaleLink v-else-if="!termSync && detail.packages.length && !session.account" class="detail-package-return"
          :to="{ path: '/login', query: { game: detail.id }, hash: route.hash.startsWith('#package-') ? route.hash : undefined }">{{ $t('common.login') }} · {{ $t('common.testWallet') }}</LocaleLink>
      </template>
    </GameDetailWorkspace>
    <p v-else role="alert">{{ $t('common.loadError') }}</p>
  </section>
</template>

<style scoped>
.game-detail-page { min-inline-size: 0; overflow-wrap: anywhere; }
.detail-sync { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; font-size: .78rem; }
.detail-sync svg { color: var(--link); flex: none; }
.detail-follow { min-block-size: 2.5rem; }
.detail-package-return { display: inline-flex; align-items: center; gap: .3rem; min-block-size: 2.75rem; font-weight: 650; }
.synced-package-status { color: var(--link); font-size: .88rem; font-weight: 650; }
</style>
