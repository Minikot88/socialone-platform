<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
const props = defineProps<{ slug: string }>()
const session = useSession()
const games = ref<{ game_id: number; name: string }[]>([])
const error = ref('')
const saved = ref(false)
const busy = ref(false)
const form = reactive({ game_id: 0, character_name: '', skin_name: '', collection: '', rarity: '',
  official_price: null as number | null, price_currency: '', release_date: '', sale_end_date: '', availability_note: '', verified: false })
async function load() {
  if (!props.slug) return
  const result = await api<{ details: Record<string, unknown> | null }>('market/staff/game-content/details/' + encodeURIComponent(props.slug))
  for (const key of ['character_name', 'skin_name', 'collection', 'rarity', 'price_currency', 'release_date', 'sale_end_date', 'availability_note'] as const) form[key] = String(result.details?.[key] || '')
  form.game_id = Number(result.details?.game_id || 0)
  form.official_price = result.details?.official_price == null ? null : Number(result.details.official_price)
  form.verified = Boolean(result.details?.verified_at)
}
async function save() {
  busy.value = true; error.value = ''; saved.value = false
  try {
    const body = { ...form, price_currency: form.price_currency || null, release_date: form.release_date || null,
      sale_end_date: form.sale_end_date || null, character_name: form.character_name || null, skin_name: form.skin_name || null,
      collection: form.collection || null, rarity: form.rarity || null }
    await api('market/staff/game-content/details/' + encodeURIComponent(props.slug), { body, csrf: session.account?.csrf })
    saved.value = true
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
watch(() => props.slug, async () => { saved.value = false; try { await load() } catch (e) { error.value = (e as Error).message } })
onMounted(async () => {
  try { games.value = (await api<{ sources: typeof games.value }>('market/staff/game-content/sources')).sources; await load() }
  catch (e) { error.value = (e as Error).message }
})
</script>
<template>
  <section class="surface game-facts space-y-3" aria-labelledby="game-facts-title">
    <h3 id="game-facts-title">{{ $t('realContent.skinFacts') }}</h3><p>{{ $t('realContent.factsBoundary') }}</p>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="saved" role="status">{{ $t('realContent.saved') }}</p>
    <form class="form-grid" @submit.prevent="save">
      <label>{{ $t('assetManager.006') }}<select v-model.number="form.game_id" required><option :value="0" disabled>—</option><option v-for="game in games" :key="game.game_id" :value="game.game_id">{{ game.name }}</option></select></label>
      <label>{{ $t('realContent.character') }}<input v-model="form.character_name" maxlength="120"></label>
      <label>{{ $t('realContent.skin') }}<input v-model="form.skin_name" maxlength="160"></label>
      <label>{{ $t('realContent.collection') }}<input v-model="form.collection" maxlength="160"></label>
      <label>{{ $t('realContent.rarity') }}<input v-model="form.rarity" maxlength="80"></label>
      <label>{{ $t('realContent.price') }}<input :value="form.official_price" type="number" min="0" step="0.0001" @input="form.official_price = ($event.target as HTMLInputElement).value === '' ? null : ($event.target as HTMLInputElement).valueAsNumber"></label>
      <label>{{ $t('realContent.currency') }}<input v-model="form.price_currency" maxlength="40" :required="form.official_price !== null"></label>
      <label>{{ $t('realContent.release') }}<input v-model="form.release_date" type="date"></label>
      <label>{{ $t('realContent.endDate') }}<input v-model="form.sale_end_date" type="date"></label>
      <label>{{ $t('realContent.availabilityNote') }}<textarea v-model="form.availability_note" maxlength="500"></textarea></label>
      <label><input v-model="form.verified" type="checkbox">{{ $t('realContent.factsVerified') }}</label>
      <button type="submit" :disabled="busy || !slug || !form.game_id">{{ $t('realContent.saveFacts') }}</button>
    </form>
  </section>
</template>

<style scoped>
.game-facts { min-inline-size: 0; overflow-wrap: anywhere; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: var(--space-grid); align-items: end; }
.form-grid :is(input:not([type="checkbox"]), select, textarea) { inline-size: 100%; min-inline-size: 0; }
.form-grid button, .form-grid label:has(> input[type="checkbox"]) { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control); white-space: normal; }
.form-grid label:has(> input[type="checkbox"]) { grid-template-columns: auto minmax(0, 1fr); align-items: center; }
</style>
