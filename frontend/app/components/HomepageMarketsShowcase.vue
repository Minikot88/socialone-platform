<script setup lang="ts">
import { computed } from 'vue'
import { AtSign, Camera, Headphones, Music2, Radio, UsersRound, Video } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import LocaleLink from './navigation/LocaleLink.vue'
import { websiteSettings } from '../services/website'
import line from '../assets/homepage/line-brand-icon.png'
import gearArt from '../assets/preview-atlas/headphones.jpg'
import accountArt from '../assets/classifieds/m03-hero.jpg'
import { workspacePlatforms } from '../features/memberships/services/membership-workspace'

const props = defineProps<{ preview?: boolean }>()
const { t } = useI18n()
const networks = [
  { id: 'facebook', name: 'Facebook', glyph: UsersRound }, { id: 'instagram', name: 'Instagram', glyph: Camera },
  { id: 'tiktok', name: 'TikTok', glyph: Music2 }, { id: 'youtube', name: 'YouTube', glyph: Video },
  { id: 'x', name: 'X', glyph: AtSign }, { id: 'line', name: 'LINE', logo: line },
] as const
const showcases = [
  { setting: 'accounts', label: 'common.marketGameAccounts', live: '/game-accounts', sample: '/preview/accounts/listings', image: accountArt, icon: UsersRound },
  { setting: 'gear', label: 'common.marketGear', live: '/offers/gear', sample: '/preview/gear/catalog', image: gearArt, icon: Headphones },
  { setting: 'membership', label: 'common.marketMembership', live: '/offers/membership', sample: '/preview/memberships/catalog', icon: Radio },
] as const
const membershipMarks = workspacePlatforms.filter(item => item.logo && ['hbo-max', 'netflix', 'disney-plus', 'chatgpt'].includes(item.id))
const visibleShowcases = computed(() => showcases.filter(item => props.preview || websiteSettings.value.markets[item.setting]))
const isSocialVisible = computed(() => props.preview || websiteSettings.value.markets.social)
</script>

<template>
  <section v-if="isSocialVisible || visibleShowcases.length" class="homepage-market-showcase" aria-labelledby="home-digital-heading">
    <h2 id="home-digital-heading">{{ isSocialVisible ? t('common.marketSocial') : t('common.marketMembership') }}</h2>
    <nav v-if="isSocialVisible" class="home-networks" :aria-label="t('common.marketSocial')">
      <LocaleLink v-for="network in networks" :key="network.id" :data-network="network.id"
        :to="preview ? { path: '/preview/social/catalog', query: { platform: network.id } } : { path: '/services', query: { q: network.name } }">
        <img v-if="'logo' in network" :src="network.logo" width="40" height="40" alt="" loading="lazy">
        <span v-else class="home-network-glyph"><component :is="network.glyph" :size="20" aria-hidden="true" /></span>
        <bdi>{{ network.name }}</bdi>
      </LocaleLink>
    </nav>
    <div v-if="visibleShowcases.length" class="home-showcase-grid">
      <LocaleLink v-for="item in visibleShowcases" :key="item.setting" :to="preview ? item.sample : item.live" class="home-showcase-card">
        <img v-if="'image' in item" :src="item.image" width="508" height="338" alt="" loading="lazy">
        <span v-else class="home-showcase-platforms">
          <img v-for="platform in membershipMarks" :key="platform.id" :src="platform.logo" :alt="platform.name" width="48" height="48" loading="lazy">
        </span>
        <span class="home-showcase-caption"><component :is="item.icon" :size="18" aria-hidden="true" />{{ t(item.label) }}</span>
      </LocaleLink>
    </div>
  </section>
</template>

<style scoped>
.homepage-market-showcase { display: grid; min-inline-size: 0; gap: .65rem; margin-block: .75rem 1rem; }
.homepage-market-showcase h2 { margin: 0; font-size: clamp(1.05rem, 2.1vw, 1.45rem); }
.home-networks, .home-showcase-grid { display: grid; gap: .55rem; }
.home-networks { grid-template-columns: repeat(6, minmax(0, 1fr)); padding: .55rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--surface-raised, var(--surface)); }
.home-networks a { min-inline-size: 0; min-block-size: 3.65rem; display: grid; align-content: center; justify-items: center; gap: .32rem; border-radius: .55rem; padding: .25rem; text-align: center; font-size: clamp(.67rem, 1.45vw, .83rem); overflow-wrap: anywhere; }
.home-networks a:hover { background: var(--soft); }
.home-network-glyph { display: grid; place-items: center; inline-size: 2.5rem; block-size: 2.5rem; border-radius: 50%; background: #e2edff; color: #164ab4; }
[data-network='instagram'] .home-network-glyph { background: #f5e4fa; color: #7d267e; }
[data-network='tiktok'] .home-network-glyph, [data-network='x'] .home-network-glyph { background: #e6eaf0; color: #28354e; }
[data-network='youtube'] .home-network-glyph { background: #ffe4ea; color: #b42046; }
.home-networks img { object-fit: contain; }
.home-showcase-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.home-showcase-card { display: grid; align-content: start; overflow: hidden; min-inline-size: 0; border: 1px solid var(--border); border-radius: .75rem; background: var(--surface-raised, var(--surface)); }
.home-showcase-card > img { display: block; inline-size: 100%; block-size: auto; aspect-ratio: 16 / 7; object-fit: cover; }
.home-showcase-card:first-child > img { object-position: 70% 38%; }
.home-showcase-platforms { display: grid; grid-template-columns: repeat(4, minmax(0, 3.6rem)); place-content: center; gap: clamp(.2rem, 1vw, .65rem); aspect-ratio: 16 / 7; padding: .35rem; background: #cde5ff; }
.home-showcase-platforms img { display: block; inline-size: 100%; block-size: auto; aspect-ratio: 1; object-fit: contain; border-radius: .35rem; background: #fff; }
.home-showcase-caption { display: flex; align-items: center; gap: .36rem; padding: .65rem .55rem; font-size: .82rem; font-weight: 700; overflow-wrap: anywhere; }
.home-showcase-caption svg { flex: none; color: var(--electric-strong, #175edb); }
@media (max-width: 36rem) {
  .home-networks { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .22rem; }
  .home-showcase-caption { flex-direction: column; justify-content: center; text-align: center; padding-inline: .25rem; font-size: .73rem; }
}
</style>
