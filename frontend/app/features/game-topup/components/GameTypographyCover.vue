<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ name: string; compact?: boolean }>()

const size = computed(() => {
  const name = props.name.trim()
  const length = Array.from(name).length
  if (length <= 6) return 'short'
  if (length <= 17 && name.split(/\s+/).length < 3) return 'regular'
  if (length <= 26) return 'long'
  return 'extended'
})
</script>

<template>
  <div class="game-typography-cover" :class="{ 'game-typography-cover--compact': compact }"
    :data-title-size="size" aria-hidden="true">
    <svg class="game-typography-brush" viewBox="0 0 240 144" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-24 141 120 9m-91 134L209-16M104 165l156-153" stroke="#12478C" stroke-width="38" opacity=".48" />
        <path d="M-37 109 81 0m-46 144L204-9M179 152l85-81" stroke="#2563EB" stroke-width="19" opacity=".27" />
        <path d="m-5 96 24-24m175 7 51-46M11 127l32-26m162 6 23-20m-95-62 20-18" stroke="#3B82F6" stroke-width="4" opacity=".26" />
        <path d="m31 110 7-5m-4 12 5-6m173-64 10-4m-8 12 6 2m-9-21 4-7" stroke="#FFD43B" stroke-width="2.6" opacity=".72" />
      </g>
    </svg>
    <div class="game-typography-lettering">
      <span class="game-typography-name" dir="auto">{{ name }}</span>
      <svg class="game-typography-underline" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 9C24 5 65 3 116 4M11 10c29-4 68-7 98-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
    </div>
    <svg class="game-typography-controller" viewBox="0 0 64 52" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="3.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17 8c5 0 9 3 15 3s11-3 16-3c8 0 13 12 14 22s-2 16-8 15c-6-1-10-10-16-11l-11-1c-7 0-10 8-17 10-6 1-9-6-8-15 1-9 7-20 15-20Z" />
        <path d="m18 17 1 13m-7-6 13-1m5 4 5 0" />
      </g>
      <g fill="currentColor">
        <circle cx="46" cy="16" r="2.5" /><circle cx="52" cy="22" r="2.5" />
        <circle cx="46" cy="28" r="2.5" /><circle cx="40" cy="22" r="2.5" />
      </g>
    </svg>
  </div>
</template>

<style>
@font-face {
  font-family: 'SocialOne Kalam';
  src: url('../../../assets/fonts/kalam/kalam-latin-700.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
</style>

<style scoped>
.game-typography-cover {
  --game-cover-blue: #1254A4;
  --game-cover-accent: #FFD43B;
  --game-cover-title: 17cqw;
  position: relative;
  display: grid;
  container-type: inline-size;
  inline-size: 100%;
  min-inline-size: 0;
  aspect-ratio: 5 / 3;
  overflow: hidden;
  isolation: isolate;
  border-radius: .72rem;
  background: var(--game-cover-blue);
  color: #FFFFFF;
  text-align: center;
}
.game-typography-cover[data-title-size='short'] { --game-cover-title: 21cqw; }
.game-typography-cover[data-title-size='long'] { --game-cover-title: 11.75cqw; }
.game-typography-cover[data-title-size='extended'] { --game-cover-title: 10.25cqw; }
.game-typography-brush { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.game-typography-lettering {
  display: grid;
  justify-items: center;
  align-content: center;
  position: absolute;
  inset: 8% 11% 30% 8%;
  min-inline-size: 0;
  transform: rotate(-6deg);
}
.game-typography-name {
  display: block;
  max-inline-size: 100%;
  color: inherit;
  font: 700 min(var(--game-cover-title), 6.5rem) / .88 'SocialOne Kalam', 'Noto Sans Thai', system-ui, sans-serif;
  text-wrap: balance;
  overflow-wrap: anywhere;
  text-shadow: 0 1px 1px #12478C;
}
.game-typography-underline { inline-size: 61%; max-inline-size: 8rem; block-size: 4.7cqw; max-block-size: .68rem; color: var(--game-cover-accent); }
.game-typography-controller { position: absolute; inset-inline-end: 6%; inset-block-end: 4%; inline-size: 22%; max-inline-size: 6rem; transform: rotate(-8deg); }
.game-typography-cover--compact { border-radius: .36rem; }
@container (max-width: 75px) {
  .game-typography-lettering { inset-inline: 7%; }
  .game-typography-name { text-shadow: none; }
}
</style>
