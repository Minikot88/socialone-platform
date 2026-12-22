<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'
import { localeCode, localizedPath } from '../../i18n'
defineOptions({ inheritAttrs: false })
const props = defineProps<{ to: RouteLocationRaw }>()
const route = useRoute()
const destination = computed(() => {
 const code = localeCode(route?.params?.locale)
 if (typeof props.to === 'string') return props.to.startsWith('/') ? localizedPath(props.to, code) : props.to
 return 'path' in props.to && props.to.path ? { ...props.to, path: localizedPath(props.to.path, code) } : props.to
})
</script>
<template><RouterLink :to="destination" tabindex="0" v-bind="$attrs"><slot /></RouterLink></template>
