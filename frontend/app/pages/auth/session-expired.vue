<script setup lang="ts">
const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const copy = computed(() => locale.value === 'en' ? {
  breadcrumb: 'Breadcrumb', signIn: 'Sign in', storefront: 'Back to the storefront', title: 'Session expired', subtitle: 'Session Expired',
  body: 'Sign in again to continue.', action: 'Sign in again',
} : {
  breadcrumb: 'เส้นทางหน้า', signIn: 'เข้าสู่ระบบ', storefront: 'กลับหน้าร้าน', title: 'เซสชันหมดอายุ', subtitle: 'Session Expired',
  body: 'เข้าสู่ระบบใหม่เพื่อดำเนินการต่อ', action: 'เข้าสู่ระบบใหม่',
})
const returnTo = computed(() => {
  const target = route.query.returnTo
  const internal = typeof target === 'string' && /^\/(?!\/)[^\\\p{Cc}]*$/u.test(target)
  return internal ? target : localePath('/account')
})
const login = computed(() => ({ path: localePath('/auth/login'), query: { returnTo: returnTo.value } }))
</script>

<template>
  <div class="session-page" :lang="locale" data-v49-screen="35">
    <nav class="session-breadcrumb" :aria-label="copy.breadcrumb">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink><span aria-hidden="true">/</span>
      <NuxtLink :to="login">{{ copy.signIn }}</NuxtLink><span aria-hidden="true">/</span>
      <span aria-current="page">{{ copy.title }}</span>
    </nav>
    <header class="session-heading">
      <span class="heading-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 3h6v18h-6M3 12h13m-5-5 5 5-5 5"/>
        </svg>
      </span>
      <div><h1>{{ copy.title }}</h1><p lang="en">{{ copy.subtitle }}</p></div>
    </header>
    <section class="status-card" :aria-label="copy.title" :lang="locale">
      <span class="status-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 3h6v18h-6M3 12h13m-5-5 5 5-5 5"/>
        </svg>
      </span>
      <h2>{{ copy.action }}</h2>
      <p>{{ copy.body }}</p>
      <NuxtLink class="button-primary sign-in" :to="login">{{ copy.signIn }}</NuxtLink>
      <NuxtLink class="storefront-link" :to="localePath('/')">{{ copy.storefront }}</NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.session-page { min-width:0; }
.session-breadcrumb { display:flex; flex-wrap:wrap; gap:5px; align-items:center; margin:0 0 10px; color:var(--muted); font-size:14px; }
.session-breadcrumb a:first-child { color:var(--primary-text); font-weight:700; }
.session-heading { max-width:1160px; margin:10px auto; display:flex; align-items:center; gap:14px; min-height:84px; padding:12px 16px; border:1px solid var(--border); border-radius:10px; background:linear-gradient(110deg,var(--surface),var(--surface-soft)); }
.heading-mark { width:38px; height:38px; display:grid; place-items:center; flex:none; border:1px solid var(--border); border-radius:9px; background:var(--surface); color:var(--primary-text); }
.heading-mark svg { width:21px; height:21px; }
.session-heading h1 { margin:0; font-size:24px; font-weight:750; line-height:1.25; }
.session-heading p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.status-card { width:min(720px,100%); min-height:320px; margin:10px auto 0; padding:24px; display:grid; align-content:center; justify-items:center; gap:12px; text-align:center; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.status-mark { width:80px; height:80px; display:grid; place-items:center; border:1px solid #b58b4d; border-radius:21px; background:var(--surface-soft); color:#ab7931; }
.status-mark svg { width:43px; height:43px; }
.status-card h2 { margin:0; font-size:26px; font-weight:750; line-height:1.3; }
.status-card p { margin:0; color:var(--muted); line-height:1.6; }
.storefront-link { color:var(--primary-text); text-decoration:underline; }
.sign-in { display:inline-flex; align-items:center; justify-content:center; padding:8px 14px; margin-top:2px; min-height:38px; background:var(--primary); color:white; border-color:var(--primary); }
@media(max-width:700px) {
  .session-page { margin-bottom:-62px; }
  .session-breadcrumb { font-size:12px; margin-bottom:8px; }
  .session-heading { min-height:68px; padding:10px; gap:8px; }
  .session-heading h1 { font-size:20px; }
  .heading-mark { width:34px; height:34px; }
  .status-card { min-height:250px; padding:18px; gap:10px; }
  .status-mark { width:64px; height:64px; border-radius:17px; }
  .status-mark svg { width:34px; height:34px; }
  .status-card h2 { font-size:21px; }
}
</style>