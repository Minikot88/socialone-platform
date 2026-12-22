<script setup lang="ts">
import FeaturePage from '../../features/notifications/pages/MyMarket.vue'
definePageMeta({ account: true })
</script>

<template>
  <FeaturePage :page="'notifications'" />
</template>
