<script setup lang="ts">
defineProps<{ group: string; title: string; subtitle: string; icon: 'user' | 'wallet' | 'orders' | 'help' | 'document'; wide?: boolean }>()
const localePath = useLocalePath()
</script>

<template>
  <div class="customer-surface">
    <nav class="customer-breadcrumb" aria-label="Breadcrumb">
      <NuxtLink :to="localePath('/')">SocialOne</NuxtLink><span aria-hidden="true">/</span>
      <span>{{ group }}</span><span aria-hidden="true">/</span><span aria-current="page">{{ title }}</span>
    </nav>
    <div class="customer-surface-content" :class="{ 'customer-wide': wide }">
      <header class="customer-heading">
        <span class="customer-heading-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <template v-if="icon === 'user'"><circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/></template>
            <template v-else-if="icon === 'wallet' || icon === 'orders'"><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 6V4h14m4 7h-6v5h6"/></template>
            <template v-else><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h5v5H7Zm8 0h3m-3 5h3M7 16h11"/></template>
          </svg>
        </span>
        <div><slot name="heading"><h1>{{ title }}</h1></slot><p lang="en">{{ subtitle }}</p></div>
      </header>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.customer-breadcrumb { display: flex; gap: 5px; flex-wrap: wrap; margin: 0 0 10px; color: var(--muted); font-size: 14px; }
.customer-breadcrumb a { color: var(--primary-text); font-weight: 700; }
.customer-surface-content { width: min(1160px, 100%); margin: 0 auto; }
.customer-surface-content.customer-wide { width: 100%; }
.customer-heading {
  display: flex; align-items: center; gap: 14px; min-height: 84px; padding: 12px 14px; margin-bottom: 10px;
  border: 1px solid var(--border); border-radius: 10px;
  background: linear-gradient(110deg, var(--surface), var(--surface-soft));
}
.customer-heading-icon {
  display: grid; place-items: center; flex: 0 0 38px; height: 38px; color: var(--primary-text);
  border: 1px solid var(--border); border-radius: 9px; background: var(--surface);
}
.customer-heading-icon svg { width: 26px; height: 26px; }
.customer-heading h1 { margin: 0; font-size: clamp(21px, 2vw, 27px); line-height: 1.3; font-weight: 700; }
.customer-heading :deep(.page-title) { margin: 0; font-size: clamp(21px, 2vw, 27px); line-height: 1.3; font-weight: 700; }
.customer-heading p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
.customer-surface-content :deep(> section) { width: 100%; max-width: none; margin: 0; }
.customer-surface-content :deep(.state-panel) { border-radius: 10px; }
@media (max-width: 700px) {
  .customer-breadcrumb { font-size: 12px; margin-bottom: 8px; }
  .customer-heading { min-height: 66px; gap: 10px; padding: 10px 12px; }
  .customer-heading-icon { flex-basis: 34px; height: 34px; }
  .customer-heading h1 { font-size: 20px; }
  .customer-heading p { font-size: 12px; }
}
</style>
