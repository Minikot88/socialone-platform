<script setup lang="ts">
import { useField } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { computed, inject, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { useUtilityRepository } from './repository'
import LocaleLink from '../../components/navigation/LocaleLink.vue'
import utilityBrands from '../../assets/v49/utility-brand-sketches.png'

const props = defineProps<{ market: 'mobile' | 'prepaid'; page: string }>()
const repositories = useUtilityRepository()
const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)
const phoneSchema = z.string().refine(value => /^0\d{9}$/.test(value.replaceAll(/[\s-]/g, '')))
const { value: phone } = useField<string>('phone', toTypedSchema(phoneSchema), { initialValue: '' })
const network = ref<'AIS' | 'TRUE' | 'DTAC'>('AIS')
const selectedId = ref(props.market === 'mobile' ? 'mobile-100' : 'prepaid-300')
watch(() => route?.query.item, item => {
  if (typeof item === 'string' && repositories.catalog.listPublished(props.market).some(entry => entry.id === item)) selectedId.value = item
}, { immediate: true })
const error = ref('')
const notice = ref('')
const submittedRequest = ref('')
const items = computed(() => repositories.catalog.listPublished(props.market))
const selected = computed(() => items.value.find(item => item.id === selectedId.value))
const money = (minor: number) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(minor / 100)

function validate() {
  error.value = ''
  notice.value = ''
  if (props.market === 'mobile' && !phoneSchema.safeParse(phone.value).success) {
    error.value = 'กรุณากรอกเบอร์มือถือ 10 หลักที่ขึ้นต้นด้วย 0'
    return false
  }
  if (!selected.value) {
    error.value = 'กรุณาเลือกบริการหรือมูลค่าบัตร'
    return false
  }
  return true
}

function addToCart() {
  if (!validate() || !selected.value) return false
  const result = repositories.orders.addToCart(selected.value.id, 1, props.market === 'mobile' ? `${network.value} · ${phone.value.trim()}` : undefined)
  if (!result.ok) { error.value = 'ไม่สามารถเพิ่มรายการได้'; return false }
  notice.value = 'เพิ่มรายการตัวอย่างลงตะกร้าแล้ว'
  return true
}

function buyNow() {
  if (submittedRequest.value) return
  if (repositories.orders.cart().length) { error.value = 'กรุณาชำระหรือจัดการตะกร้าเดิมก่อนซื้อทันที'; return }
  if (!addToCart() || !selected.value) return
  const requestId = `utility-${props.market}-${selected.value.id}-${phone.value || 'card'}`
  const result = repositories.orders.checkout({ requestId, payment: 'qr' })
  if (!result.ok) { repositories.orders.clearCart(); error.value = 'ไม่สามารถสร้างรายการตัวอย่างได้'; return }
  submittedRequest.value = requestId
  notice.value = `สร้างรายการ ${result.value.id} แล้ว · รอดำเนินการ · ยังไม่มีรหัสหรือการเติมเงินจริง`
}
</script>

<template>
  <section class="v49-utility" :data-market="market" :data-page="page">
    <header class="v49-utility__hero">
      <div><p>SocialOne · Digital services</p><h1>{{ market === 'mobile' ? 'เติมเงินมือถือ' : 'บัตรเติมเงิน' }}</h1>
        <p>{{ market === 'mobile' ? 'เลือกบริการ กรอกเบอร์ และตรวจยอดก่อนสร้างรายการจำลอง' : 'เลือกแบรนด์และมูลค่า รหัสที่แสดงในภายหลังเป็นตัวอย่างที่ใช้ไม่ได้จริง' }}</p></div>
      <img :src="utilityBrands" alt="โลโก้บริการดิจิทัล">
    </header>

    <form class="v49-utility__layout" @submit.prevent="addToCart">
      <fieldset>
        <legend>{{ market === 'mobile' ? 'เลือกบริการและมูลค่า' : 'เลือกแบรนด์และมูลค่าบัตร' }}</legend>
        <label v-for="item in items" :key="item.id" class="v49-utility__option">
          <input v-model="selectedId" type="radio" name="v49-utility-product" :value="item.id">
          <span><strong>{{ item.title }}</strong><small>{{ item.description }}</small></span>
          <b>{{ money(item.priceMinor) }}</b>
        </label>
      </fieldset>
      <aside class="v49-utility__summary">
        <label v-if="market === 'mobile'">เครือข่าย
          <select v-model="network">
            <option value="AIS">AIS (ตัวอย่าง)</option>
            <option value="TRUE">TRUE (ตัวอย่าง)</option>
            <option value="DTAC">DTAC (ตัวอย่าง)</option>
          </select>
        </label>
        <label v-if="market === 'mobile'">เบอร์มือถือ
          <input v-model="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="12" placeholder="0812345678">
        </label>
        <dl><div><dt>รายการ</dt><dd>{{ selected?.title || '—' }}</dd></div><div><dt>ยอดรวม</dt><dd>{{ selected ? money(selected.priceMinor) : '—' }}</dd></div></dl>
        <p class="v49-utility__disclaimer">ข้อมูลและธุรกรรมในหน้านี้เป็น Mock Frontend ไม่มีการเรียก Provider หรือรับเงินจริง</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <p v-if="notice" role="status">{{ notice }}</p>
        <div class="v49-utility__actions">
          <button type="submit">เพิ่มลงตะกร้า</button>
          <LocaleLink v-if="router" to="/utilities/cart">ดูตะกร้าบริการดิจิทัล</LocaleLink>
          <button type="button" data-action="buy-now" @click="buyNow">ซื้อทันทีแบบจำลอง</button>
        </div>
      </aside>
    </form>
  </section>
</template>

<style scoped>
.v49-utility { display: grid; gap: 1rem; color: var(--ink); }
.v49-utility__hero { display: grid; grid-template-columns: minmax(0,1fr) minmax(12rem,28%); gap: 1rem; min-block-size: 10rem; padding: clamp(1rem,3vw,2rem); overflow: hidden; border: 1px solid var(--border); border-radius: 13px; background: linear-gradient(120deg,var(--surface-sunken),var(--surface)); }
.v49-utility__hero img { inline-size: 100%; block-size: 8rem; object-fit: cover; border-radius: 10px; }
.v49-utility__layout { display: grid; grid-template-columns: minmax(0,1.5fr) minmax(18rem,.7fr); gap: 1rem; align-items: start; }
.v49-utility fieldset,.v49-utility__summary { display: grid; gap: .75rem; margin: 0; padding: 1rem; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.v49-utility__summary { position: sticky; inset-block-start: 1rem; }
.v49-utility__option { display: grid; grid-template-columns: auto minmax(0,1fr) auto; gap: .7rem; align-items: center; min-block-size: 3.5rem; padding: .7rem; border: 1px solid var(--border); border-radius: 8px; }
.v49-utility__option:has(input:checked) { border-color: #3877b5; background: var(--surface-sunken); box-shadow: 0 0 0 2px #3877b526; }
.v49-utility__option span { display: grid; }.v49-utility__option small { color: var(--secondary); }
.v49-utility__summary label { display: grid; gap: .35rem; font-weight: 700; }
.v49-utility__summary input { min-block-size: 2.75rem; padding: .55rem .7rem; border: 1px solid var(--border); background: var(--surface); color: var(--ink); border-radius: 8px; font: inherit; }
.v49-utility__summary dl { margin: 0; }.v49-utility__summary dl div { display: flex; justify-content: space-between; gap: 1rem; padding-block: .45rem; border-block-end: 1px solid var(--border); }
.v49-utility__summary dd { margin: 0; font-weight: 800; }.v49-utility__disclaimer { color: #52667e; font-size: .9rem; }
.v49-utility__actions a { padding: .5rem; color: var(--link); text-align: center; }
.v49-utility__actions { display: grid; gap: .5rem; }.v49-utility__actions button { min-block-size: 2.75rem; border: 1px solid #205b9c; border-radius: 8px; color: #fff; background: #205b9c; font: inherit; font-weight: 800; }
.v49-utility__actions button:first-child { color: var(--ink); background: var(--surface); }
@media (max-width: 960px) { .v49-utility__layout { grid-template-columns: 1fr; }.v49-utility__summary { position: static; } }
@media (max-width: 640px) { .v49-utility__hero { grid-template-columns: 1fr; }.v49-utility__hero img { display: none; }.v49-utility__option { grid-template-columns: auto minmax(0,1fr); }.v49-utility__option > b { grid-column: 2; } }
</style>
