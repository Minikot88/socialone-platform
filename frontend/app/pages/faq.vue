<script setup lang="ts">
const questions = [
  { q: 'ต้องสมัครสมาชิกก่อนสั่งซื้อหรือไม่?', a: 'ต้องเข้าสู่ระบบก่อนเริ่มขั้นตอนสั่งซื้อ และอีเมลของบัญชีต้องผ่านการยืนยัน' },
  { q: 'หากลืมรหัสผ่านทำอย่างไร?', a: 'ใช้หน้ากู้คืนรหัสผ่านเพื่อขอลิงก์ทางอีเมล ระบบจะไม่เปิดเผยสถานะบัญชีจากข้อความตอบกลับ' },
  { q: 'ระบบมีการยืนยันตัวตนสองขั้นตอนหรือไม่?', a: 'บัญชีสามารถตั้งค่า TOTP Authenticator และใช้ Recovery Codes สำรองได้จากหน้า Security' },
  { q: 'สามารถเติม Wallet หรือชำระเงินได้หรือไม่?', a: 'การรับเงินจริงยังไม่เปิดใช้งานในช่วงนี้ หน้าชำระเงินจะแสดงสถานะที่ Backend ตอบกลับและไม่จำลองการชำระสำเร็จ' },
  { q: 'หากรายการมีปัญหาติดต่อที่ไหน?', a: 'สมาชิกที่เข้าสู่ระบบสามารถสร้างคำร้องและติดตามคำตอบในหน้าคำร้องช่วยเหลือ' },
]
import CustomerSurface from '../components/CustomerSurface.vue'
</script>
<template>
  <CustomerSurface group="ข่าวสารและช่วยเหลือ" title="คำถามที่พบบ่อย" subtitle="FAQ" icon="help">
    <template #heading><h1 class="page-title">คำถามที่พบบ่อย</h1></template>
  <section class="faq-page">


    <div class="faq-list">
      <details v-for="item in questions" :key="item.q" class="faq-item">
        <summary><svg class="faq-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9 9a3 3 0 0 1 6 0c0 2-3 3-3 5 M12 17h.01"/></svg><span>{{ item.q }}</span></summary>
        <p>{{ item.a }}</p>
      </details>
    </div>
    <div class="faq-actions">
      <NuxtLink class="button-primary" to="/support/new">สร้างคำร้อง</NuxtLink>
      <NuxtLink class="button-secondary" to="/help">กลับศูนย์ช่วยเหลือ</NuxtLink>
    </div>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.faq-page { max-width: 860px; margin: auto; }
.faq-heading { padding: 14px 16px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-soft); }
.faq-heading .page-title { margin: 0; }
.faq-list { display: grid; gap: 10px; margin: 10px 0 18px; }
.faq-item { border: 1px solid var(--border); border-radius: 9px; background: var(--surface); }
.faq-item summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px; list-style: none; cursor: pointer; font-weight: 700; }
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after { content: ''; width: 7px; height: 7px; flex: none; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }
.faq-item[open] summary::after { transform: rotate(225deg); }
.faq-item p { margin: 0; padding: 0 14px 14px; color: var(--muted); line-height: 1.7; }
.faq-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.faq-actions .button-primary { background: var(--primary); border-color: var(--primary-bright); }
</style>

<style scoped>
.faq-page { max-width: 850px; }
.faq-item summary { justify-content: flex-start; gap: 10px; min-height: 55px; }
.faq-icon { width: 20px; height: 20px; color: var(--primary-text); flex: none; }
.faq-item summary span { flex: 1; }
</style>
