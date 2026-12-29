<script setup lang="ts">
defineProps<{ current: 'cart' | 'review' }>()

const { locale } = useI18n()
const copy = computed(() => locale.value === 'en'
  ? { label: 'Order steps', cart: 'Shopping cart', review: 'Review order', complete: 'Complete' }
  : { label: 'ขั้นตอนสั่งซื้อ', cart: 'ตะกร้าสินค้า', review: 'ตรวจสอบคำสั่งซื้อ', complete: 'เสร็จสิ้น' })
</script>

<template>
  <ol class="checkout-steps" role="list" :aria-label="copy.label">
    <li :aria-current="current === 'cart' ? 'step' : undefined">{{ copy.cart }}</li>
    <li :aria-current="current === 'review' ? 'step' : undefined">{{ copy.review }}</li>
    <li>{{ copy.complete }}</li>
  </ol>
</template>

<style scoped>
.checkout-steps {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 8px;
  margin: 0 0 12px;
  padding: 0;
  color: var(--muted);
  font-size: 0.8125rem;
  list-style: none;
}
.checkout-steps li { display: flex; align-items: center; gap: 8px; }
.checkout-steps li + li::before { width: 0.75rem; border-top: 1px solid var(--border); content: ''; }
.checkout-steps [aria-current="step"] { color: var(--dark-link, var(--primary)); font-weight: 700; }
</style>
