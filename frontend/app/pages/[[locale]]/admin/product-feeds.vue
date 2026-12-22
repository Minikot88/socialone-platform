<script setup lang="ts">
import AffiliateSources from '../../../features/admin/components/AffiliateSources.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { useSession } from '../../../stores/session'
definePageMeta({ account: true })
const session = useSession()
</script>
<template>
  <header class="page-heading"><h1>{{ $t('affiliateAdmin.type') }} · Product feeds</h1><LocaleLink to="/admin/affiliate">{{ $t('affiliateAdmin.title') }}</LocaleLink></header>
  <AffiliateSources v-if="session.account?.permissions.includes('catalog')" initial-kind="feeds" />
  <p v-else role="alert">{{ $t('common.notFound') }}</p>
</template>
