<script setup lang="ts">
import { contentNotificationLink } from '../services/notification-link'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { api, money } from '../../../adapters/http/api'
import type { GameOrder, ServiceOrder } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import type { Notice, Purchase } from '../../../services/market'
import { useSession } from '../../../stores/session'

const props = defineProps<{ page: 'purchases' | 'notifications' | 'history' }>()
const session = useSession()
const { t } = useI18n()
const purchases = ref<Purchase[]>([])
const gameOrders = ref<GameOrder[]>([])
const serviceOrders = ref<ServiceOrder[]>([])
const notifications = ref<Notice[]>([])
const unread = computed(() => session.unreadNotifications)
const nextBefore = ref<number | null>(null)
const visibleCode = ref<{ id: number; code: string }>()
const filter = ref('')
const error = ref('')
const ready = ref(false)
const busy = ref(false)
type Preferences = Record<'game_updates' | 'restock' | 'new_products' | 'price_changes' | 'promotions' | 'game_reminders' | 'support' | 'security', boolean>
const preferences = ref<Preferences>()
let savedPreferences: Preferences | undefined
const preferenceBusy = ref(false)
const preferenceStatus = ref<'saved' | 'error'>()
let notificationGeneration = 0

async function syncPreferences(action: 'load' | 'save') {
  const account = session.account
  if (account?.role !== 'customer' || preferenceBusy.value) return
  const generation = notificationGeneration
  const draft = preferences.value
  if (action === 'save' && !draft) return
  preferenceBusy.value = true
  preferenceStatus.value = undefined
  try {
    // The API merges partial updates, preserving unrelated changes from another tab.
    const changes: Partial<Preferences> = {}
    if (action === 'save' && draft) {
      for (const key of Object.keys(draft) as (keyof Preferences)[]) {
        if (draft[key] !== savedPreferences?.[key]) changes[key] = draft[key]
      }
    }
    const result = action === 'save'
      ? await api<Preferences>('market/preferences', { body: changes, csrf: account.csrf })
      : await api<Preferences>('market/preferences')
    if (generation !== notificationGeneration) return
    savedPreferences = result
    preferences.value = { ...result }
    if (action === 'save') preferenceStatus.value = 'saved'
  } catch {
    if (generation === notificationGeneration) preferenceStatus.value = 'error'
  } finally {
    if (generation === notificationGeneration) preferenceBusy.value = false
  }
}
const refundId = ref<number>()
const refundReason = ref('')
async function requestRefund(id: number) {
  if (busy.value) return
  busy.value = true; error.value = ''
  try {
    await api('shop/orders/' + id + '/refund-request', { body: { reason: refundReason.value }, csrf: session.account?.csrf })
    purchases.value = (await api<{ orders: Purchase[] }>('shop/orders')).orders
    refundId.value = undefined; refundReason.value = ''
  } catch { error.value = t('customer.requestFailed') }
  finally { busy.value = false }
}
const title = { purchases: 'ui.myPurchases', notifications: 'ui.notifications', history: 'ui.orderHistory' }
const history = computed(() => [
  ...purchases.value.map(item => ({ ...item, type: 'DIGITAL_PRODUCT', name: item.product_name, status: item.state === 'refunded' ? 'คืนเครดิตแล้ว' : 'ส่งมอบแล้ว' })),
  ...gameOrders.value.map(item => ({ ...item, type: 'GAME_TOPUP', name: item.game_name, total: item.retail })),
  ...serviceOrders.value.map(item => ({ ...item, type: 'SOCIAL_SERVICE', name: item.service_name })),
].filter(item => !filter.value || filter.value === item.type)
  .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime()))

async function refreshNotifications(before?: number) {
  if (!session.account || busy.value) return
  const generation = notificationGeneration
  busy.value = true; error.value = ''
  try {
    const result = await api<{ items: Notice[]; unread: number; next_before: number | null }>(
      'market/notifications?limit=20' + (before ? '&before=' + before : ''))
    if (generation !== notificationGeneration) return
    notifications.value = before ? [...notifications.value, ...result.items] : result.items
    nextBefore.value = result.next_before
    session.unreadNotifications = result.unread
    ready.value = true
  } catch {
    if (generation === notificationGeneration) error.value = t('customer.requestFailed')
  } finally {
    if (generation === notificationGeneration) busy.value = false
  }
}
async function load() {
  if (props.page === 'notifications') return refreshNotifications()
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    purchases.value = (await api<{ orders: Purchase[] }>('shop/orders')).orders
    if (props.page === 'history') {
      const [games, services] = await Promise.all([
        api<{ orders: GameOrder[] }>('game-history'), api<{ orders: ServiceOrder[] }>('orders'),
      ])
      gameOrders.value = games.orders
      serviceOrders.value = services.orders
    }
    ready.value = true
  } catch { error.value = t('customer.requestFailed') }
  finally { busy.value = false }
}
onMounted(() => {
  if (props.page !== 'notifications') return void load()
  watch([() => session.account?.id, () => session.account?.role], () => {
    notificationGeneration++
    notifications.value = []
    nextBefore.value = null
    ready.value = false
    busy.value = false
    error.value = ''
    preferenceBusy.value = false
    preferences.value = undefined
    savedPreferences = undefined
    preferenceStatus.value = undefined
    if (session.account) {
      void refreshNotifications()
      void syncPreferences('load')
    }
  }, { immediate: true, flush: 'sync' })
})
onBeforeUnmount(() => { notificationGeneration++ })
async function reveal(id: number) {
  if (busy.value) return
  visibleCode.value = undefined
  error.value = ''
  busy.value = true
  try { visibleCode.value = { id, ...(await api<{ code: string }>('shop/orders/' + id + '/delivery')) } }
  catch { error.value = t('customer.requestFailed') }
  finally { busy.value = false }
}
async function mark(id?: number) {
  if (!session.account || busy.value) return
  const generation = notificationGeneration
  error.value = ''
  busy.value = true
  try {
    await api('market/notifications/read', { body: id === undefined ? {} : { event_id: id }, csrf: session.account.csrf })
    if (generation !== notificationGeneration) return
    const now = new Date().toISOString()
    notifications.value = notifications.value.map(item => (id === undefined || item.event_id === id) && !item.read_at
      ? { ...item, read_at: now } : item)
    // Keep the confirmed read even if the follow-up count fails or the user navigates away.
    session.unreadNotifications = id === undefined ? 0 : Math.max(0, unread.value - 1)
    const result = await api<{ unread: number }>('market/notifications/unread')
    if (generation === notificationGeneration) session.unreadNotifications = result.unread
  } catch {
    if (generation === notificationGeneration) error.value = t('customer.requestFailed')
  } finally {
    if (generation === notificationGeneration) busy.value = false
  }
}
</script>

<template>
  <div class="page-heading"><h1>{{ $t(title[page]) }}</h1></div>
  <p v-if="error" role="alert">{{ error }}</p>
  <button v-if="!ready && error" type="button" :disabled="busy" @click="load">{{ $t('customer.retry') }}</button>
  <p v-if="!ready && !error" role="status">{{ $t('content.009') }}</p>
  <template v-if="ready && page === 'purchases'">
    <p v-if="!purchases.length">{{ $t('myMarket.001') }} <LocaleLink to="/shop">{{ $t('myMarket.002') }}</LocaleLink></p>
    <article v-for="item in purchases" :key="item.id" class="surface space-y-3 market-record purchase-record">
      <h2>{{ item.product_name }}</h2><p>#{{ item.id }} · {{ money(item.total) }} · {{ thaiDate(item.created) }}</p>
      <p>{{ item.state === 'refunded' ? $t('myMarket.003') : $t('myMarket.004') }}</p>
      <details><summary>{{ $t('myMarket.005') }}</summary><p>{{ item.warranty }}</p></details>
      <template v-if="item.state === 'delivered'">
      <button v-if="visibleCode?.id === item.id" type="button" @click="visibleCode = undefined">{{ $t('myMarket.006') }}</button>
      <button v-else type="button" :disabled="busy" @click="reveal(item.id)">{{ $t('myMarket.007') }}</button>
      <p v-if="visibleCode?.id === item.id" class="delivery-code"><code>{{ visibleCode.code }}</code></p>
      <p v-if="item.refund_requested">{{ $t('myMarket.008') }}</p>
      <button v-else-if="refundId !== item.id" @click="refundId = item.id">{{ $t('myMarket.009') }}</button>
      <form v-if="refundId === item.id && !item.refund_requested" @submit.prevent="requestRefund(item.id)"><label>{{ $t('myMarket.010') }}<textarea v-model="refundReason" minlength="10" maxlength="1000" required></textarea></label><button :disabled="busy">{{ $t('myMarket.011') }}</button></form>
      </template>
    </article>
  </template>
  <form v-if="page === 'notifications' && session.account?.role === 'customer'" class="surface space-y-3" @submit.prevent="syncPreferences('save')">
    <h2>{{ $t('customer.preferences') }}</h2>
    <p v-if="preferenceStatus === 'error'" role="alert">{{ $t('customer.requestFailed') }}</p>
    <template v-if="preferences">
      <template v-for="(_, key) in preferences" :key="key">
        <label v-if="key !== 'security'" class="inline-choice">
          <input v-model="preferences[key]" type="checkbox" :disabled="preferenceBusy" @change="preferenceStatus = undefined">
          {{ $t('notifications.preferences.' + key) }}
        </label>
        <p v-else class="notification-security-status">
          <strong>{{ $t('notifications.preferences.security') }}</strong> · {{ $t('notifications.securityAlwaysOn') }}
        </p>
      </template>
      <p>{{ $t('notifications.required') }}</p>
      <button :disabled="preferenceBusy">{{ $t(preferenceStatus === 'error' ? 'customer.retry' : 'customer.save') }}</button>
      <p v-if="preferenceStatus === 'saved'" role="status">{{ $t('notifications.saved') }}</p>
    </template>
    <p v-else-if="preferenceBusy" role="status">{{ $t('content.009') }}</p>
    <button v-else type="button" @click="syncPreferences('load')">{{ $t('customer.retry') }}</button>
  </form>
  <template v-if="ready && page === 'notifications'">
    <div class="section-heading">
      <p>{{ $t('notifications.unread', { count: unread }) }}</p>
      <button type="button" :disabled="busy" @click="refreshNotifications()">{{ $t('notifications.refresh') }}</button>
      <button type="button" :disabled="busy || !unread" @click="mark()">{{ $t('customer.readAll') }}</button>
    </div>
    <p v-if="!notifications.length">{{ $t('notifications.empty') }}</p>
    <article v-for="item in notifications" :key="item.event_id" class="surface market-record notification-record">
      <h2>{{ item.title }}</h2><p>{{ thaiDate(item.published_at) }}</p>
      <LocaleLink v-if="contentNotificationLink(item)" :to="contentNotificationLink(item)!">{{ $t('common.details') }}</LocaleLink>
      <button v-if="!item.read_at" type="button" :disabled="busy" @click="mark(item.event_id)">{{ $t('customer.markRead') }}</button>
    </article>
    <button v-if="nextBefore" type="button" :disabled="busy" @click="refreshNotifications(nextBefore)">{{ $t('notifications.more') }}</button>
  </template>
  <template v-if="ready && page === 'history'">
    <label>{{ $t('ui.category') }}<select v-model="filter">
      <option value="">{{ $t('common.all') }}</option><option value="GAME_TOPUP">{{ $t('common.games') }}</option><option value="SOCIAL_SERVICE">{{ $t('common.services') }}</option><option value="DIGITAL_PRODUCT">{{ $t('myMarket.021') }}</option>
    </select></label>
    <p v-if="!history.length">{{ $t('myMarket.022') }}</p>
    <article v-for="item in history" :key="item.type + item.id" class="surface market-record history-record">
      <h2>#{{ item.id }} · {{ item.name }}</h2><p>{{ item.status }} · {{ money(item.total) }} · {{ thaiDate(item.created) }}</p>
    </article>
  </template>
</template>

<style scoped>
.market-record {
  display: grid;
  gap: var(--space-grid);
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.market-record :is(h2, p, a, code, summary) {
  min-inline-size: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.notification-record {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
}

.notification-record > :is(h2, p) {
  grid-column: 1 / -1;
  margin: 0;
}

.notification-record > a,
.notification-record > button {
  min-block-size: var(--touch-control);
  max-inline-size: 100%;
  justify-self: start;
}

.purchase-record :is(button, summary) {
  min-block-size: var(--touch-control);
}

.purchase-record form,
.purchase-record label,
.purchase-record textarea,
.purchase-record .delivery-code {
  min-inline-size: 0;
  max-inline-size: 100%;
  overflow-wrap: anywhere;
}

.purchase-record :is(button, summary, textarea):focus-visible,
.notification-record :is(button, a):focus-visible {
  outline: 3px solid var(--electric);
  outline-offset: 2px;
}

.history-record > * { min-inline-size: 0; }

@media (max-width: 24rem) {
  .notification-record { grid-template-columns: minmax(0, 1fr); }
  .notification-record > :is(h2, p, a, button) { grid-column: 1; }
}
</style>

