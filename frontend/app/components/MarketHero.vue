<script setup lang="ts">
import { computed } from 'vue'
import { Gamepad2, Layers3, UsersRound, type LucideIcon } from 'lucide-vue-next'
import gameBanner from '../assets/socialone-market-games.webp'
import socialBanner from '../assets/socialone-market-social.webp'

const artwork = {
  games: { src: gameBanner, width: 1152, height: 768, icon: Gamepad2 },
  social: { src: socialBanner, width: 1152, height: 768, icon: Layers3 },
  accounts: { src: gameBanner, width: 1152, height: 768, icon: UsersRound },
} as const

const props = defineProps<{
  market: keyof typeof artwork
  title: string
  headingId?: string
  description?: string
  trust?: readonly { icon: LucideIcon; label: string }[]
  trustClass?: string
}>()

const banner = computed(() => artwork[props.market])
</script>

<template>
  <header class="market-hero" :data-market="market">
    <div class="market-hero__art" aria-hidden="true">
      <img :src="banner.src" :width="banner.width" :height="banner.height" alt="" fetchpriority="high">
    </div>
    <div class="market-hero__copy">
      <div class="market-hero__brand">
        <span class="market-hero__mark" aria-hidden="true">
          <component :is="banner.icon" :size="16" />
        </span>
        <bdi>Social<span>One</span></bdi>
      </div>
      <h1 :id="headingId">{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
      <ul v-if="trust?.length" class="market-hero__trust" :class="trustClass" role="list">
        <li v-for="item in trust" :key="item.label">
          <component :is="item.icon" :size="14" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </li>
      </ul>
    </div>
  </header>
</template>

<style scoped>
.market-hero {
  --market-art-width: 61%;
  --market-art-focus: 72% 35%;
  --market-copy-width: 62%;
  --market-light: #22d3ee;
  --market-fade: to right;
  position: relative;
  isolation: isolate;
  display: grid;
  align-items: center;
  min-inline-size: 0;
  min-block-size: clamp(8.5rem, 14vw, 13.5rem);
  overflow: hidden;
  border: 1px solid #1e88ff72;
  border-radius: clamp(.95rem, 2.15vw, 1.75rem);
  padding: clamp(.7rem, 1.4vw, 1.4rem) clamp(.85rem, 4.5vw, 4.1rem);
  color: #f7fbff;
  background: linear-gradient(var(--market-fade), #081735 30%, #0b3f93 70%, #1354b0);
  box-shadow: 0 .6rem 1.4rem #145fba38;
}

:global(:root[data-theme="dark"] .market-hero) { box-shadow: 0 .6rem 1.4rem #030b23a6; }
.market-hero:dir(rtl) { --market-fade: to left; }
.market-hero[data-market="accounts"] {
  --market-light: #a78bfa;
}

.market-hero__art,
.market-hero::before {
  position: absolute;
  inset-block: 0;
  pointer-events: none;
}

.market-hero__art {
  inset-inline-end: 0;
  inline-size: var(--market-art-width);
}

.market-hero__art img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: var(--market-art-focus);
}

.market-hero:dir(rtl) .market-hero__art img { transform: scaleX(-1); }

.market-hero::before {
  inset-inline: 0;
  z-index: 1;
  background:
    linear-gradient(var(--market-fade), #06152f8c, #081d48 39%, #0924537a 53%, transparent 73%),
    linear-gradient(0deg, #086fe6a6, transparent 55%),
    linear-gradient(var(--market-fade), transparent 62%, #22d3ee45);
  content: '';
}

.market-hero__copy {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: start;
  gap: clamp(.18rem, .45vw, .45rem);
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.market-hero__brand {
  display: inline-flex;
  align-items: center;
  gap: .4rem;
  font-size: clamp(.82rem, 1.55vw, 1.17rem);
  font-weight: 800;
  line-height: 1.25;
}

.market-hero__brand bdi span { color: var(--market-light); }

.market-hero__mark {
  display: inline-grid;
  flex: none;
  place-items: center;
  inline-size: clamp(1.35rem, 2.5vw, 1.9rem);
  aspect-ratio: 1;
  border-radius: .42rem;
  color: #fff;
  background: linear-gradient(145deg, #1e88ff, #2454cf 56%, #6032b6);
}

.market-hero :is(h1, p) { max-inline-size: var(--market-copy-width); }

.market-hero h1 {
  margin: 0;
  color: #fff;
  font-size: clamp(1.5rem, 4.1vw, 3.65rem);
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: normal;
  text-shadow: 0 .12em .45em #0a4599, 0 .025em .12em #1e88ff9e;
}

.market-hero h1:lang(th) {
  padding-inline-end: .14em;
  font-style: italic;
  line-height: 1.23;
}

.market-hero p {
  margin: 0;
  color: #f2f7ff;
  font-size: clamp(.84rem, 1.32vw, 1.15rem);
  line-height: 1.4;
}

.market-hero__trust {
  display: flex;
  flex-wrap: wrap;
  gap: .24rem .38rem;
  max-inline-size: min(74%, 48rem);
  margin: .25rem 0 0;
  padding: 0;
  list-style: none;
}

.market-hero__trust li {
  display: flex;
  align-items: center;
  gap: .32rem;
  min-inline-size: 0;
  border: 1px solid #6dbaff40;
  border-radius: .6rem;
  padding: .24rem .46rem;
  color: #f7fbff;
  background: #061c43f0;
  font-size: clamp(.75rem, 1.05vw, .89rem);
  font-weight: 600;
  line-height: 1.3;
}

.market-hero__trust li svg { flex: none; color: var(--market-light); }
.market-hero__trust li span { min-inline-size: 0; }

@media (max-width: 680px) {
  .market-hero {
    --market-art-width: 65%;
    --market-copy-width: 74%;
    min-block-size: 8rem;
  }

  .market-hero h1 { font-size: clamp(1.4rem, 5.9vw, 2.35rem); }
  .market-hero p { font-size: clamp(.75rem, 2.9vw, .92rem); }
  .market-hero__trust { max-inline-size: 100%; }

  .market-hero::before {
    background:
      linear-gradient(var(--market-fade), #0717358c 3%, #091e49fa 35%, #0a275bc4 49%, #09245359 62%, transparent 77%),
      linear-gradient(0deg, #0763c69c, transparent 68%),
      linear-gradient(var(--market-fade), transparent 70%, #22d3ee36);
  }
}

@media (forced-colors: active) {
  .market-hero { --market-copy-width: 100%; }
  .market-hero__art, .market-hero::before { display: none; }
  .market-hero__trust { max-inline-size: 100%; }
  .market-hero__mark { border: 1px solid CanvasText; }
}
</style>
