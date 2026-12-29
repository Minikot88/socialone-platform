<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
import StoreIcon from '../../components/StoreIcon.vue'
import { asNuxtApiError } from '../../utils/nuxt-api-error'
const formatMinorUnits = useCurrencyPrecision()

type Ready = { available?: boolean; reason?: string; reasons?: string[] }
type Method = { code: string; name: string }
type Methods = Method[] | { data?: Method[] }
type Wallet = { id: string; currency_code: string; available_minor: string; ledger_scope?: string }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  title: 'Add credit', group: 'Finance and orders', amountHeading: 'Credit amount', amount: 'Amount',
  method: 'Payment method', notes: 'Notes', amountPlaceholder: 'Enter amount', notesPlaceholder: 'Notes',
  unavailable: 'Funding is unavailable until payment integration is verified.', retry: 'Try again',
  balance: 'Current credit', signIn: 'Sign in to view your balance', noBalance: 'No wallet available',
  balanceError: 'Could not load your balance', payment: 'Payment', noPayment: 'No payment session is available.',
  submit: 'Funding unavailable', loading: 'Loading…', test: 'Test wallet', wallet: 'Wallet',
} : {
  title: 'เติมเครดิต', group: 'การเงินและคำสั่งซื้อ', amountHeading: 'จำนวนเครดิตที่ต้องการเติม', amount: 'จำนวนเครดิต',
  method: 'วิธีชำระเงิน', notes: 'หมายเหตุ', amountPlaceholder: 'ระบุจำนวนเครดิต', notesPlaceholder: 'หมายเหตุ',
  unavailable: 'ยังไม่เปิดรับเงินจริงจนกว่าระบบชำระเงินจะผ่านการตรวจรับ', retry: 'ลองอีกครั้ง',
  balance: 'เครดิตปัจจุบัน', signIn: 'เข้าสู่ระบบเพื่อดูยอดเครดิต', noBalance: 'ยังไม่มีกระเป๋าเงิน',
  balanceError: 'โหลดข้อมูลเครดิตไม่สำเร็จ', payment: 'การชำระเงิน', noPayment: 'ยังไม่มีรายการชำระเงินที่พร้อมใช้งาน',
  submit: 'ยังไม่เปิดให้เติมเครดิต', loading: 'กำลังโหลด…', test: 'กระเป๋าเงินทดสอบ', wallet: 'กระเป๋าเงิน',
})
const readiness = await useAsyncData<Ready>('wallet-funding-readiness',
  () => $api.getJson<Ready>('v1/finance/wallet-funding-readiness').catch(asNuxtApiError))
const methods = await useAsyncData<Methods>('wallet-funding-methods',
  () => $api.listFinancePaymentMethods<Methods>().catch(asNuxtApiError))
const wallets = await useAsyncData<Wallet[]>('wallets-me',
  () => $api.listMyFinanceWallets<Wallet[]>().catch(asNuxtApiError))
const rows = computed(() => methods.error.value ? [] : Array.isArray(methods.data.value) ? methods.data.value : methods.data.value?.data ?? [])
const balances = computed(() => wallets.error.value ? [] : wallets.data.value ?? [])
const ready = ref(false)
const statusHeading = ref<HTMLElement>()
onMounted(() => { ready.value = true })
async function retry() {
  if (!ready.value) return
  await Promise.all([readiness.refresh(), methods.refresh(), wallets.refresh()])
  await nextTick()
  statusHeading.value?.focus()
}
function money(wallet: Wallet) {
  return formatMinorUnits(wallet.available_minor, wallet.currency_code, english.value ? 'en-US' : 'th-TH')
}
</script>

<template>
  <CustomerSurface :group="copy.group" :title="copy.title" subtitle="Deposit" icon="wallet">
    <section class="deposit-layout" data-v49-screen-id="46">
      <div class="deposit-card">
        <h2><StoreIcon name="card" />{{ copy.amountHeading }}</h2>
        <fieldset disabled class="deposit-fields">
          <label>{{ copy.amount }}<input type="text" :placeholder="copy.amountPlaceholder"></label>
          <label>{{ copy.method }}
            <select><option value="">{{ copy.method }}</option><option v-for="item in rows" :key="item.code" :value="item.code">{{ item.name }}</option></select>
          </label>
          <label>{{ copy.notes }}<textarea rows="2" :placeholder="copy.notesPlaceholder" /></label>
        </fieldset>
        <div ref="statusHeading" class="deposit-note" tabindex="-1" role="status">
          {{ readiness.status.value === 'pending' ? copy.loading : readiness.error.value ? copy.unavailable : readiness.data.value?.reason || readiness.data.value?.reasons?.join(' · ') || copy.unavailable }}
        </div>
        <button type="button" class="form-submit" disabled>{{ copy.submit }}</button>
        <button v-if="readiness.error.value || methods.error.value" class="button-secondary retry" type="button" :disabled="!ready" @click="retry">{{ copy.retry }}</button>
      </div>
      <aside class="deposit-card balance-card">
        <h2><StoreIcon name="card" />{{ copy.balance }}</h2>
        <div v-if="wallets.status.value === 'pending'" class="balance-message" role="status">{{ copy.loading }}</div>
        <div v-else-if="wallets.error.value?.statusCode === 401" class="balance-message">
          <NuxtLink class="button-secondary" :to="localePath({ path: '/auth/login', query: { returnTo: '/wallet/deposit' } })">{{ copy.signIn }}</NuxtLink>
        </div>
        <div v-else-if="wallets.error.value" class="balance-message" role="alert">{{ copy.balanceError }}</div>
        <div v-else-if="!balances.length" class="balance-message">{{ copy.noBalance }}</div>
        <div v-for="wallet in balances" v-else :key="wallet.id" class="balance-message">
          <strong>{{ money(wallet) }}</strong><span>{{ wallet.ledger_scope === 'test' ? copy.test : copy.wallet }}</span>
        </div>
        <div class="payment-status"><strong>{{ copy.payment }}</strong><p>{{ copy.noPayment }}</p></div>
      </aside>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.deposit-layout { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); align-items: start; gap: 12px; }
.deposit-card { min-width: 0; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.deposit-card h2 { display: flex; align-items: center; gap: 9px; margin: 0; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 16px; }
.deposit-card h2 svg { color: var(--primary-text); }
.deposit-fields { display: grid; gap: 12px; margin: 12px 0; padding: 0; border: 0; min-width: 0; }
.deposit-fields label { display: grid; gap: 5px; font-size: 14px; font-weight: 700; }
.deposit-fields input, .deposit-fields select, .deposit-fields textarea { width: 100%; min-height: 36px; padding: 7px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--muted); font: inherit; font-weight: 400; opacity: 1; }
.deposit-fields textarea { resize: none; }
.deposit-note { padding: 8px 10px; margin-bottom: 12px; border: 1px solid var(--border); border-left: 3px solid var(--primary); border-radius: 6px; background: var(--surface-soft); color: var(--muted); font-size: 13px; }
.form-submit:disabled { cursor: not-allowed; opacity: .7; }
.retry { margin-top: 10px; }
.balance-message { display: grid; justify-items: center; gap: 4px; padding: 18px 0; color: var(--muted); font-size: 14px; text-align: center; }
.balance-message strong { font-size: 24px; color: var(--primary-text); }
.payment-status { min-height: 120px; display: grid; align-content: center; justify-items: center; padding: 14px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-soft); text-align: center; }
.payment-status strong { color: var(--primary-text); font-size: 14px; }
.payment-status p { margin: 5px 0 0; color: var(--muted); font-size: 13px; }
@media (max-width: 700px) { .deposit-layout { grid-template-columns: 1fr; gap: 10px; } .deposit-card { padding: 12px; } }
</style>
