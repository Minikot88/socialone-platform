<script setup lang="ts">
import { computed } from 'vue'
import { RotateCw, Search } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import type { Game } from '../../../adapters/http/api'

defineProps<{ games: Pick<Game, 'id' | 'name'>[]; currencies: string[] }>()
const emit = defineEmits<{ apply: []; reset: [] }>()
const { t } = useI18n()
const search = defineModel<string>('search', { required: true })
const gameId = defineModel<string>('gameId', { required: true })
const rank = defineModel<string>('rank', { required: true })
const currency = defineModel<string>('currency', { required: true })
const minPrice = defineModel<string>('minPrice', { required: true })
const maxPrice = defineModel<string>('maxPrice', { required: true })
const minLevel = defineModel<string>('minLevel', { required: true })
const maxLevel = defineModel<string>('maxLevel', { required: true })
const minSkinCount = defineModel<string>('minSkinCount', { required: true })
const maxSkinCount = defineModel<string>('maxSkinCount', { required: true })
const hasPriceFilter = computed(() => minPrice.value !== '' || maxPrice.value !== '')

// Vue coerces v-model on number inputs. The query builder needs strings, including "0" and "".
function numericValue(event: Event) {
  return (event.target as HTMLInputElement).value
}
</script>

<template>
  <form class="game-accounts-filters" @submit.prevent="emit('apply')">
    <label class="game-accounts-search">
      <Search :size="19" aria-hidden="true" />
      <span class="sr-only">{{ t('common.gameAccountSearch') }}</span>
      <input v-model="search" type="search" maxlength="120" :placeholder="t('common.gameAccountSearch')" autocomplete="off">
    </label>
    <label>
      <span>{{ t('common.gameAccountGameFilter') }}</span>
      <select v-model="gameId">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="game in games" :key="game.id" :value="String(game.id)">{{ game.name }}</option>
      </select>
    </label>
    <label>
      <span>{{ t('common.gameAccountRankFilter') }}</span>
      <input v-model="rank" type="search" maxlength="100" autocomplete="off">
    </label>
    <label>
      <span>{{ t('common.gameAccountCurrency') }}</span>
      <select v-model="currency" :required="hasPriceFilter">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="code in currencies" :key="code" :value="code">{{ code }}</option>
      </select>
    </label>
    <label>
      <span>{{ t('common.gameAccountMinimumPrice') }}</span>
      <input :value="minPrice" type="number" min="0" step="any" inputmode="decimal" @input="minPrice = numericValue($event)">
    </label>
    <label>
      <span>{{ t('common.gameAccountMaximumPrice') }}</span>
      <input :value="maxPrice" type="number" :min="minPrice || '0'" step="any" inputmode="decimal" @input="maxPrice = numericValue($event)">
    </label>
    <label>
      <span>{{ t('common.gameAccountMinimumLevel') }}</span>
      <input :value="minLevel" type="number" min="0" max="100000" step="1" inputmode="numeric" @input="minLevel = numericValue($event)">
    </label>
    <label>
      <span>{{ t('common.gameAccountMaximumLevel') }}</span>
      <input :value="maxLevel" type="number" :min="minLevel || '0'" max="100000" step="1" inputmode="numeric" @input="maxLevel = numericValue($event)">
    </label>
    <label>
      <span>{{ t('common.gameAccountMinimumSkins') }}</span>
      <input :value="minSkinCount" type="number" min="0" max="1000000" step="1" inputmode="numeric" @input="minSkinCount = numericValue($event)">
    </label>
    <label>
      <span>{{ t('common.gameAccountMaximumSkins') }}</span>
      <input :value="maxSkinCount" type="number" :min="minSkinCount || '0'" max="1000000" step="1" inputmode="numeric" @input="maxSkinCount = numericValue($event)">
    </label>
    <div class="game-accounts-filter-actions">
      <button class="game-accounts-apply" type="submit"><Search :size="17" aria-hidden="true" />{{ t('common.gameAccountApplyFilters') }}</button>
      <button class="game-accounts-reset" type="button" @click="emit('reset')"><RotateCw :size="16" aria-hidden="true" />{{ t('common.gameAccountResetFilters') }}</button>
    </div>
  </form>
</template>

<style scoped>
.game-accounts-filters { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); border: 1px solid var(--border); border-radius: var(--radius-card); padding: var(--space-panel); background: var(--surface-raised); box-shadow: var(--shadow-card); }
.game-accounts-filters > label { display: grid; min-width: 0; gap: .35rem; color: var(--secondary); font-size: .8rem; font-weight: 650; }
.game-accounts-filters input,.game-accounts-filters select { width: 100%; min-inline-size: 0; min-block-size: var(--touch-control); border: 1px solid var(--border); border-radius: var(--radius-control); padding: .45rem .65rem; color: var(--foreground); background: var(--surface); }
.game-accounts-filters input:focus-visible,.game-accounts-filters select:focus-visible,.game-accounts-filters button:focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
.game-accounts-search { position: relative; display: flex !important; align-items: center; color: var(--electric-strong) !important; }
.game-accounts-search svg { position: absolute; inset-inline-start: .85rem; pointer-events: none; }
.game-accounts-search input { padding-inline-start: 2.6rem; }
.game-accounts-filter-actions { display: grid; gap: .6rem; }
.game-accounts-filter-actions button { display: inline-flex; min-block-size: var(--touch-control); align-items: center; justify-content: center; gap: .45rem; border: 0; border-radius: var(--radius-control); padding: .45rem .75rem; font-weight: 700; cursor: pointer; overflow-wrap: anywhere; }
.game-accounts-apply { color: #fff; background: var(--primary); }
.game-accounts-reset { color: var(--foreground); background: var(--soft); }
@media (max-width: 1100px) { .game-accounts-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); } .game-accounts-search,.game-accounts-filter-actions { grid-column: 1 / -1; } .game-accounts-filter-actions { display: flex; } }
@media (max-width: 620px) { .game-accounts-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); } .game-accounts-search,.game-accounts-filter-actions { grid-column: 1 / -1; } .game-accounts-filter-actions { display: grid; } }
</style>
