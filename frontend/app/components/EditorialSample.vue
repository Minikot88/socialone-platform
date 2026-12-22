<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { sampleLabel } from '../services/sample-label'

// Vite resolves only the checked-in, reviewed illustrations. A sample cannot supply its own image URL.
const photos = import.meta.glob('../assets/editorial/sample-*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
const props = defineProps<{ cover?: boolean; slug?: string }>()
const { locale } = useI18n()
const source = computed(() => photos['../assets/editorial/' + props.slug + '.webp'])
const small = computed(() => photos['../assets/editorial/' + props.slug + '-320.webp'])
</script>

<template>
  <div class="editorial-sample" :class="{ 'editorial-sample-cover': cover }">
    <img v-if="source && small" :src="source" :srcset="small + ' 320w, ' + source + ' 640w'"
      sizes="auto, (max-width: 640px) 95vw, 400px" width="640" height="360" loading="lazy" decoding="async" alt="">
    <div v-else class="editorial-sample-art" aria-hidden="true"><span></span><span></span><span></span></div>
    <span>{{ sampleLabel(locale) }}</span>
  </div>
</template>

<style scoped>
.editorial-sample { position: relative; display: grid; gap: .55rem; justify-items: start; }
.editorial-sample img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border-radius: .75rem; }
.editorial-sample-art {
  position: relative;
  display: block;
  width: 100%;
  min-height: 10rem;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: .75rem;
  background:
    radial-gradient(ellipse at 72% 32%, rgb(34 211 238 / 48%), transparent 28%),
    radial-gradient(ellipse at 28% 78%, rgb(124 58 237 / 58%), transparent 34%),
    linear-gradient(125deg, #081b43, #1255a5 52%, #171044);
}
.editorial-sample-art span { position: absolute; display: block; border: 1px solid rgb(255 255 255 / 28%); border-radius: 999px; }
.editorial-sample-art span:nth-child(1) { width: 10rem; height: 10rem; inset: -3rem -1rem auto auto; box-shadow: 0 0 2.5rem rgb(34 211 238 / 45%); }
.editorial-sample-art span:nth-child(2) { width: 7rem; height: 7rem; inset: auto auto -3rem 18%; box-shadow: 0 0 2rem rgb(124 58 237 / 45%); }
.editorial-sample-art span:nth-child(3) { width: 3.5rem; height: 3.5rem; inset: 24% auto auto 42%; border-color: rgb(255 255 255 / 46%); transform: rotate(45deg); }
.editorial-sample > span {
  padding: .3rem .55rem;
  border-radius: .45rem;
  background: var(--soft);
  color: var(--ink);
  font-size: .78rem;
  font-weight: 700;
  line-height: 1.4;
}
.editorial-sample img + span {
  position: absolute;
  inset-inline-start: .55rem;
  bottom: .55rem;
  color: white;
  background: rgb(6 19 41 / 88%);
}
</style>
