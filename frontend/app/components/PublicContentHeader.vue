<script setup lang="ts">
defineProps<{ group: string; title: string; subtitle: string; narrow?: boolean }>()
const localePath = useLocalePath()
</script>

<template>
  <div class="public-heading">
    <nav aria-label="Breadcrumb" class="public-breadcrumb">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink><span aria-hidden="true">/</span>
      <span>{{ group }}</span><span aria-hidden="true">/</span><span aria-current="page">{{ title }}</span>
    </nav>
    <header class="public-title" :class="{ narrow }">
      <span class="public-title-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 9h5v5H6zM14 9h4m-4 4h4m-12 4h12"/>
        </svg>
      </span>
      <div><slot><h1>{{ title }}</h1></slot><p lang="en">{{ subtitle }}</p></div>
    </header>
  </div>
</template>

<style scoped>
.public-breadcrumb { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; color: var(--muted); font-size: 14px; }
.public-breadcrumb a { color: var(--primary-text); font-weight: 700; }
.public-title {
  display: flex; align-items: center; gap: 14px; min-height: 84px; padding: 12px 14px; margin: 0 0 10px;
  border: 1px solid var(--border); border-radius: 10px;
  background: linear-gradient(110deg, var(--surface), var(--surface-soft));
}
.public-title.narrow { width: min(1160px, 100%); margin-inline: auto; }
.public-title-icon {
  display: grid; place-items: center; flex: 0 0 38px; height: 38px; color: var(--primary-text);
  border: 1px solid var(--border); border-radius: 9px; background: var(--surface);
}
.public-title-icon svg { width: 21px; height: 21px; }
.public-title :deep(h1) { margin: 0; font-size: clamp(21px, 2vw, 27px); line-height: 1.3; font-weight: 700; }
.public-title p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
@media (max-width: 700px) {
  .public-breadcrumb { font-size: 12px; margin-bottom: 8px; }
  .public-title { min-height: 66px; gap: 10px; padding: 10px 12px; }
  .public-title-icon { flex-basis: 34px; height: 34px; }
  .public-title :deep(h1) { font-size: 20px; }
}
</style>
