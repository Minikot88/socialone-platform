<script setup lang="ts">
import FeaturePage from '../../../features/utilities/UtilityCatalogAdmin.vue'
definePageMeta({ account: true })
</script>

<template>
  <FeaturePage :market="'prepaid'" />
</template>
