<script setup lang="ts">
import UtilityMarket from '../features/utilities/UtilityMarket.vue'
defineProps<{ market: 'mobile' | 'prepaid'; page: string }>()
</script>
<template><UtilityMarket :market="market" :page="page" /></template>
