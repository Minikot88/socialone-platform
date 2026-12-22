<script setup lang="ts">
import { money } from '../../../adapters/http/api'
import { Button } from '../../../components/ui/button/index'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../../components/ui/dialog/index'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ picked: { name: string; platform?: string; category: string | null; unit?: string; price: number | null } }>()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{{ picked.name }}</DialogTitle><DialogDescription>{{ $t('publicCatalog.015') }}</DialogDescription></DialogHeader>
      <p>{{ picked.platform }} · {{ picked.category }}<br>{{ picked.price ? money(picked.price) : '' }} / {{ picked.unit }}</p>
      <Button as-child><LocaleLink to="/login">{{ $t('publicCatalog.017') }}</LocaleLink></Button>
    </DialogContent>
  </Dialog>
</template>
