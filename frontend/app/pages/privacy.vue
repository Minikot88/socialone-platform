<script setup lang="ts">
const localePath = useLocalePath()
await navigateTo(localePath('/legal/privacy'), { redirectCode: 302 })
</script>
<template><span class="sr-only">กำลังเปิดนโยบายความเป็นส่วนตัว</span></template>
