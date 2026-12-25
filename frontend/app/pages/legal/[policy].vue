<script setup lang="ts">
const route = useRoute()
const policies: Record<string, { id: number; title: string; label: string }> = {
  terms: { id: 68, title: 'ข้อกำหนดการใช้งาน', label: 'Terms of Service' },
  privacy: { id: 69, title: 'นโยบายความเป็นส่วนตัว', label: 'Privacy Policy' },
  refunds: { id: 70, title: 'นโยบายคืนเงิน', label: 'Refund Policy' },
  affiliate: { id: 71, title: 'การเปิดเผยข้อมูล Affiliate', label: 'Affiliate Disclosure' },
}
const policy = computed(() => policies[String(route.params.policy)])
</script>
<template><section v-if="policy" class="policy-page"><p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / ข้อมูลนโยบาย</p><span class="eyebrow">V49 #{{ policy.id }} · {{ policy.label }}</span><h1 class="page-title">{{ policy.title }}</h1><div class="state-panel empty-state"><strong>เอกสารฉบับเผยแพร่ยังไม่พร้อม</strong><p>เพื่อไม่ให้แสดงเงื่อนไขที่ยังไม่ได้รับอนุมัติ โปรดติดต่อทีมช่วยเหลือหากต้องการข้อมูลเพิ่มเติม</p><NuxtLink class="button-secondary" to="/support/new">ติดต่อทีมช่วยเหลือ</NuxtLink></div></section><section v-else class="policy-page"><h1 class="page-title">ไม่พบเอกสาร</h1><NuxtLink to="/">กลับหน้าร้าน</NuxtLink></section></template>
<style scoped>.policy-page{max-width:900px;margin:auto}.empty-state{margin-top:22px}.empty-state p{max-width:650px;line-height:1.7}</style>
