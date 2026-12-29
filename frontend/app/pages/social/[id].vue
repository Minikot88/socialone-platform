<script setup lang="ts">
import SocialServiceWorkspace from '~/components/SocialServiceWorkspace.vue'

const route = useRoute()
</script>
<template><SocialServiceWorkspace :service-id="String(route.params.id)" /></template>
