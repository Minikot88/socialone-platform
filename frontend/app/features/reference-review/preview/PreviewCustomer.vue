<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Bell, Check, ChevronRight, Clock3, CreditCard, Gift, Heart, LifeBuoy, LockKeyhole, PackageCheck, Plus, Receipt, Settings, ShieldCheck, ShoppingCart, UserRound, Wallet, X } from 'lucide-vue-next'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { myAccountCopy } from '../../customer/my-account-copy'
import PreviewDeposit from './PreviewDeposit.vue'
import { locales, localizedPath } from '../../../i18n'
import { customerSample, customerSections, type PreviewTicket } from './customer-data'
import { usePreviewCopy } from './preview-i18n'
import { usePreviewPortalCopy } from './preview-portal-copy'

const props = defineProps<{ page: string }>()
const customerSection = customerSections[0]!
const defaultPage = customerSection.pages[0]!
const route = useRoute()
const router = useRouter()
const { copy, pageLabel, sectionLabel } = usePreviewCopy()
const { portalCopy, t } = usePreviewPortalCopy()
const notice = ref('')
const filter = ref('')
const orderStatus = ref('')
const expanded = ref('')
const editedDisplayName = ref<string | null>(null)
const displayName = computed({ get: () => editedDisplayName.value ?? portalCopy('samplePlayer'), set: value => { editedDisplayName.value = value } })
const emailUpdates = ref(true)
const securityAlerts = ref(true)
const balance = ref(customerSample.balance)
const payment = ref('credit')
const checkoutComplete = ref(false)
const cartQuantity = ref(1)
const cartTotal = computed(() => cartQuantity.value * customerSample.cartPrice)
const checkoutOrders = ref<Array<{ id: string; status: string; date: string; amount: number }>>([])
const testWalletSpent = ref(0)
const canCheckout = computed(() => !checkoutComplete.value && cartQuantity.value > 0 && (payment.value !== 'credit' || balance.value >= cartTotal.value))
const credits = ref<number[]>([])
const refunds = ref<string[]>([])
const checkedIn = ref(false)
const activityPoints = computed(() => 120 + (checkedIn.value ? 20 : 0))
const recoveryStep = ref<'request' | 'reset' | 'done'>('request')
const favorites = ref([...customerSample.favorites])
const followed = ref<string[]>([])
const notifications = ref(customerSample.notifications.map(item => ({ ...item })))
const notificationFilter = ref<'all' | 'unread' | 'read'>('all')
const unreadCount = computed(() => notifications.value.filter(item => !item.read).length)
const visibleNotifications = computed(() => notifications.value.filter(item => notificationFilter.value === 'all' || (notificationFilter.value === 'read' ? item.read : !item.read)))
const ticketDialog = ref<HTMLDialogElement>()
const ticketText = ref('')
const replyText = ref('')
const replies = ref<Record<string, string[]>>({})
const ticketTopic = ref<keyof typeof supportTopics>('payment')
const tickets = ref<PreviewTicket[]>(customerSample.tickets.map(item => ({ ...item })))
const activePage = computed(() => customerSection.pages.find(item => item.id === props.page) ?? defaultPage)
const formattedMoney = computed(() => new Intl.NumberFormat(String(route.params.locale || 'th'), { style: 'currency', currency: 'THB' }))
const localeChoice = computed(() => String(route.params.locale || 'th'))
const sampleSignedOut = computed(() => props.page === 'entry' && route.query.signedOut === '1' ? myAccountCopy(localeChoice.value).sampleLogout : '')
const formattedDate = computed(() => new Intl.DateTimeFormat(localeChoice.value, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }))
const number = computed(() => new Intl.NumberFormat(localeChoice.value))
const routeIcons = { entry: LockKeyhole, register: UserRound, recovery: ShieldCheck, dashboard: UserRound, profile: UserRound, security: ShieldCheck, preferences: Settings, wallet: Wallet, deposit: Wallet, cart: ShoppingCart, checkout: CreditCard, orders: PackageCheck, tracking: Clock3, history: Receipt, favorites: Heart, recent: Clock3, membership: Gift, loyalty: Gift, coupons: Gift, referral: Gift, notifications: Bell, support: LifeBuoy, privacy: LockKeyhole }
const activeIcon = computed(() => routeIcons[activePage.value.id as keyof typeof routeIcons] ?? UserRound)
const allOrders = computed(() => [...checkoutOrders.value, ...customerSample.orders])
const orders = computed(() => allOrders.value.filter(order => {
  const item = sampleOrderLabel(order.id)
  const status = order.status === 'สำเร็จ' ? copy('completed') : t('customer.processing')
  const textMatch = [order.id, item, status].join(' ').toLocaleLowerCase(localeChoice.value).includes(filter.value.trim().toLocaleLowerCase(localeChoice.value))
  return textMatch && (!orderStatus.value || order.status === orderStatus.value)
}))
watch(() => props.page, (page, previous) => {
  if (!(page === 'dashboard' && ['entry', 'register'].includes(previous))) notice.value = ''
  expanded.value = ''
  replyText.value = ''
  if (page === 'recovery') recoveryStep.value = 'request'
  orderStatus.value = ''
  filter.value = ''
  if (ticketDialog.value?.open) ticketDialog.value.close()
})
watch(localeChoice, () => { notice.value = '' })
function simulate(message: string) { notice.value = message }
function validateTicketText(event: Event) {
  const field = event.target as HTMLTextAreaElement
  field.setCustomValidity(field.value.trim() ? '' : t('validation.required'))
}
async function copySampleCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    simulate(portalCopy('copied'))
  } catch {
    simulate(portalCopy('copyUnavailable'))
  }
}
const sampleOrderLabel = (id: string) => (id === 'SO-DEMO-2048' || id.startsWith('SO-TEST-') ? copy('package') : t('customer.shop')) + ' · ' + copy('sample')
const supportTopics = {
  payment: { label: 'customer.payments', answer: 'answerPayment' },
  order: { label: 'customer.timeline', answer: 'answerOrder' },
  refund: { label: 'customer.refunds', answer: 'answerRefund' },
  security: { label: 'customer.security', answer: 'answerSecurity' },
} as const
function topicTitle(id: keyof typeof supportTopics) { return t(supportTopics[id].label) }
function openSampleAccount() {
  simulate(portalCopy('openAccount'))
  void router.push(localizedPath('/preview/customer/profile', String(route.params.locale || 'th')))
}
function recoverSampleAccount() {
  if (recoveryStep.value === 'request') recoveryStep.value = 'reset'
  else {
    recoveryStep.value = 'done'
    simulate(portalCopy('sampleSaved'))
  }
}
function addSampleCredit(amount: number) {
  balance.value += amount
  credits.value.unshift(amount)
  simulate(portalCopy('creditAdded', { amount: localeChoice.value === 'th' ? amount + ' บาท' : formattedMoney.value.format(amount) }))
}
function updateCart(quantity: number) {
  cartQuantity.value = quantity
  checkoutComplete.value = false
}
function submitCheckout() {
  if (!canCheckout.value) return
  const amount = cartTotal.value
  if (payment.value === 'credit') {
    balance.value -= amount
    testWalletSpent.value += amount
  }
  checkoutOrders.value.unshift({ id: `SO-TEST-${checkoutOrders.value.length + 1}`, status: 'สำเร็จ', date: new Date().toISOString(), amount })
  checkoutComplete.value = true
  cartQuantity.value = 0
  simulate(copy('completed') + ' · ' + copy('sample'))
}
function changeLocale(event: Event) {
  const locale = (event.target as HTMLSelectElement).value
  if (locales.some(item => item.code === locale)) void router.replace({ path: localizedPath(route.path, locale), query: route.query, hash: route.hash })
}
function markNotificationsRead() { notifications.value.forEach(item => { item.read = true }) }
function readNotification(id: string) {
  const item = notifications.value.find(item => item.id === id)
  if (!item) return
  item.read = true
  if (notificationFilter.value === 'unread') notificationFilter.value = 'all'
  expanded.value = expanded.value === id ? '' : id
}
async function openTicket() {
  ticketText.value = ''
  ticketTopic.value = 'payment'
  await nextTick()
  ticketDialog.value?.showModal()
}
function submitTicket() {
  const text = ticketText.value.trim()
  if (!text) return
  const id = `SUP-DEMO-${53 + tickets.value.length - customerSample.tickets.length}`
  tickets.value.unshift({ id, topic: ticketTopic.value, detail: text })
  expanded.value = id
  ticketDialog.value?.close()
  simulate(t('customer.ticketCreated') + ' · ' + id)
}
function toggleTicket(id: string) {
  expanded.value = expanded.value === id ? '' : id
  replyText.value = ''
}
function replyToTicket(id: string) {
  const message = replyText.value.trim()
  if (!message) return
  replies.value[id] = [...(replies.value[id] ?? []), message]
  replyText.value = ''
  simulate(portalCopy('sampleSaved'))
}
function requestRefund(id: string) {
  if (refunds.value.includes(id)) return
  refunds.value.push(id)
  simulate(t('customer.refundRequested') + ' · ' + id)
}
function toggleFollow(id: string) {
  followed.value = followed.value.includes(id) ? followed.value.filter(item => item !== id) : [...followed.value, id]
}
const thaiHeadings: Record<string, string> = {
  "entry": "ยินดีต้อนรับกลับ",
  "register": "สร้างบัญชีตัวอย่าง",
  "recovery": "กู้คืนการเข้าถึงบัญชี",
  "dashboard": "ภาพรวมบัญชี",
  "profile": "โปรไฟล์ลูกค้า",
  "security": "ความปลอดภัยและเซสชัน",
  "preferences": "การตั้งค่าและภาษา",
  "wallet": "กระเป๋าเครดิต",
  "deposit": "เติมเครดิต TEST",
  "cart": "ตะกร้า",
  "checkout": "ตรวจสอบการชำระเงิน",
  "orders": "คำสั่งซื้อของฉัน",
  "tracking": "ติดตามรายการ",
  "history": "ประวัติการชำระเงินและคืนเงิน",
  "favorites": "รายการโปรด",
  "recent": "ดูล่าสุด",
  "membership": "สมาชิกและระดับ VIP",
  "loyalty": "แต้มสะสม",
  "coupons": "คูปองของฉัน",
  "referral": "ชวนเพื่อน",
  "notifications": "การแจ้งเตือน",
  "support": "ศูนย์ช่วยเหลือ",
  "privacy": "ข้อมูลและความเป็นส่วนตัว"
}
const heading = computed(() => pageLabel('customer', activePage.value.id, thaiHeadings[activePage.value.id] ?? activePage.value.label))
</script>

<template>
  <section class="customer-preview">
    <header class="customer-preview__hero">
      <span class="customer-preview__hero-icon"><component :is="activeIcon" :size="24" aria-hidden="true" /></span>
      <div class="customer-preview__heading"><p class="customer-preview__eyebrow">{{ sectionLabel('customer', 'บัญชีลูกค้า') }}</p><h1>{{ heading }}</h1></div>
      <span class="customer-preview__test">{{ copy('sample') }}</span>
    </header>

    <div v-if="sampleSignedOut" class="customer-preview__notice"><p role="status"><Check :size="16" aria-hidden="true" /> {{ sampleSignedOut }}</p></div>
    <div v-else-if="notice" class="customer-preview__notice"><p role="status"><Check :size="16" aria-hidden="true" /> {{ notice }}</p><button type="button" :aria-label="copy('close')" @click="notice = ''"><X :size="17" aria-hidden="true" /></button></div>

    <section v-show="page === 'deposit'">
      <PreviewDeposit :balance="balance" :spent="testWalletSpent" @credit="addSampleCredit" />
      <div class="preview-actions"><LocaleLink to="/preview/customer/wallet">{{ pageLabel('customer', 'wallet', 'กระเป๋า TEST') }}</LocaleLink></div>
    </section>

    <section v-if="['entry','register','recovery'].includes(page)" class="preview-grid customer-preview__form-layout">
      <article class="preview-card customer-preview__auth">
        <h2>{{ page === 'entry' ? copy('login') : page === 'register' ? copy('register') : pageLabel('customer', 'recovery', 'กู้คืนบัญชี') }}</h2>
        <p>{{ page === 'recovery' ? portalCopy('recoveryPreview') : portalCopy('sampleMemory') }}</p>
        <div v-if="page === 'recovery' && recoveryStep === 'done'" class="preview-actions">
          <LocaleLink class="primary" to="/preview/customer/entry">{{ copy('backToLogin') }}</LocaleLink>
        </div>
        <form v-else class="preview-fields" @submit.prevent="page === 'recovery' ? recoverSampleAccount() : openSampleAccount()">
          <label>{{ copy('email') }}<input :value="customerSample.email" readonly autocomplete="off"></label>
          <label v-if="page !== 'recovery'">{{ copy('password') }}<input type="password" value="sample-only" readonly autocomplete="off"></label>
          <label v-else-if="recoveryStep === 'reset'">{{ t('customer.newPassword') }} · {{ copy('sample') }}<input type="password" value="SocialOne-PREVIEW" readonly autocomplete="off"></label>
          <div class="preview-actions">
            <button class="primary" type="submit">{{ page === 'entry' ? portalCopy('openAccount') : page === 'register' ? portalCopy('registerAccount') : recoveryStep === 'reset' ? copy('save') : portalCopy('recoverySteps') }}</button>
            <LocaleLink v-if="page === 'entry'" to="/preview/customer/register">{{ copy('register') }}</LocaleLink>
            <LocaleLink v-if="page === 'entry'" to="/preview/customer/recovery">{{ pageLabel('customer', 'recovery', 'ลืมรหัสผ่าน') }}</LocaleLink>
          </div>
        </form>
      </article>
      <article class="preview-card customer-preview__aside"><ShieldCheck :size="21" aria-hidden="true" /><h2>{{ pageLabel('customer', 'security', 'ช่วยให้บัญชีปลอดภัย') }}</h2><p>{{ t('customer.securityInfo') }}</p><LocaleLink class="customer-preview__link" to="/preview/customer/security">{{ t('customer.security') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
    </section>

    <section v-else-if="page === 'dashboard'" class="preview-grid">
      <article class="preview-card customer-preview__wallet"><Wallet :size="22" aria-hidden="true" /><h2>{{ t('portal.010') }} <bdi>{{ displayName }}</bdi></h2><div class="customer-preview__metric" dir="ltr">{{ formattedMoney.format(balance) }} <small>TEST</small></div><LocaleLink class="customer-preview__link" to="/preview/customer/wallet">{{ localeChoice === 'th' ? 'ดูกระเป๋าเครดิต' : t('customer.wallet') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
      <article class="preview-card"><PackageCheck :size="22" aria-hidden="true" /><h2>{{ t('customer.timeline') }}</h2><div class="customer-preview__metric">1</div><p>{{ t('customer.processing') }}</p><LocaleLink class="customer-preview__link" to="/preview/customer/tracking">{{ t('customer.timeline') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
      <article class="preview-card"><Gift :size="22" aria-hidden="true" /><h2>{{ copy('vip') }}</h2><div class="customer-preview__metric">{{ number.format(activityPoints) }} <small>{{ portalCopy('points') }}</small></div><p>{{ portalCopy('starter') }} · {{ number.format(1) }} {{ t('ui.coupon') }}</p><div class="preview-actions"><LocaleLink to="/preview/customer/membership">{{ t('customer.membership') }}</LocaleLink><LocaleLink to="/preview/customer/loyalty">{{ copy('loyalty') }}</LocaleLink></div></article>
      <article class="preview-card customer-preview__span"><h2>{{ copy('orders') }}</h2><ul class="customer-preview__activity"><li v-for="order in allOrders.slice(0, 4)" :key="order.id"><Receipt :size="18" aria-hidden="true" /><span><strong>{{ sampleOrderLabel(order.id) }}</strong><small>{{ order.id }} · {{ order.status === 'สำเร็จ' ? copy('completed') : t('customer.processing') }}</small></span><strong>{{ formattedMoney.format(order.amount) }}</strong></li></ul><LocaleLink class="customer-preview__link" to="/preview/customer/orders">{{ copy('viewAll') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
    </section>

    <section v-else-if="page === 'profile'" class="preview-card">
      <h2>{{ t('customer.profile') }} · {{ copy('sample') }}</h2><form class="preview-fields" @submit.prevent="simulate(portalCopy('sampleSaved'))"><label>{{ t('customer.name') }}<input v-model="displayName" autocomplete="off"></label><label>{{ copy('email') }} · {{ copy('sample') }}<input :value="customerSample.email" readonly aria-describedby="profile-note"></label><button type="submit">{{ copy('save') }}</button></form><p id="profile-note">{{ portalCopy('sampleMemory') }}</p>
    </section>

    <section v-else-if="page === 'security'" class="preview-grid">
      <article class="preview-card"><h2>{{ t('customer.sessions') }}</h2><p>{{ t('customer.sessionCurrent') }} · {{ copy('sample') }}</p><button type="button" @click="simulate(portalCopy('sampleSaved'))">{{ t('customer.revokeOthers') }}</button></article>
      <article class="preview-card"><h2>{{ t('account.004') }}</h2><p>{{ t('customer.securityInfo') }}</p><button type="button" @click="simulate(portalCopy('sampleSaved'))">{{ t('customer.changePassword') }}</button><label class="customer-preview__toggle"><input v-model="securityAlerts" type="checkbox"> {{ portalCopy('loginAlert') }}</label></article>
    </section>

    <section v-else-if="page === 'preferences'" class="preview-card customer-preview__settings">
      <h2>{{ t('customer.preferences') }}</h2><label>{{ copy('chooseLanguage') }}<select :value="localeChoice" @change="changeLocale"><option v-for="item in locales" :key="item.code" :lang="item.htmlLang" :value="item.code">{{ item.nativeName }}</option></select></label><label class="customer-preview__toggle"><input v-model="emailUpdates" type="checkbox"> {{ portalCopy('emailOffers') }}</label><label class="customer-preview__toggle"><input v-model="securityAlerts" type="checkbox"> {{ t('notifications.preferences.security') }}</label><button type="button" @click="simulate(portalCopy('sampleSaved'))">{{ copy('save') }}</button>
    </section>

    <section v-else-if="page === 'wallet'" class="preview-grid">
      <article class="preview-card customer-preview__wallet"><Wallet :size="22" aria-hidden="true" /><h2>{{ copy('testWallet') }}</h2><div class="customer-preview__metric" dir="ltr">{{ formattedMoney.format(balance) }} <small>TEST</small></div><div class="preview-actions"><LocaleLink class="primary" to="/preview/customer/deposit">{{ pageLabel('customer', 'deposit', 'เติมเครดิต TEST') }}</LocaleLink></div></article>
      <article class="preview-card"><Receipt :size="20" aria-hidden="true" /><h2>{{ t('customer.activity') }}</h2><ul class="customer-preview__activity"><li v-for="(amount, index) in credits" :key="index"><Plus :size="17" aria-hidden="true" /><span>{{ t('customer.confirmDeposit') }}</span><strong>+{{ formattedMoney.format(amount) }}</strong></li><li><CreditCard :size="17" aria-hidden="true" /><span>{{ portalCopy('startingBalance') }}</span><strong>{{ formattedMoney.format(customerSample.balance) }}</strong></li></ul><LocaleLink class="customer-preview__link" to="/preview/customer/history">{{ localeChoice === 'th' ? 'ดูประวัติเครดิต' : t('portal.035') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
    </section>

    <section v-else-if="page === 'cart' || page === 'checkout'" class="preview-grid">
      <article class="preview-card">
        <PackageCheck :size="21" aria-hidden="true" /><h2>{{ copy('orderSummary') }}</h2>
        <ul v-if="cartQuantity" class="customer-preview__activity">
          <li><span>{{ copy('package') }} · {{ copy('sample') }} × {{ number.format(cartQuantity) }}</span><strong>{{ formattedMoney.format(customerSample.cartPrice) }}</strong></li>
          <li><strong>{{ copy('total') }}</strong><strong>{{ formattedMoney.format(cartTotal) }} TEST</strong></li>
        </ul>
        <p v-else role="status">{{ checkoutComplete && page === 'checkout' ? checkoutOrders[0]?.id : copy('empty') }}</p>
        <div v-if="page === 'cart'" class="preview-actions">
          <label v-if="cartQuantity" class="preview-fields">{{ copy('quantity') }}
            <select :value="cartQuantity" @change="updateCart(Number(($event.target as HTMLSelectElement).value))">
              <option v-for="count in 5" :key="count" :value="count">{{ number.format(count) }}</option>
            </select>
          </label>
          <button v-if="cartQuantity" type="button" class="secondary" @click="updateCart(0)">{{ t('ui.remove') }}</button>
          <button v-else type="button" class="secondary" @click="updateCart(1)">{{ t('ui.addToCart') }} · {{ copy('sample') }}</button>
          <LocaleLink v-if="cartQuantity" class="primary" to="/preview/customer/checkout">{{ pageLabel('customer', 'checkout', 'ชำระเงิน') }}</LocaleLink>
        </div>
        <LocaleLink v-else-if="checkoutComplete" to="/preview/customer/orders">{{ copy('orders') }}</LocaleLink>
        <LocaleLink v-else to="/preview/customer/cart">{{ t('ui.cart') }}</LocaleLink>
      </article>
      <form v-if="page === 'checkout' && cartQuantity" class="preview-card" @submit.prevent="submitCheckout">
        <h2>{{ copy('payment') }}</h2>
        <label class="customer-preview__toggle"><input v-model="payment" type="radio" name="preview-customer-payment" value="credit"> {{ copy('testWallet') }} {{ formattedMoney.format(balance) }}</label>
        <label class="customer-preview__toggle"><input v-model="payment" type="radio" name="preview-customer-payment" value="qr"> {{ copy('qrPreview') }}</label>
        <div class="preview-actions"><button type="submit" :disabled="!canCheckout">{{ copy('confirm') }}</button><LocaleLink v-if="!canCheckout" to="/preview/customer/deposit">{{ pageLabel('customer', 'deposit', 'เติมเครดิต TEST') }}</LocaleLink></div>
      </form>
    </section>

    <section v-else-if="['orders','tracking','history'].includes(page)" class="preview-card">
      <div class="customer-preview__table-head"><h2>{{ copy('orders') }}</h2><span>{{ number.format(orders.length) }} {{ t('adminCenter.itemCount') }}</span></div>
      <div class="preview-fields customer-preview__filters"><label>{{ copy('search') }}<input v-model="filter" :placeholder="t('customer.search')" type="search"></label><label>{{ copy('status') }}<select v-model="orderStatus"><option value="">{{ copy('all') }}</option><option value="กำลังดำเนินการ">{{ t('customer.processing') }}</option><option value="สำเร็จ">{{ copy('completed') }}</option></select></label></div>
      <div class="preview-table-wrap" role="region" tabindex="0" :aria-label="copy('orders')"><table><thead><tr><th scope="col">{{ t('customer.orderNumber') }}</th><th scope="col">{{ copy('order') }}</th><th scope="col">{{ t('adminCenter.field.updated') }}</th><th scope="col">{{ copy('status') }}</th><th scope="col">{{ copy('amount') }}</th><th scope="col">{{ copy('details') }}</th></tr></thead><tbody><template v-for="order in orders" :key="order.id"><tr><th scope="row">{{ order.id }}</th><td>{{ sampleOrderLabel(order.id) }}</td><td>{{ formattedDate.format(new Date(order.date)) }}</td><td><span class="customer-preview__status">{{ order.status === 'สำเร็จ' ? copy('completed') : t('customer.processing') }}</span></td><td>{{ formattedMoney.format(order.amount) }} TEST</td><td><button type="button" class="text-button" :aria-expanded="expanded === order.id" @click="expanded = expanded === order.id ? '' : order.id">{{ expanded === order.id ? copy('close') : copy('details') }}</button></td></tr><tr v-if="expanded === order.id"><td colspan="6"><p>{{ order.status === 'สำเร็จ' ? t('customer.delivered') : t('customer.processing') }}</p><button type="button" :disabled="refunds.includes(order.id)" @click="requestRefund(order.id)">{{ refunds.includes(order.id) ? t('customer.refundRequested') : t('customer.requestRefund') }}</button></td></tr></template><tr v-if="orders.length === 0"><td colspan="6">{{ copy('noResults') }}</td></tr></tbody></table></div>
      <ol v-if="page === 'tracking'" class="customer-preview__steps" :aria-label="t('customer.timeline')"><li><Check :size="16" aria-hidden="true" /> {{ t('customer.posted') }}</li><li><Clock3 :size="16" aria-hidden="true" /> {{ t('customer.processing') }}</li><li><PackageCheck :size="16" aria-hidden="true" /> {{ t('customer.delivered') }}</li></ol>
      <p v-if="page === 'history'">{{ refunds.length ? t('customer.refundRequested') + ' · ' + number.format(refunds.length) : copy('empty') }}</p>
    </section>

    <section v-else-if="['favorites','recent'].includes(page)" class="preview-grid">
      <article v-for="item in (page === 'favorites' ? favorites : customerSample.recent)" :key="item.id" class="preview-card"><component :is="page === 'favorites' ? Heart : Clock3" :size="20" aria-hidden="true" /><h2>{{ item.title }}</h2><p>{{ item.description }}</p><div class="preview-actions"><LocaleLink :to="item.to">{{ copy('details') }}</LocaleLink><button v-if="page === 'favorites'" type="button" class="secondary" :aria-pressed="followed.includes(item.id)" @click="toggleFollow(item.id)">{{ followed.includes(item.id) ? t('customer.unfollow') : t('customer.follow') }}</button><button v-if="page === 'favorites'" type="button" class="text-button" @click="favorites = favorites.filter(favorite => favorite.id !== item.id); simulate(portalCopy('sampleSaved'))">{{ t('ui.remove') }}</button></div></article>
      <p v-if="page === 'favorites' && !favorites.length" class="preview-card">{{ copy('empty') }}</p>
      <div v-if="page === 'favorites'" class="preview-card preview-actions">
        <LocaleLink :to="{ path: '/preview/games/catalog', query: { view: 'favorites' } }">{{ copy('games') }} · {{ copy('favorites') }}</LocaleLink>
        <LocaleLink :to="{ path: '/preview/social/catalog', query: { view: 'favorites' } }">{{ sectionLabel('social', 'โซเชียล') }} · {{ copy('favorites') }}</LocaleLink>
      </div>
    </section>

    <section v-else-if="['membership','loyalty','coupons','referral'].includes(page)" class="preview-grid">
      <article v-if="page === 'membership'" class="preview-card customer-preview__tier"><p>{{ t('customer.membership') }}</p><h2>{{ portalCopy('starter') }}</h2><div class="customer-preview__progress"><span /></div><p>{{ portalCopy('nextTier', { count: number.format(380) }) }}</p><button type="button" @click="simulate(portalCopy('sampleSaved'))">{{ portalCopy('benefits') }}</button></article>
      <article v-else-if="page === 'loyalty'" class="preview-card"><h2>{{ copy('loyalty') }}</h2><div class="customer-preview__metric">{{ number.format(activityPoints) }} <small>{{ portalCopy('points') }} · {{ copy('sample') }}</small></div><p aria-live="polite">{{ t('customer.activityPoints', { points: number.format(activityPoints), days: number.format(checkedIn ? 1 : 0) }) }}</p><button type="button" :disabled="checkedIn" @click="checkedIn = true">{{ t(checkedIn ? 'customer.checkedIn' : 'customer.checkin') }}</button></article>
      <article v-else-if="page === 'coupons'" class="preview-card"><h2>WELCOME-DEMO</h2><p>{{ portalCopy('sampleDiscount', { amount: formattedMoney.format(20), minimum: formattedMoney.format(200) }) }}</p><span class="customer-preview__status">{{ copy('sample') }}</span><button type="button" @click="copySampleCode('WELCOME-DEMO')">{{ portalCopy('copyCode') }}</button></article>
      <article v-else class="preview-card"><h2>{{ t('account.016') }}</h2><div class="customer-preview__metric">PLAY-DEMO</div><p>{{ t('customer.referred', { count: number.format(2) }) }} · {{ formattedMoney.format(0) }} TEST</p><button type="button" @click="copySampleCode('PLAY-DEMO')">{{ portalCopy('copyCode') }}</button></article>
      <article class="preview-card"><h2>{{ copy('details') }}</h2><p>{{ t('customer.pointsPolicy') }}</p><LocaleLink to="/preview/customer/dashboard">{{ copy('overview') }}</LocaleLink></article>
    </section>

    <section v-else-if="page === 'notifications'" class="preview-card">
      <div class="customer-preview__table-head"><div><h2>{{ copy('notices') }}</h2><p aria-live="polite">{{ t('notifications.unread', { count: number.format(unreadCount) }) }}</p></div><button type="button" class="secondary" :disabled="unreadCount === 0" @click="markNotificationsRead">{{ t('customer.readAll') }}</button></div>
      <div class="customer-preview__tabs"><button type="button" :aria-pressed="notificationFilter === 'all'" @click="notificationFilter = 'all'">{{ copy('all') }}</button><button type="button" :aria-pressed="notificationFilter === 'unread'" @click="notificationFilter = 'unread'">{{ t('customer.unread') }}</button><button type="button" :aria-pressed="notificationFilter === 'read'" @click="notificationFilter = 'read'">{{ portalCopy('read') }}</button></div>
      <article v-for="item in visibleNotifications" :key="item.id" class="customer-preview__message"><Bell :size="19" aria-hidden="true" /><div><h3 lang="th">{{ item.title }}</h3><p><span lang="th">{{ item.category }}</span><span v-if="!item.read" class="customer-preview__dot">{{ t('customer.unread') }}</span></p><p v-if="expanded === item.id" lang="th">{{ item.detail }}</p></div><button type="button" class="text-button" :aria-expanded="expanded === item.id" @click="readNotification(item.id)">{{ expanded === item.id ? copy('close') : copy('details') }}</button></article>
      <p v-if="!visibleNotifications.length">{{ copy('empty') }}</p>
    </section>

    <section v-else-if="page === 'support'" class="preview-grid">
      <article class="preview-card">
        <div class="customer-preview__table-head"><h2>{{ t('customer.supportThread') }}</h2><button type="button" @click="openTicket"><Plus :size="16" aria-hidden="true" /> {{ t('customer.createTicket') }}</button></div>
        <div v-for="ticket in tickets" :key="ticket.id" class="customer-preview__support-item">
          <strong>{{ topicTitle(ticket.topic) }}</strong><small>{{ ticket.id }} · {{ portalCopy('waitingReply') }}</small>
          <button type="button" class="text-button" :aria-expanded="expanded === ticket.id" @click="toggleTicket(ticket.id)">{{ expanded === ticket.id ? copy('close') : copy('details') }}</button>
          <template v-if="expanded === ticket.id">
            <p>{{ ticket.detail }}</p>
            <ul v-if="replies[ticket.id]?.length"><li v-for="(message, index) in replies[ticket.id]" :key="index">{{ message }}</li></ul>
            <form class="preview-fields" @submit.prevent="replyToTicket(ticket.id)">
              <label>{{ t('customer.reply') }} · {{ copy('sample') }}<textarea v-model="replyText" rows="2" maxlength="240" required /></label>
              <button type="submit" :disabled="!replyText.trim()">{{ copy('send') }}</button>
            </form>
          </template>
        </div>
      </article>
      <article class="preview-card"><h2>{{ copy('faq') }}</h2><details v-for="(topic, id) in supportTopics" :key="id" class="customer-preview__topic"><summary>{{ t(topic.label) }} <ChevronRight :size="17" aria-hidden="true" /></summary><p>{{ portalCopy(topic.answer) }}</p></details><LocaleLink class="customer-preview__link" to="/preview/help/faq">{{ copy('viewAll') }} <ArrowRight :size="16" aria-hidden="true" /></LocaleLink></article>
      <dialog ref="ticketDialog" class="customer-preview__dialog" aria-labelledby="preview-ticket-title"><form class="preview-fields" @submit.prevent="submitTicket"><h2 id="preview-ticket-title">{{ portalCopy('ticketPreview') }}</h2><label>{{ t('customer.subject') }}<select v-model="ticketTopic"><option v-for="(topic, id) in supportTopics" :key="id" :value="id">{{ t(topic.label) }}</option></select></label><label>{{ copy('details') }}<textarea v-model="ticketText" rows="4" maxlength="240" required autofocus @invalid="validateTicketText" @input="validateTicketText"></textarea></label><div class="preview-actions"><button type="button" class="secondary" @click="ticketDialog?.close()">{{ copy('cancel') }}</button><button type="submit">{{ copy('send') }}</button></div></form></dialog>
    </section>

    <section v-else-if="page === 'privacy'" class="preview-grid">
      <article class="preview-card"><h2>{{ copy('privacy') }}</h2><p>{{ heading }} · <bdi>{{ displayName }}</bdi> · <bdi>{{ customerSample.email }}</bdi></p><div class="preview-actions"><button type="button" @click="simulate(portalCopy('noDataChanges'))">{{ portalCopy('requestCopy') }}</button><button type="button" class="secondary" @click="simulate(portalCopy('noDataChanges'))">{{ portalCopy('requestDeletion') }}</button></div><small>{{ portalCopy('noDataChanges') }}</small></article>
      <article class="preview-card"><h2>{{ t('customer.settings') }}</h2><label class="customer-preview__toggle"><input v-model="emailUpdates" type="checkbox"> {{ portalCopy('emailOffers') }}</label><div class="preview-actions"><button type="button" @click="simulate(portalCopy('sampleSaved'))">{{ copy('save') }}</button><LocaleLink to="/preview/help/privacy">{{ copy('privacy') }}</LocaleLink></div></article>
    </section>
  </section>
</template>

<style scoped>
.customer-preview {
  display: grid;
  gap: .85rem;
  min-inline-size: 0;
  color: var(--pv-ink);
}
.customer-preview .preview-card {
  min-inline-size: 0;
  padding: clamp(.85rem, 2vw, 1.25rem);
  background: var(--pv-paper);
  border: 1px solid var(--pv-line);
  border-radius: var(--pv-radius);
  box-shadow: var(--pv-shadow);
}
.customer-preview h1, .customer-preview h2, .customer-preview h3 { margin: 0; overflow-wrap: anywhere; }
.customer-preview h2 { font-size: 1.0625rem; }
.customer-preview h3 { font-size: .94rem; }
.customer-preview p { margin: .4rem 0 .65rem; color: var(--pv-muted); overflow-wrap: anywhere; }
.customer-preview__hero {
  display: flex;
  align-items: center;
  gap: .75rem;
  padding: .78rem 1rem;
  background: #142e53;
  color: #fff;
  border: 1px solid #24496e;
  border-radius: var(--pv-radius);
}
.customer-preview__hero-icon {
  display: grid;
  place-items: center;
  flex: none;
  inline-size: 44px;
  block-size: 44px;
  border-radius: 9px;
  color: #9edcff;
  background: #214671;
}
.customer-preview__heading { min-inline-size: 0; flex: 1; }
.customer-preview__hero h1 { color: inherit; font-size: clamp(1.2rem, 2.5vw, 1.65rem); }
.customer-preview .customer-preview__eyebrow { color: #c5d9f3; margin: 0; font-size: .78rem; }
.customer-preview__test, .customer-preview__status {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: .18rem .58rem;
  font-weight: 700;
  font-size: .76rem;
}
.customer-preview__test { background: #254975; color: #fff; }
.customer-preview__status { background: var(--pv-subtle); color: var(--pv-link); }
.customer-preview__notice {
  display: flex;
  align-items: center;
  gap: .5rem;
  justify-content: space-between;
  padding: .3rem .75rem;
  background: var(--pv-success-bg);
  border: 1px solid var(--pv-line);
  color: var(--pv-success);
  border-radius: var(--pv-radius);
}
.customer-preview__notice p { display: flex; margin: 0; align-items: center; gap: .45rem; color: inherit; }
.customer-preview__notice svg { flex: none; }
.customer-preview__notice button { background: transparent; color: inherit; padding-inline: .45rem; }
.customer-preview button, .customer-preview .preview-actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .38rem;
  font: inherit;
  font-weight: 650;
  text-decoration: none;
  border: 1px solid transparent;
  border-radius: 7px;
  padding: .48rem .72rem;
  min-block-size: 42px;
  cursor: pointer;
  overflow-wrap: anywhere;
  background: var(--pv-press);
  color: #fff;
}
.customer-preview button:disabled { opacity: .55; cursor: default; }
.customer-preview button.secondary, .customer-preview .preview-actions a { border-color: var(--pv-line); background: var(--pv-soft); color: var(--pv-link); }
.customer-preview button.text-button { background: transparent; color: var(--pv-link); padding-inline: .2rem; }
.customer-preview .preview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: .8rem; }
.customer-preview .customer-preview__form-layout { grid-template-columns: minmax(0, 1.25fr) minmax(0, .9fr); align-items: start; }
.customer-preview__span { grid-column: 1 / -1; }
.customer-preview .preview-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-block: .7rem 0; }
.customer-preview .preview-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .7rem; align-items: end; }
.customer-preview label { display: grid; gap: .32rem; min-inline-size: 0; }
.customer-preview input:not([type="checkbox"]):not([type="radio"]), .customer-preview select, .customer-preview textarea {
  min-inline-size: 0;
  inline-size: 100%;
  min-block-size: 42px;
  border: 1px solid var(--pv-line);
  border-radius: 7px;
  padding: .45rem .6rem;
  font: inherit;
  color: var(--pv-ink);
  background: var(--pv-paper);
}
.customer-preview textarea { resize: vertical; }
.customer-preview__toggle { display: flex !important; align-items: center; min-block-size: 42px; gap: .5rem; margin-block: .25rem; }
.customer-preview__toggle input { margin: 0; accent-color: var(--pv-press); }
.customer-preview__metric { width: fit-content; font-size: clamp(1.65rem, 3vw, 2.1rem); font-weight: 780; color: var(--pv-link); margin-block: .45rem; font-variant-numeric: tabular-nums; }
.customer-preview__metric small { font-size: .75rem; font-weight: 650; color: var(--pv-muted); }
.customer-preview .customer-preview__wallet { background: var(--pv-subtle); }
.customer-preview .customer-preview__link { display: inline-flex; align-items: center; gap: .4rem; min-block-size: 42px; color: var(--pv-link); font-weight: 700; }
.customer-preview__link svg { flex: none; }
[dir="rtl"] .customer-preview__link svg { transform: scaleX(-1); }
.customer-preview__activity { list-style: none; margin-block: .45rem; padding: 0; }
.customer-preview__activity li {
  display: grid;
  grid-auto-flow: column;
  justify-content: space-between;
  align-items: center;
  gap: .65rem;
  padding-block: .55rem;
  border-block-end: 1px solid var(--pv-line);
}
.customer-preview__activity li > svg { color: var(--pv-link); }
.customer-preview__activity li > span { overflow-wrap: anywhere; }
.customer-preview__activity li > strong:last-child { text-align: end; }
.customer-preview__activity small, .customer-preview__support-item small { display: block; color: var(--pv-muted); margin: .12rem 0; }
.customer-preview__settings { display: grid; gap: .48rem; max-inline-size: 45rem; align-items: start; }
.customer-preview__aside ul { padding-inline-start: 1.2rem; line-height: 1.7; }
.customer-preview__aside > svg, .customer-preview .preview-card > svg { color: var(--pv-link); margin-block-end: .45rem; }
.customer-preview__table-head { display: flex; justify-content: space-between; align-items: center; gap: .7rem; flex-wrap: wrap; }
.customer-preview__table-head p { margin-block: .25rem; }
.customer-preview__filters { margin-block: .75rem; }
.customer-preview .preview-table-wrap { overflow: auto; max-inline-size: 100%; border: 1px solid var(--pv-line); border-radius: 8px; }
.customer-preview table { border-collapse: collapse; inline-size: 100%; min-inline-size: 39rem; }
.customer-preview table thead { background: var(--pv-soft); }
.customer-preview th, .customer-preview td { text-align: start; padding: .48rem .58rem; border-block-end: 1px solid var(--pv-line); vertical-align: middle; }
.customer-preview tbody tr:last-child > * { border-block-end: 0; }
.customer-preview__steps { display: flex; flex-wrap: wrap; gap: .5rem 1rem; padding: .68rem .8rem; margin: .7rem 0 0; background: var(--pv-subtle); border-radius: 7px; list-style: none; font-weight: 650; }
.customer-preview__steps li { display: flex; align-items: center; gap: .35rem; }
.customer-preview .customer-preview__tier { color: #fff; background: #16365c; }
.customer-preview__tier p { color: #e1eaff; }
.customer-preview__progress { block-size: .5rem; background: #ffffff40; border-radius: 1rem; overflow: hidden; margin-block: .6rem; }
.customer-preview__progress span { display: block; inline-size: 24%; block-size: 100%; background: #67e8f9; }
.customer-preview__tabs { display: flex; flex-wrap: wrap; gap: .42rem; margin-block: .6rem; }
.customer-preview__tabs button:not([aria-pressed="true"]) { color: var(--pv-link); background: var(--pv-soft); }
.customer-preview__message {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: .65rem;
  padding-block: .65rem;
  border-block-start: 1px solid var(--pv-line);
}
.customer-preview__message > svg { margin-block-start: .2rem; color: var(--pv-link); }
.customer-preview__message p { margin: .2rem 0 0; }
.customer-preview__dot { margin-inline-start: .42rem; border-radius: 99px; padding: .1rem .36rem; background: var(--pv-subtle); color: var(--pv-link); font-size: .7rem; }
.customer-preview__support-item { display: grid; gap: .15rem; border-block-end: 1px solid var(--pv-line); padding-block: .6rem; }
.customer-preview__support-item .text-button { justify-self: start; min-height: 34px; }
.customer-preview__topic { background: var(--pv-soft); border: 1px solid var(--pv-line); border-radius: 7px; margin-block: .4rem; padding-inline: .6rem; }
.customer-preview__topic summary { display: flex; justify-content: space-between; align-items: center; min-block-size: 42px; cursor: pointer; list-style: none; }
.customer-preview__topic summary::-webkit-details-marker { display: none; }
.customer-preview__topic[open] summary > svg { transform: rotate(90deg); }
.customer-preview__dialog { position: fixed; inset: 0; margin: auto; max-inline-size: min(29rem, calc(100% - 1.5rem)); width: 100%; max-block-size: min(90dvh, 34rem); border: 1px solid var(--pv-line); border-radius: var(--pv-radius); padding: 1rem; background: var(--pv-paper); color: var(--pv-ink); }
.customer-preview__dialog::backdrop { background: #071b38a6; }
.customer-preview__dialog .preview-fields { grid-template-columns: minmax(0, 1fr); }
@media (max-width: 640px) {
  .customer-preview { gap: .65rem; }
  .customer-preview .customer-preview__form-layout { grid-template-columns: minmax(0, 1fr); }
  .customer-preview__hero { padding: .62rem .72rem; gap: .5rem; }
  .customer-preview__hero-icon { inline-size: 35px; block-size: 35px; }
  .customer-preview__hero-icon > svg { width: 20px; height: 20px; }
  .customer-preview__test { max-inline-size: 6.5rem; text-align: start; overflow-wrap: anywhere; }
  .customer-preview__activity li { gap: .45rem; }
}
</style>
