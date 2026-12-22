<script setup lang="ts">
import { Eye, EyeOff, LockKeyhole } from 'lucide-vue-next'
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { authCredentialsCopy } from './auth-credentials-copy'

const props = withDefaults(defineProps<{
  label: string
  autocomplete?: 'new-password' | 'current-password'
  minlength?: number
  id?: string
  describedby?: string
  placeholder?: string
  name?: string
}>(), { autocomplete: 'current-password', minlength: 8 })

const value = defineModel<string>({ required: true })
const inputId = useId()
const { locale } = useI18n()
const labels = computed(() => authCredentialsCopy(locale.value))
const visible = ref(false)
</script>

<template>
  <div class="auth-field">
    <div class="auth-field-label">
      <label :for="props.id || inputId">{{ props.label }}</label>
      <slot name="label-end" />
    </div>
    <div class="auth-input auth-password">
      <LockKeyhole :size="19" aria-hidden="true" />
      <input
        :id="props.id || inputId"
        v-model="value"
        :type="visible ? 'text' : 'password'"
        :name="props.name"
        :autocomplete="props.autocomplete"
        :minlength="props.minlength"
        :placeholder="props.placeholder || labels.passwordHint"
        :aria-describedby="props.describedby"
        maxlength="128"
        autocapitalize="off"
        spellcheck="false"
        required
        dir="auto"
      >
      <button
        type="button"
        class="auth-password-toggle"
        :aria-label="visible ? labels.hide : labels.show"
        :aria-controls="props.id || inputId"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        <EyeOff v-if="visible" :size="19" aria-hidden="true" />
        <Eye v-else :size="19" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
