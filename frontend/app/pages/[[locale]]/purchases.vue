<script setup lang="ts">
import FeaturePage from '../../features/notifications/pages/MyMarket.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :page="'purchases'" />
</template>
