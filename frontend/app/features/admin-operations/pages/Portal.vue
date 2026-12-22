<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import WalletDeposits from '../../admin/components/WalletDeposits.vue'
import ResponsiveFilters from '../../../components/ResponsiveFilters.vue'
import { api, money } from '../../../adapters/http/api'
import type { AdminStats, GameOrder, Service, ServiceOrder, ServiceQuote, Wallet } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

const props = defineProps<{ page: 'home' | 'services' | 'wallet' | 'history' | 'orders' | 'admin' }>()
const session = useSession()
const titles = { home: 'ภาพรวม', services: 'บริการดิจิทัล', wallet: 'กระเป๋าเครดิต', history: 'ประวัติเติมเกม', orders: 'ประวัติบริการ', admin: 'จัดการระบบ' }
const loading = ref(true)
const testEnvironment = ref(false)
const error = ref('')
const route = useRoute()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const platform = ref('')
const category = ref('')
const categories = computed(() => [...new Set(services.value.filter(item => !platform.value || item.platform === platform.value).map(item => item.category))].sort())
const services = ref<Service[]>([])
const orders = ref<GameOrder[]>([])
const wallet = ref<Wallet>()
const stats = ref<AdminStats>()
const quantity = ref(1)
const target = ref('')
const additionalTargets = ref<string[]>([])
const batchTotal = computed(() => (quote.value?.total ?? 0) * (additionalTargets.value.length + 1))
const requestId = ref('')
const quote = ref<ServiceQuote>()
const selected = ref<Service>()
const serviceOrders = ref<ServiceOrder[]>([])
const submitting = ref(false)
const credit = ref(100)
const topupId = ref('')
function inIsolatedFixtureEnvironment() {
  return globalThis.location?.hostname === '127.0.0.1'
    && globalThis.location?.port === '18015'
    && document.documentElement.dataset.fixtures === 'true'
}

async function reloadWallet() {
  if (!inIsolatedFixtureEnvironment()) return
  wallet.value = await api<Wallet>('wallet')
  testEnvironment.value = inIsolatedFixtureEnvironment()
  if (!testEnvironment.value) wallet.value = undefined
}

async function topup() {
  if (!testEnvironment.value || !inIsolatedFixtureEnvironment() || !session.account || submitting.value) return
  submitting.value = true
  error.value = ''
  notice.value = ''
  topupId.value ||= crypto.randomUUID()
  try {
    await api('payment', { body: { amount: Math.round(credit.value * 100), channel: 'demo-wallet', request_id: topupId.value }, csrf: session.account.csrf })
    topupId.value = ''
    notice.value = 'เพิ่มเครดิตทดลองแล้ว'
    await reloadWallet()
    await session.refresh()
  } catch (failure) {
    error.value = (failure as Error).message
  } finally { submitting.value = false }
}
const notice = ref('')
const platforms = computed(() => [...new Set(services.value.map(item => item.platform))].sort())
const matches = computed(() => services.value.filter(item =>
  (!platform.value || item.platform === platform.value) &&
  (!category.value || item.category === category.value) &&
  (String(item.id) + ' ' + item.name).toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase()),
))

onMounted(async () => {
  testEnvironment.value = inIsolatedFixtureEnvironment()
  try {
    if ((props.page === 'home' || props.page === 'admin') && session.account?.role === 'admin') {
      stats.value = (await api<{ stats: AdminStats }>('admin/dashboard')).stats
    } else if (props.page === 'services' && testEnvironment.value) {
      const result = await api<{ services: Service[] }>('services')
      testEnvironment.value = inIsolatedFixtureEnvironment()
      services.value = testEnvironment.value
        ? result.services.filter(item => item.active !== false && item.published !== false)
        : []
  } else if (props.page === 'orders') {
      serviceOrders.value = (await api<{ orders: ServiceOrder[] }>('orders')).orders
    } else if (props.page === 'wallet') {
      if (testEnvironment.value) await reloadWallet()
    } else if (props.page === 'history') {
      orders.value = (await api<{ orders: GameOrder[] }>('game-history')).orders
    }
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    loading.value = false
  }
})

async function prepareOrder(service: Service) {
  if (!testEnvironment.value || !inIsolatedFixtureEnvironment()) return
  selected.value = service
  quote.value = undefined
  error.value = ''
  notice.value = ''
  quantity.value = Math.max(service.minimum ?? 1, 1)
  target.value = ''
  additionalTargets.value = []
  requestId.value = crypto.randomUUID()
  try {
    quote.value = await api<ServiceQuote>('quote', { body: { service_id: service.id, quantity: quantity.value }, csrf: session.account?.csrf })
  } catch (failure) {
    error.value = (failure as Error).message
  }
}

async function refreshQuote() {
  if (!testEnvironment.value || !inIsolatedFixtureEnvironment() || !selected.value) return
  quote.value = undefined
  error.value = ''
  try {
    quote.value = await api<ServiceQuote>('quote', { body: { service_id: selected.value.id, quantity: quantity.value }, csrf: session.account?.csrf })
  } catch (failure) {
    error.value = (failure as Error).message
  }
}

async function placeOrder() {
  if (!testEnvironment.value || !inIsolatedFixtureEnvironment() || !selected.value || !quote.value || !session.account) return
  submitting.value = true
  error.value = ''
  try {
    const result = await api<{ orders: number[] }>('mock-orders', { body: {
      mode: 'TEST', service_id: selected.value.id, quantity: quantity.value,
      targets: [target.value, ...additionalTargets.value], expected_total: batchTotal.value,
      request_id: requestId.value,
    }, csrf: session.account?.csrf })
    notice.value = `สร้างคำสั่งจำลอง #${result.orders.join(', #')} แล้ว ไม่ได้ส่งคำสั่งไปยังผู้ให้บริการ`
    selected.value = undefined
    quote.value = undefined
    requestId.value = ''
    try {
      await session.refresh()
    } catch {
      notice.value += ' กรุณาโหลดหน้าใหม่เพื่อปรับยอด TEST WALLET'
    }
  } catch (failure) {
    error.value = (failure as Error).message
    if (error.value.includes('ราคาเปลี่ยน')) await refreshQuote()
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-heading portal-heading"><p class="eyebrow">{{ page === 'admin' ? 'SOCIALONE OPERATIONS' : page === 'wallet' ? (testEnvironment ? 'ACCOUNT · TEST WALLET' : 'ACCOUNT') : page === 'services' ? 'SOCIAL MEDIA CATALOG' : 'YOUR SOCIALONE SPACE' }}</p><h1>{{ titles[page] }}</h1><p v-if="page === 'wallet' && testEnvironment">{{ $t('portal.001') }}</p><p v-else-if="page === 'admin'">{{ $t('portal.002') }}</p><p v-else-if="page === 'services' && testEnvironment">{{ $t('portal.003') }}</p></div>
  <p v-if="loading" role="status">{{ $t('content.009') }}</p>
  <p v-else-if="error && !selected && !wallet" role="alert">{{ error }}</p>
  <section v-else-if="page === 'home' && stats" class="admin-metrics grid gap-4 sm:grid-cols-2">
    <div v-if="stats.total_users !== undefined" class="surface"><h2>{{ $t('portal.004') }}</h2><p>{{ stats.total_users }}</p></div>
    <div v-if="stats.active_users !== undefined" class="surface"><h2>{{ $t('portal.005') }}</h2><p>{{ stats.active_users }}</p></div>
    <div v-if="stats.orders !== undefined" class="surface"><h2>{{ $t('portal.006') }}</h2><p>{{ stats.orders }}</p></div>
    <div v-if="stats.test_revenue !== undefined" class="surface"><h2>{{ $t('portal.007') }}</h2><p>{{ money(stats.test_revenue) }}</p></div>
    <LocaleLink to="/admin">{{ $t('portal.008') }}</LocaleLink>
    <LocaleLink to="/admin-market">{{ $t('ui.manageStore') }}</LocaleLink>
  </section>
  <section v-else-if="page === 'home'" class="customer-welcome surface accent">
    <h2>{{ $t('portal.010') }} {{ session.account?.name }}</h2>
    <p>{{ $t('portal.011') }} {{ session.account?.membership }}</p>
    <LocaleLink to="/games">{{ $t('portal.012') }}</LocaleLink>
  </section>
  <template v-else-if="page === 'services' && testEnvironment">
    <div class="portal-service-filters surface">
      <label>{{ $t('portal.013') }}<input v-model="query" type="search"></label>
      <ResponsiveFilters v-slot="{ close }" :title="$t('socialCatalog.003')">
      <div class="portal-service-filter-fields">
      <label>{{ $t('ui.platform') }}<select v-model="platform" @change="category = ''">
        <option value="">{{ $t('common.all') }}</option>
        <option v-for="item in platforms" :key="item" :value="item">{{ item }}</option>
      </select></label>
      <label>{{ $t('portal.014') }}<select v-model="category">
        <option value="">{{ $t('common.all') }}</option>
        <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
      </select></label>
      <button class="portal-filter-apply" type="button" @click="close()">{{ $t('common.close') }}</button>
      </div>
      </ResponsiveFilters>
    </div>
    <p v-if="!matches.length" role="status">{{ $t('portal.015') }}</p>
    <div v-else class="grid gap-4 sm:grid-cols-2">
      <article v-for="item in matches" :key="item.id" class="surface service-product-card">
        <h2>{{ item.name }}</h2>
        <p v-if="testEnvironment" class="eyebrow">{{ item.source === '24social' ? $t('portal.016') : $t('portal.017') }}</p>
        <p>{{ item.description }}</p>
        <p>{{ money(item.price) }} / {{ item.unit }}</p>
        <button v-if="testEnvironment" class="primary" type="button" @click="prepareOrder(item)">{{ $t('portal.018') }}</button>
      </article>
    </div>
    <article v-if="selected && testEnvironment" class="surface checkout-panel space-y-4" aria-labelledby="service-checkout-title">
      <h2 id="service-checkout-title">{{ $t('portal.019') }} · {{ selected.name }}</h2>
      <label>{{ $t('ui.quantity') }}<input v-model.number="quantity" type="number" :min="selected.minimum ?? 1" :max="selected.maximum ?? 1000000" @change="refreshQuote"></label>
      <button type="button" :disabled="!Number.isSafeInteger(quantity) || quantity < 1" @click="refreshQuote">{{ $t('portal.020') }}</button>
      <label>{{ $t('portal.021') }}<input v-model="target" type="url" inputmode="url" maxlength="500" autocomplete="url" placeholder="https://example.test/local"></label>
      <div v-for="(_, index) in additionalTargets" :key="index" class="button-row customer-follow-form">
        <label>{{ $t('portal.021') }} {{ index + 2 }}<input v-model="additionalTargets[index]" type="url" maxlength="500" placeholder="https://example.test/local"></label>
        <button type="button" :disabled="submitting" @click="additionalTargets.splice(index, 1)">{{ $t('customer.remove') }}</button>
      </div>
      <button type="button" :disabled="submitting || additionalTargets.length >= 24" @click="additionalTargets.push('')">{{ $t('customer.addTarget') }}</button>
      <p v-if="quote" aria-live="polite">{{ $t('portal.022') }} {{ money(quote.subtotal) }} · {{ $t('shopCart.010') }} {{ quote.discount }}{{ $t('portal.023') }} {{ money(quote.total) }} · MOCK</p>
      <p>{{ $t('portal.024') }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="quote && additionalTargets.length">{{ $t('customer.batchTotal') }} · {{ money(batchTotal) }}</p>
      <button class="primary" type="button" :disabled="submitting || !quote || !target.trim() || additionalTargets.some(url => !url.trim()) || batchTotal > (session.account?.balance ?? 0)" @click="placeOrder">{{ $t('portal.025') }}</button>
      <button type="button" :disabled="submitting" @click="selected = undefined; quote = undefined; requestId = ''">{{ $t('common.close') }}</button>
      <p v-if="quote && batchTotal > (session.account?.balance ?? 0)" role="status">{{ $t('shopCart.016') }}</p>
    </article>
    <p v-if="notice" role="status">{{ notice }} <LocaleLink to="/orders">{{ $t('portal.026') }}</LocaleLink></p>
  </template>
  <section v-else-if="page === 'services'" class="surface" role="status">{{ $t('socialCatalog.010') }}</section>
  <section v-else-if="page === 'orders'" class="space-y-4">
    <p v-if="!serviceOrders.length" class="surface" role="status">{{ $t('portal.027') }}</p>
    <article v-for="order in serviceOrders" :key="order.id" class="surface">
      <h2>#{{ order.id }} · {{ order.service_name }}</h2>
      <p>{{ order.quantity }} {{ $t('socialCatalogAdmin.038') }} · {{ money(order.total) }} · {{ order.status }}</p>
      <p>{{ $t('portal.028') }} {{ order.target }} · {{ order.created }} UTC</p>
    </article>
    <LocaleLink to="/orders">{{ $t('ui.socialHistory') }}</LocaleLink>
  </section>
  <section v-else-if="page === 'admin' && session.account?.role === 'admin' && stats" class="admin-metrics grid gap-4 sm:grid-cols-2">
    <div v-if="stats.total_users !== undefined" class="surface"><h2>{{ $t('portal.004') }}</h2><p>{{ stats.total_users }}</p></div>
    <div v-if="stats.active_users !== undefined" class="surface"><h2>{{ $t('portal.005') }}</h2><p>{{ stats.active_users }}</p></div>
    <div v-if="stats.orders !== undefined" class="surface"><h2>{{ $t('portal.030') }}</h2><p>{{ stats.orders }}</p></div>
    <div v-if="stats.test_revenue !== undefined" class="surface"><h2>{{ $t('portal.007') }}</h2><p>{{ money(stats.test_revenue) }}</p></div>
    <LocaleLink v-if="session.account.permissions.includes('roles')" :to="{ path: '/admin', query: { section: 'roles' } }">
      {{ $t('adminCenter.menu.roles') }}
    </LocaleLink>
  </section>
  <section v-else-if="page === 'admin'" class="surface"><p role="alert">{{ $t('portal.032') }}</p></section>
  <section v-else-if="page === 'wallet' && !testEnvironment" class="surface" role="status">{{ $t('customer.depositUnavailable') }}</section>
  <section v-else-if="page === 'wallet' && wallet && testEnvironment" class="wallet-dashboard">
    <header class="wallet-hero"><p class="eyebrow">SOCIALONE TEST WALLET</p><span>{{ $t('portal.033') }}</span><strong>{{ money(wallet.balance) }}</strong><small>{{ $t('portal.034') }}</small></header>
    <div class="wallet-content surface"><h2>{{ $t('portal.035') }}</h2>
    <p v-if="!wallet.ledger.length">{{ $t('portal.036') }}</p>
    <ul v-else class="divide-y divide-slate-200">
      <li v-for="entry in wallet.ledger" :key="entry.kind + entry.reference" class="py-3">
        {{ money(entry.amount) }} · {{ entry.kind }} · {{ entry.created }} UTC
      </li>
    </ul>
    </div><form class="wallet-topup surface space-y-3" @submit.prevent="topup">
      <label>{{ $t('portal.037') }}<input v-model.number="credit" required type="number" min="1" max="10000" step="0.01" :disabled="submitting" @change="topupId = ''"></label>
      <button class="primary" type="submit" :disabled="submitting">{{ $t('portal.038') }}</button>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
    </form>
    <WalletDeposits v-if="session.account?.role === 'customer'" @balance-changed="reloadWallet" />
  </section>
  <section v-else-if="page === 'history'" class="space-y-4">
    <p v-if="!orders.length">{{ $t('portal.039') }}</p>
    <article v-for="order in orders" :key="order.id" class="surface">
      <h2>#{{ order.id }} · {{ order.game_name }}</h2>
      <p>{{ order.package_name }} · UID {{ order.uid }} · {{ money(order.retail) }}</p>
      <p>{{ order.status }} · {{ order.created }} UTC</p>
    </article>
  </section>
</template>

<style scoped>
.portal-service-filters, .portal-service-filter-fields, .service-product-card { min-inline-size: 0; max-inline-size: 100%; }
.portal-service-filters { display: grid; grid-template-columns: minmax(0, 1fr); align-items: end; gap: var(--space-grid); padding: var(--space-panel); }
.portal-service-filters label { min-inline-size: 0; }
.portal-service-filters input, .portal-service-filters select { inline-size: 100%; max-inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.portal-service-filter-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: var(--space-grid); padding: var(--space-panel); }
.portal-filter-apply { min-block-size: var(--touch-control); }
.service-product-card { display: grid; gap: var(--space-grid); overflow-wrap: anywhere; }
.service-product-card button { min-block-size: var(--touch-control); }
@media (min-width: 44.01rem) {
  .portal-service-filters { grid-template-columns: minmax(12rem, 1fr) auto; }
  .portal-service-filter-fields { padding: 0; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); }
}
</style>
