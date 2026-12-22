<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import PreviewShell from './PreviewShell.vue'
import PreviewContents from './PreviewContents.vue'
import { marketSections, type PreviewCatalogState } from './market-data'
import { customerSections } from './customer-data'
import { adminSections } from './admin-data'
import { contentSections } from './content-data'
import type { GameArtSource } from '../../game-topup/services/game-art'
import { v49Screens } from '../v49/screen-registry'

interface Game extends GameArtSource { name: string; price: number | null; source?: string }

const Marketplace = defineAsyncComponent(() => import('./PreviewMarkets.vue'))
const MembershipWorkspace = defineAsyncComponent(() => import('../../admin/components/MembershipWorkspace.vue'))
const Classifieds = defineAsyncComponent(() => import('../../game-accounts/components/GameAccountClassifieds.vue'))
const Social = defineAsyncComponent(() => import('./PreviewSocial.vue'))
const UtilityMarket = defineAsyncComponent(() => import('../v49/V49UtilityMarket.vue'))
const V49WorkflowScreen = defineAsyncComponent(() => import('../v49/V49WorkflowScreen.vue'))
const AuthSecurity = defineAsyncComponent(() => import('./PreviewAuthSecurity.vue'))
const Customer = defineAsyncComponent(() => import('./PreviewCustomer.vue'))
const MyAccount = defineAsyncComponent(() => import('../../customer/MyAccount.vue'))
const Admin = defineAsyncComponent(() => import('./PreviewAdmin.vue'))
const route = useRoute()
const home = { id: 'home', label: 'หน้าหลัก', pages: [{ id: 'overview', label: 'ภาพรวม' }] }
const sections = [home, ...marketSections, ...customerSections, ...adminSections, ...contentSections]
const selected = computed(() => sections.find(item => item.id === route.params.section) || home)
const page = computed(() => selected.value.pages.find(item => item.id === route.params.page)?.id || selected.value.pages[0]?.id || '')
const membershipMode = computed(() => page.value === 'details' || page.value === 'compare' ? page.value : 'catalog')
const membershipPlan = computed(() => {
  if (typeof route.query.plan === 'string') return route.query.plan
  if (route.query.item === 'member-sample-2') return 'hbo-hd'
  if (route.query.item === 'member-sample-3') return 'hbo-monthly'
  return undefined
})
const workflowScreen = computed(() => {
  const missingPages = new Set(['games/uid-guide', 'games/review', 'games/processing', 'games/success', 'games/failed', 'social/hub', 'accounts/report', 'gear/offers'])
  const key = `${selected.value.id}/${page.value}`
  return missingPages.has(key) ? v49Screens.find(screen => screen.section === selected.value.id && screen.page === page.value) : undefined
})
const unifiedAccount = computed(() => selected.value.id === 'customer' && ['dashboard', 'profile', 'security', 'preferences', 'privacy'].includes(page.value))
const games = shallowRef<Game[]>([])
const catalogState = shallowRef<PreviewCatalogState>('loading')
let catalogRequestActive = false

async function loadPublicGames() {
  if (catalogRequestActive || catalogState.value === 'ready') return
  catalogRequestActive = true
  catalogState.value = 'loading'
  try {
    const response = await fetch('/api/v1/market/catalog', { credentials: 'omit', cache: 'no-store' })
    if (!response.ok) throw new Error('Catalog unavailable')
    const payload: { games?: Game[] } = await response.json()
    if (!Array.isArray(payload.games)) throw new Error('Catalog payload unavailable')
    games.value = payload.games
    catalogState.value = 'ready'
  } catch {
    catalogState.value = 'error'
  } finally {
    catalogRequestActive = false
  }
}

watch(selected, ({ id }) => {
  if (typeof window !== 'undefined' && ['home', 'games'].includes(id)) void loadPublicGames()
}, { immediate: true })
</script>

<template>
  <PreviewShell :section="selected.id" :page="page" :sections="sections" :unified-account="unifiedAccount">
    <KeepAlive>
      <V49WorkflowScreen v-if="workflowScreen" :screen="workflowScreen" />
      <Social v-else-if="selected.id === 'social'" :page="page" />
      <UtilityMarket v-else-if="selected.id === 'mobile' || selected.id === 'prepaid'" :market="selected.id" :page="page" />
      <Classifieds v-else-if="selected.id === 'accounts'" :preview-page="page" />
      <MembershipWorkspace v-else-if="selected.id === 'memberships'" preview :mode="membershipMode" :initial-plan="membershipPlan" />
      <Marketplace v-else-if="marketSections.some(item => item.id === selected.id)" :section="selected.id" :page="page" :games="games" :catalog-state="catalogState" @retry-catalog="loadPublicGames" />
      <AuthSecurity v-else-if="selected.id === 'customer' && page === 'verification'" />
      <MyAccount v-else-if="unifiedAccount" preview />
      <Customer v-else-if="selected.id === 'customer'" :page="page" />
      <Admin v-else-if="selected.id === 'admin'" :page="page" />
      <PreviewContents v-else :section="selected.id" :page="page" :games="games" :catalog-state="catalogState" @retry-catalog="loadPublicGames" />
    </KeepAlive>
  </PreviewShell>
</template>
