<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowUpRight, Bell, CreditCard, Gamepad2, Headset, KeyRound, ReceiptText, ShieldCheck, Smartphone, Sparkles, UserRound, UsersRound, Wallet } from 'lucide-vue-next'
import { api, money } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'

interface Snapshot {
  metrics: { name: string; balance: number; membership: string; orders: number; spent: number; unread: number }
  // The dashboard endpoint reads these rows from the Test Wallet ledger.
  recent: { kind: string; reference: string; amount: number; created: string }[]
  announcements: { title: string; message: string; created: string }[]
}
const { t, te } = useI18n()
const data = ref<Snapshot>()
const error = ref('')
const testEnvironment = ref(false)
const marketLinks = [
  { to: '/games', label: 'common.marketTopup', icon: Gamepad2 },
  { to: '/services', label: 'common.marketSocial', icon: Smartphone },
  { to: '/shop', label: 'common.shop', icon: KeyRound },
  { to: '/game-accounts', label: 'common.marketGameAccounts', icon: UsersRound },
  { to: '/offers/gear', label: 'common.marketGear', icon: Headset },
  { to: '/offers/membership', label: 'common.marketMembership', icon: Sparkles },
]
async function load() {
  error.value = ''
  try {
    data.value = await api<Snapshot>('customer/dashboard')
    testEnvironment.value = globalThis.location?.hostname === '127.0.0.1'
      && globalThis.location?.port === '18015'
      && document.documentElement.dataset.fixtures === 'true'
  }
  catch { error.value = t('customer.requestFailed') }
}
onMounted(load)
</script>

<template>
  <div v-if="!data" class="page-heading"><h1>{{ t('customer.dashboard') }}</h1></div>
  <p v-if="error" role="alert">{{ error }} <button @click="load">{{ t('customer.retry') }}</button></p>
  <p v-else-if="!data" role="status">{{ t('customer.loading') }}</p>
  <div v-if="data" class="customer-dashboard">
    <section class="customer-welcome surface">
      <div class="customer-welcome-copy">
        <h1>{{ t('customer.dashboard') }}</h1>
        <p class="customer-welcome-name">{{ data.metrics.name }}</p>
        <p>{{ t('customer.membership') }} · {{ data.metrics.membership }}</p>
      </div>
      <div class="customer-welcome-actions">
        <LocaleLink v-if="testEnvironment" class="primary" to="/deposit">{{ t('customer.deposit') }}</LocaleLink>
        <LocaleLink to="/cart">{{ t('customer.cart') }}</LocaleLink>
      </div>
    </section>
    <section class="customer-metrics">
      <LocaleLink class="surface customer-metric-card" to="/profile"><UserRound aria-hidden="true" /><span>{{ t('customer.profile') }}</span><strong>{{ data.metrics.name }}</strong></LocaleLink>
      <LocaleLink class="surface customer-metric-card" to="/membership"><ShieldCheck aria-hidden="true" /><span>{{ t('customer.membership') }}</span><strong>{{ data.metrics.membership }}</strong></LocaleLink>
      <LocaleLink v-if="testEnvironment" class="surface customer-metric-card customer-wallet-metric" to="/wallet"><Wallet aria-hidden="true" /><span>{{ t('customer.testOnly') }}</span><strong>{{ money(data.metrics.balance) }}</strong></LocaleLink>
      <section v-else class="surface customer-metric-card customer-wallet-metric" role="status"><Wallet aria-hidden="true" /><span>{{ t('customer.wallet') }}</span><strong>{{ t('customer.depositUnavailable') }}</strong></section>
      <LocaleLink class="surface customer-metric-card" to="/history"><ReceiptText aria-hidden="true" /><span>{{ t('customer.orders') }}</span><strong>{{ data.metrics.orders }}</strong></LocaleLink>
      <LocaleLink v-if="testEnvironment" class="surface customer-metric-card" to="/payments"><CreditCard aria-hidden="true" /><span>{{ t('customer.spent') }}</span><strong>{{ money(data.metrics.spent) }}</strong></LocaleLink>
      <LocaleLink class="surface customer-metric-card" to="/notifications"><Bell aria-hidden="true" /><span>{{ t('customer.unread') }}</span><strong>{{ data.metrics.unread }}</strong></LocaleLink>
    </section>
    <nav class="customer-discover" :aria-label="t('common.menu')">
      <LocaleLink v-for="link in marketLinks" :key="link.to" class="surface customer-discover-link" :to="link.to">
        <component :is="link.icon" aria-hidden="true" /><span>{{ t(link.label) }}</span><ArrowUpRight aria-hidden="true" />
      </LocaleLink>
    </nav>
    <section v-if="testEnvironment" class="surface customer-section-card customer-wallet-activity">
      <div class="section-heading"><h2>{{ t('customer.activity') }} · {{ t('customer.testOnly') }}</h2><LocaleLink to="/wallet">{{ t('customer.wallet') }}</LocaleLink></div>
      <p v-if="!data.recent.length">{{ t('customer.empty') }}</p>
      <ul v-else class="customer-list">
        <li v-for="item in data.recent" :key="item.kind + ':' + item.reference">
          <span>{{ te('customer.' + item.kind) ? t('customer.' + item.kind) : item.kind }} · {{ thaiDate(item.created) }}</span>
          <strong>{{ money(item.amount) }}</strong>
        </li>
      </ul>
    </section>
    <section class="surface customer-section-card">
      <h2>{{ t('customer.announcements') }}</h2>
      <p v-if="!data.announcements.length">{{ t('customer.empty') }}</p>
      <article v-for="(item, index) in data.announcements" :key="index"><h3>{{ item.title }}</h3><p>{{ item.message }}</p></article>
    </section>
  </div>
</template>

<style scoped>
.customer-dashboard { display: grid; gap: var(--space-grid); min-inline-size: 0; overflow-wrap: anywhere; }
.customer-welcome { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-grid); border-color: color-mix(in srgb, var(--electric), var(--border) 48%); background: radial-gradient(ellipse at 90% 0, var(--electric-glow), transparent 54%), linear-gradient(120deg, var(--surface-raised), var(--surface-sunken)); }
.customer-welcome-copy { min-inline-size: 0; }
.customer-welcome-name { color: var(--electric-strong); font-weight: 700; margin: .2rem 0; }
.customer-welcome-copy h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2.2rem); }
.customer-welcome-copy p:last-child { margin: 0; color: var(--secondary); }
.customer-welcome-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.customer-welcome-actions a { min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); max-inline-size: 100%; display: inline-flex; align-items: center; justify-content: center; padding: .35rem var(--space-panel); border: 1px solid var(--border); border-radius: var(--radius-control); font-weight: 700; text-align: center; text-decoration: none; }
.customer-welcome-actions a.primary { color: #fff; background: var(--primary); border-color: var(--primary); }
.customer-metrics { grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr)); gap: var(--space-grid); }
.customer-metrics .customer-metric-card { display: grid; gap: .2rem; min-inline-size: 0; align-content: start; border-block-start: 3px solid var(--electric); text-decoration: none; }
.customer-metric-card svg { block-size: 1.15rem; }
.customer-metric-card span { color: var(--secondary); text-decoration: none !important; }
.customer-metric-card strong { color: var(--ink); font-size: clamp(1rem, 2vw, 1.3rem); }
.customer-wallet-metric { background: radial-gradient(ellipse at 100% 0, var(--electric-glow), transparent 60%), var(--surface-raised); }
.customer-discover { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: var(--space-grid); }
.customer-discover-link { display: flex; min-block-size: var(--control-min-size); align-items: center; gap: .5rem; color: var(--ink); text-decoration: none; font-weight: 700; }
.customer-discover-link span { min-width: 0; overflow-wrap: anywhere; }
.customer-discover-link svg { flex: none; inline-size: 1.15rem; block-size: 1.15rem; }
.customer-discover-link svg:first-child { color: var(--electric-strong); }
.customer-discover-link svg:last-child { margin-inline-start: auto; color: var(--secondary); }
:global([dir="rtl"]) .customer-discover-link svg:last-child { transform: scaleX(-1); }
.customer-section-card { display: grid; gap: var(--space-grid); }
.customer-section-card h2 { margin: 0; }
.customer-section-card .section-heading { margin: 0; align-items: center; }
.customer-section-card .section-heading a { display: inline-flex; align-items: center; min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); }
.customer-section-card article { padding-block-start: var(--space-grid); border-block-start: 1px solid var(--border); }
.customer-section-card article h3 { margin: 0 0 .3rem; font-size: 1rem; }
.customer-section-card article p { margin: 0; color: var(--secondary); }
@media (max-width: 640px) {
  .customer-welcome { align-items: flex-start; }
  .customer-welcome-actions { inline-size: 100%; }
  .customer-welcome-actions a { flex: 1 1 min(100%, 7rem); }
}
</style>
