<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { GameArtAsset } from '../services/game-art'

const props = defineProps<{ logo?: GameArtAsset; name: string; eager?: boolean; decorative?: boolean }>()
const emit = defineEmits<{ unavailable: [url: string] }>()
const failed = ref(false)
const mark = computed(() => props.logo?.role === 'logo' && props.logo.url ? props.logo : undefined)
watch(() => mark.value?.url, () => { failed.value = false })

function onError(event: Event) {
  const url = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (!url || url !== mark.value?.url) return
  failed.value = true
  emit('unavailable', url)
}
</script>

<template>
  <div class="official-game-logo" :data-logo-background="mark && !failed ? mark.background : undefined">
    <img v-if="mark && !failed" :key="mark.url" :src="mark.url" :alt="decorative ? '' : (mark.alt || name)"
      data-game-art-role="logo" :data-game-art-scope="mark.scope" :data-game-id="mark.gameId"
      :loading="eager ? 'eager' : 'lazy'" decoding="async" referrerpolicy="no-referrer" @error="onError">
    <span v-else class="official-game-logo__empty" :data-image-status="failed ? 'unavailable' : 'pending'"
      :aria-hidden="decorative ? true : undefined" :role="decorative ? undefined : 'img'"
      :aria-label="decorative ? undefined : name + ' · ' + $t(failed ? 'realContent.imageUnavailable' : 'realContent.imagePending')" />
  </div>
</template>

<style scoped>
.official-game-logo {
  display: grid;
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
  aspect-ratio: 1;
  place-items: center;
  overflow: hidden;
  border-radius: var(--radius-control, .55rem);
  background: var(--surface-sunken, #eaf1fa);
}
.official-game-logo:has(img) { background: #f5f8fc; }
.official-game-logo[data-logo-background="dark"] { background: #132343; }
.official-game-logo[data-logo-background="light"] { background: #fff; }
.official-game-logo > img {
  box-sizing: border-box;
  inline-size: 100%;
  block-size: 100%;
  min-block-size: 0;
  padding: 10%;
  object-fit: contain;
  object-position: center;
}
</style>
