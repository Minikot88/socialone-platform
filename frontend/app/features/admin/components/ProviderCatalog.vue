<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import SocialCatalogAdmin from './SocialCatalogAdmin.vue'
const session = useSession()
interface Package { id: number; game_name: string; name: string; source: string; cost: string; retail: number; promotion: number | null; published: number }
const props = defineProps<{ providerAccess: boolean; catalogAccess: boolean }>()
const social = ref<{ read_enabled: boolean; count: number; categories: number; balance: { balance: string; currency: string; checked: string }[]; sync: { id: number; action: string; outcome: string; created: string }[] }>()
const packages = ref<Package[]>([])
const catalogFresh = ref(false)
const query = ref('')
const page = ref(0)
const pageSize = 100
const selectedPackageId = ref<number>()
const picked = computed(() => catalogFresh.value
  ? packages.value.find(item => item.id === selectedPackageId.value)
  : undefined)
const mode = ref('percentage')
const amount = ref(0)
const clearPromotion = ref(false)
const note = ref('')
const providerOrderId = ref('')
const orderAuthorized = ref(false)
const orderStatus = ref<string>()
async function inspectOrder() {
  if (busy.value || !orderAuthorized.value) return
  busy.value = true; error.value = ''
  try {
    const result = await api('market/staff/social-provider/order-status', { body: { order_id: providerOrderId.value, authorized: true }, csrf: session.account?.csrf })
    orderStatus.value = JSON.stringify(result)
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
const busy = ref(false)
const error = ref('')
const status = ref('')
const filteredPackages = computed(() => {
  const term = query.value.trim().toLocaleLowerCase()
  return packages.value.filter(p => [p.game_name, p.name].join(' ').toLocaleLowerCase().includes(term))
})
const pageCount = computed(() => Math.ceil(filteredPackages.value.length / pageSize))
const visible = computed(() => filteredPackages.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
watch(query, () => { page.value = 0 })
async function load() {
  catalogFresh.value = false
  const errors: string[] = []
  const results = await Promise.allSettled([
    props.providerAccess ? api('market/staff/social-provider') : Promise.resolve(undefined),
    props.catalogAccess ? api<{ packages: Package[] }>('admin/game-catalog') : Promise.resolve(undefined),
  ])
  if (props.providerAccess) {
    const result = results[0]
    if (result.status === 'fulfilled') social.value = result.value as typeof social.value
    else { social.value = undefined; errors.push((result.reason as Error).message) }
  }
  if (props.catalogAccess) {
    const result = results[1]
    if (result.status === 'fulfilled' && result.value) {
      packages.value = result.value.packages
      catalogFresh.value = true
      page.value = Math.min(page.value, Math.max(0, pageCount.value - 1))
    } else if (result.status === 'rejected') {
      packages.value = []
      errors.push((result.reason as Error).message)
    }
  }
  error.value = errors.join(' · ')
}
async function refresh() {
  if (busy.value) return
  busy.value = true
  try { await load() }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
onMounted(refresh)
async function send(path: string, body: object) {
  if (busy.value) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api(path, { body, csrf: session.account?.csrf })
    if (path === 'admin/game-price') clearPromotion.value = false
    await load()
    status.value = 'บันทึกแล้ว'
  }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
function savePackagePrice() {
  if (!picked.value || !window.confirm('บันทึกการเปลี่ยนแปลงราคาของแพ็กเกจนี้หรือไม่?')) return
  return send('admin/game-price', { id: picked.value.id, mode: mode.value, amount: Math.round(amount.value * 100), ...(clearPromotion.value ? { promotion: '' } : {}), confirmed: true })
}
</script>
<template>
  <SocialCatalogAdmin v-if="catalogAccess" :provider-access="providerAccess" :read-enabled="!!social?.read_enabled" />
  <section class="surface space-y-4">
    <h2>{{ $t('providerCatalog.001') }}</h2>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
    <button v-if="error && !social" type="button" data-test="retry-catalog" :disabled="busy" @click="refresh">{{ $t('ui.retry') }}</button>
    <template v-if="social">
      <h3>24Social · Live Read-Only</h3><p>{{ social.count }} {{ $t('providerCatalog.003') }} · {{ social.categories }} {{ $t('providerCatalog.004') }} {{ social.read_enabled ? $t('providerCatalog.005') : $t('common.close') }}</p>
      <p v-for="balance in social.balance" :key="balance.currency">{{ $t('providerCatalog.006') }} {{ balance.balance }} {{ balance.currency }} · {{ balance.checked }}</p>
      <button :disabled="busy || !social.read_enabled" @click="send('market/staff/social-provider', {})">Sync 24Social</button>
      <button type="button" :disabled="busy || !social.read_enabled" @click="send('admin/provider', { action: 'balance' })">
        {{ $t('providerCatalog.007') }} · {{ $t('providerCatalog.006') }}
      </button>
      <button :disabled="busy" @click="refresh">{{ $t('providerCatalog.007') }}</button>
      <p v-for="run in social.sync.slice(0, 5)" :key="run.id">{{ run.created }} · {{ run.action }} · {{ run.outcome }}</p>
      <form class="surface space-y-3" @submit.prevent="inspectOrder"><h4>{{ $t('providerCatalog.008') }}</h4><label>24Social Order ID<input v-model="providerOrderId" pattern="[1-9][0-9]{0,19}" maxlength="20" required></label><label class="inline-choice"><input v-model="orderAuthorized" type="checkbox" required>{{ $t('providerCatalog.009') }}</label><p>{{ $t('providerCatalog.010') }}</p><button :disabled="busy || !orderAuthorized">{{ $t('providerCatalog.011') }}</button><p v-if="orderStatus" class="prose-text">{{ orderStatus }}</p></form>
    </template>
    <template v-if="catalogAccess">
      <h3>{{ $t('providerCatalog.026') }}</h3><p>{{ $t('providerCatalog.027') }}</p>
      <label>{{ $t('providerCatalog.002') }}<input v-model="query" type="search"></label>
      <form v-if="picked" class="grid gap-4 sm:grid-cols-2" @submit.prevent="savePackagePrice">
        <p>{{ picked.game_name }} · {{ picked.name }} · {{ $t('providerCatalog.028') }} {{ picked.cost }} THB</p>
        <p v-if="picked.promotion != null">{{ $t('providerCatalog.038') }} {{ picked.promotion / 100 }} THB</p>
        <label v-if="picked.promotion != null" class="inline-choice"><input v-model="clearPromotion" type="checkbox"> {{ $t('providerCatalog.039') }}</label>
        <label>{{ $t('providerCatalog.029') }}<select v-model="mode"><option value="percentage">Markup (%)</option><option value="fixed_markup">{{ $t('providerCatalog.030') }}</option><option value="fixed">{{ $t('providerCatalog.031') }}</option></select></label>
        <label>{{ mode === 'percentage' ? 'Markup (%)' : $t('providerCatalog.032') }}<input v-model.number="amount" type="number" step="0.01" min="0" :max="mode === 'percentage' ? 1000 : 100000" required></label><button :disabled="busy">{{ $t('providerCatalog.033') }}</button>
        <label>{{ $t('providerCatalog.034') }}<input v-model="note" minlength="10" maxlength="500"></label><button type="button" :disabled="busy || note.trim().length < 10" @click="send('admin/game-publish', { id: picked.id, publish: 1, note })">{{ $t('providerCatalog.035') }}</button>
      </form>
      <details><summary>{{ $t('providerCatalog.036').replace(/\s*\([^)]*\)/u, '') }}</summary><div class="button-row"><button v-for="item in visible" :key="item.id" @click="selectedPackageId = item.id; amount = 0; note = ''; clearPromotion = false">{{ item.game_name }} · {{ item.name }} · {{ item.source }} · {{ item.published ? $t('adminCenter.status.published') : $t('adminCenter.status.draft') }}</button></div>
        <nav v-if="pageCount > 1" :aria-label="$t('providerCatalog.026')" class="button-row" aria-live="polite">
          <button type="button" :aria-label="$t('adminCenter.previous')" :disabled="page === 0" @click="page--">{{ $t('adminCenter.previous') }}</button>
          <span>{{ $t('adminCenter.page') }} {{ page + 1 }} / {{ pageCount }}</span>
          <button type="button" :aria-label="$t('adminCenter.next')" :disabled="page + 1 >= pageCount" @click="page++">{{ $t('adminCenter.next') }}</button>
        </nav>
      </details>
    </template>
  </section>
</template>
