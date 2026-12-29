<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import type { MembershipPlan } from '~/utils/membership'
const formatMinorUnits = useCurrencyPrecision()

const props = defineProps<{ plans?: MembershipPlan[] }>()
const { locale } = useI18n()
const copy = computed(() => locale.value === 'en'
  ? { delivery: 'Delivery method', code: 'Code', account: 'Via account', manual: 'Manual processing' }
  : { delivery: 'วิธีรับบริการ', code: 'รับรหัส', account: 'ผ่านบัญชี', manual: 'ดำเนินการแบบไม่อัตโนมัติ' })

const rows = computed(() => (props.plans ?? []).map(plan => {
  const details = plan.fromDigitalMembershipDetailsVariantId
  const method = details && typeof details === 'object' && 'delivery_method' in details
    ? details.delivery_method
    : undefined
  const delivery = method === 'code' || method === 'account' || method === 'manual' ? copy.value[method] : undefined
  return { plan, delivery }
}))
</script>

<template>
  <ul v-if="rows.length" class="member-plans">
    <li v-for="{ plan, delivery } in rows" :key="plan.id">
      <strong>{{ plan.name }}</strong>
      <span v-if="plan.fromDigitalMembershipDetailsVariantId">{{ plan.fromDigitalMembershipDetailsVariantId.duration_days }} วัน</span>
      <span v-if="plan.fromCatalogPricesVariantId?.[0]">
        {{ formatMinorUnits(plan.fromCatalogPricesVariantId[0].retail_minor, plan.fromCatalogPricesVariantId[0].currency_code) }}
      </span>
      <span v-else>ยังไม่มีราคาที่เผยแพร่</span>
      <span v-if="delivery" class="plan-delivery">
        {{ copy.delivery }} <strong>{{ delivery }}</strong>
      </span>
    </li>
  </ul>
  <p v-else>ยังไม่มีแพ็กเกจย่อยที่เผยแพร่</p>
</template>

<style scoped>
.member-plans { list-style: none; padding: 0; }
.member-plans li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 12px; padding: 10px 0; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
.plan-delivery { flex-basis: 100%; color: var(--muted); }
.plan-delivery strong { color: var(--text); }
</style>
