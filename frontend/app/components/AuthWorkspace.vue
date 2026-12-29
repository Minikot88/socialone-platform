<script setup lang="ts">
defineProps<{ title: string }>()
const { locale } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <div class="auth-workspace" :lang="locale">
    <nav class="auth-breadcrumb" :aria-label="locale === 'en' ? 'Breadcrumb' : 'เส้นทางหน้า'">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink :to="localePath('/auth/login')">{{ locale === 'en' ? 'Sign in' : 'เข้าสู่ระบบ' }}</NuxtLink>
      <span aria-hidden="true">/</span><span aria-current="page">{{ title }}</span>
    </nav>
    <div class="auth-layout">
      <aside class="auth-art" aria-hidden="true">
        <div class="auth-art-content">
          <img src="/v49/socialone-logo-dark.png" alt="">
          <div class="auth-art-title">{{ title }}<br><span>SocialOne</span></div>
          <p>{{ locale === 'en' ? 'Games and digital services in one place' : 'ศูนย์รวมบริการเกมและดิจิทัล ครบทั้ง 5 ตลาดในที่เดียว' }}</p>
          <ul>
            <li><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 10-13h-7z"/></svg>{{ locale === 'en' ? 'Simple steps' : 'ขั้นตอนเรียบง่าย' }}</li>
            <li><svg viewBox="0 0 24 24"><path d="M7 7h10a5 5 0 0 1 5 5v3a3 3 0 0 1-5 2l-2-2H9l-2 2a3 3 0 0 1-5-2v-3a5 5 0 0 1 5-5zM7 10v5m-2-2h4m6-2h.01m3 3h.01"/></svg>{{ locale === 'en' ? 'A range of services' : 'บริการหลากหลาย' }}</li>
            <li><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM8 12l3 3 5-6"/></svg>{{ locale === 'en' ? 'Account security' : 'ความปลอดภัยบัญชี' }}</li>
          </ul>
        </div>
      </aside>
      <div class="auth-form-area">
        <div class="auth-form-inner">
          <div class="auth-wordmark" aria-hidden="true">Social<span>One</span></div>
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-workspace { width: 100%; }
.auth-breadcrumb { display:flex; flex-wrap:wrap; gap:5px; margin:0 0 10px; font-size:14px; color:var(--muted); }
.auth-breadcrumb a:first-child { font-weight:700; color:var(--primary-text); }
.auth-layout { display:grid; grid-template-columns:52% minmax(0,48%); overflow:hidden; border:1px solid var(--border); border-radius:12px; background:var(--surface); }
.auth-art { min-height:538px; display:flex; align-items:center; padding:36px; color:white; background:linear-gradient(90deg, rgba(14,41,75,.91) 0%, rgba(16,43,73,.675) 41%, rgba(16,38,66,.21) 75%, rgba(16,40,70,.094)), #142d49 url('/v49/fantasy-hero.webp') right center / cover; }
.auth-art-content { padding:14px 0; max-width:300px; }
.auth-art img { display:block; width:185px; height:auto; margin:0 0 28px; }
.auth-art-title { font-size:clamp(34px,3.6vw,58px); line-height:1.2; font-weight:800; }
.auth-art-title span { color:#b6dcff; }
.auth-art p { max-width:240px; margin:12px 0 0; line-height:1.6; }
.auth-art ul { display:grid; gap:14px; padding:0; margin:30px 0 0; list-style:none; font-weight:700; }
.auth-art li { display:flex; align-items:center; gap:10px; }
.auth-art li svg { width:24px; height:24px; fill:none; stroke:#b6dcff; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; flex:none; }
.auth-form-area { display:grid; align-items:center; justify-items:center; padding:24px 24px 100px; }
.auth-form-inner { width:min(394px,100%); min-width:0; }
.auth-wordmark { margin-bottom:24px; font-size:23.2px; line-height:37px; font-weight:900; letter-spacing:-.05em; color:var(--text); }
.auth-wordmark span { color:var(--primary-text); }
.auth-form-inner :deep(.auth-card) { width:100%; margin:0; padding:0; border:0; border-radius:0; box-shadow:none; background:transparent; }
.auth-form-inner :deep(.page-title) { margin:12px 0 20px; font-size:24px; line-height:1.35; font-weight:750; }
.auth-form-inner :deep(.form-field) { margin:0 0 12px; gap:5px; font-size:14.4px; line-height:1.5; font-weight:700; }
.auth-form-inner :deep(.form-field input) { min-height:36px; width:100%; font-weight:400; border-radius:7px; padding:6px 10px; }
.auth-form-inner :deep(.form-submit) { min-height:36px; border-radius:7px; font-size:14px; }
.auth-form-inner :deep(.eyebrow) { display:none; }
.auth-form-inner :deep(.mfa-page) { width:100%; margin:0; }
.auth-form-inner :deep(.mfa-banner) { display:block; min-height:0; padding:0; border-radius:0; color:var(--text); background:none; }
.auth-form-inner :deep(.mfa-banner img), .auth-form-inner :deep(.mfa-banner::after), .auth-form-inner :deep(.mfa-page .breadcrumb) { display:none; }
.auth-form-inner :deep(.mfa-content) { padding:0; }
.auth-form-inner :deep(.status-page) { width:100%; min-height:0; margin:0; padding:0; border:0; }
@media (max-width:700px) {
  .auth-breadcrumb { font-size:12px; margin-bottom:8px; }
  .auth-layout { display:block; }
  .auth-art { min-height:104px; padding:16px; }
  .auth-art-content { padding:0; }
  .auth-art img, .auth-art p, .auth-art ul, .auth-art-title br, .auth-art-title span, .auth-wordmark { display:none; }
  .auth-art-title { font-size:22px; line-height:1.3; }
  .auth-form-area { display:block; padding:14px; }
  .auth-form-inner :deep(.form-field input), .auth-form-inner :deep(.form-submit) { min-height:40px; }
  .auth-form-inner :deep(.auth-card .page-title) { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
}
@media (min-width: 701px) {
  .auth-art p { max-width: 210px; }
  .auth-art-content { transform: translateY(-4px); }
}
</style>
