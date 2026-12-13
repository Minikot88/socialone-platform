<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { localizedPath } from '../i18n'
import { api } from '../services/api'
import { useSession } from '../stores/session'

const { t, locale } = useI18n()
const session = useSession()
const route = useRoute()
const router = useRouter()
const email = ref('')
const token = ref('')
const password = ref('')
const confirmation = ref('')
const busy = ref(false)
const error = ref('')
const sent = ref(false)
const result = ref<HTMLParagraphElement>()
watch(() => route.hash, hash => {
  if (/^#[\w-]{43}$/.test(hash)) {
    token.value = hash.slice(1)
    sent.value = false
    error.value = ''
    void router.replace({ path: route.path })
  }
}, { immediate: true })
async function submit() {
  if (busy.value) return
  if (token.value && password.value !== confirmation.value) { error.value = t('customer.mismatch'); return }
  busy.value = true; error.value = ''
  try {
    if (token.value) {
      await api('customer/recovery/reset', { body: { token: token.value, password: password.value } })
      token.value = ''; password.value = ''; confirmation.value = ''
      await session.refresh()
      await router.replace({ path: localizedPath('/login', locale.value), query: { updated: '1' } })
    } else {
      await api('customer/recovery/request', { body: { email: email.value.trim(), language: locale.value === 'en' ? 'en' : 'th' } })
      sent.value = true
      await nextTick()
      result.value?.focus()
    }
  } catch (failure) {
    const message = (failure as Error).message
    error.value = message === 'Password recovery mail is unavailable' ? t('customer.recoveryUnavailable') : message
  } finally { busy.value = false }
}
</script>

<template>
  <section class="login-panel surface customer-form customer-recovery">
    <h1>{{ t(token ? 'customer.setPassword' : 'customer.recovery') }}</h1>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="sent" ref="result" role="status" tabindex="-1">{{ t('customer.linkSent') }}</p>
    <form v-else class="customer-form" :aria-busy="busy" @submit.prevent="submit">
      <template v-if="token">
        <label>{{ t('customer.newPassword') }}<input v-model="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label>
        <label>{{ t('customer.confirmPassword') }}<input v-model="confirmation" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label>
      </template>
      <label v-else>{{ t('customer.email') }}<input v-model="email" type="email" maxlength="120" autocomplete="email" required></label>
      <button class="primary" :disabled="busy">{{ t(token ? 'customer.setPassword' : 'customer.sendLink') }}</button>
    </form>
    <LocaleLink to="/login">{{ t('customer.backToLogin') }}</LocaleLink>
  </section>
</template>

<style scoped>
.customer-recovery { inline-size: 100%; max-inline-size: 27rem; margin-block: var(--space-grid); overflow-wrap: anywhere; }
.customer-recovery > * { margin: 0; min-inline-size: 0; }
.customer-recovery input { inline-size: 100%; }
.customer-recovery a { display: inline-flex; align-items: center; min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); }
.customer-recovery :is(a, button, input):focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
</style>
