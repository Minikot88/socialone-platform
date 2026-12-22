<script setup lang="ts">
import { computed } from 'vue'
import LocaleLink from './navigation/LocaleLink.vue'
import { marketNavigation, marketSettingByHref } from './navigation/market-navigation'
import { websiteSettings } from '../services/website'

const props = defineProps<{ preview?: boolean }>()
const previewMarkets = ['/preview/games', '/preview/social', '/preview/accounts', '/preview/gear', '/preview/memberships'] as const
const visibleMarkets = computed(() => marketNavigation.map((market, index) => ({
  ...market,
  target: props.preview ? previewMarkets[index]! : market.href,
})).filter(({ href }) => props.preview || websiteSettings.value.markets[marketSettingByHref[href]]).slice(0, props.preview ? 5 : 3))
</script>

<template>
  <nav v-if="visibleMarkets.length" class="market-nav-grid homepage-market-navigation" :aria-label="$t('ui.mainNavigation')">
    <LocaleLink v-for="item in visibleMarkets" :key="item.href" class="market-nav-card" :to="item.target">
      <span class="market-nav-icon"><component :is="item.icon" aria-hidden="true" /></span>
      <span class="market-nav-label">{{ $t(`${item.group}.${item.label}`) }}</span>
    </LocaleLink>
  </nav>
</template>

<style scoped>
.homepage-market-navigation.market-nav-grid { gap: clamp(.32rem, 1vw, .65rem); scroll-margin-block-start: 7rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.homepage-market-navigation.market-nav-grid > .market-nav-card { grid-column: auto; }
.homepage-market-navigation > .market-nav-card { min-block-size: clamp(3.35rem, 5vw, 4rem); padding-inline: .22rem; border-radius: .65rem; }
.homepage-market-navigation .market-nav-icon { border: 0; box-shadow: none; background: none; }
.homepage-market-navigation .market-nav-label { font-size: clamp(.62rem, 1.3vw, .875rem); }
@media (max-width: 30rem) {
  .homepage-market-navigation { gap: .35rem; }
  .homepage-market-navigation > .market-nav-card { min-block-size: 3.2rem; }
}
</style>
