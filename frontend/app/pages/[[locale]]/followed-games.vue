<script setup lang="ts">
import FeaturePage from '../../features/favorites/pages/CustomerSaved.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :page="'followedGames'" />
</template>
