<script lang="ts" setup>
import type { ToasterProps } from "vue-sonner"
import { CheckCircledIcon, InfoCircledIcon, ReloadIcon, CrossCircledIcon, ExclamationTriangleIcon, Cross2Icon } from '@radix-icons/vue'
import { cn } from "@/utils/utils"
import { Toaster as Sonner } from "vue-sonner"
import { onMounted, ref } from 'vue'

const props = defineProps<ToasterProps>()
// The library emits intrinsic style attributes during SSR. Mount its interactive
// live region on the client so strict style-src remains intact without a nonce.
const mounted = ref(false)
onMounted(() => { mounted.value = true })
</script>

<template>
  <Sonner
    v-if="mounted"
    :class="cn('toaster group', props.class)"
    v-bind="props"
  >
    <template #success-icon>
      <CheckCircledIcon class="size-4" />
    </template>
    <template #info-icon>
      <InfoCircledIcon class="size-4" />
    </template>
    <template #warning-icon>
      <ExclamationTriangleIcon class="size-4" />
    </template>
    <template #error-icon>
      <CrossCircledIcon class="size-4" />
    </template>
    <template #loading-icon>
      <div>
        <ReloadIcon class="size-4 animate-spin" />
      </div>
    </template>
    <template #close-icon>
      <Cross2Icon class="size-4" />
    </template>
  </Sonner>
</template>
<style>
.toaster { --normal-bg: var(--popover); --normal-text: var(--popover-foreground); --normal-border: var(--border); --border-radius: var(--radius); }
</style>
