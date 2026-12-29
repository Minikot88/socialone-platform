<script setup lang="ts">
defineProps<{ title: string; subtitle: string; icon: 'home' | 'activity' | 'heart' | 'phone' | 'card' }>()
const paths = {
  home: 'm3 10 9-7 9 7v11H5V10 M9 21v-8h6v8',
  activity: 'M3 4h18v16H3z M7 8h5v7H7z M15 8h3 M15 12h3 M7 17h11',
  heart: 'M21 8c0 5-9 12-9 12S3 13 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3z',
  phone: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M10 18h4',
  card: 'M2 5h20v14H2z M2 10h20 M6 15h5',
}
</script>
<template>
  <header class="v49-section-heading" :class="'heading-' + icon">
    <span class="heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="paths[icon]" /></svg></span>
    <div><h1><slot name="title">{{ title }}</slot></h1><p>{{ subtitle }}</p></div>
    <div v-if="$slots.default" class="heading-actions"><slot /></div>
  </header>
</template>
<style scoped>
.v49-section-heading { display: flex; align-items: center; gap: 12px; min-height: 84px; padding: 12px 16px; margin: 10px 0; border: 1px solid var(--border); border-radius: 13px; background: linear-gradient(120deg, var(--surface), var(--surface-soft)); }
.heading-activity, .heading-heart { background: linear-gradient(115deg, var(--surface), var(--surface-soft) 65%, #b9d0e9); }
:global(.dark) .heading-activity, :global(.dark) .heading-heart { background: linear-gradient(115deg, var(--surface), var(--surface-soft)); }
.heading-icon { display: grid; place-items: center; width: 40px; height: 40px; flex: none; border: 1px solid var(--border); border-radius: 9px; color: var(--primary-text); background: var(--surface); }
.heading-icon svg { width: 21px; height: 21px; }
h1 { margin: 0; font-size: 21.6px; font-weight: 700; line-height: 1.35; }
header.v49-section-heading.heading-activity h1 { font-size: 23.76px; font-weight: 780; }
.heading-home h1 { font-size: 25.92px; font-weight: 800; }
header.v49-section-heading:is(.heading-phone, .heading-card) h1 { font-weight: 700; }
.v49-section-heading:where(.heading-activity, .heading-home) { padding-inline: 18px; }
:where(.heading-activity, .heading-home) .heading-icon { width: 36px; height: 36px; }
p { margin: 3px 0 0; color: var(--muted); font-size: 14px; }
.heading-actions { margin-left: auto; }
@media (max-width: 600px) { .v49-section-heading { min-height: 68px; padding: 10px; gap: 8px; flex-wrap: wrap; } .v49-section-heading h1 { font-size: 20px; } header.v49-section-heading.heading-activity h1 { font-size: 20px; } .heading-icon { width: 34px; height: 34px; } }
</style>
