<script setup lang="ts">
import FeaturePage from '../../features/support/components/SupportDesk.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :standalone="true" />
</template>
