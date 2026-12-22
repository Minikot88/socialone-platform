<script setup lang="ts">
import FeaturePage from '../../features/orders/pages/CustomerHistory.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :category="'orders'" :only="'social'" />
</template>
