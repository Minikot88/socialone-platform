<script setup lang="ts">
const localePath = useLocalePath()
await navigateTo(localePath('/legal/terms'), { redirectCode: 302 })
</script>
<template><span class="sr-only">กำลังเปิดข้อกำหนดการใช้งาน</span></template>
