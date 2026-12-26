<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { NuxtError } from '#app'
import { localeCode, locales, localizedPath, packs } from './i18n'
import thai from '../i18n/locales/th/common.json'

defineOptions({ name: 'SiteErrorPage' })
const { error } = defineProps<{ error: NuxtError<{ path?: string }> }>()
const url = useRequestURL()
const path = typeof error.data?.path === 'string' ? error.data.path : url.pathname
const code = localeCode(path.replace(/^\/v4(?=\/|$)/, '').split('/')[1]?.split(/[?#]/)[0])
const language = locales.find(locale => locale.code === code)!
const load = packs[`../i18n/locales/${code}/common.json`]
const common = load ? (await load() as { default: Partial<typeof thai> }).default : thai
const notFound = (error.status ?? error.statusCode) === 404
const title = notFound ? (common.notFound ?? thai.notFound) : (common.loadError ?? thai.loadError)
const home = localizedPath('/', code)
const heading = ref<HTMLHeadingElement>()

useHead({ htmlAttrs: { lang: language.htmlLang, dir: language.dir === 'rtl' ? 'rtl' : 'ltr' } })
useSeoMeta({ title, robots: 'noindex,nofollow,noarchive' })
onMounted(() => heading.value?.focus())
</script>

<template>
  <main class="site-error" aria-labelledby="site-error-heading">
    <section class="surface site-error-panel">
      <h1 id="site-error-heading" ref="heading" tabindex="-1">{{ title }}</h1>
      <a :href="`/v4${home}`" @click.prevent="clearError({ redirect: home })">{{ common.backHome ?? thai.backHome }}</a>
    </section>
  </main>
</template>

<style scoped>
.site-error { padding: clamp(1rem, 5vw, 4rem); }
.site-error-panel { max-inline-size: 42rem; margin-inline: auto; padding: var(--space-panel); overflow-wrap: anywhere; }
.site-error-panel a { display: inline-flex; align-items: center; min-block-size: var(--touch-control); }
</style>
