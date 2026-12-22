<script setup lang="ts">
import { computed, useId } from 'vue'
import { ArrowRight, Gamepad2, Headphones, ShieldCheck, Tag, Zap } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import LocaleLink from '../navigation/LocaleLink.vue'
import brandIcon from '../../assets/icons/brand-icon.svg'
import defaultArtwork from '../../assets/auth/socialone-auth-hero.jpg'
import { websiteSettings } from '../../services/website'
import { authLayoutCopy } from './auth-layout-copy'

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  artwork?: string
  showFeatures?: boolean
}>(), { showFeatures: true })

const { locale, t } = useI18n()
const headingId = useId()
const words = computed(() => authLayoutCopy(locale.value))
const brand = computed(() => websiteSettings.value.brand.name)
const features = computed(() => [
  { icon: Zap, title: words.value.accessTitle, detail: words.value.accessBody },
  { icon: Gamepad2, title: words.value.servicesTitle, detail: words.value.servicesBody },
  { icon: Tag, title: words.value.offersTitle, detail: words.value.offersBody },
])
const helpLinks = computed(() => [
  { icon: ShieldCheck, label: words.value.privacy, path: '/policies/privacy' },
  { icon: Headphones, label: t('common.help'), path: '/help' },
  { icon: ArrowRight, label: t('common.backHome'), path: '/' },
])
</script>

<template>
  <section class="auth-layout" :aria-labelledby="headingId">
    <img class="auth-layout__artwork" :src="props.artwork || defaultArtwork" alt="" decoding="async" fetchpriority="high">
    <div class="auth-layout__inner">
      <div class="auth-layout__brand-panel">
        <div class="auth-layout__brand">
          <img :src="brandIcon" width="35" height="35" alt="">
          <bdi>{{ brand }}</bdi>
        </div>
        <div class="auth-layout__display-title" aria-hidden="true">
          {{ title }}
          <span><bdi>{{ brand }}</bdi></span>
        </div>
        <p class="auth-layout__tagline">{{ words.tagline }}</p>
        <ul v-if="showFeatures" class="auth-layout__features">
          <li v-for="feature in features" :key="feature.title">
            <span class="auth-layout__feature-icon"><component :is="feature.icon" :size="24" aria-hidden="true" /></span>
            <span><strong>{{ feature.title }}</strong><small>{{ feature.detail }}</small></span>
          </li>
        </ul>
      </div>

      <div class="auth-layout__form-column">
        <div class="auth-layout__card">
          <header class="auth-layout__card-heading">
            <div class="auth-layout__card-brand" aria-hidden="true">
              <img :src="brandIcon" width="53" height="53" alt="">
              <span v-if="brand === 'SocialOne'"><bdi>Social<span>One</span></bdi></span>
              <bdi v-else>{{ brand }}</bdi>
            </div>
            <h1 :id="headingId">{{ title }}</h1>
            <p v-if="subtitle">{{ subtitle }}</p>
          </header>
          <slot />
          <slot name="footer" />
        </div>
        <div class="auth-layout__service-links">
          <LocaleLink v-for="link in helpLinks" :key="link.path" :to="link.path">
            <component :is="link.icon" :size="22" aria-hidden="true" />
            <span>{{ link.label }}</span>
          </LocaleLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style src="./auth-layout.css"></style>
