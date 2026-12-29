<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
import type { CommerceCartResult, CommerceCartSummary } from '@socialone/contracts'
import CustomerSurface from '../components/CustomerSurface.vue'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const steps = computed(() => locale.value === 'en'
  ? { label: 'Order steps', cart: 'Shopping cart', payment: 'Payment', complete: 'Complete' }
  : { label: 'ขั้นตอนสั่งซื้อ', cart: 'ตะกร้าสินค้า', payment: 'ชำระเงิน', complete: 'เสร็จสิ้น' })
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData('my-cart', async () => {
  try {
    const result = await $api.getCommerceCart<CommerceCartResult>()
    return { cart: result?.cart_id ? result : null }
  } catch (cause) {
    return asNuxtApiError(cause)
  }
}, { server: false })
const cart = computed(() => data.value?.cart)
const items = computed(() => cart.value?.items ?? [])
const unavailableLabel = computed(() => locale.value === 'en' ? 'Unavailable item' : 'สินค้าที่ไม่เปิดจำหน่ายแล้ว')
const action = ref<{ id: string; kind: 'quantity' | 'remove' }>()
const quantity = ref('')
const pending = ref(false)
const notice = ref('')
const actionError = ref('')
const writeSessionExpired = ref(false)
const recovery = ref<{ cartId: string; id: string; kind: 'quantity' | 'remove'; quantity: string }>()
const signInNotice = ref<HTMLDivElement>()
const cartHeading = ref<HTMLHeadingElement>()
let actionOpener: HTMLButtonElement | undefined
const money = (amount: string) => formatMinorUnits(amount, cart.value?.currency_code ?? 'THB')

async function begin(item: CommerceCartSummary['items'][number], kind: 'quantity' | 'remove', event: MouseEvent) {
  if (pending.value || recovery.value || !(event.currentTarget instanceof HTMLButtonElement)) return
  actionOpener = event.currentTarget
  const line = actionOpener.closest('article')
  action.value = { id: item.id, kind }
  quantity.value = item.quantity
  notice.value = ''
  actionError.value = ''
  await nextTick()
  line?.querySelector<HTMLElement>('form input, form [data-cart-cancel]')?.focus()
}

async function cancelAction() {
  if (recovery.value) return
  action.value = undefined
  await nextTick()
  actionOpener?.focus()
  actionOpener = undefined
}

function decimalText(value: string) {
  const [whole, fraction = ''] = value.split('.')
  const trimmed = fraction.replace(/0+$/, '')
  return trimmed ? `${whole}.${trimmed}` : whole
}

async function reconcile() {
  const attempt = recovery.value
  if (!attempt) return
  try {
    const latest = await $api.getCommerceCart<CommerceCartResult>()
    data.value = { cart: latest?.cart_id ? latest : null }
    if (!latest?.cart_id || latest.cart_id !== attempt.cartId) {
      recovery.value = undefined
      action.value = undefined
      actionError.value = ''
      notice.value = 'ตะกร้าเปลี่ยนไป กรุณาตรวจสอบรายการ'
      return
    }
    const item = latest.items.find(entry => entry.id === attempt.id)
    const confirmed = attempt.kind === 'remove'
      ? !item
      : !!item && decimalText(item.quantity) === decimalText(attempt.quantity)
    recovery.value = undefined
    if (confirmed) {
      action.value = undefined
      actionOpener = undefined
      actionError.value = ''
      notice.value = attempt.kind === 'quantity' ? 'บันทึกจำนวนแล้ว' : 'นำสินค้าออกจากตะกร้าแล้ว'
    } else if (!item) {
      action.value = undefined
      actionError.value = ''
      notice.value = 'ตะกร้าเปลี่ยนไป กรุณาตรวจสอบรายการ'
    } else {
      actionError.value = 'อัปเดตตะกร้าไม่สำเร็จ กรุณาลองอีกครั้ง'
    }
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      writeSessionExpired.value = true
      recovery.value = undefined
    } else {
      actionError.value = 'ยังยืนยันผลไม่ได้ กรุณาตรวจสอบตะกร้าอีกครั้ง'
    }
  }
}

async function focusFeedback(trigger: Element | null) {
  await nextTick()
  if (document.activeElement !== document.body && document.activeElement !== trigger) return
  if (writeSessionExpired.value) signInNotice.value?.querySelector('a')?.focus()
  else if (actionError.value) document.getElementById('cart-action-error')?.focus()
  else if (!action.value) cartHeading.value?.focus()
}

async function retryReconciliation() {
  if (!recovery.value || pending.value) return
  const trigger = document.activeElement
  pending.value = true
  actionError.value = ''
  try { await reconcile() }
  finally {
    pending.value = false
    await focusFeedback(trigger)
  }
}

async function save() {
  if (!cart.value || !action.value || pending.value || recovery.value || writeSessionExpired.value) return
  const { cart_id } = cart.value
  const { id, kind } = action.value
  actionError.value = ''
  if (kind === 'quantity' && (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,8})?$/.test(quantity.value) || Number(quantity.value) <= 0)) {
    actionError.value = 'กรอกจำนวนมากกว่า 0 ด้วยตัวเลข'
    await nextTick()
    document.getElementById('cart-action-error')?.focus()
    return
  }
  const submissionFocus = document.activeElement
  pending.value = true
  try {
    if (kind === 'quantity') await $api.updateCommerceCartItem(cart_id, id, quantity.value)
    else await $api.removeCommerceCartItem(cart_id, id)
    actionOpener = undefined
    action.value = undefined
    notice.value = kind === 'quantity' ? 'บันทึกจำนวนแล้ว' : 'นำสินค้าออกจากตะกร้าแล้ว'
    await refresh()
    await nextTick()
    if (document.activeElement === document.body) cartHeading.value?.focus()
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      writeSessionExpired.value = true
      await nextTick()
      if (document.activeElement === document.body || document.activeElement === submissionFocus) {
        signInNotice.value?.querySelector('a')?.focus()
      }
      return
    }
    if (!(cause instanceof ApiRequestError) || cause.status >= 500 || cause.status === 408) {
      recovery.value = { cartId: cart_id, id, kind, quantity: quantity.value }
      await reconcile()
    } else {
      actionError.value = cause.status === 409
        ? 'จำนวนหรือสถานะสินค้าเปลี่ยนไป กรุณาตรวจสอบรายการ'
        : 'อัปเดตตะกร้าไม่สำเร็จ กรุณาลองอีกครั้ง'
    }
  } finally {
    pending.value = false
    await focusFeedback(submissionFocus)
  }
}
</script>

<template>
  <CustomerSurface group="การเงินและคำสั่งซื้อ" title="ตะกร้าสินค้า" subtitle="Shopping Cart" icon="wallet">
    <template #heading><h1 ref="cartHeading" tabindex="-1" class="page-title">ตะกร้าสินค้า</h1></template>
  <section class="page-wrap">


    <ol class="order-steps" :aria-label="steps.label">
      <li aria-current="step"><StoreIcon name="cart" /> {{ steps.cart }}</li>
      <li><StoreIcon name="card" /> {{ steps.payment }}</li>
      <li><StoreIcon name="orders" /> {{ steps.complete }}</li>
    </ol>
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดตะกร้า…</p>
    <div v-else-if="error && error.statusCode !== 401 && !writeSessionExpired" class="state-panel error-panel" role="alert">
      <template v-if="writeSessionExpired || error?.statusCode === 401">
        เข้าสู่ระบบเพื่อดูตะกร้าของคุณ <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="error?.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูตะกร้า</template>
      <template v-else>
        โหลดตะกร้าไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </template>
    </div>
    <div v-else-if="error?.statusCode === 401 || writeSessionExpired" class="cart-empty" role="status" ref="signInNotice">
      <span class="empty-icon" aria-hidden="true"><StoreIcon name="cart" /></span>
      <h2>เข้าสู่ระบบเพื่อดูตะกร้าของคุณ</h2>
      <p>เข้าสู่ระบบก่อนดำเนินการต่อ</p>
      <div class="empty-actions">
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }" class="button-primary">เข้าสู่ระบบ</NuxtLink>
        <NuxtLink :to="localePath('/catalog/game-topup')" class="button-secondary" no-prefetch><StoreIcon name="game" /> เลือกเกม</NuxtLink>
        <NuxtLink :to="localePath('/digital/memberships')" class="button-secondary" no-prefetch><StoreIcon name="crown" /> เลือกสมาชิกดิจิทัล</NuxtLink>
      </div>
    </div>
    <template v-else>
      <p v-if="notice" role="status">{{ notice }}</p>
      <section v-if="!items.length" class="cart-empty" aria-labelledby="empty-cart-title">
        <span class="empty-icon" aria-hidden="true"><StoreIcon name="cart" /></span>
        <h2 id="empty-cart-title">ตะกร้าของคุณว่าง</h2>
        <p>เลือกเกมหรือสมาชิกดิจิทัลเพื่อเริ่มต้น</p>
        <div class="empty-actions">
          <NuxtLink :to="localePath('/catalog/game-topup')" class="button-primary" no-prefetch><StoreIcon name="game" /> เลือกเกม</NuxtLink>
          <NuxtLink :to="localePath('/digital/memberships')" class="button-secondary" no-prefetch><StoreIcon name="crown" /> เลือกสมาชิกดิจิทัล</NuxtLink>
        </div>
      </section>
      <template v-else>
        <div class="cart-lines">
          <article v-for="item in items" :key="item.id">
            <div class="line-summary">
              <div><strong>{{ item.unlisted ? unavailableLabel : item.product_name }}</strong><p>{{ item.variant_name }} · จำนวน {{ item.quantity }}</p></div>
              <strong>{{ item.unlisted ? '—' : money(item.line_total_minor) }}</strong>
            </div>
            <p v-if="!item.available">สินค้ายังไม่พร้อมจำหน่าย</p>
            <form v-if="action?.id === item.id" @submit.prevent="save">
              <label v-if="action.kind === 'quantity'" class="form-field">จำนวนสินค้า
                <input v-model.trim="quantity" inputmode="decimal" :readonly="pending || !!recovery" required maxlength="17">
              </label>
              <p v-else>นำ {{ item.unlisted ? unavailableLabel : item.product_name }} ออกจากตะกร้าหรือไม่</p>
              <p v-if="actionError" id="cart-action-error" role="alert" tabindex="-1">{{ actionError }}</p>
              <div class="line-actions">
                <button type="submit" class="button-secondary" :disabled="pending || !!recovery">{{ action.kind === 'quantity' ? 'บันทึกจำนวน' : 'ยืนยันนำออก' }}</button>
                <button v-if="recovery" type="button" class="button-secondary" :disabled="pending" @click="retryReconciliation">ตรวจสอบตะกร้าอีกครั้ง</button>
                <button type="button" class="button-secondary" data-cart-cancel :disabled="pending || !!recovery" @click="cancelAction">ยกเลิก</button>
              </div>
            </form>
            <div v-show="action?.id !== item.id" class="line-actions">
              <button v-if="!item.unlisted" type="button" class="button-secondary" :aria-label="'แก้จำนวน ' + item.product_name" :disabled="pending || !!recovery" @click="begin(item, 'quantity', $event)">แก้จำนวน</button>
              <button type="button" class="button-secondary" :aria-label="'นำออก ' + (item.unlisted ? unavailableLabel : item.product_name)" :disabled="pending || !!recovery" @click="begin(item, 'remove', $event)">นำออก</button>
            </div>
          </article>
        </div>
        <div class="cart-actions">
          <NuxtLink v-if="items.every(item => item.available)" to="/checkout" class="form-submit">ตรวจสอบคำสั่งซื้อ</NuxtLink>
          <p v-else role="status">{{ locale === 'en' ? 'Update or remove unavailable items before checkout.' : 'แก้ไขหรือนำสินค้าที่ไม่พร้อมจำหน่ายออกก่อนตรวจสอบคำสั่งซื้อ' }}</p>
          <p>ระบบจะตรวจราคากับสถานะสินค้าอีกครั้งในขั้นตอนถัดไป</p>
        </div>
      </template>
    </template>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.order-steps { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:6px 12px; padding:0; margin:0 0 14px; list-style:none; color:var(--muted); font-size:13px; }
.order-steps li { display:flex; align-items:center; gap:5px; }
.order-steps li + li::before { content:''; width:clamp(12px, 5vw, 72px); border-top:1px solid var(--border); margin-right:7px; }
.order-steps .store-icon { width:16px; height:16px; }
.order-steps [aria-current='step'] { color:var(--primary-text); font-weight:700; }
.cart-empty { min-height:258px; padding:24px 16px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; text-align:center; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.empty-icon { display:grid; place-items:center; width:66px; height:66px; margin-bottom:2px; border-radius:14px; color:var(--primary-text); background:var(--surface-soft); }
.empty-icon .store-icon { width:36px; height:36px; }
.cart-empty h2 { margin:0; font-size:20px; font-weight:750; }
.cart-empty p { margin:0; color:var(--muted); }
.empty-actions { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-top:8px; }
.empty-actions a { display:inline-flex; align-items:center; justify-content:center; gap:6px; text-decoration:none; }
.empty-actions .button-primary { background:var(--primary); border-color:var(--primary); color:white; }
.empty-actions .store-icon { width:16px; height:16px; }
@media(max-width:480px) { .order-steps { gap:4px; font-size:12px; } .order-steps li + li::before { width:10px; margin-right:2px; } .cart-empty { min-height:260px; } }
.cart-lines { display: grid; gap: 10px; margin: 18px 0; }
.cart-lines article { padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.line-summary { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.line-summary div { overflow-wrap: anywhere; }
.cart-lines p, .cart-actions p { color: var(--muted); margin: 4px 0; }
.line-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.cart-actions { max-width: 420px; margin-left: auto; }
.cart-actions .form-submit { display: block; text-align: center; padding: 12px; text-decoration: none; }
</style>
