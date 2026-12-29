<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
import StoreIcon from '../../components/StoreIcon.vue'
const formatMinorUnits = useCurrencyPrecision()

type Wallet = {
  id: string
  currency_code: string
  balance_minor: string
  available_minor: string
  reserved_minor: string
  status: string
  ledger_scope?: string
}

const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const { $api } = useNuxtApp()
const copy = computed(() => locale.value === 'en' ? {
  account: 'My account', title: 'Wallet', intro: 'Check your balance and reserved credit.',
  loading: 'Loading wallets…', signInPrompt: 'Sign in to view your wallets.', signIn: 'Sign in',
  denied: 'You cannot view the wallets for this account.', failed: 'Could not load your wallets.', retry: 'Try again',
  empty: 'No wallets for this account', testWallet: 'Test wallet', liveWallet: 'Live wallet', wallet: 'Wallet',
  active: 'Active', frozen: 'Frozen', closed: 'Closed', unknown: 'Status unavailable',
  available: 'Available credit', balance: 'Total balance', reserved: 'Reserved credit',
  history: 'View history', historyFor: 'View history for', funding: 'Wallet funding is currently unavailable.',
} : {
  account: 'บัญชีของฉัน', title: 'กระเป๋าเงิน', intro: 'ตรวจสอบยอดคงเหลือและยอดที่กันไว้',
  loading: 'กำลังโหลดกระเป๋าเงิน…', signInPrompt: 'เข้าสู่ระบบเพื่อดูกระเป๋าเงิน', signIn: 'เข้าสู่ระบบ',
  denied: 'ไม่สามารถเข้าถึงกระเป๋าเงินของบัญชีนี้', failed: 'โหลดข้อมูลกระเป๋าเงินไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  empty: 'ยังไม่มีกระเป๋าเงินสำหรับบัญชีนี้', testWallet: 'กระเป๋าเงินทดสอบ', liveWallet: 'กระเป๋าเงินจริง', wallet: 'กระเป๋าเงิน',
  active: 'ใช้งาน', frozen: 'ระงับ', closed: 'ปิด', unknown: 'ไม่ทราบสถานะ',
  available: 'ยอดใช้ได้', balance: 'ยอดรวม', reserved: 'ยอดสำรอง',
  history: 'ดูประวัติ', historyFor: 'ดูประวัติของ', funding: 'ขณะนี้ยังไม่เปิดให้เติมเงิน',
})
const { data, status, error, refresh } = await useAsyncData<Wallet[]>(
  'wallets-me',
  () => $api.listMyFinanceWallets<Wallet[]>().catch(asNuxtApiError),
)
const heading = ref<HTMLHeadingElement>()
const errorPanel = ref<HTMLElement>()
const ready = ref(false)
const accessDenied = computed(() => error.value?.statusCode === 403 || error.value?.statusCode === 404)
const wallets = computed(() => data.value ?? [])
onMounted(() => { ready.value = true })

watch(status, (state) => {
  if (ready.value && state === 'error' && document.activeElement === heading.value) {
    errorPanel.value?.focus()
  }
}, { flush: 'post' })

function retryWallets() {
  heading.value?.focus()
  return refresh()
}

function walletTitle(wallet: Wallet) {
  const scope = wallet.ledger_scope
  const label = scope === 'test' ? copy.value.testWallet : scope === 'live' ? copy.value.liveWallet : copy.value.wallet
  return wallet.currency_code + ' ' + label
}

function walletStatus(value: string) {
  return value === 'active' || value === 'frozen' || value === 'closed' ? copy.value[value] : copy.value.unknown
}

function money(minor: string, currency: string) {
  return formatMinorUnits(minor, currency, locale.value === 'en' ? 'en-US' : 'th-TH')
}
</script>

<template>
  <CustomerSurface group="การเงินและคำสั่งซื้อ" title="กระเป๋าเงิน" subtitle="Wallet" icon="wallet">
    <template #heading><h1 ref="heading" class="page-title" tabindex="-1">{{ copy.title }}</h1></template>
    <section class="wallet-page" data-v49-screen-id="45" :lang="locale" :aria-busy="status === 'pending'">
      <div v-if="status === 'pending' || status === 'idle' || error || !wallets.length" class="wallet-layout">
        <article ref="errorPanel" class="wallet-card" aria-labelledby="locked-wallet-title" :role="error ? 'alert' : undefined" :tabindex="error ? -1 : undefined">
          <div class="wallet-card-heading">
            <h2 id="locked-wallet-title"><StoreIcon name="card" />{{ copy.wallet }}</h2>
          </div>
          <div class="wallet-balance"><span>{{ copy.available }}</span><strong>—</strong></div>
          <NuxtLink v-if="error?.statusCode === 401" class="wallet-funding" :to="localePath({ path: '/auth/login', query: { returnTo: route.path } })">
            <StoreIcon name="user" />{{ copy.signIn }}
          </NuxtLink>
          <button v-else-if="error && !accessDenied" type="button" class="wallet-funding" :disabled="!ready" @click="retryWallets">{{ copy.retry }}</button>
          <p class="wallet-note" :role="error ? undefined : 'status'">{{ status === 'pending' || status === 'idle' ? copy.loading : error?.statusCode === 401 ? copy.signInPrompt : accessDenied ? copy.denied : error ? copy.failed : copy.empty }}</p>
        </article>
        <nav class="wallet-navigation" :aria-label="locale === 'en' ? 'Wallet navigation' : 'เมนูกระเป๋าเงิน'">
          <NuxtLink v-if="error?.statusCode === 401" :to="localePath({ path: '/auth/login', query: { returnTo: route.path } })">
            <span><StoreIcon name="orders" /></span>{{ locale === 'en' ? 'Transaction history' : 'ประวัติธุรกรรม' }}
          </NuxtLink>
          <div v-else class="wallet-nav-unavailable" aria-disabled="true">
            <span><StoreIcon name="orders" /></span>{{ locale === 'en' ? 'Transaction history' : 'ประวัติธุรกรรม' }}
          </div>
          <NuxtLink :to="localePath('/refunds')"><span><StoreIcon name="card" /></span>{{ locale === 'en' ? 'Credit refund history' : 'ประวัติการคืนเครดิต' }}</NuxtLink>
          <NuxtLink :to="localePath('/orders')"><span><StoreIcon name="cart" /></span>{{ locale === 'en' ? 'Order history' : 'ประวัติคำสั่งซื้อ' }}</NuxtLink>
        </nav>
      </div>
      <div v-else class="wallet-layout">
        <div class="wallet-cards">
          <article v-for="wallet in wallets" :key="wallet.id" class="wallet-card" :aria-labelledby="'wallet-title-' + wallet.id">
            <div class="wallet-card-heading">
              <h2 :id="'wallet-title-' + wallet.id"><StoreIcon name="card" />{{ wallet.ledger_scope === 'test' ? 'Test Wallet' : walletTitle(wallet) }}</h2>
              <span class="wallet-status">{{ wallet.ledger_scope === 'test' ? (locale === 'en' ? 'Test' : 'ทดลอง') : walletStatus(wallet.status) }}</span>
            </div>
            <div class="wallet-balance"><span>{{ locale === 'en' ? 'Available credit' : 'เครดิตคงเหลือ' }}</span><strong>{{ money(wallet.available_minor, wallet.currency_code) }}</strong></div>
            <NuxtLink class="wallet-funding" :to="localePath('/wallet/deposit')"><StoreIcon name="card" />{{ locale === 'en' ? 'Funding status' : wallet.ledger_scope === 'test' ? 'สถานะเติมเครดิตทดสอบ' : 'สถานะเติมเครดิต' }}</NuxtLink>
            <p v-if="wallet.ledger_scope === 'test'" class="wallet-note">{{ locale === 'en' ? 'Simulated credit · Not real money' : 'เครดิตจำลอง · ไม่ใช่เงินจริง' }}</p>
            <details class="wallet-details">
              <summary>{{ locale === 'en' ? 'Wallet details' : 'รายละเอียดกระเป๋าเงิน' }}</summary>
              <dl><div><dt>{{ copy.balance }}</dt><dd>{{ money(wallet.balance_minor, wallet.currency_code) }}</dd></div>
                <div><dt>{{ copy.reserved }}</dt><dd>{{ money(wallet.reserved_minor, wallet.currency_code) }}</dd></div>
                <div><dt>{{ locale === 'en' ? 'Status' : 'สถานะ' }}</dt><dd>{{ walletStatus(wallet.status) }}</dd></div></dl>
              <NuxtLink :to="localePath('/wallet/' + encodeURIComponent(wallet.id) + '/history')">{{ copy.history }}</NuxtLink>
            </details>
          </article>
        </div>
        <nav class="wallet-navigation" :aria-label="locale === 'en' ? 'Wallet navigation' : 'เมนูกระเป๋าเงิน'">
          <NuxtLink v-if="wallets.length === 1" :to="localePath('/wallet/' + encodeURIComponent(wallets[0]!.id) + '/history')"><span><StoreIcon name="orders" /></span>{{ locale === 'en' ? 'Transaction history' : 'ประวัติธุรกรรม' }}</NuxtLink>
          <template v-else>
            <NuxtLink v-for="wallet in wallets" :key="wallet.id" :to="localePath('/wallet/' + encodeURIComponent(wallet.id) + '/history')"><span><StoreIcon name="orders" /></span>{{ locale === 'en' ? 'History' : 'ประวัติธุรกรรม' }} · {{ walletTitle(wallet) }}</NuxtLink>
          </template>
          <NuxtLink :to="localePath('/refunds')"><span><StoreIcon name="card" /></span>{{ locale === 'en' ? 'Credit refund history' : 'ประวัติการคืนเครดิต' }}</NuxtLink>
          <NuxtLink :to="localePath('/orders')"><span><StoreIcon name="cart" /></span>{{ locale === 'en' ? 'Order history' : 'ประวัติคำสั่งซื้อ' }}</NuxtLink>
        </nav>
      </div>
    </section>
  </CustomerSurface>
</template>
<style scoped>
.wallet-error { flex-wrap: wrap; }
.wallet-layout { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: start; gap: 12px; }
.wallet-cards, .wallet-navigation { display: grid; gap: 12px; }
.wallet-card { min-width: 0; padding: 22px; border: 1px solid #326a9a; border-radius: 11px; background: linear-gradient(120deg, #173454, #1d5282); color: white; overflow-wrap: anywhere; }
.wallet-card-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.wallet-card-heading h2 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 17px; }
.wallet-status { padding: 3px 6px; border: 1px solid rgb(255 255 255 / 40%); border-radius: 6px; font-size: 12px; }
.wallet-balance { display: grid; margin: 18px 0 14px; }
.wallet-balance span { color: #d3e5f6; font-size: 14px; }
.wallet-balance strong { font-size: clamp(32px, 3.5vw, 48px); line-height: 1.25; }
.wallet-funding { display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 6px 12px; border-radius: 8px; color: #173c66; background: #f4f8ff; font-weight: 700; font-size: 14px; text-decoration: none; }
.wallet-note { margin: 12px 0 0; color: #d3e5f6; font-size: 12px; }
.wallet-details { margin-top: 10px; font-size: 13px; color: #e0efff; }
.wallet-details summary { cursor: pointer; }
.wallet-details dl { display: flex; flex-wrap: wrap; gap: 16px; }
.wallet-details dd { margin: 0; font-weight: 700; }
.wallet-details a { text-decoration: underline; }
.wallet-navigation a { min-height: 80px; display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text); font-weight: 700; text-decoration: none; }
.wallet-navigation a:hover { border-color: var(--primary); }
.wallet-navigation a > span { display: grid; place-items: center; width: 42px; height: 42px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-soft); color: var(--primary-text); }
.wallet-nav-unavailable { min-height: 80px; display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--muted); font-weight: 700; }
.wallet-nav-unavailable > span { display: grid; place-items: center; width: 42px; height: 42px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-soft); color: var(--primary-text); }
@media (max-width: 700px) { .wallet-layout { grid-template-columns: 1fr; } .wallet-card { padding: 16px; } .wallet-navigation a { min-height: 62px; } }
</style>
