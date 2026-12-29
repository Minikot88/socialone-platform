<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
import type { CommerceCartResult, CommerceCheckoutPreview } from '@socialone/contracts'
import CustomerSurface from '../components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

const { $api } = useNuxtApp()
const localePath = useLocalePath()
const { locale } = useI18n()
const steps = computed(() => locale.value === 'en'
  ? { label: 'Order steps', cart: 'Shopping cart', payment: 'Payment', complete: 'Complete' }
  : { label: 'ขั้นตอนสั่งซื้อ', cart: 'ตะกร้าสินค้า', payment: 'ชำระเงิน', complete: 'เสร็จสิ้น' })
const { data, status, error, refresh } = await useAsyncData('checkout-review', async () => {
  try {
    const cart = await $api.getCommerceCart<CommerceCartResult>()
    return { cart: cart?.cart_id ? cart : null }
  } catch (cause) {
    return asNuxtApiError(cause)
  }
}, { server: false })
const cart = computed(() => data.value?.cart)
const preview = ref<CommerceCheckoutPreview>()
const code = ref('')
const applying = ref(false)
const quoteError = ref<number | null>(null)
const appliedCode = ref('')
const requestedCode = ref('')
const codeError = ref('')
const promotionInput = ref<HTMLInputElement>()
const sessionNotice = ref<HTMLDivElement>()
const signIn = { path: '/auth/login', query: { returnTo: '/checkout' } }
const quotedItems = computed(() => preview.value?.items ?? cart.value?.items ?? [])
const stockUnavailable = computed(() => quotedItems.value.some(item => !item.available))
const money = (value: string) => formatMinorUnits(value, preview.value?.currency_code ?? cart.value?.currency_code ?? 'THB')

// A successful HTTP response is still untrusted at runtime. Never render an
// unverified amount or a quote for a different cart as the current total.
function validQuote(value: CommerceCheckoutPreview, cartId: string, currency: string) {
  const minor = (amount: unknown): amount is string => typeof amount === 'string' && /^\d{1,32}$/u.test(amount)
  if (!value || value.cart_id !== cartId || value.currency_code !== currency
    || !minor(value.subtotal_minor) || !minor(value.discount_minor) || !minor(value.total_minor)
    || !Array.isArray(value.items) || !value.items.every(item => item && typeof item.id === 'string'
      && typeof item.product_name === 'string' && typeof item.variant_name === 'string'
      && typeof item.quantity === 'string' && typeof item.available === 'boolean' && minor(item.line_total_minor))) return false
  return BigInt(value.discount_minor) + BigInt(value.total_minor) === BigInt(value.subtotal_minor)
}

async function quote(promotion = '') {
  if (!cart.value || applying.value || quoteError.value === 401 || quoteError.value === 403) return
  const normalized = promotion.trim()
  if (normalized && (normalized.length < 3 || normalized.length > 64)) {
    codeError.value = 'กรอกรหัสโปรโมชั่น 3–64 ตัวอักษร'
    await nextTick()
    promotionInput.value?.focus()
    return
  }
  codeError.value = ''
  applying.value = true
  requestedCode.value = normalized
  quoteError.value = null
  preview.value = undefined
  try {
    const cartId = cart.value.cart_id
    const currency = cart.value.currency_code
    const result = await $api.previewCommerceCheckout<CommerceCheckoutPreview>(cartId, normalized || undefined)
    if (!validQuote(result, cartId, currency)) throw new Error('Invalid checkout preview')
    preview.value = result
    appliedCode.value = normalized
  } catch (cause) {
    quoteError.value = cause instanceof ApiRequestError ? cause.status : 503
    if (quoteError.value === 401) {
      await nextTick()
      sessionNotice.value?.querySelector('a')?.focus()
    }
  } finally {
    applying.value = false
  }
}

watch(cart, (value) => {
  if (value?.items.length) void quote()
}, { immediate: true })
</script>

<template>
  <CustomerSurface group="การเงินและคำสั่งซื้อ" title="ตรวจสอบคำสั่งซื้อ" subtitle="Checkout" icon="wallet">
    <template #heading><h1 class="page-title">ตรวจสอบคำสั่งซื้อ</h1></template>
  <section class="page-wrap">


    <ol class="order-steps" :aria-label="steps.label">
      <li class="step-complete"><span aria-hidden="true">✓</span> {{ steps.cart }}</li>
      <li aria-current="step"><StoreIcon name="card" /> {{ steps.payment }}</li>
      <li><StoreIcon name="orders" /> {{ steps.complete }}</li>
    </ol>
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดตะกร้า…</p>
    <div v-else-if="error && error.statusCode !== 401" class="state-panel error-panel" role="alert">
      <template v-if="error.statusCode === 401">
        เข้าสู่ระบบเพื่อดูตะกร้าของคุณ <NuxtLink :to="signIn">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="error.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูตะกร้า</template>
      <template v-else>
        โหลดตะกร้าไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <div v-else-if="error?.statusCode === 401 || quoteError === 401" class="cart-empty" role="status" ref="sessionNotice">
      <span class="empty-icon" aria-hidden="true"><StoreIcon name="cart" /></span>
      <h2>เข้าสู่ระบบเพื่อดูตะกร้าของคุณ</h2>
      <p>เข้าสู่ระบบก่อนดำเนินการต่อ</p>
      <div class="empty-actions">
        <NuxtLink :to="signIn" class="button-primary">เข้าสู่ระบบ</NuxtLink>
        <NuxtLink :to="localePath('/catalog/game-topup')" class="button-secondary" no-prefetch>เลือกเกม</NuxtLink>
      </div>
    </div>
    <section v-else-if="!cart?.items.length" class="cart-empty" aria-labelledby="empty-checkout-title">
      <span class="empty-icon" aria-hidden="true"><StoreIcon name="cart" /></span>
      <h2 id="empty-checkout-title">ยังไม่มีสินค้าให้ชำระ</h2>
      <p>เพิ่มสินค้าในตะกร้าก่อนดำเนินการต่อ</p>
      <div class="empty-actions">
        <NuxtLink :to="localePath('/catalog/game-topup')" class="button-primary" no-prefetch><StoreIcon name="game" /> เลือกเกม</NuxtLink>
        <NuxtLink :to="localePath('/digital/memberships')" class="button-secondary" no-prefetch><StoreIcon name="crown" /> เลือกสมาชิกดิจิทัล</NuxtLink>
        <NuxtLink :to="localePath('/cart')" class="button-secondary" no-prefetch>กลับตะกร้า</NuxtLink>
      </div>
    </section>
    <section v-else class="checkout-card">
      <h2>รายการปัจจุบัน</h2>
      <ul>
        <li v-for="item in quotedItems" :key="item.id">
          <span>{{ item.product_name }} · {{ item.variant_name }} × {{ item.quantity }}</span>
          <strong>{{ money(item.line_total_minor) }}</strong>
        </li>
      </ul>
      <form novalidate @submit.prevent="quote(code)">
        <label class="form-field">รหัสโปรโมชั่น (ถ้ามี)
          <input ref="promotionInput" v-model.trim="code" minlength="3" maxlength="64" :readonly="applying" :aria-invalid="!!codeError" :aria-describedby="codeError ? 'checkout-code-error' : undefined" @input="codeError = ''">
        </label>
        <p v-if="codeError" id="checkout-code-error" class="form-error" role="alert">{{ codeError }}</p>
        <button type="submit" class="button-secondary" :disabled="applying || quoteError === 403">ตรวจสอบรหัส</button>
        <button v-if="code || appliedCode" type="button" class="button-secondary" :disabled="applying" @click="code = ''; quote()">ล้างรหัส</button>
      </form>
      <p v-if="applying" class="state-panel" role="status">กำลังตรวจสอบยอดปัจจุบัน…</p>
      <p v-else-if="quoteError === 403" class="state-panel error-panel" role="alert">บัญชีนี้ไม่มีสิทธิ์ตรวจสอบยอดคำสั่งซื้อ</p>
      <div v-else-if="quoteError" class="state-panel error-panel" role="alert">
        ตรวจสอบยอดไม่ได้ <button type="button" class="button-secondary" @click="quote(requestedCode)">ลองอีกครั้ง</button>
      </div>
      <template v-else-if="preview">
        <p v-if="preview.promotion" class="state-panel" role="status">
          <span v-if="appliedCode && appliedCode !== code" class="applied-code">{{ appliedCode }} · </span>
          {{ preview.promotion.eligible ? 'ใช้รหัสโปรโมชั่นได้' : 'รหัสโปรโมชั่นนี้ใช้กับตะกร้าไม่ได้' }}
        </p>
        <dl>
          <div><dt>ยอดก่อนส่วนลด</dt><dd>{{ money(preview.subtotal_minor) }}</dd></div>
          <div><dt>ส่วนลด</dt><dd>{{ money(preview.discount_minor) }}</dd></div>
          <div><dt>ยอดสุทธิ</dt><dd>{{ money(preview.total_minor) }}</dd></div>
        </dl>
        <p v-if="stockUnavailable" class="state-panel" role="status">สินค้าในตะกร้าบางรายการไม่พร้อมจำหน่าย</p>
      </template>
      <p id="checkout-payment-note" class="state-panel">ระบบยังปิดการชำระเงินจริง</p>
      <button type="button" class="form-submit" aria-describedby="checkout-payment-note" disabled>ชำระเงินยังไม่พร้อม</button>
    </section>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.order-steps { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:6px 12px; padding:0; margin:0 0 14px; list-style:none; color:var(--muted); font-size:13px; }
.order-steps li { display:flex; align-items:center; gap:5px; }
.order-steps li + li::before { content:''; width:clamp(12px, 5vw, 72px); border-top:1px solid var(--border); margin-right:7px; }
.order-steps .store-icon { width:16px; height:16px; }
.order-steps [aria-current='step'] { color:var(--primary-text); font-weight:700; }
.step-complete { color:var(--success, #20765c); }
.cart-empty { min-height:258px; padding:24px 16px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; text-align:center; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.empty-icon { display:grid; place-items:center; width:66px; height:66px; margin-bottom:2px; border-radius:14px; color:var(--primary-text); background:var(--surface-soft); }
.empty-icon .store-icon { width:36px; height:36px; }
.cart-empty h2 { margin:0; font-size:20px; font-weight:750; }
.cart-empty p { margin:0; color:var(--muted); }
.empty-actions { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-top:8px; }
.empty-actions a { display:inline-flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; }
.empty-actions .button-primary { background:var(--primary); border-color:var(--primary); color:white; }
.empty-actions .store-icon { width:16px; height:16px; }
@media(max-width:480px) { .order-steps { gap:4px; font-size:12px; } .order-steps li + li::before { width:10px; margin-right:2px; } .cart-empty { min-height:310px; } }
.applied-code { overflow-wrap: anywhere; }
.checkout-card { max-width: 720px; padding: 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
.checkout-card ul { list-style: none; padding: 0; }
.checkout-card li, dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.checkout-card li span { overflow-wrap: anywhere; }
.checkout-card form { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.checkout-card .form-field { flex: 1 0 100%; margin: 0; }
dl { font-weight: 700; }
dd { margin: 0; }
</style>
