<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { SlidersHorizontal } from 'lucide-vue-next'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog/index'

defineProps<{ title: string }>()
const compact = useMediaQuery('(max-width: 44rem)')
const open = ref(false)
function close() { open.value = false }
watch(compact, close)
</script>

<template>
  <Dialog v-if="compact" v-model:open="open">
    <DialogTrigger as-child>
      <button class="filter-launcher" type="button">
        <SlidersHorizontal :size="18" aria-hidden="true" />{{ title }}
      </button>
    </DialogTrigger>
    <DialogContent class="filter-sheet" :aria-describedby="undefined">
      <DialogHeader><DialogTitle>{{ title }}</DialogTitle></DialogHeader>
      <slot :close="close" />
      <DialogClose as-child><button type="button" class="filter-dismiss">{{ $t('common.close') }}</button></DialogClose>
    </DialogContent>
  </Dialog>
  <slot v-else :close="close" />
</template>

<style scoped>
.filter-launcher, .filter-dismiss {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: .5rem;
  min-block-size: var(--touch-control);
  min-inline-size: var(--touch-control);
  max-inline-size: 100%;
  overflow-wrap: anywhere;
}
.filter-launcher { justify-self: start; color: var(--link); }
:global(.filter-sheet[data-slot="dialog-content"]) {
  /* Reka uses Tailwind individual transforms to center desktop dialogs. */
  inset: auto 0 0;
  --tw-translate-x: 0;
  --tw-translate-y: 0;
  transform: none;
  translate: none;
  inline-size: 100%;
  max-inline-size: 100%;
  max-block-size: min(90dvh, calc(100dvh - env(safe-area-inset-top)));
  padding-block-end: max(var(--space-panel), env(safe-area-inset-bottom));
  padding-inline: max(var(--space-panel), env(safe-area-inset-left), env(safe-area-inset-right));
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  background: var(--surface-raised);
  color: var(--ink);
}
</style>
