<script setup lang="ts">
const colorMode = useColorMode()
const route = useRoute()
const search = ref('')
const menuOpen = ref(false)
const navItems = [
  { label: 'หน้าแรก', href: '/' },
  { label: 'เติมเกม', href: '/catalog/game-topup' },
  { label: 'โซเชียลมีเดีย', href: '/catalog/social-services' },
  { label: 'ตลาดไอดีเกม', href: '/marketplace/accounts' },
  { label: 'อุปกรณ์เกมมิ่ง', href: '/marketplace/gear' },
  { label: 'สมาชิกดิจิทัล', href: '/catalog/memberships' },
  { label: 'โปรโมชั่น', href: '/activities' },
  { label: 'ข่าวสาร', href: '/activities?type=news' },
]
function submitSearch() {
  const q = search.value.trim()
  if (q) navigateTo({ path: '/search', query: { q } })
}
</script>

<template>
  <div class="site-frame">
    <header class="site-header">
      <div class="topbar">
        <NuxtLink class="brand" to="/" aria-label="SocialOne หน้าแรก">
          <img src="/v49/socialone-logo-light.png" alt="SocialOne" >
        </NuxtLink>
        <form class="global-search" role="search" @submit.prevent="submitSearch">
          <input v-model="search" aria-label="ค้นหาเกมและสินค้า" placeholder="ค้นหาเกมและสินค้า" >
          <button aria-label="ค้นหา" type="submit"><span class="search-icon" /></button>
        </form>
        <div class="header-actions">
          <button class="language-switch" type="button" aria-label="ภาษาไทย">◎ <span>ไทย</span>⌄</button>
          <NuxtLink class="icon-action" to="/cart" aria-label="ตะกร้าสินค้า">♧</NuxtLink>
          <NuxtLink class="icon-action" to="/notifications" aria-label="การแจ้งเตือน">♧</NuxtLink>
          <button class="icon-action theme-toggle" type="button" aria-label="สลับธีม" @click="colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'">◐</button>
          <NuxtLink class="login-button" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
        </div>
        <button class="mobile-menu" aria-label="เปิดเมนู" @click="menuOpen = !menuOpen">☰</button>
      </div>
      <nav class="main-nav" :class="{ 'is-open': menuOpen }" aria-label="เมนูหลัก">
        <NuxtLink v-for="item in navItems" :key="item.href" :to="item.href" :aria-current="route.path === item.href ? 'page' : undefined">{{ item.label }}</NuxtLink>
        <NuxtLink class="mobile-login" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      </nav>
    </header>
    <main id="main-content" class="main-content"><NuxtPage /></main>
    <footer class="site-footer">
      <NuxtLink class="brand footer-brand" to="/" aria-label="SocialOne หน้าแรก"><img src="/v49/socialone-logo-light.png" alt="SocialOne" ></NuxtLink>
      <span>แพลตฟอร์มบริการดิจิทัล SocialOne</span>
      <div class="footer-links"><NuxtLink to="/help">ศูนย์ช่วยเหลือ</NuxtLink><NuxtLink to="/terms">ข้อกำหนด</NuxtLink><NuxtLink to="/privacy">ความเป็นส่วนตัว</NuxtLink></div>
    </footer>
  </div>
</template>
