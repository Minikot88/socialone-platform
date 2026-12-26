<script setup lang="ts">
import BusinessPages from '../../../features/support/pages/BusinessPages.vue'
import { businessMeta } from '../../../features/support/services/business-content'

definePageMeta({
  businessPage: true,
  validate: route => typeof route.params.slug === 'string' && !!businessMeta(`policies/${route.params.slug}`),
})
</script>

<template>
  <BusinessPages />
</template>
