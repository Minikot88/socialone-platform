<template>
  <section class="empty-panel not-found" aria-labelledby="not-found-title">
    <div class="not-found__copy">
      <p class="not-found__code" aria-hidden="true">404</p>
      <h1 id="not-found-title">{{ $t('common.notFound') }}</h1>
    </div>
    <LocaleLink class="not-found__home" to="/">{{ $t('common.backHome') }}</LocaleLink>
  </section>
</template>

<style scoped>
.not-found { gap: 1rem; padding: clamp(.875rem, 3vw, 1.25rem); }
.not-found__copy { min-width: 0; }
.not-found__code { margin: 0; color: var(--link); font-size: .75rem; font-weight: 700; letter-spacing: .12em; }
.not-found h1 { margin: .15rem 0 0; font-size: clamp(1.05rem, 3vw, 1.35rem); line-height: 1.35; overflow-wrap: anywhere; }
.not-found__home { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; padding: .55rem .85rem; white-space: normal; text-align: center; }
@media (max-width: 30rem) {
  .not-found { align-items: stretch; }
  .not-found__home { margin-inline-start: 0; }
}
</style>
