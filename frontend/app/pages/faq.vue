<script setup lang="ts">
const questions = [
  { q: 'ต้องสมัครสมาชิกก่อนสั่งซื้อหรือไม่?', a: 'ต้องเข้าสู่ระบบก่อนเริ่มขั้นตอนสั่งซื้อ และอีเมลของบัญชีต้องผ่านการยืนยัน' },
  { q: 'หากลืมรหัสผ่านทำอย่างไร?', a: 'ใช้หน้ากู้คืนรหัสผ่านเพื่อขอลิงก์ทางอีเมล ระบบจะไม่เปิดเผยสถานะบัญชีจากข้อความตอบกลับ' },
  { q: 'ระบบมีการยืนยันตัวตนสองขั้นตอนหรือไม่?', a: 'บัญชีสามารถตั้งค่า TOTP Authenticator และใช้ Recovery Codes สำรองได้จากหน้า Security' },
  { q: 'สามารถเติม Wallet หรือชำระเงินได้หรือไม่?', a: 'การรับเงินจริงยังไม่เปิดใช้งานในช่วงนี้ หน้าชำระเงินจะแสดงสถานะที่ Backend ตอบกลับและไม่จำลองการชำระสำเร็จ' },
  { q: 'หากรายการมีปัญหาติดต่อที่ไหน?', a: 'สมาชิกที่เข้าสู่ระบบสามารถสร้างคำร้องและติดตามคำตอบในหน้าคำร้องช่วยเหลือ' },
]
</script>
<template><section class="faq-page"><p class="breadcrumb"><NuxtLink to="/help">ศูนย์ช่วยเหลือ</NuxtLink> / คำถามที่พบบ่อย</p><span class="eyebrow">คำถามที่พบบ่อย</span><h1 class="page-title">คำถามและคำตอบ</h1><div class="faq-list"><details v-for="item in questions" :key="item.q" class="faq-item"><summary>{{ item.q }}</summary><p>{{ item.a }}</p></details></div><NuxtLink class="button-secondary" to="/support/new">ติดต่อทีมช่วยเหลือ</NuxtLink></section></template>
<style scoped>.faq-page{max-width:860px;margin:auto}.faq-list{display:grid;gap:10px;margin:22px 0}.faq-item{padding:16px;border:1px solid var(--border);border-radius:9px;background:var(--surface)}.faq-item summary{cursor:pointer;font-weight:700}.faq-item p{margin:12px 0 0;color:var(--muted);line-height:1.7}</style>
