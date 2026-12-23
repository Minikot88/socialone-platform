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
      <p class="hero-eyebrow">🎮 SocialOne Marketplace</p>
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
  min-block-size: 350px;
  overflow: hidden;
  border: 1px solid #204777;
  border-radius: 20px;
  background: #092c62;
  color: #f5f8ff;
}
.hero-artwork { position: absolute; z-index: -2; inset: 0; display: block; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: right center; border-radius: inherit; }
.homepage-hero::before { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(90deg, #061e41fa 0%, #0b2f67bf 38%, #0a2c6222 70%, transparent 100%); pointer-events: none; }
.homepage-hero-copy {
  position: relative;
  min-inline-size: 0;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: .6rem;
  inline-size: min(64%, 52rem);
  padding: 34px 48px;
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
.hero-eyebrow { margin: 0; color: #d7ebff; font-size: .86rem; font-weight: 750; }
.homepage-hero-copy h1 { font-size: clamp(30px, 3.7vw, 55px); line-height: 1.12; margin: 0; color: inherit; text-wrap: balance; overflow-wrap: anywhere; font-weight: 900; letter-spacing: -1.3px; text-shadow: 0 2px 13px #05183c70; }
.homepage-hero-copy h1 :slotted(em) { color: #7cdfff; font-style: normal; }
.homepage-hero-copy p { color: #e8f5ff; margin: 0; font-size: 17px; line-height: 1.5; }
.homepage-hero .homepage-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; margin-block-start: .1rem; }
.homepage-hero .homepage-hero-actions :slotted(a) { display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-block-size: 2.65rem; padding: .45rem .85rem; border-radius: .5rem; background: #2563eb; color: #fff; font-size: .9rem; font-weight: 700; text-align: center; text-decoration: none; }
.homepage-hero .homepage-hero-actions :slotted(.hero-secondary) { background: #18bfd2; border: 1px solid #18bfd2; color: #082338; }
.homepage-hero .homepage-hero-actions :slotted(a:hover) { background: #174cbe; }
.homepage-hero .homepage-hero-actions :slotted(a:focus-visible) { outline: 2px solid #abecff; outline-offset: 2px; }
.homepage-hero:dir(rtl) .homepage-hero-actions :slotted(a) .lucide-arrow-right { transform: scaleX(-1); }
.homepage-hero-copy :slotted(.hero-note-row) { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; color: #d8eaff; font-size: .86rem; }
.homepage-hero-copy :slotted(.hero-note-row a) { color: inherit; text-decoration: none; }
.homepage-hero-copy :slotted(.hero-note-row a:hover) { text-decoration: underline; }
@media (max-width: 40rem) {
  .homepage-hero { min-block-size: 245px; border-radius: 16px; background-position: 62% center; }
  .homepage-hero::before { background: linear-gradient(90deg, #071c3ded, #082b64b0 48%, #071e4a35 90%); }
  .homepage-hero-copy { inline-size: min(86%, 34rem); padding: 20px 17px; }
  .homepage-hero-copy, .homepage-hero:dir(rtl) .homepage-hero-copy {
    padding: 1rem;
  }
  .homepage-hero-copy > * { max-inline-size: 100%; }
  .homepage-hero-copy h1 { font-size: 29px; line-height: 1.17; letter-spacing: -.55px; }
  .homepage-hero-copy p { font-size: 12px; }
}
@media (min-width: 40.001rem) and (max-width: 60rem) {
  .homepage-hero { min-block-size: 304px; }
  .homepage-hero-copy { inline-size: min(66%, 52rem); padding: 28px 30px; }
}
</style>
