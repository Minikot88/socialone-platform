<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
const session = useSession()
interface Benefits { membership: { label: string; discount: number }; checkin_days: number; checked_in_today: boolean; referrals: number; referral_code: string; activity_points: number; points_policy: string; coupons: { code: string; discount: number }[] }
const benefits = ref<Benefits>()
const name = ref(session.account?.name ?? '')
const current = ref('')
const password = ref('')
const confirmation = ref('')
const busy = ref(false)
const error = ref('')
const status = ref('')
async function load() { benefits.value = await api('market/account/benefits') }
onMounted(() => load().catch(failure => { error.value = (failure as Error).message }))
async function save(path: string, body: object) {
  if (busy.value) return
  if (path === 'password' && password.value !== confirmation.value) { error.value = 'ยืนยันรหัสผ่านไม่ตรงกัน'; return }
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api(path, { body, csrf: session.account?.csrf })
    await session.refresh()
    if (path === 'password') { current.value = ''; password.value = ''; confirmation.value = ''; status.value = 'เปลี่ยนรหัสผ่านแล้ว กรุณาเข้าสู่ระบบใหม่' }
    else { await load(); status.value = 'บันทึกแล้ว' }
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
</script>
<template>
  <div class="page-heading"><h1>{{ $t('ui.accountBenefits') }}</h1><p>{{ $t('account.001') }}</p></div>
  <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
  <section class="tile-grid">
    <form class="surface space-y-3" @submit.prevent="save('profile', { name })"><h2>{{ $t('account.002') }}</h2><p>{{ session.account?.email }}</p><label>{{ $t('socialCatalogAdmin.023') }}<input v-model="name" minlength="2" maxlength="80" autocomplete="name" required></label><button class="primary" :disabled="busy">{{ $t('account.003') }}</button></form>
    <form class="surface space-y-3" @submit.prevent="save('password', { current, password })"><h2>{{ $t('account.004') }}</h2><p>{{ $t('account.005') }}</p><label>{{ $t('account.006') }}<input v-model="current" type="password" minlength="8" maxlength="128" autocomplete="current-password" required></label><label>{{ $t('account.007') }}<input v-model="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><label>{{ $t('account.008') }}<input v-model="confirmation" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><button :disabled="busy">{{ $t('account.009') }}</button></form>
    <article v-if="benefits" class="surface space-y-3"><h2>{{ $t('account.010') }}</h2><p>{{ benefits.membership.label }} · {{ $t('shopCart.010') }} {{ benefits.membership.discount }}%</p><p>{{ benefits.activity_points }} {{ $t('account.011') }} {{ benefits.checkin_days }} {{ $t('account.012') }}</p><p>{{ benefits.points_policy }}</p><button :disabled="busy || benefits.checked_in_today" @click="save('checkin', {})">{{ benefits.checked_in_today ? $t('account.013') : $t('account.014') }}</button></article>
    <article v-if="benefits" class="surface space-y-3"><h2>{{ $t('account.015') }}</h2><p>{{ $t('account.016') }} <strong>{{ benefits.referral_code }}</strong></p><p>{{ $t('account.017') }} {{ benefits.referrals }} {{ $t('shopFinance.010') }}</p><p>{{ $t('account.018') }}</p><p v-for="coupon in benefits.coupons" :key="coupon.code">{{ coupon.code }} · {{ coupon.discount }}%</p><LocaleLink to="/shop">{{ $t('account.019') }}</LocaleLink></article>
  </section>
</template>
