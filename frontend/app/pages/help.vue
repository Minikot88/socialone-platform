<script setup lang="ts">
const guides = [
  { title: 'บัญชีและการเข้าสู่ระบบ', detail: 'สมัครด้วยชื่อผู้ใช้ อีเมล และรหัสผ่าน จากนั้นยืนยันอีเมลก่อนใช้งานบัญชี', to: '/auth/register', action: 'สมัครสมาชิก' },
  { title: 'ลืมรหัสผ่าน', detail: 'ขอลิงก์กู้คืนด้วยอีเมลที่ลงทะเบียนไว้ ระบบจะแจ้งผลโดยไม่เปิดเผยว่ามีบัญชีหรือไม่', to: '/auth/recovery', action: 'กู้คืนรหัสผ่าน' },
  { title: 'ความปลอดภัย', detail: 'ตั้งค่า TOTP Authenticator, Recovery Codes และตรวจสอบเซสชันได้จากหน้าบัญชี', to: '/account/security', action: 'ความปลอดภัยบัญชี' },
  { title: 'คำร้องช่วยเหลือ', detail: 'สมาชิกที่เข้าสู่ระบบสามารถสร้างคำร้องและติดตามการสนทนาในระบบ', to: '/support', action: 'คำร้องของฉัน' },
]
</script>
<template><section class="help-page"><p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / ศูนย์ช่วยเหลือ</p><span class="eyebrow">ช่วยเหลือ</span><h1 class="page-title">ศูนย์ช่วยเหลือ</h1><p class="page-intro">วิธีใช้งานที่เชื่อมกับฟังก์ชันปัจจุบันของ SocialOne</p><div class="guide-grid"><article v-for="guide in guides" :key="guide.to" class="guide-card"><h2>{{ guide.title }}</h2><p>{{ guide.detail }}</p><NuxtLink class="text-link" :to="guide.to">{{ guide.action }} →</NuxtLink></article></div><div class="support-cta"><strong>ยังต้องการความช่วยเหลือ?</strong><p>เปิดคำร้องเพื่อให้ทีมงานตรวจสอบผ่านระบบ</p><NuxtLink class="button-primary" to="/support/new">สร้างคำร้อง</NuxtLink></div></section></template>
<style scoped>.help-page{max-width:1080px;margin:auto}.guide-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:24px}.guide-card,.support-cta{padding:20px;border:1px solid var(--border);border-radius:11px;background:var(--surface)}.guide-card h2{margin:0;font-size:17px}.guide-card p,.support-cta p{min-height:44px;color:var(--muted);font-size:13px;line-height:1.65}.support-cta{margin-top:18px}.support-cta p{min-height:0}@media(max-width:650px){.guide-grid{grid-template-columns:1fr}}</style>
