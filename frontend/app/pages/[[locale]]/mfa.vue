<script setup lang="ts">
import FeaturePage from '../../features/auth/pages/CustomerIdentityStep.vue'
definePageMeta({ account: true, customer: true })
</script>
<template><FeaturePage mode="mfa" /></template>
