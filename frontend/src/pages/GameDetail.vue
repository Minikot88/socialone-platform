<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ChevronRight, Clock3 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { usePublicData } from '../public-data'
import { api, money, type Game } from '../services/api'
import { thaiDate } from '../services/market'
import { syncLabel, syncedPackagesLabel, unavailableLabel } from '../services/sample-label'
import { useSession } from '../stores/session'
import MediaCover from '../components/MediaCover.vue'
import MediaGallery from '../components/MediaGallery.vue'

const session = useSession()
const snapshot = usePublicData()
const route = useRoute()
const { locale } = useI18n()
const termSync = computed(() => snapshot.value?.catalog.term_sync)
const detail = computed(() => snapshot.value?.detail as (Pick<Game, 'id' | 'name' | 'description' | 'packages' | 'image' | 'assets' | 'image_alt' | 'image_credit'> & { synced_packages?: number | null }) | undefined)
const banner = computed(() => detail.value?.assets?.find(a => a.role === 'banner'))
const logo = computed(() => detail.value?.assets?.find(a => ['logo','icon'].includes(a.role)))
const gallery = computed(() => detail.value?.assets?.filter(a => ['gallery','character','screenshot','currency'].includes(a.role)))
const follows = ref<string[] | null>(null)
const followPending = ref(false)
const followError = ref('')
const following = computed(() => follows.value?.includes(detail.value?.name.toLowerCase() ?? '') ?? false)

async function focusPackageAnchor() {
  if (!route.hash || !detail.value) return
  const currentHash = route.hash
  const packageId = /^#package-(\d+)$/.exec(currentHash)?.[1]
  if (!packageId || !detail.value.packages.some(item => String(item.id) === packageId)) return
  await nextTick()
  if (route.hash !== currentHash || !detail.value?.packages.some(item => String(item.id) === packageId)) return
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
  <section class="game-detail-page">
    <template v-if="detail">
      <header class="detail-header">
        <MediaCover class="detail-cover" :src="detail.image" :alt="detail.image_alt" :title="detail.name"
          :credit="detail.image_credit" variant="game" sizes="auto, 7.5rem" compact-missing />
        <div>
          <h1>{{ detail.name }}</h1>
          <p v-if="termSync?.at" class="detail-sync">
            <Clock3 :size="16" aria-hidden="true" />
            {{ syncLabel(locale) }} <time :datetime="termSync.at">{{ thaiDate(termSync.at) }}</time>
          </p>
        </div>
      </header>
      <MediaCover v-if="banner" class="detail-banner" :src="banner.url" :alt="banner.alt" :title="detail.name"
        :credit="banner.owner_name" :kind="$t('realContent.roles.banner')" variant="banner" sizes="auto, (max-width: 640px) 90vw, 58rem" compact-missing />
      <MediaCover v-if="logo" class="detail-logo" :src="logo.url" :alt="logo.alt" :title="detail.name"
        :credit="logo.owner_name" sizes="auto, 10rem" contain compact-missing />
      <p v-if="detail.description">{{ detail.description }}</p>
      <button v-if="follows" type="button" :aria-pressed="following" :disabled="followPending" @click="toggleFollow">
        {{ $t(following ? 'notifications.unfollow' : 'notifications.follow') }}
      </button>
      <p v-if="followError" role="alert">{{ followError }}</p>
      <LocaleLink v-if="termSync && detail.packages.length" class="detail-package-return"
        :to="{ path: '/games', query: { game: detail.id }, hash: route.hash }">
        {{ $t('storefront.014') }} <ChevronRight :size="17" aria-hidden="true" />
      </LocaleLink>
      <h2 v-if="detail.packages.length" id="game-package-heading" class="detail-packages-heading">{{ $t('storefront.014') }}</h2>
      <ul v-if="detail.packages.length" id="game-package-list" class="package-list" aria-labelledby="game-package-heading">
        <li v-for="item in detail.packages" :id="`package-${item.id}`" :key="item.id" tabindex="-1">
          <MediaCover v-if="item.image" class="max-w-32" :src="item.image" :alt="item.image_alt" :title="item.name"
            :credit="item.image_credit" sizes="auto, 8rem" contain compact-missing />
          <span>{{ item.name }}</span><strong>{{ money(item.retail) }}</strong>
        </li>
      </ul>
      <p v-else role="status" :class="{ 'synced-package-status': (detail.synced_packages ?? 0) > 0 }">{{ (detail.synced_packages ?? 0) > 0 ? syncedPackagesLabel(locale, detail.synced_packages!) : termSync ? unavailableLabel(locale) : $t('gameDetail.001') }}</p>
      <MediaGallery :assets="gallery" :title="detail.name" />
      <LocaleLink v-if="!termSync && detail.packages.length && session.account?.role === 'customer'"
        :to="{ path: '/games', query: { game: detail.id }, hash: route.hash }">{{ $t('common.cta') }} · {{ $t('common.testWallet') }}</LocaleLink>
      <LocaleLink v-else-if="!termSync && detail.packages.length && !session.account"
        :to="{ path: '/login', query: { game: detail.id }, hash: route.hash.startsWith('#package-') ? route.hash : undefined }">{{ $t('common.login') }} · {{ $t('common.testWallet') }}</LocaleLink>
    </template>
    <p v-else role="alert">{{ $t('common.loadError') }}</p>
  </section>
</template>

<style scoped>
.game-detail-page { display: grid; gap: var(--space-grid); grid-template-columns: minmax(0, 1fr); overflow-wrap: anywhere; }
.detail-header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-grid); padding: var(--space-panel); border-radius: var(--radius-card); color: #f3f7ff; background: radial-gradient(ellipse at 90% 0, #2563eb66, transparent 58%), var(--navy); }
.detail-header > div:last-child { flex: 1 1 9rem; min-inline-size: 0; }
.detail-header h1 { margin: 0; color: inherit; font-size: clamp(1.35rem, 3vw, 2rem); }
.detail-banner { max-inline-size: min(100%, 40rem); border-radius: var(--radius-card); }
.detail-cover { inline-size: clamp(4rem, 12vw, 7.5rem); border-radius: var(--radius-control); }
.detail-cover.media-cover--compact { order: 1; flex: 0 1 7.5rem; inline-size: min(100%, 7.5rem); max-inline-size: min(100%, 7.5rem); }
.detail-logo { max-inline-size: min(100%, 8rem); }
.game-detail-page > p { margin: 0; max-inline-size: 72ch; color: var(--secondary); }
.detail-sync { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; margin: .2rem 0 0; font-size: .85rem; }
.detail-sync svg { color: #9feaff; }
.game-detail-page > button, .game-detail-page > a { justify-self: start; display: inline-flex; align-items: center; min-block-size: var(--control-min-size); max-inline-size: 100%; white-space: normal; }
.detail-package-return { align-items: center; gap: .4rem; border-radius: var(--radius-control); padding: .7rem 1rem; color: #fff; font-weight: 700; text-decoration: none; background: linear-gradient(#146add, #174ac9); box-shadow: var(--shadow-card); }
.detail-package-return:focus-visible { outline: 3px solid var(--electric-strong); outline-offset: 3px; }
.detail-packages-heading { margin: 0; font-size: clamp(1.05rem, 2vw, 1.35rem); }
.game-detail-page .package-list { grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); margin: 0; }
.game-detail-page .package-list li { min-inline-size: 0; align-items: center; background: var(--surface-raised); border-color: var(--border); scroll-margin-block-start: clamp(3rem, 12vh, 5rem); }
.game-detail-page .package-list li > span { flex: 1 1 6rem; min-inline-size: 0; }
.game-detail-page .synced-package-status { color: var(--electric-strong); font-size: .88rem; font-weight: 650; }
</style>
