<script setup lang="ts">
import { ArrowRight, CircleAlert, LoaderCircle, Mail, UserRound } from 'lucide-vue-next'
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'
import LocaleLink from '../navigation/LocaleLink.vue'
import AuthPasswordInput from './AuthPasswordInput.vue'
import AuthPasswordStrength from './AuthPasswordStrength.vue'
import AuthSocialPreview from './AuthSocialPreview.vue'
import { authCredentialsCopy } from './auth-credentials-copy'

const props = defineProps<{
  busy: boolean
  checked: boolean
  registering: boolean
  expired: boolean
  passwordUpdated: boolean
  error: string
  switchTo?: RouteLocationRaw
}>()
const emit = defineEmits<{ submit: []; switchAuth: []; retry: [] }>()
const email = defineModel<string>('email', { required: true })
const password = defineModel<string>('password', { required: true })
const confirmation = defineModel<string>('confirmation', { required: true })
const name = defineModel<string>('name', { required: true })
const referral = defineModel<string>('referral', { required: true })
const terms = defineModel<boolean>('terms', { required: true })
const { t, locale } = useI18n()
const labels = computed(() => authCredentialsCopy(locale.value))
const statusId = useId()
const strengthId = useId()
const rememberId = useId()
const alert = computed(() => props.error || (props.expired ? labels.value.sessionExpired : ''))
</script>

<template>
  <div class="auth-credentials login-panel">
    <p v-if="props.passwordUpdated && !props.registering" class="auth-status" data-kind="success" role="status">
      {{ t('customer.passwordChanged') }}
    </p>
    <form
      class="auth-form"
      :data-auth-form="props.registering ? 'register' : 'login'"
      :aria-busy="props.busy"
      @submit.prevent="emit('submit')"
    >
      <label v-if="props.registering" class="auth-field">
        <span>{{ t('ui.name') }}</span>
        <span class="auth-input"><UserRound :size="19" aria-hidden="true" />
          <input v-model="name" name="name" required minlength="2" maxlength="80" autocomplete="name">
        </span>
      </label>
      <label class="auth-field">
        <span>{{ t('ui.email') }}</span>
        <span class="auth-input"><Mail :size="19" aria-hidden="true" />
          <input
            v-model="email"
            name="email"
            type="email"
            inputmode="email"
            autocomplete="username"
            autocapitalize="off"
            spellcheck="false"
            dir="ltr"
            maxlength="120"
            :placeholder="labels.emailHint"
            required
          >
        </span>
      </label>
      <AuthPasswordInput
        :key="locale + (props.registering ? '-new' : '-existing')"
        v-model="password"
        name="password"
        :label="t('ui.password')"
        :autocomplete="props.registering ? 'new-password' : 'current-password'"
        :describedby="props.registering ? strengthId : undefined"
      >
        <template #label-end>
          <LocaleLink v-if="!props.registering" class="auth-inline-link" to="/recovery">{{ t('customer.recovery') }}</LocaleLink>
        </template>
      </AuthPasswordInput>
      <template v-if="props.registering">
        <AuthPasswordStrength :id="strengthId" :password="password" />
        <AuthPasswordInput
          v-model="confirmation"
          name="confirm-password"
          :label="t('ui.confirmPassword')"
          autocomplete="new-password"
        />
        <label class="auth-field">
          <span>{{ t('ui.referral') }}</span>
          <span class="auth-input"><input v-model="referral" name="referral" maxlength="40" autocomplete="off" dir="auto"></span>
        </label>
        <div class="auth-policy">
          <label class="auth-consent"><input v-model="terms" type="checkbox" required> <span>{{ labels.policyAck }}</span></label>
          <div class="auth-policies">
            <LocaleLink class="auth-inline-link" to="/policies/terms" target="_blank" rel="noopener">{{ t('businessPages.page.terms.title') }}</LocaleLink>
            <LocaleLink class="auth-inline-link" to="/policies/privacy" target="_blank" rel="noopener">{{ t('businessPages.page.privacy.title') }}</LocaleLink>
          </div>
        </div>
      </template>
      <div v-else class="auth-remember">
        <label class="auth-consent"><input type="checkbox" disabled :aria-describedby="rememberId"> <span>{{ labels.remember }}</span></label>
        <small :id="rememberId">{{ labels.rememberHint }}</small>
      </div>
      <p v-if="alert" :id="statusId" class="auth-status" data-kind="error" role="alert">
        <CircleAlert :size="18" aria-hidden="true" /> {{ alert }}
      </p>
      <button
        class="auth-primary"
        type="submit"
        :disabled="props.busy || !props.checked"
        :aria-describedby="alert ? statusId : undefined"
      >
        <LoaderCircle v-if="props.busy || !props.checked && !props.error" :size="20" aria-hidden="true" />
        <ArrowRight v-else :size="20" aria-hidden="true" />
        {{ props.busy ? labels.working : !props.checked && !props.error ? t('ui.checkingSession') : props.registering ? t('ui.register') : t('common.login') }}
      </button>
    </form>
    <button v-if="!props.checked && props.error" class="auth-secondary" type="button" data-auth-retry @click="emit('retry')">
      {{ t('ui.retry') }}
    </button>
    <AuthSocialPreview />
    <p class="auth-switch">
      <span>{{ props.registering ? labels.hasAccount : labels.noAccount }}</span>
      <LocaleLink v-if="props.switchTo && !props.busy" class="auth-inline-link" :to="props.switchTo" replace>
        {{ props.registering ? t('ui.backToLogin') : t('ui.register') }}
      </LocaleLink>
      <button v-else class="auth-inline-link" type="button" :disabled="props.busy" @click="emit('switchAuth')">
        {{ props.registering ? t('ui.backToLogin') : t('ui.register') }}
      </button>
    </p>
  </div>
</template>

<style scoped>
.auth-credentials.login-panel {
  max-inline-size: none;
  margin: 0;
  box-shadow: none;
}
.auth-credentials > * + * { margin-block-start: .95rem; }
.auth-consent,
.auth-switch {
  display: flex;
  align-items: center;
  gap: .45rem;
}
.auth-consent input { flex: none; inline-size: 1.12rem; block-size: 1.12rem; }
.auth-switch { justify-content: center; flex-wrap: wrap; margin-block-end: 0; font-size: .91rem; }
.auth-policies { display: flex; gap: .65rem; flex-wrap: wrap; margin-inline-start: 1.55rem; }
.auth-inline-link { color: var(--link); font-size: .89rem; font-weight: 700; text-decoration: underline; text-underline-offset: .18em; }
button.auth-inline-link { display: inline; inline-size: auto; min-block-size: 2rem; padding: .1rem; border: 0; background: transparent; }
.auth-remember { display: grid; gap: .2rem; font-size: .87rem; }
.auth-remember small { color: var(--secondary); padding-inline-start: 1.55rem; }
</style>
