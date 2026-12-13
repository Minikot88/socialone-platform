<script setup lang="ts">
import { computed } from 'vue'
import LocaleLink from './LocaleLink.vue'
import { marketNavigation, marketSettingByHref } from './market-navigation'
import { websiteSettings } from '../services/website'
const visibleMarkets = computed(() => marketNavigation.filter(({ href }) => websiteSettings.value.markets[marketSettingByHref[href]]))
</script>

<template>
  <nav v-if="visibleMarkets.length" class="market-nav-grid homepage-market-navigation" :aria-label="$t('ui.mainNavigation')">
    <LocaleLink v-for="item in visibleMarkets" :key="item.href" class="market-nav-card" :to="item.href">
      <span class="market-nav-icon"><component :is="item.icon" aria-hidden="true" /></span>
      <span class="market-nav-label">{{ $t(`${item.group}.${item.label}`) }}</span>
    </LocaleLink>
  </nav>
</template>
