<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { authCredentialsCopy } from './auth-credentials-copy'

const props = defineProps<{ password: string; id?: string }>()
const { locale } = useI18n()
const labels = computed(() => authCredentialsCopy(locale.value))
const strength = computed(() => {
  if (!props.password.length) return 0
  if (props.password.length < 8 || /^(.)(\1)+$/su.test(props.password)) return 1
  const groups = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}\s]/u]
    .filter(pattern => pattern.test(props.password)).length
  return props.password.length >= 14 || (props.password.length >= 12 && groups >= 3) ? 3 : 2
})
const reading = computed(() => ([null, labels.value.basic, labels.value.moderate, labels.value.strong] as const)[strength.value])
</script>

<template>
  <div :id="props.id" class="auth-strength">
    <div class="auth-strength-label"><span>{{ labels.strength }}</span><strong v-if="reading">{{ reading }}</strong></div>
    <meter class="auth-strength-meter" :value="strength" max="3" :aria-label="labels.strength" :aria-valuetext="reading || undefined" />
  </div>
</template>

<style scoped>
.auth-strength { display: grid; gap: .25rem; color: var(--secondary); font-size: .81rem; }
.auth-strength-label { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; }
.auth-strength-meter { inline-size: 100%; block-size: .5rem; accent-color: var(--electric-strong); }
</style>
