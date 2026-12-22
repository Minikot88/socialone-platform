<script setup lang="ts">
import FeaturePage from '../../features/admin-operations/pages/Portal.vue'
definePageMeta({ account: true })
</script>

<template>
  <FeaturePage :page="'services'" />
</template>
