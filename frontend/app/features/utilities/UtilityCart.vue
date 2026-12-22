<script setup lang="ts">
import { computed, ref } from 'vue'
import LocaleLink from '../../components/navigation/LocaleLink.vue'
import { useUtilityRepository } from './repository'

const repo = useUtilityRepository()
const notice = ref('')
const error = ref('')
const lines = computed(() => repo.orders.cart().flatMap(line => {
  const item = repo.catalog.find(line.itemId)
  return item && ['mobile', 'prepaid'].includes(item.market) ? [{ ...line, item }] : []
}))
const otherItems = computed(() => repo.orders.cart().length !== lines.value.length)
const total = computed(() => lines.value.reduce((sum, line) => sum + line.unitPriceMinor * line.quantity, 0))
const orders = computed(() => repo.orders.list().filter(order => order.lines.some(line => {
  const item = repo.catalog.find(line.itemId)
  return item && ['mobile', 'prepaid'].includes(item.market)
})))
const money = (minor: number) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(minor / 100)
function remove(id: string) {
  repo.orders.removeCartItem(id)
  error.value = ''
  notice.value = 'นำรายการออกแล้ว'
}
function checkout() {
  error.value = ''
  notice.value = ''
  if (otherItems.value || !lines.value.length) return
  const result = repo.orders.checkout({ requestId: crypto.randomUUID(), payment: 'qr' })
  if (!result.ok) { error.value = 'ไม่สามารถสร้างคำสั่งซื้อจำลองได้'; return }
  notice.value = 'สร้างคำสั่งซื้อจำลอง ' + result.value.id + ' แล้ว'
}
</script>

<template>
  <section class="utility-cart">
    <header><p>SocialOne · Digital services</p><h1>ตะกร้าบริการดิจิทัล</h1></header>
    <p class="demo-note">ข้อมูลจำลองในเครื่อง ไม่มีการชำระเงินหรือเติมเงินจริง</p>
    <p v-if="notice" role="status">{{ notice }}</p><p v-if="error" role="alert">{{ error }}</p>
    <div class="cart-grid">
      <section>
        <h2>รายการสินค้า</h2>
        <p v-if="!lines.length">ยังไม่มีรายการในตะกร้า</p>
        <article v-for="line in lines" :key="line.itemId">
          <div><strong>{{ line.item.title }}</strong><p>{{ line.note || line.item.description }}</p></div>
          <span>{{ line.quantity }} × {{ money(line.unitPriceMinor) }}</span>
          <button type="button" @click="remove(line.itemId)">นำออก</button>
        </article>
        <nav><LocaleLink to="/mobile-topup">เติมเงินมือถือ</LocaleLink><LocaleLink to="/prepaid-cards">บัตรเติมเงิน</LocaleLink></nav>
      </section>
      <aside><h2>สรุปยอด</h2><strong>{{ money(total) }}</strong>
        <p v-if="otherItems" role="alert">กรุณาจัดการรายการอื่นในตะกร้าจำลองก่อน</p>
        <button type="button" :disabled="!lines.length || otherItems" @click="checkout">ยืนยันคำสั่งซื้อจำลอง</button>
      </aside>
    </div>
    <section><h2>ประวัติบริการดิจิทัลจำลอง</h2><p v-if="!orders.length">ยังไม่มีคำสั่งซื้อ</p>
      <article v-for="order in orders" :key="order.id"><strong>{{ order.id }}</strong><span>{{ order.status }}</span><span>{{ money(order.totalMinor) }}</span></article>
    </section>
  </section>
</template>

<style scoped>
.utility-cart,.utility-cart section,.utility-cart aside { display:grid; gap:1rem; min-width:0 }
.cart-grid { display:grid; grid-template-columns:minmax(0, 2fr) minmax(15rem, 1fr); gap:1rem; align-items:start }
.utility-cart article,.utility-cart aside,.demo-note { border:1px solid var(--border, #9baec4); border-radius:.7rem; padding:1rem }
.utility-cart article,.utility-cart nav { display:flex; gap:.75rem; align-items:center; flex-wrap:wrap; justify-content:space-between }
.utility-cart h1,.utility-cart h2,.utility-cart p { margin:0 }
.utility-cart button { padding:.55rem .85rem; border:1px solid #4779bd; border-radius:.5rem; color:inherit }
@media(max-width: 48rem) { .cart-grid { grid-template-columns:1fr } }
</style>
