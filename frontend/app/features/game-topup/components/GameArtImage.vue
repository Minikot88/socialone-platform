<script setup lang="ts">
import { ref, watch } from 'vue'
import type { GameArtAsset } from '../services/game-art'

const props = withDefaults(defineProps<{
  art?: GameArtAsset
  eager?: boolean
  decorative?: boolean
  ratio?: 'square' | 'wide'
}>(), { ratio: 'square' })
const broken = ref(false)
watch(() => props.art?.url, () => { broken.value = false })
</script>

<template>
  <div v-if="art && !broken" class="game-art-image"
    :class="[`game-art-image--${art.role}`, `game-art-image--${ratio}`, art.background ? `game-art-image--${art.background}` : '']">
    <img :src="art.url" :alt="decorative ? '' : art.alt" :data-game-id="art.gameId"
      :data-game-art-role="art.role" :data-game-art-scope="art.scope"
      :loading="eager ? 'eager' : 'lazy'" decoding="async" referrerpolicy="no-referrer" @error="broken = true">
  </div>
</template>

<style scoped>
.game-art-image { aspect-ratio: 1; display: grid; overflow: hidden; min-inline-size: 0; }
.game-art-image--wide { aspect-ratio: 16 / 9; }
.game-art-image--logo { background: #f5f8fc; padding: clamp(.7rem, 2vw, 1.5rem); }
.game-art-image--dark { background: #132343; }
.game-art-image--light { background: #f5f8fc; }
.game-art-image img { inline-size: 100%; block-size: 100%; min-inline-size: 0; min-block-size: 0; object-fit: cover; }
.game-art-image--logo img, .game-art-image--currency img { object-fit: contain; }
</style>
