<script setup lang="ts">
import { motion } from 'motion-v'
import { usePreferredReducedMotion } from '@vueuse/core'
import { useHeroImage } from '../services/hero-image'
import artwork from '../assets/v49/fantasy-hero.webp'
import signature from '../assets/v49/socialone-signature-background.webp'

const HeroImage = useHeroImage()
const reducedMotion = usePreferredReducedMotion()

defineProps<{ image?: string | null; subtitle: string }>()
</script>

<template>
  <section class="homepage-hero" :data-motion="reducedMotion" :style="{ '--signature-art': 'url(' + signature + ')' }" data-hero-layout="responsive" aria-labelledby="homepage-title">
    <component :is="HeroImage" provider="passthrough" class="hero-artwork" :src="image || artwork" width="1536" height="1024" alt="" fetchpriority="high" />
    <motion.div class="homepage-hero-copy" :initial="reducedMotion === 'reduce' ? false : { opacity: 0.94, y: 3 }" :animate="{ opacity: 1, y: 0 }" :transition="{ duration: 0.22 }">
      <h1 id="homepage-title"><slot /></h1>
      <p v-if="subtitle">{{ subtitle }}</p>
      <div class="homepage-hero-actions"><slot name="actions" /></div>
      <slot name="note" />
    </motion.div>
  </section>
</template>

<style scoped>
.homepage-hero {
  position: relative;
  display: grid;
  isolation: isolate;
  min-block-size: clamp(13rem, 20vw, 17rem);
  overflow: hidden;
  border: 1px solid #25588c;
  border-radius: clamp(.85rem, 1.65vw, 1.15rem);
  background: #0f274c;
  color: #f5f8ff;
}
.hero-artwork { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: center; }
.homepage-hero:dir(rtl) .hero-artwork { transform: scaleX(-1); }
.homepage-hero-copy {
  position: relative;
  z-index: 1;
  min-inline-size: 0;
  display: grid;
  align-content: center;
  justify-items: start;
  gap: .55rem;
  padding: clamp(1rem, 3.1vw, 2.45rem);
  background: linear-gradient(to right, #0f274c 10%, #0f274cf5 36%, #0f274c75 53%, transparent 72%);
}
.homepage-hero-copy::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--signature-art) center / cover;
  opacity: .16;
  pointer-events: none;
  mask-image: linear-gradient(to right, #000, transparent 65%);
}
.homepage-hero:dir(rtl) .homepage-hero-copy { background: linear-gradient(to left, #0f274c 10%, #0f274cf5 36%, #0f274c75 53%, transparent 72%); }
.homepage-hero-copy > * { max-inline-size: min(55%, 38rem); }
.homepage-hero-copy h1 { font-size: clamp(1.45rem, 4.05vw, 3.1rem); line-height: 1.16; margin: 0; color: inherit; text-wrap: balance; overflow-wrap: anywhere; }
.homepage-hero-copy h1 :slotted(em) { color: #7cdfff; }
.homepage-hero-copy p { color: #e0edff; margin: 0; font-size: clamp(.85rem, 1.25vw, 1rem); line-height: 1.5; }
.homepage-hero .homepage-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-block-start: .15rem; }
.homepage-hero .homepage-hero-actions :slotted(a) { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-block-size: 2.75rem; padding: .4rem .85rem; border-radius: .6rem; background: #2361df; color: #fff; font-weight: 700; text-align: center; text-decoration: none; }
.homepage-hero .homepage-hero-actions :slotted(.hero-secondary) { background: #193f67; border: 1px solid #5e97d1; }
.homepage-hero .homepage-hero-actions :slotted(a:hover) { background: #174cbe; }
.homepage-hero .homepage-hero-actions :slotted(a:focus-visible) { outline: 2px solid #abecff; outline-offset: 2px; }
.homepage-hero:dir(rtl) .homepage-hero-actions :slotted(a) .lucide-arrow-right { transform: scaleX(-1); }
@media (max-width: 40rem) {
  .homepage-hero { min-block-size: 13.25rem; }
  .hero-artwork { object-position: 71% 50%; }
  .homepage-hero-copy, .homepage-hero:dir(rtl) .homepage-hero-copy {
    align-content: end;
    padding-block-start: 5rem;
    background: linear-gradient(to top, #0f274c 4%, #0f274cf6 43%, #0f274c65 76%, transparent 100%);
  }
  .homepage-hero-copy > * { max-inline-size: 100%; }
  .homepage-hero-copy h1 { font-size: clamp(1.4rem, 6.4vw, 1.95rem); }
}
</style>
