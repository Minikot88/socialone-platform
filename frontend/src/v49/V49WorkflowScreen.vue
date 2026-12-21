<script setup lang="ts">
import { computed, ref } from 'vue'
import { useV49MockStore } from './mock-store'
import type { V49Screen } from './screen-registry'

const props = defineProps<{ screen: V49Screen }>()
const store = useV49MockStore()
const uid = ref('')
const recipient = ref('')
const links = ref('')
const quantity = ref(1000)
const error = ref('')
const notice = ref('')
const completedRequest = ref('')
const marketItems = computed(() => store.repositories.catalog.list().filter(item => item.market === props.screen.section))
const money = (minor: number) => new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)

function gameSubmit() {
  error.value = ''; notice.value = ''
  if (!uid.value.trim()) { error.value = 'กรุณากรอก UID หรือรหัสผู้เล่น'; return }
  const result = store.repositories.orders.addToCart('game-pack-100', 1)
  if (!result.ok) { error.value = 'ไม่สามารถเพิ่มแพ็กเกจได้'; return }
  notice.value = 'เพิ่มแพ็กเกจตัวอย่างลงตะกร้าแล้ว'
}

function membershipSubmit() {
  error.value = ''; notice.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.value.trim())) { error.value = 'กรุณากรอกอีเมลผู้รับให้ถูกต้อง'; return }
  const result = store.repositories.orders.addToCart('membership-standard', 1)
  if (!result.ok) { error.value = 'แพ็กเกจไม่พร้อมใช้งาน'; return }
  notice.value = 'เพิ่มแพ็กเกจสมาชิกตัวอย่างลงตะกร้าแล้ว'
}

function socialSubmit() {
  if (completedRequest.value) return
  error.value = ''; notice.value = ''
  const urls = links.value.split(/\r?\n/).map(item => item.trim()).filter(Boolean)
  if (!urls.length || urls.some(value => { try { const url = new URL(value); return !['http:', 'https:'].includes(url.protocol) } catch { return true } })) {
    error.value = 'กรุณากรอก URL http หรือ https ที่ถูกต้อง อย่างน้อย 1 รายการ'; return
  }
  if (!Number.isInteger(quantity.value) || quantity.value < 100 || quantity.value > 100_000) {
    error.value = 'จำนวนต้องอยู่ระหว่าง 100 ถึง 100,000 หน่วย'; return
  }
  const units = Math.ceil(quantity.value / 1000) * urls.length
  const added = store.repositories.orders.addToCart('social-content-plan', units)
  if (!added.ok) { error.value = 'ไม่สามารถสร้างคำขอได้'; return }
  const requestId = `social-${props.screen.id}-${urls.join('|')}-${quantity.value}`
  const result = store.repositories.orders.checkout({ requestId, payment: 'wallet' })
  if (!result.ok) {
    store.repositories.orders.clearCart()
    error.value = result.code === 'insufficient_balance' ? 'เครดิตตัวอย่างไม่พอ กรุณาเติมเครดิต TEST' : 'ไม่สามารถสร้างคำขอได้'
    return
  }
  completedRequest.value = requestId
  notice.value = `สร้างคำขอ ${result.value.id} แล้ว · ยอด ${money(result.value.totalMinor)} บาท · หักเครดิตครั้งเดียว`
}
</script>

<template>
  <section class="v49-workflow" :data-screen-id="screen.id" :data-section="screen.section" :data-page="screen.page">
    <header><p>Screen {{ screen.id }} · Frontend mock</p><h1>{{ screen.title }}</h1><p lang="en">{{ screen.titleEn }}</p></header>

    <form v-if="screen.section === 'games' && ['details','review'].includes(screen.page)" @submit.prevent="gameSubmit">
      <label>UID / รหัสผู้เล่น<input v-model="uid" name="uid" autocomplete="off" placeholder="PLAYER-1024"></label>
      <label>แพ็กเกจ<select><option>100 เครดิต · ฿49.00</option></select></label>
      <button type="submit">เพิ่มลงตะกร้า</button>
    </form>

    <form v-else-if="screen.section === 'social' && screen.page === 'order'" @submit.prevent="socialSubmit">
      <label>URL คอนเทนต์ (หนึ่ง URL ต่อบรรทัด)<textarea v-model="links" rows="4" placeholder="https://example.test/content"></textarea></label>
      <label>จำนวนต่อ URL<input v-model.number="quantity" type="number" min="100" max="100000" step="100"></label>
      <p>ราคาอ้างอิงตัวอย่าง 199 บาท / 1,000 หน่วย / URL</p>
      <button type="submit" :disabled="!!completedRequest">สร้างคำขอและชำระด้วยเครดิต TEST</button>
    </form>

    <form v-else-if="screen.section === 'memberships' && ['details','catalog'].includes(screen.page)" @submit.prevent="membershipSubmit">
      <label>อีเมลผู้รับ<input v-model="recipient" name="recipient" type="email" autocomplete="off" placeholder="member@example.test"></label>
      <label>แพ็กเกจ<select><option>Standard 30 วัน · ฿99.00</option></select></label>
      <button type="submit">เพิ่มแพ็กเกจลงตะกร้า</button>
    </form>

    <div v-else class="v49-workflow__catalog">
      <article v-for="item in marketItems" :key="item.id"><h2>{{ item.title }}</h2><p>{{ item.description }}</p><strong>฿{{ money(item.priceMinor) }}</strong></article>
      <article v-if="!marketItems.length"><h2>{{ screen.title }}</h2><p>มุมมองนี้ใช้ข้อมูลตัวอย่างร่วมกับ workflow ของตลาด และไม่มีการส่งข้อมูลออกจาก Frontend</p></article>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.v49-workflow { display: grid; gap: 1rem; }.v49-workflow > header,.v49-workflow form,.v49-workflow__catalog article { padding: 1rem; border: 1px solid var(--v49-line,#dce5ef); border-radius: 10px; background: var(--v49-surface,#fff); }
.v49-workflow form { display: grid; gap: .75rem; max-inline-size: 48rem; }.v49-workflow label { display: grid; gap: .35rem; font-weight: 700; }.v49-workflow :is(input,select,textarea,button) { min-block-size: 2.75rem; padding: .55rem .7rem; border: 1px solid #b8c8d9; border-radius: 8px; font: inherit; }.v49-workflow button { color: #fff; background: #205b9c; font-weight: 800; }.v49-workflow__catalog { display: grid; grid-template-columns: repeat(auto-fit,minmax(14rem,1fr)); gap: .75rem; }
</style>
