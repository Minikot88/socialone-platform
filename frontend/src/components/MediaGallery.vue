<script setup lang="ts">
import type { PublicAsset } from '../services/market'
import MediaCover from './MediaCover.vue'
defineProps<{ assets?: PublicAsset[]; title: string }>()
</script>
<template>
  <section v-if="assets?.length" class="tile-grid" :aria-label="$t('realContent.roles.gallery')">
    <MediaCover v-for="asset in assets" :key="asset.role + asset.url" :src="asset.url" :alt="asset.alt" :title="title" :credit="asset.owner_name" :kind="$t('realContent.roles.' + asset.role)" :contain="['logo','icon','currency'].includes(asset.role)" />
  </section>
</template>
