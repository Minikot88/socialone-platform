<script setup lang="ts">
import FeaturePage from '../../features/customer/pages/CustomerAccount.vue'
definePageMeta({ account: true, customer: true })
</script>

<template>
  <FeaturePage :page="'membership'" />
</template>
