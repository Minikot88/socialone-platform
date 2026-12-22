<script setup lang="ts">
import FeaturePage from '../../features/cart/components/ShopCart.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :standalone="true" />
</template>
