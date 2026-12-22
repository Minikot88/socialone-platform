<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'
import type { GameCatalogCard } from '../services/game-catalog-display'
import GameTypographyCover from './GameTypographyCover.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'

defineProps<{ items: readonly GameCatalogCard[] }>()
defineSlots<{ action?(props: { game: GameCatalogCard }): unknown }>()
</script>

<template>
  <section v-if="items.length" class="catalog-game-grid" :aria-label="$t('common.games')">
    <article v-for="game in items" :key="game.id" class="catalog-game-tile" :data-game-id="game.id" :class="{ 'catalog-game-tile--actions': $slots.action }">
      <component :is="game.to ? LocaleLink : 'div'" :to="game.to" class="catalog-game-tile-main"
        :title="game.name" :aria-label="game.to ? game.name + (game.note ? ' ' + game.note : '') : undefined">
        <div class="catalog-game-tile-media" aria-hidden="true">
          <GameTypographyCover :name="game.name" />
        </div>
        <div class="catalog-game-tile-info">
          <h3 dir="auto">{{ game.name }}<small v-if="game.note"> {{ game.note }}</small></h3>
          <p dir="auto">{{ game.availability }}</p>
          <ArrowRight v-if="game.to" class="catalog-game-arrow" :size="19" aria-hidden="true" />
        </div>
      </component>
      <div v-if="$slots.action" class="catalog-game-tile-actions">
        <slot name="action" :game="game" />
      </div>
    </article>
  </section>
</template>

<style scoped>
.catalog-game-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: clamp(.55rem, 1.25vw, .9rem);
  min-inline-size: 0;
}
@container game-catalog-results (min-width: 34rem) { .catalog-game-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@container game-catalog-results (min-width: 46rem) { .catalog-game-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@container game-catalog-results (min-width: 59rem) { .catalog-game-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); } }

.catalog-game-tile {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto;
  min-inline-size: 0;
  border: 1px solid var(--border);
  border-radius: .95rem;
  color: var(--ink);
  background: var(--surface-raised);
}
.catalog-game-tile:hover, .catalog-game-tile:focus-within { border-color: var(--electric-strong); }
.catalog-game-tile-main { display: block; min-inline-size: 0; border-radius: inherit; color: inherit; text-decoration: none; }
.catalog-game-tile-main:focus-visible { outline: 2px solid var(--electric-strong); outline-offset: 2px; }
.catalog-game-tile-media { aspect-ratio: 5 / 3; }
.catalog-game-tile-media > * { inline-size: 100%; block-size: 100%; border-radius: .9rem; }
.catalog-game-tile-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: 2.5em auto;
  align-items: center;
  gap: .1rem .25rem;
  min-block-size: 4.65rem;
  padding: .35rem clamp(.4rem, .7vw, .72rem) .45rem;
}
.catalog-game-tile-info h3 {
  grid-column: 1 / -1;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 0;
  align-self: start;
  color: var(--ink);
  font-size: clamp(.76rem, .94vw, .92rem);
  line-height: 1.25;
  overflow-wrap: anywhere;
  font-weight: 780;
}
.catalog-game-tile-info p {
  margin: 0;
  overflow: hidden;
  color: var(--secondary);
  font-size: clamp(.69rem, .85vw, .84rem);
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.catalog-game-tile-info h3 small { margin-inline-start: .25em; color: var(--secondary); font-size: .69rem; }
.catalog-game-arrow { color: var(--electric-strong); }
:global([dir='rtl']) .catalog-game-arrow { transform: scaleX(-1); }
.catalog-game-tile--actions .catalog-game-tile-info h3 { margin-inline-end: 2.5rem; }
.catalog-game-tile-actions { display: flex; position: absolute; inset-inline-end: 0; inset-block-end: 1.8rem; }
.catalog-game-tile-actions :deep(button) { display: grid; place-items: center; min-inline-size: 2.75rem; min-block-size: 2.75rem; padding: .25rem; border: 0; color: var(--link); background: transparent; }
.catalog-game-tile-actions :deep(button[aria-pressed='true'] svg) { fill: currentColor; }
</style>
