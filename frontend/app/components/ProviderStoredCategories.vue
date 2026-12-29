<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Provider = 'ads4u' | 'byshop'
type SourceCategory = { value: string; label: string; stored: number; unavailable: number }

const props = defineProps<{ provider: Provider; selected: string }>()
const emit = defineEmits<{ select: [category: string]; denied: [status: 401 | 403] }>()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const en = computed(() => locale.value === 'en')
const categories = ref<SourceCategory[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'denied' | 'error'>('idle')
let pending: AbortController | undefined

async function load() {
  pending?.abort()
  const request = new AbortController()
  pending = request
  const provider = props.provider
  state.value = 'loading'
  categories.value = []
  try {
    const result = await $api.getJson<{ provider: Provider; source: string; data: SourceCategory[] }>(
      `v1/admin/providers/${provider}/stored-categories`, { cache: 'no-store', signal: request.signal })
    if (request.signal.aborted) return
    if (result.provider !== provider || result.source !== 'stored_read_only' || !Array.isArray(result.data)) throw new Error('Unexpected category response')
    categories.value = result.data
    state.value = 'ready'
  } catch (cause) {
    if (request.signal.aborted) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      state.value = 'denied'
      emit('denied', cause.status)
    } else state.value = 'error'
  }
}

function onToggle(event: Event) {
  if ((event.target as HTMLDetailsElement).open && state.value === 'idle') void load()
}

const selectedOption = computed(() => categories.value.some(item => item.value === props.selected) ? props.selected : '')
onBeforeUnmount(() => pending?.abort())
</script>

<template>
  <details @toggle="onToggle">
    <summary>{{ en ? 'Stored source categories' : 'หมวดหมู่ต้นทางที่จัดเก็บ' }}</summary>
    <p v-if="state === 'loading'" role="status">{{ en ? 'Loading categories' : 'กำลังโหลดหมวดหมู่' }}</p>
    <p v-else-if="state === 'denied'" role="alert">{{ en ? 'Category access denied' : 'ไม่มีสิทธิ์ดูหมวดหมู่' }}</p>
    <p v-else-if="state === 'error'" role="alert">
      {{ en ? 'Could not load categories' : 'โหลดหมวดหมู่ไม่สำเร็จ' }}
      <button type="button" @click="load">{{ en ? 'Retry' : 'ลองอีกครั้ง' }}</button>
    </p>
    <template v-else-if="state === 'ready'">
      <label>{{ en ? 'Filter by source category' : 'กรองตามหมวดหมู่ต้นทาง' }}
        <select :value="selectedOption" @change="emit('select', ($event.target as HTMLSelectElement).value)">
          <option value="">{{ en ? 'All categories' : 'ทุกหมวดหมู่' }}</option>
          <option v-for="item in categories" :key="item.value" :value="item.value">
            {{ item.label }} · {{ item.stored }} {{ en ? 'stored' : 'จัดเก็บ' }} · {{ item.unavailable }} {{ en ? 'unavailable' : 'ไม่พร้อม' }}
          </option>
        </select>
      </label>
    </template>
  </details>
</template>

<style scoped>
details { min-width: 0; max-width: 100%; }
summary { cursor: pointer; }
label { display: grid; gap: 5px; margin-top: 8px; }
select, button { min-height: 36px; max-width: 100%; border: 1px solid var(--border); border-radius: 7px; padding: 6px 12px; background: var(--surface); color: var(--text); }
</style>
