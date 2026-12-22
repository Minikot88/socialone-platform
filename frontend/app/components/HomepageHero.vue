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
  position: relative;
  display: flex;
  align-items: center;
  isolation: isolate;
  min-block-size: clamp(17rem, 25vw, 22rem);
  overflow: hidden;
  border: 1px solid #204777;
  border-radius: clamp(.65rem, 1.3vw, .95rem);
  background: #092c62;
  color: #f5f8ff;
}
.hero-artwork { position: absolute; z-index: -2; inset: 0; display: block; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: center 46%; border-radius: inherit; }
.homepage-hero::before { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(90deg, #071c3df2 0%, #082b64ce 43%, #071e4a32 82%, #071e4a12); pointer-events: none; }
.homepage-hero-copy {
  position: relative;
  min-inline-size: 0;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: .6rem;
  inline-size: min(65%, 52rem);
  padding: clamp(1.2rem, 3.8vw, 3rem);
}
.homepage-hero-copy::before {
  content: '';
  position: absolute;
  inset: -25%;
  z-index: -1;
  background: var(--signature-art) center / cover;
  opacity: .1;
  pointer-events: none;
  mask-image: linear-gradient(to right, #000, transparent 80%);
}
.homepage-hero-copy > * { max-inline-size: min(100%, 48rem); }
.homepage-hero-copy h1 { font-size: clamp(1.9rem, 4vw, 3.45rem); line-height: 1.12; margin: 0; color: inherit; text-wrap: balance; overflow-wrap: anywhere; font-weight: 800; letter-spacing: -.035em; text-shadow: 0 2px 13px #05183c70; }
.homepage-hero-copy h1 :slotted(em) { color: #7cdfff; font-style: normal; }
.homepage-hero-copy p { color: #e3efff; margin: 0; font-size: clamp(.9rem, 1.2vw, 1.05rem); line-height: 1.55; }
.homepage-hero .homepage-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; margin-block-start: .1rem; }
.homepage-hero .homepage-hero-actions :slotted(a) { display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-block-size: 2.65rem; padding: .45rem .85rem; border-radius: .5rem; background: #2563eb; color: #fff; font-size: .9rem; font-weight: 700; text-align: center; text-decoration: none; }
.homepage-hero .homepage-hero-actions :slotted(.hero-secondary) { background: #18bfd2; border: 1px solid #18bfd2; color: #082338; }
.homepage-hero .homepage-hero-actions :slotted(a:hover) { background: #174cbe; }
.homepage-hero .homepage-hero-actions :slotted(a:focus-visible) { outline: 2px solid #abecff; outline-offset: 2px; }
.homepage-hero:dir(rtl) .homepage-hero-actions :slotted(a) .lucide-arrow-right { transform: scaleX(-1); }
@media (max-width: 40rem) {
  .homepage-hero { min-block-size: 15rem; }
  .homepage-hero::before { background: linear-gradient(90deg, #071c3df0, #082b64b5 65%, #071e4a3d); }
  .homepage-hero-copy { inline-size: min(92%, 34rem); }
  .homepage-hero-copy, .homepage-hero:dir(rtl) .homepage-hero-copy {
    padding: 1rem;
  }
  .homepage-hero-copy > * { max-inline-size: 100%; }
  .homepage-hero-copy h1 { font-size: clamp(1.15rem, 5.5vw, 1.5rem); }
}
</style>
