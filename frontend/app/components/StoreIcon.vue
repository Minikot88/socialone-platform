<script setup lang="ts">
defineProps<{ name: 'home' | 'game' | 'layers' | 'user' | 'monitor' | 'crown' | 'phone' | 'card' | 'cart' | 'orders' | 'heart' | 'menu' | 'help' | 'shield' | 'search' | 'calendar' }>()
</script>

<template>
  <svg class="store-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'home'"><path d="m3 10 9-7 9 7v10H5V10"/><path d="M9 20v-7h6v7"/></template>
    <template v-else-if="name === 'game'"><path d="M7 7h10c2 0 3.3 1.4 4 4l1 5c.5 2.7-1.5 4-3.4 2.3L16 16H8l-2.6 2.3C3.5 20 1.5 18.7 2 16l1-5c.7-2.6 2-4 4-4Z"/><path d="M6 11v5m-2.5-2.5h5M16 12h.01M19 15h.01"/></template>
    <template v-else-if="name === 'layers'"><path d="m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5"/></template>
    <template v-else-if="name === 'user'"><circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/></template>
    <template v-else-if="name === 'monitor'"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></template>
    <template v-else-if="name === 'crown'"><path d="m3 6 5 6 4-8 4 8 5-6-2 14H5Z"/></template>
    <template v-else-if="name === 'phone'"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/></template>
    <template v-else-if="name === 'card'"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h5"/></template>
    <template v-else-if="name === 'cart'"><path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></template>
    <template v-else-if="name === 'orders'"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6m-6 4h6m-6 4h4"/></template>
    <template v-else-if="name === 'heart'"><path d="M20.8 8.5c0 4.5-8.8 11-8.8 11s-8.8-6.5-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></template>
    <template v-else-if="name === 'menu'"><path d="M3 6h18M3 12h18M3 18h18"/></template>
    <template v-else-if="name === 'help'"><circle cx="12" cy="12" r="10"/><path d="M9 8a3 3 0 1 1 5 2.5c-2 1-2 2.5-2 3.5m0 3h.01"/></template>
    <template v-else-if="name === 'shield'"><path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6l9-4Z"/><path d="m8 12 3 3 5-6"/></template>
    <template v-else-if="name === 'search'"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></template>
    <template v-else-if="name === 'calendar'"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h4m2 0h4m-10 4h4"/></template>
  </svg>
</template>

<style scoped>
.store-icon { display: inline-block; width: 20px; height: 20px; flex: none; vertical-align: middle; }
</style>
