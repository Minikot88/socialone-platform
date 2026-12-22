<script setup lang="ts">
import { computed, useId } from 'vue'
import { LockKeyhole } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { authExtraCopy } from './auth-extra-copy'

const { locale } = useI18n()
const copy = computed(() => authExtraCopy(locale.value))
const noticeId = useId()
const providers = ['Google', 'Discord', 'Apple'] as const
</script>

<template>
  <section class="auth-social auth-social-preview" :aria-label="copy.providers" :aria-describedby="noticeId">
    <p class="auth-social-heading">{{ copy.providers }}</p>
    <div class="auth-social-grid">
      <button v-for="provider in providers" :key="provider" type="button" class="auth-secondary" disabled :aria-describedby="noticeId">
        <LockKeyhole :size="16" aria-hidden="true" /><bdi>{{ provider }}</bdi>
      </button>
    </div>
    <p :id="noticeId" class="auth-footnote">{{ copy.unavailable }}</p>
  </section>
</template>

<style scoped>
.auth-social-heading { display: flex; align-items: center; gap: .65rem; }
.auth-social-heading::before, .auth-social-heading::after { content: ''; flex: 1; border-block-start: 1px solid var(--border); }
.auth-social-preview .auth-secondary:disabled { opacity: 1; color: var(--secondary); }
</style>
