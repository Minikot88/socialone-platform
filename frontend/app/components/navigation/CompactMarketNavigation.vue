<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { stripLocale } from '../../i18n'
import LocaleLink from './LocaleLink.vue'
import { isMarketPathActive, marketNavigation, marketSettingByHref } from './market-navigation'
import { websiteSettings } from '../../services/website'

const emit = defineEmits<{ navigate: [] }>()
const props = defineProps<{ ariaLabel?: string }>()
const route = useRoute()
const path = computed(() => stripLocale(route.path).replace(/\/$/, '') || '/')
const visibleNavigation = computed(() => marketNavigation.filter(({ href }) => websiteSettings.value.markets[marketSettingByHref[href]] && websiteSettings.value.header[marketSettingByHref[href]]))

function currentLocation(href: string) {
  if (path.value === href) return 'page'
  if (isMarketPathActive(path.value, href)) return 'location'
}
</script>

<template>
  <nav class="store-nav market-nav-grid" :aria-label="props.ariaLabel || $t('ui.mainNavigation')">
    <LocaleLink v-for="item in visibleNavigation" :key="item.href" class="market-nav-card" :to="item.href"
      :aria-current="currentLocation(item.href)" @click="emit('navigate')">
      <span class="market-nav-icon"><component :is="item.icon" aria-hidden="true" /></span>
      <span class="market-nav-label">{{ $t(`${item.group}.${item.label}`) }}</span>
    </LocaleLink>
  </nav>
</template>
