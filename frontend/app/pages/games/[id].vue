<script setup lang="ts">
import { gameReviewDraftKey } from '../../utils/game-review-draft'

const route = useRoute()
const draft = ref(null)
provide(gameReviewDraftKey, draft)
watch(() => route.params.id, () => { draft.value = null })
</script>

<template>
  <NuxtPage />
</template>
