<script setup lang="ts">
import StoreIcon from './StoreIcon.vue'

const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  tagline: 'Games and digital services', contact: 'Contact us', services: 'Services', help: 'Help',
  about: 'About us', privacy: 'Privacy policy', navigation: 'Footer navigation',
} : {
  tagline: 'ศูนย์รวมเกมและบริการดิจิทัล', contact: 'ติดต่อทีมงาน', services: 'บริการ', help: 'ช่วยเหลือ',
  about: 'เกี่ยวกับเรา', privacy: 'นโยบายความเป็นส่วนตัว', navigation: 'เมนูส่วนท้าย',
})
const groups = computed<Array<{ title: string; links: Array<[string, string]> }>>(() => english.value ? [
  { title: copy.value.services, links: [
    ['Game top-up', '/catalog/game-topup'], ['Social services', '/social'], ['Game accounts', '/marketplace/accounts'],
    ['Gaming gear', '/marketplace/gear'], ['Digital memberships', '/digital/memberships'],
    ['Mobile top-up', '/utility/mobile'], ['Prepaid cards', '/utility/prepaid'],
  ] },
  { title: copy.value.help, links: [
    ['Help center', '/help'], ['Frequently asked questions', '/faq'], ['Order history', '/orders'], ['News and activities', '/news'],
  ] },
  { title: copy.value.about, links: [
    ['About SocialOne', '/about'], ['Terms of service', '/legal/terms'], ['Privacy policy', '/legal/privacy'],
    ['Refund policy', '/legal/refunds'], ['Affiliate disclosure', '/legal/affiliate'],
  ] },
] : [
  { title: copy.value.services, links: [
    ['เติมเกม', '/catalog/game-topup'], ['บริการโซเชียล', '/social'], ['ตลาดไอดีเกม', '/marketplace/accounts'],
    ['อุปกรณ์เกมมิ่ง', '/marketplace/gear'], ['สมาชิกดิจิทัล', '/digital/memberships'],
    ['เติมเงินมือถือ', '/utility/mobile'], ['บัตรเติมเงิน', '/utility/prepaid'],
  ] },
  { title: copy.value.help, links: [
    ['ศูนย์ช่วยเหลือ', '/help'], ['คำถามที่พบบ่อย', '/faq'], ['ประวัติคำสั่งซื้อ', '/orders'], ['ข่าวสารและกิจกรรม', '/news'],
  ] },
  { title: copy.value.about, links: [
    ['เกี่ยวกับ SocialOne', '/about'], ['ข้อกำหนดการใช้งาน', '/legal/terms'], ['นโยบายความเป็นส่วนตัว', '/legal/privacy'],
    ['นโยบายคืนเงิน', '/legal/refunds'], ['การเปิดเผย Affiliate', '/legal/affiliate'],
  ] },
])
const year = new Date().getUTCFullYear()
</script>

<template>
  <footer class="store-footer" :lang="locale">
    <div class="footer-inner">
      <div class="footer-content">
        <div class="footer-brand">
          <NuxtLink class="footer-logo" :to="localePath('/')" :aria-label="english ? 'SocialOne home' : 'SocialOne หน้าแรก'">
            <img src="/v49/socialone-logo-dark.png" alt="SocialOne">
          </NuxtLink>
          <p>{{ copy.tagline }}</p>
          <NuxtLink class="footer-contact" :to="localePath('/contact')"><StoreIcon name="help" />{{ copy.contact }}</NuxtLink>
        </div>
        <nav v-for="(group, index) in groups" :key="group.title" class="footer-group" :class="{ 'footer-about': index === 2 }" :aria-labelledby="'footer-heading-' + index">
          <h2 :id="'footer-heading-' + index">{{ group.title }}</h2>
          <NuxtLink v-for="[label, href] in group.links" :key="href" :to="localePath(href)">{{ label }}</NuxtLink>
        </nav>
      </div>
      <div class="footer-bottom">
        <span>© {{ year }} SocialOne</span>
        <NuxtLink class="footer-privacy" :to="localePath('/legal/privacy')"><StoreIcon name="shield" />{{ copy.privacy }}</NuxtLink>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.store-footer {
  border-top: 1px solid rgb(255 255 255 / 12%);
  background: linear-gradient(115deg, #10263f, #193952);
  color: #c8d5e7;
}
.footer-inner { max-width: 1536px; margin: 0 auto; padding: 24px 24px 0; }
.footer-content {
  display: grid;
  grid-template-columns: 1.35fr repeat(3, minmax(0, 1fr));
  gap: 18px;
  padding-bottom: 16px;
}
.footer-logo { display: inline-flex; }
.footer-logo img { display: block; width: 168px; height: auto; }
.footer-brand p { margin: 11px 0 17px; color: #b7c8dc; font-size: 14.08px; line-height: 1.6; }
.footer-contact {
  display: inline-flex; align-items: center; gap: 8px; padding: 6px 11px;
  min-height: 36px; border: 1px solid #83a6c454; border-radius: 7px;
  background: #ffffff08; line-height: 1.35; justify-content: center;
  color: #c6e1ff; font-size: 14px; font-weight: 700;
}
.footer-contact:hover { color: #fff; border-color: #a2c2df; background: #ffffff14; }
.footer-contact :deep(svg) { width: 18px; height: 18px; }
.footer-group { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.footer-group h2 { margin: 0 0 4px; color: #f1f4f8; font-size: 16px; line-height: 1.4; font-weight: 750; }
.footer-group a { color: #c2d0e2; font-size: 14.08px; line-height: 1.45; }
.store-footer a { text-decoration: none; }
.store-footer a:hover { text-decoration: underline; }
.store-footer a:focus-visible { outline: 2px solid #c6e1ff; outline-offset: 3px; border-radius: 3px; }
.footer-bottom {
  display: flex; align-items: center; justify-content: space-between; gap: 18px;
  border-top: 1px solid rgb(200 213 231 / 22%); padding: 15px 0;
  color: #a5b8cd; font-size: 13.12px; line-height: 1.6;
}
.footer-privacy { display: inline-flex; align-items: center; gap: 7px; color: inherit; }
.footer-privacy :deep(svg) { width: 16px; height: 16px; }
@media (max-width: 800px) { .footer-group a { font-size: .85rem; } }
@media (max-width: 360px) { .footer-group a { font-size: .8rem; } }
@media (max-width: 700px) {
  .footer-inner { padding: 18px 11px 0; }
  .footer-content { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px; }
  .footer-brand { grid-column: 1 / -1; padding-bottom: 14px; border-bottom: 1px solid rgb(200 213 231 / 22%); }
  .footer-logo img { width: 152px; }
  .footer-brand p { margin: 9px 0 13px; }
  .footer-contact { min-height: 40px; }
  .footer-group { gap: 7px; min-width: 0; }
  .footer-group a { overflow-wrap: anywhere; }
  .footer-about { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 10px; }
  .footer-about h2 { grid-column: 1 / -1; }
  .footer-bottom { flex-direction: column; align-items: flex-start; gap: 7px; padding: 15px 0 18px; }
}
</style>
