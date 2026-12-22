<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { hasLocalGameArt, localGameArtCredits } from '../services/game-art'

const { locale } = useI18n()
</script>

<template>
  <a v-if="hasLocalGameArt()" :href="localGameArtCredits" target="_blank" rel="noopener">
    {{ locale === 'th' ? 'ที่มาและสิทธิ์ภาพเกม' : 'Game art credits' }}
  </a>
</template>
