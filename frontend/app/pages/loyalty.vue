<script setup lang="ts">
const capabilities = [
  'คะแนนคงเหลือและประวัติการเปลี่ยนแปลง',
  'ระดับสมาชิกและสิทธิประโยชน์ที่มีผล',
  'กติกาการได้รับและใช้คะแนน',
]
</script>
<template><section class="page-wrap" data-v49-screen="41"><p class="breadcrumb"><NuxtLink to="/account">บัญชี</NuxtLink> / คะแนนสะสม</p><span class="eyebrow">V49 #41 · Loyalty & Rewards</span><h1 class="page-title">คะแนนสะสมและสิทธิพิเศษ</h1><p class="page-intro">หน้านี้จะแสดงคะแนนและสิทธิที่มาจากบัญชีจริง</p><div class="state-panel empty-state"><strong>ระบบคะแนนยังไม่พร้อมใช้งาน</strong><p>Backend ยังไม่มี API สำหรับแสดงยอดคะแนน ประวัติคะแนน หรือระดับสมาชิก จึงยังไม่มีข้อมูลหรือการดำเนินการให้ใช้</p><ul><li v-for="item in capabilities" :key="item">{{ item }}</li></ul></div></section></template>
<style scoped>.page-wrap{max-width:860px;margin:auto}.empty-state{margin-top:20px}.empty-state ul{display:grid;gap:5px;color:var(--muted)}</style>
