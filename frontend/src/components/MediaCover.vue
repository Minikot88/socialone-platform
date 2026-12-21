<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  src?: string | null
  title: string
  alt?: string | null
  kind?: string
  credit?: string | null
  contain?: boolean
  variant?: 'game' | 'banner'
  sizes?: string
  compactMissing?: boolean
  gameId?: number
  gameArtRole?: string
}>()
const imageMode = ref<'responsive' | 'original' | 'unavailable'>('responsive')
const hasImage = computed(() => !!props.src && imageMode.value !== 'unavailable')
const imageStatus = computed(() => (props.compactMissing && props.variant === 'game' && !hasImage.value) || imageMode.value === 'unavailable' ? 'unavailable' : 'pending')
const statusKey = computed(() => imageStatus.value === 'unavailable' ? 'realContent.imageUnavailable' : 'realContent.imagePending')
const srcset = computed(() => {
  if (!props.src || imageMode.value !== 'responsive') return undefined
  const match = props.src.match(/^(\/v4\/assets\/game-media\/[a-f0-9]{64})-([1-9][0-9]{0,2})\.webp$/)
  if (!match) return undefined
  const maxWidth = Number(match[2])
  if (maxWidth <= 160 || maxWidth > 960) return undefined
  const widths = [160, 320, 640].filter(width => width < maxWidth)
  return [...widths, maxWidth].map(width => `${match[1]}-${width}.webp ${width}w`).join(', ')
})

watch(() => props.src, () => { imageMode.value = 'responsive' })

function handleImageError() {
  imageMode.value = srcset.value ? 'original' : 'unavailable'
}
</script>
<template>
  <div class="media-cover" :class="{
    'media-cover--game': variant === 'game',
    'media-cover--banner': variant === 'banner',
    'media-cover--compact': compactMissing && !hasImage,
  }">
    <div class="media-cover-frame">
      <img v-if="hasImage" :key="srcset ?? src ?? undefined" :src="src || undefined" :srcset="srcset"
        :sizes="srcset ? sizes || 'auto, 100vw' : undefined" :alt="alt || title"
        :data-game-id="gameId" :data-game-art-role="gameArtRole"
        class="media-cover-image" :class="{ 'asset-contain': contain || variant }"
        loading="lazy" decoding="async" referrerpolicy="no-referrer" @error="handleImageError">
      <div v-else class="cover-placeholder" role="img" :aria-label="title + ': ' + $t(statusKey)" :data-image-status="imageStatus">
        <small class="cover-status">{{ $t(statusKey) }}</small>
      </div>
      <span v-if="kind && (!compactMissing || hasImage)" class="cover-kind">{{ kind }}</span>
    </div>
    <small v-if="hasImage && credit" class="media-cover-credit">{{ credit }}</small>
  </div>
</template>
<style scoped>
.media-cover { display: flex; flex-direction: column; }
.media-cover-frame { position: relative; flex: 1; min-block-size: 0; }
.media-cover[data-art-background="dark"] .media-cover-frame { background: #121b2a; }
.media-cover[data-art-background="light"] .media-cover-frame { background: #fff; }
.media-cover-frame > :is(.media-cover-image, .cover-placeholder) { position: absolute; inset: 0; }
.media-cover-image { display: block; }
.media-cover .media-cover-frame > .media-cover-image.asset-contain { object-fit: contain; transform: none; }
.media-cover:is(.media-cover--game, .media-cover--banner, .media-cover--compact) { aspect-ratio: auto; min-height: 0; }
.media-cover--game > .media-cover-frame { flex: none; aspect-ratio: 1; }
.media-cover--banner > .media-cover-frame { flex: none; aspect-ratio: 16 / 9; }
.media-cover--compact > .media-cover-frame { aspect-ratio: auto; }
.media-cover--compact .cover-placeholder { position: static; height: auto; padding: .45rem .55rem; }
.media-cover-credit {
  padding: .25rem .55rem;
  background: var(--surface);
  color: var(--secondary);
  font-size: .72rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
</style>
