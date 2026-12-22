<script setup lang="ts">
import { ArrowLeft, LockKeyhole, Mail, ShieldCheck } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '../../../components/auth/AuthLayout.vue'
import AuthPasswordInput from '../../../components/auth/AuthPasswordInput.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { authExtraCopy } from '../../../components/auth/auth-extra-copy'
import { localizedPath } from '../../../i18n'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

const { t, locale } = useI18n()
const session = useSession()
const route = useRoute()
const router = useRouter()
const email = ref('')
const token = ref('')
const password = ref('')
const confirmation = ref('')
const busy = ref(false)
const error = ref<'mismatch' | 'invalid' | 'unavailable' | 'requestFailed'>()
const sent = ref(false)
const result = ref<HTMLParagraphElement>()
const reset = computed(() => Boolean(token.value))
const copy = computed(() => authExtraCopy(locale.value))
const errorMessage = computed(() => {
  switch (error.value) {
    case 'mismatch': return t('customer.mismatch')
    case 'invalid': return copy.value.invalidLink
    case 'unavailable': return t('customer.recoveryUnavailable')
    case 'requestFailed': return t('common.loadError')
    default: return ''
  }
})

function clearPasswords() {
  password.value = ''
  confirmation.value = ''
}

function readFragment(hash: string) {
  if (!hash) return
  clearPasswords()
  sent.value = false
  if (/^#[\w-]{43}$/.test(hash)) {
    token.value = hash.slice(1)
    error.value = undefined
  } else {
    token.value = ''
    error.value = 'invalid'
  }
  void router.replace({ path: route.path })
}

onMounted(() => readFragment(route.hash))
watch(() => route.hash, readFragment)

function requestAnother() {
  sent.value = false
  error.value = undefined
  void nextTick(() => document.querySelector<HTMLInputElement>('.auth-recovery-form input[type="email"]')?.focus())
}

async function submit() {
  if (busy.value) return
  if (reset.value && password.value !== confirmation.value) {
    error.value = 'mismatch'
    return
  }
  const submittingReset = reset.value
  busy.value = true
  error.value = undefined
  try {
    if (submittingReset) {
      await api('customer/recovery/reset', { body: { token: token.value, password: password.value } })
      token.value = ''
      clearPasswords()
      await session.refresh()
      await router.replace({ path: localizedPath('/login', locale.value), query: { updated: '1' } })
    } else {
      await api('customer/recovery/request', { body: { email: email.value.trim(), language: locale.value === 'en' ? 'en' : 'th' } })
      sent.value = true
      await nextTick()
      result.value?.focus()
    }
  } catch (failure) {
    const status = (failure as { status?: number } | null)?.status
    if (submittingReset && status === 400) {
      token.value = ''
      clearPasswords()
      error.value = 'invalid'
    } else {
      error.value = !submittingReset && status === 503 ? 'unavailable' : 'requestFailed'
    }
  } finally { busy.value = false }
}
</script>

<template>
  <AuthLayout :title="t(reset ? 'customer.setPassword' : 'customer.recovery')" :subtitle="reset ? copy.resetIntro : copy.recoveryIntro">
    <p v-if="errorMessage" class="auth-status" data-state="error" role="alert">{{ errorMessage }}</p>
    <div v-if="sent" class="auth-actions">
      <p ref="result" class="auth-status" data-state="success" role="status" tabindex="-1"><ShieldCheck :size="19" aria-hidden="true" /> {{ t('customer.linkSent') }}</p>
      <button type="button" class="auth-secondary" @click="requestAnother">{{ copy.anotherLink }}</button>
    </div>
    <form v-else class="auth-form auth-recovery-form" :aria-busy="busy" @submit.prevent="submit">
      <fieldset class="auth-form auth-recovery-fields" :disabled="busy">
        <template v-if="reset">
          <AuthPasswordInput v-model="password" :label="t('customer.newPassword')" autocomplete="new-password" :minlength="10" />
          <AuthPasswordInput v-model="confirmation" :label="t('customer.confirmPassword')" autocomplete="new-password" :minlength="10" />
        </template>
        <label v-else class="auth-field">
          <span>{{ t('customer.email') }}</span>
          <span class="auth-input"><Mail :size="18" aria-hidden="true" /><input v-model="email" type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="name@example.com" dir="ltr" required></span>
        </label>
        <button class="auth-primary" type="submit" :disabled="busy"><LockKeyhole v-if="reset" :size="18" aria-hidden="true" /><Mail v-else :size="18" aria-hidden="true" /> {{ t(busy ? 'common.loadingPage' : reset ? 'customer.setPassword' : 'customer.sendLink') }}</button>
      </fieldset>
    </form>
    <div class="auth-actions auth-recovery-links">
      <LocaleLink class="auth-secondary" to="/login"><ArrowLeft :size="16" aria-hidden="true" />{{ t('customer.backToLogin') }}</LocaleLink>
      <LocaleLink class="auth-footnote" to="/preview/customer/verification">{{ copy.previewSecurity }}</LocaleLink>
    </div>
  </AuthLayout>
</template>

<style scoped>
.auth-recovery-fields { border: 0; padding: 0; margin: 0; min-inline-size: 0; }
.auth-recovery-links { flex-wrap: wrap; }
.auth-recovery-links a { display: inline-flex; align-items: center; gap: .35rem; min-block-size: 44px; }
</style>
