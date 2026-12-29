<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import CustomerSurface from '../../components/CustomerSurface.vue'
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../utils/nuxt-api-error'
const formatMinorUnits = useCurrencyPrecision()
type User = { fromIdentityUserProfilesUserId?: { display_name?: string | null } | null; id: string; email_normalized: string; username_normalized: string; status: string; email_verified_at: string | null; created_at: string }
const { $api } = useNuxtApp(); const { data, status, error, refresh, clear } = await useAsyncData('account-home', () => $api.getJson<User>('v1/users/me').catch(asNuxtApiError))
const unauthorized = computed(() => error.value?.statusCode === 401)
const message = computed(() => unauthorized.value ? 'เข้าสู่ระบบเพื่อดูบัญชีของคุณ' : 'โหลดข้อมูลบัญชีไม่สำเร็จ')
const { locale } = useI18n()
const localePath = useLocalePath()
const ready = ref(false)
const endingSession = ref(false)
const signOutError = ref('')
const shortcuts = [
  { to: '/wallet', label: 'กระเป๋าเงิน' },
  { to: '/orders', label: 'ประวัติคำสั่งซื้อ' },
  { to: '/favorites', label: 'รายการโปรด' },
  { to: '/notifications', label: 'การแจ้งเตือน' },
  { to: '/loyalty', label: 'คะแนนสะสมและสิทธิพิเศษ' },
  { to: '/account/coupons', label: 'คูปองของฉัน' },
  { to: '/referral', label: 'แนะนำเพื่อน' },
  { to: '/check-in', label: 'เช็กอินรายวัน' },
  { to: '/support', label: 'คำร้องของฉัน' },
]
type Wallet = { currency_code: string; available_minor: string; ledger_scope?: string }
const { data: summary, status: summaryStatus } = await useAsyncData('account-dashboard-summary', async () => {
  if (!data.value || error.value) return null
  const [wallets, cart, favorites] = await Promise.allSettled([
    $api.listMyFinanceWallets<Wallet[]>(),
    $api.getCommerceCart<{ items: unknown[] }>(),
    $api.getJson<unknown[]>('v1/commerce/favorites'),
  ])
  return {
    wallets: wallets.status === 'fulfilled' ? wallets.value : null,
    cart: cart.status === 'fulfilled' ? (cart.value?.items?.length ?? 0) : null,
    favorites: favorites.status === 'fulfilled' && Array.isArray(favorites.value) ? favorites.value.length : null,
  }
}, { server: false, watch: [data, error] })
const wallet = computed(() => summary.value?.wallets?.find(item => item.ledger_scope === 'test') ?? summary.value?.wallets?.[0])
const walletLabel = computed(() => wallet.value?.ledger_scope === 'test' ? 'เครดิตทดสอบ' : 'เครดิตคงเหลือ')
const unavailable = computed(() => summaryStatus.value === 'pending' || summaryStatus.value === 'idle' ? 'กำลังโหลด…' : 'ไม่มีข้อมูล')
const displayName = computed(() => unauthorized.value ? 'สมาชิก SocialOne' : data.value?.fromIdentityUserProfilesUserId?.display_name || data.value?.username_normalized || 'สมาชิก SocialOne')
onMounted(() => { ready.value = true })
async function logout() {
  if (!ready.value || endingSession.value) return
  signOutError.value = ''
  endingSession.value = true
  try {
    await $api.postJson('v1/auth/logout', {})
    clear()
    await navigateTo('/auth/login')
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      clear()
      await navigateTo('/auth/login')
    } else signOutError.value = 'ออกจากระบบไม่สำเร็จ ลองอีกครั้ง'
  } finally {
    endingSession.value = false
  }
}
</script>
<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="ภาพรวมบัญชีลูกค้า" subtitle="Customer Dashboard" icon="user">
    <section class="dashboard">
      <div v-if="status === 'pending'" class="state-panel" aria-live="polite">กำลังโหลดบัญชี…</div>
      <div v-else-if="error && !unauthorized" class="state-panel error-panel" role="alert">
        <p>{{ message }}</p>
        <NuxtLink v-if="unauthorized" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
        <button v-else type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
      </div>
      <template v-else-if="(data && !error) || unauthorized">
        <section class="welcome" aria-labelledby="account-welcome">
          <div class="welcome-copy">
            <h2 id="account-welcome">สวัสดี {{ displayName }}</h2>
            <p>บัญชีและรายการของคุณ</p>
            <NuxtLink class="manage" :to="unauthorized ? localePath('/auth/login') : localePath('/account/profile')">{{ unauthorized ? (locale === 'en' ? 'Sign in' : 'เข้าสู่ระบบ') : 'จัดการบัญชี' }}</NuxtLink>
          </div>
          <div class="welcome-art" aria-hidden="true"><span>◉</span></div>
        </section>
        <section class="dashboard-section" aria-labelledby="overview-heading">
          <h2 id="overview-heading">ภาพรวมของฉัน</h2>
          <div class="stats-grid">
            <NuxtLink to="/wallet" class="stat-card">
              <span>{{ walletLabel }}</span>
              <strong>{{ !unauthorized && wallet ? formatMinorUnits(wallet.available_minor, wallet.currency_code) : unauthorized ? '—' : unavailable }}</strong>
              <small>{{ unauthorized ? (locale === 'en' ? 'Sign in to view' : 'เข้าสู่ระบบเพื่อดูข้อมูล') : wallet?.ledger_scope === 'test' ? 'เครดิตจำลอง · ไม่ใช่เงินจริง' : 'ยอดใช้ได้' }}</small>
            </NuxtLink>
            <NuxtLink to="/cart" class="stat-card">
              <span>รายการในตะกร้า</span><strong>{{ unauthorized ? '—' : summary?.cart ?? unavailable }}</strong><small>{{ unauthorized ? (locale === 'en' ? 'Sign in to view' : 'เข้าสู่ระบบเพื่อดูข้อมูล') : 'จำนวนรายการ' }}</small>
            </NuxtLink>
            <NuxtLink to="/favorites" class="stat-card">
              <span>รายการโปรด</span><strong>{{ unauthorized ? '—' : summary?.favorites ?? unavailable }}</strong><small>{{ unauthorized ? (locale === 'en' ? 'Sign in to view' : 'เข้าสู่ระบบเพื่อดูข้อมูล') : 'จำนวนรายการ' }}</small>
            </NuxtLink>
          </div>
        </section>
        <section class="dashboard-section" aria-labelledby="shortcuts-heading">
          <h2 id="shortcuts-heading">ทางลัดบัญชี</h2>
          <nav class="shortcuts" aria-label="ทางลัดบัญชี">
            <NuxtLink v-for="link in shortcuts" :key="link.to" :to="link.to">{{ link.label }}</NuxtLink>
            <NuxtLink :to="localePath('/account/addresses')">{{ locale === 'en' ? 'Saved addresses' : 'ที่อยู่ที่บันทึกไว้' }}</NuxtLink>
          </nav>
        </section>
        <section class="dashboard-section account-settings" aria-labelledby="settings-heading">
          <h2 id="settings-heading">การตั้งค่าบัญชี</h2>
          <nav class="shortcuts" aria-label="การตั้งค่าบัญชี">
            <NuxtLink to="/account/profile">ข้อมูลส่วนตัวและการตั้งค่า</NuxtLink>
            <NuxtLink to="/account/security">ความปลอดภัยบัญชี</NuxtLink>
            <NuxtLink to="/account/sessions">เซสชัน</NuxtLink>
          </nav>
        </section>
        <button v-if="!unauthorized" type="button" class="button-secondary logout" :disabled="!ready || endingSession" @click="logout">
          {{ endingSession ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ' }}
        </button>
        <p v-if="signOutError" role="alert">{{ signOutError }}</p>
      </template>
    </section>
  </CustomerSurface>
</template>
<style scoped>
.dashboard { width: 100%; }
.welcome { display: grid; grid-template-columns: 1.6fr 1fr; gap: 20px; align-items: center; padding: 34px; min-height: 250px; border-radius: 18px; background: linear-gradient(120deg, #122a48, #3b6893); color: #fff; }
.welcome-copy { align-self: start; }
.welcome-copy h2 { font-size: clamp(28px, 3vw, 43.2px); line-height: 1.15; font-weight: 700; margin: 12px 0; overflow-wrap: anywhere; }
.welcome-copy p { margin: 0; font-size: 16px; }
.manage { display: inline-flex; align-items: center; min-height: 36px; margin-top: 20px; padding: 6px 11px; border-radius: 9px; background: #fff; color: #175cd3; font-size: 14px; font-weight: 700; text-decoration: none; }
.welcome-art { height: 180px; display: grid; place-items: center; position: relative; overflow: hidden; border: 1px solid rgb(255 255 255 / 12%); border-radius: 16px; background: rgb(255 255 255 / 5.5%); }
.welcome-art::before, .welcome-art::after { content: ''; position: absolute; width: 260px; height: 260px; border: 1px solid rgb(194 213 255 / 26.7%); border-radius: 50%; }
.welcome-art::after { width: 190px; height: 190px; }
.welcome-art span { font-size: 80px; line-height: 1; text-shadow: 0 8px 18px rgb(0 0 0 / 15%); }
.dashboard-section { margin-top: 12px; }
.dashboard-section h2 { display: flex; align-items: center; gap: 8px; font-size: 21.6px; font-weight: 800; line-height: 1.4; margin: 0 0 10px; }
.dashboard-section h2::before { content: ''; width: 8px; height: 8px; background: var(--primary); border-radius: 2px; transform: rotate(45deg); }
.stats-grid, .shortcuts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.stat-card, .shortcuts a { border: 1px solid var(--border); border-radius: 11px; background: linear-gradient(145deg, var(--surface), var(--surface-soft) 130%); color: var(--text); text-decoration: none; }
.stat-card { display: flex; flex-direction: column; justify-content: center; min-height: 112px; padding: 12px 14px; }
.stat-card span { font-size: 14.4px; font-weight: 650; color: var(--muted); margin-bottom: 4px; }
.stat-card strong { font-size: 26.4px; font-weight: 800; line-height: 1.35; margin-bottom: 4px; }
.stat-card small { font-size: 12.8px; color: var(--muted); }
.shortcuts a { display: grid; place-items: center; min-height: 56px; padding: 12px 8px; text-align: center; font-size: 14px; font-weight: 650; }
.stat-card:hover, .shortcuts a:hover { border-color: var(--primary); }
.logout { margin-top: 14px; }
@media (max-width: 700px) {
  .welcome { grid-template-columns: 1fr; padding: 20px; min-height: 184px; }
  .welcome-art { display: none; }
  .stats-grid, .shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .dashboard-section h2 { font-size: 16.8px; }
  .stat-card { min-height: 100px; padding: 10px; }
  .stat-card strong { font-size: 21.6px; }
  .shortcuts a { min-height: 46px; font-size: 12px; }
}
</style>
