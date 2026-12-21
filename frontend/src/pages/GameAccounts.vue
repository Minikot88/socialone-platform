<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import GameAccountClassifieds from '../components/GameAccountClassifieds.vue'

const PublishedGameAccounts = defineAsyncComponent(() => import('./PublishedGameAccounts.vue'))
const route = useRoute()
const usePublishedListings = computed(() => route.query.view === 'published'
  || (typeof route.query.listing === 'string' && /^[1-9]\d*$/.test(route.query.listing)))
</script>

<template>
  <PublishedGameAccounts v-if="usePublishedListings" />
  <GameAccountClassifieds v-else />
</template>
