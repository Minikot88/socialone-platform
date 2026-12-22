<script setup lang="ts">
import { motion } from 'motion-v'
import { usePreferredReducedMotion } from '@vueuse/core'
import { useHeroImage } from '../services/hero-image'
import artwork from '../assets/v49/socialone-controller-banner.webp'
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
  display: grid;
  grid-template-rows: auto 1fr;
  isolation: isolate;
  min-block-size: 0;
  overflow: hidden;
  border: 1px solid #204777;
  border-radius: clamp(.65rem, 1.3vw, .95rem);
  background: #142c50;
  color: #f5f8ff;
}
.hero-artwork { position: relative; display: block; inline-size: 100%; block-size: auto; aspect-ratio: 16 / 8.55; object-fit: cover; object-position: center; border-radius: inherit; }
.homepage-hero-copy {
  position: relative;
  min-inline-size: 0;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: .45rem;
  padding: clamp(.7rem, 1.35vw, 1rem);
  background: #142c50;
}
.homepage-hero-copy::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--signature-art) center / cover;
  opacity: .12;
  pointer-events: none;
  mask-image: linear-gradient(to right, #000, transparent 80%);
}
.homepage-hero-copy > * { max-inline-size: min(100%, 48rem); }
.homepage-hero-copy h1 { font-size: clamp(1.15rem, 2.2vw, 1.55rem); line-height: 1.25; margin: 0; color: inherit; text-wrap: balance; overflow-wrap: anywhere; font-weight: 750; }
.homepage-hero-copy h1 :slotted(em) { color: #7cdfff; font-style: normal; }
.homepage-hero-copy p { color: #c6d8f0; margin: 0; font-size: clamp(.78rem, 1vw, .9rem); line-height: 1.5; }
.homepage-hero .homepage-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; margin-block-start: .1rem; }
.homepage-hero .homepage-hero-actions :slotted(a) { display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-block-size: 2.35rem; padding: .3rem .65rem; border-radius: .45rem; background: #2563eb; color: #fff; font-size: .86rem; font-weight: 700; text-align: center; text-decoration: none; }
.homepage-hero .homepage-hero-actions :slotted(.hero-secondary) { background: #18bfd2; border: 1px solid #18bfd2; color: #082338; }
.homepage-hero .homepage-hero-actions :slotted(a:hover) { background: #174cbe; }
.homepage-hero .homepage-hero-actions :slotted(a:focus-visible) { outline: 2px solid #abecff; outline-offset: 2px; }
.homepage-hero:dir(rtl) .homepage-hero-actions :slotted(a) .lucide-arrow-right { transform: scaleX(-1); }
@media (max-width: 40rem) {
  .hero-artwork { aspect-ratio: 16 / 9; }
  .homepage-hero-copy, .homepage-hero:dir(rtl) .homepage-hero-copy {
    padding: .7rem;
    background: #142c50;
  }
  .homepage-hero-copy > * { max-inline-size: 100%; }
  .homepage-hero-copy h1 { font-size: clamp(1.15rem, 5.5vw, 1.5rem); }
}
</style>
