<script setup lang="ts">
import { computed } from 'vue'
import LocaleLink from './navigation/LocaleLink.vue'
import { marketNavigation, marketSettingByHref } from './navigation/market-navigation'
import { websiteSettings } from '../services/website'
import { CreditCard, Smartphone } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ preview?: boolean }>()
const { locale } = useI18n()
const previewMarkets = ['/preview/games', '/preview/social', '/preview/accounts', '/preview/gear', '/preview/memberships'] as const
const utilityMarkets = computed(() => [
  { href: '/mobile-topup', label: locale.value === 'th' ? 'เติมเงินมือถือ' : 'Mobile top-up', description: locale.value === 'th' ? 'เติมเงินและโปรโมชัน' : 'Top-up and promotions', icon: Smartphone },
  { href: '/prepaid-cards', label: locale.value === 'th' ? 'บัตรเติมเงิน' : 'Prepaid cards', description: locale.value === 'th' ? 'เลือกบัตรและมูลค่า' : 'Choose a card and value', icon: CreditCard },
])
const descriptions = computed<Record<string, string>>(() => locale.value === 'th' ? {
  '/games': 'เลือกเกมและแพ็กเกจ', '/services': 'บริการคอนเทนต์', '/game-accounts': 'ค้นหาประกาศ',
  '/offers/gear': 'ค้นหาและเปรียบเทียบ', '/offers/membership': 'ค้นหาแพ็กเกจ',
} : {
  '/games': 'Choose a game and package', '/services': 'Digital content services', '/game-accounts': 'Browse listings',
  '/offers/gear': 'Browse and compare', '/offers/membership': 'Find a plan',
})
const visibleMarkets = computed(() => [...marketNavigation.map((market, index) => ({
  ...market,
  target: props.preview ? previewMarkets[index]! : market.href,
})).filter(({ href }) => props.preview || websiteSettings.value.markets[marketSettingByHref[href]]),
...(props.preview ? [] : utilityMarkets.value.map(market => ({ ...market, target: market.href, group: 'common', customLabel: market.label })))])
</script>

<template>
  <section v-if="visibleMarkets.length" class="homepage-market-services" :aria-label="locale === 'th' ? 'ตลาดทั้งหมด 7 หมวด' : 'Seven marketplace categories'">
    <h2>{{ locale === 'th' ? '◆ เลือกบริการที่ต้องการ' : '◆ Choose a service' }}</h2>
    <nav class="market-nav-grid homepage-market-navigation" :aria-label="$t('ui.mainNavigation')">
    <LocaleLink v-for="item in visibleMarkets" :key="item.href" class="market-nav-card" :to="item.target">
      <span class="market-nav-icon"><component :is="item.icon" aria-hidden="true" /></span>
      <span class="market-nav-label">{{ 'customLabel' in item ? item.customLabel : $t(`${item.group}.${item.label}`) }}</span>
      <small class="market-nav-description">{{ 'description' in item ? item.description : descriptions[item.href] }}</small>
    </LocaleLink>
    </nav>
  </section>
</template>

<style scoped>
.homepage-market-services { display: grid; gap: .6rem; }
.homepage-market-services h2 { margin: 0; font-size: clamp(1.1rem, 1.8vw, 1.4rem); }
.homepage-market-navigation.market-nav-grid { gap: clamp(.45rem, 1vw, .75rem); scroll-margin-block-start: 7rem; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.homepage-market-navigation.market-nav-grid > .market-nav-card { grid-column: auto; }
.homepage-market-navigation > .market-nav-card { min-block-size: clamp(6.25rem, 8vw, 7.25rem); padding: .65rem .35rem; border-radius: .8rem; }
.homepage-market-navigation .market-nav-icon { border: 0; box-shadow: none; background: none; }
.homepage-market-navigation .market-nav-label { font-size: clamp(.68rem, 1.15vw, .875rem); }
.market-nav-description { color: var(--secondary); font-size: clamp(.55rem, .75vw, .7rem); text-align: center; }
@media (max-width: 56.25rem) { .homepage-market-navigation.market-nav-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 30rem) {
  .homepage-market-navigation.market-nav-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .45rem; }
  .homepage-market-navigation > .market-nav-card { min-block-size: 5.25rem; }
  .market-nav-description { display: none; }
}
</style>
