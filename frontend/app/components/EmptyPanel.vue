<script setup lang="ts">
import { PackageOpen } from 'lucide-vue-next'
import { Button } from './ui/button/index'
defineProps<{ title: string; description: string; to?: string; action?: string }>()
</script>
<template>
  <div class="empty-panel">
    <PackageOpen :size="32" aria-hidden="true" />
    <div><h3>{{ title }}</h3><p>{{ description }}</p></div>
    <Button v-if="to" as-child variant="outline"><LocaleLink :to="to">{{ action || $t('emptyPanel.001') }}</LocaleLink></Button>
  </div>
</template>
