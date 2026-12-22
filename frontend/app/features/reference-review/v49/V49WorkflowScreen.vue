<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { RouterLink, routerKey, routeLocationKey } from 'vue-router'
import { useV49MockStore } from './mock-store'
import type { V49Screen } from './screen-registry'
import marketGamesImg from '../../../assets/v49/socialone-market-games.webp'
import marketSocialImg from '../../../assets/v49/socialone-market-social.webp'
import gearAtlasImg from '../../../assets/v49/gear-atlas.png'
import membershipSketch from '../../../assets/v49/membership-brand-sketches.png'
import qrDemoImg from '../../../assets/v49/topup-demo-qr.png'

const props = defineProps<{ screen: V49Screen }>()
const router = inject(routerKey, null)
const route = inject(routeLocationKey, null)
const store = useV49MockStore()
const uid = ref('')
const selectedGameId = ref('game-pack-100')
const multiUidOpen = ref(false)
const extraUids = ref<string[]>([])
const newExtraUid = ref('')
const uidGuideGame = ref<'RoV' | 'VALORANT' | 'Free Fire'>('RoV')
const recipient = ref('')
const selectedMembershipId = ref('membership-standard')
const links = ref('')
const quantity = ref(1000)
const gameQuery = ref('')
const sellerMessage = ref('')
const reportReason = ref('ข้อมูลไม่ตรง')
const reportDetail = ref('')
const error = ref('')
const notice = ref('')
const completedRequest = ref('')
const detailScreens: Readonly<Record<string, number>> = { social: 15, accounts: 19, gear: 23, memberships: 27, games: 7 }
watch(() => route?.query.item, item => {
  if (typeof item !== 'string') return
  if (props.screen.section === 'games') selectedGameId.value = item
  if (props.screen.section === 'memberships') selectedMembershipId.value = item
}, { immediate: true })

const marketItems = computed(() => store.repositories.catalog.listPublished(props.screen.section as never))
const filteredGames = computed(() => {
  const q = gameQuery.value.trim().toLowerCase()
  return marketItems.value.filter(item => !q || `${item.title} ${item.description} ${item.category ?? ''}`.toLowerCase().includes(q))
})
const selectedGame = computed(() => marketItems.value.find(item => item.id === selectedGameId.value) ?? marketItems.value[0])
const socialOrders = computed(() => store.repositories.orders.list())
const money = (minor: number) => new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)

function addExtraUid() {
  const val = newExtraUid.value.trim()
  if (!val) return
  if (!extraUids.value.includes(val)) extraUids.value.push(val)
  newExtraUid.value = ''
}

function saveMultiUid() {
  addExtraUid()
  if (extraUids.value.length && !uid.value.trim()) uid.value = extraUids.value[0]!
  multiUidOpen.value = false
  notice.value = `บันทึก UID แล้ว (${extraUids.value.length} รายการเสริม)`
}

function gameSubmit() {
  error.value = ''; notice.value = ''
  const targetUid = uid.value.trim()
  if (!targetUid) { error.value = 'กรุณากรอก UID หรือรหัสผู้เล่น'; return }
  const count = Math.max(1, 1 + extraUids.value.filter(u => u !== targetUid).length)
  const item = selectedGame.value?.id || 'game-pack-100'
  const result = store.repositories.orders.addToCart(item, count, `UID: ${[targetUid, ...extraUids.value.filter(u => u !== targetUid)].join(', ')}`)
  if (!result.ok) { error.value = 'ไม่สามารถเพิ่มแพ็กเกจได้'; return }
  notice.value = `เพิ่มแพ็กเกจตัวอย่างลงตะกร้าแล้ว (${count} บัญชี)`
}

function membershipSubmit() {
  error.value = ''; notice.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.value.trim())) { error.value = 'กรุณากรอกอีเมลผู้รับให้ถูกต้อง'; return }
  const result = store.repositories.orders.addToCart(selectedMembershipId.value, 1, `Recipient: ${recipient.value.trim()}`)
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
  if (store.repositories.orders.cart().length) { error.value = 'กรุณาชำระหรือจัดการตะกร้าเดิมก่อนสร้างคำขอทันที'; return }
  const added = store.repositories.orders.addToCart('social-content-plan', units, `${urls.length} URLs`)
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

function submitSellerContact() {
  error.value = ''; notice.value = ''
  if (!sellerMessage.value.trim()) { error.value = 'กรุณากรอกข้อความถึงผู้ลงประกาศ'; return }
  notice.value = 'ส่งข้อความตัวอย่างถึงผู้ลงประกาศแล้ว (จำลองใน Frontend)'
  sellerMessage.value = ''
}

function submitListingReport() {
  error.value = ''; notice.value = ''
  if (!reportDetail.value.trim()) { error.value = 'กรุณาระบุรายละเอียดการรายงาน'; return }
  notice.value = `บันทึกรายงานตัวอย่าง (${reportReason.value}) แล้ว`
  reportDetail.value = ''
}
</script>

<template>
  <section class="v49-workflow" :data-screen-id="screen.id" :data-section="screen.section" :data-page="screen.page">
    <header v-if="screen.id !== 25" class="v49-workflow__hero">
      <div><p>Screen {{ screen.id }} · Frontend mock</p><h1>{{ screen.title }}</h1><p lang="en">{{ screen.titleEn }}</p></div>
      <img v-if="screen.section === 'games'" :src="marketGamesImg" alt="ตลาดเติมเกม SocialOne">
      <img v-else-if="screen.section === 'social'" :src="marketSocialImg" alt="บริการโซเชียล SocialOne">
      <img v-else-if="screen.section === 'gear'" :src="gearAtlasImg" alt="อุปกรณ์เกมมิ่ง SocialOne">
      <img v-else-if="screen.section === 'memberships'" :src="membershipSketch" alt="สมาชิกดิจิทัล SocialOne">
    </header>

    <!-- Store offer (#25) -->
    <article v-if="screen.id === 25" class="v49-workflow__offer">
      <h1>ข้อเสนอ คีย์บอร์ด Mechanical</h1>
      <dl><div><dt>ราคา</dt><dd>฿1,290.00</dd></div><div><dt>ร้านค้า</dt><dd>ยังไม่กำหนด</dd></div></dl>
      <p>ยังไม่ได้ตั้งค่าลิงก์ร้านค้า</p>
      <button type="button" @click="notice = 'กลับไปหน้ารายการข้อเสนอแล้ว'">กลับรายการ</button>
    </article>

    <!-- Game Catalog (#6) -->
    <div v-else-if="screen.id === 6" class="v49-workflow__panel">
      <label>ค้นหาเกม / แพ็กเกจ<input v-model="gameQuery" type="search" placeholder="RoV, VALORANT, Free Fire"></label>
      <div class="v49-workflow__catalog">
        <article v-for="item in filteredGames" :key="item.id">
          <small>{{ item.category }} · {{ item.meta?.mode }}</small>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
          <strong>฿{{ money(item.priceMinor) }}</strong>
          <component :is="router ? RouterLink : 'a'" :to="'/preview/v49/7'" :href="'/preview/v49/7'">เลือกแพ็กเกจ</component>
        </article>
      </div>
    </div>

    <!-- Game Detail & Top-up Review (#7, #9) -->
    <form v-else-if="screen.section === 'games' && ['details','review'].includes(screen.page)" @submit.prevent="gameSubmit">
      <label>เลือกเกม / แพ็กเกจ
        <select v-model="selectedGameId">
          <option v-for="item in marketItems" :key="item.id" :value="item.id">{{ item.title }} · ฿{{ money(item.priceMinor) }}</option>
        </select>
      </label>
      <label>UID / รหัสผู้เล่น<input v-model="uid" name="uid" autocomplete="off" placeholder="PLAYER-1024"></label>
      <div class="v49-workflow__row">
        <button type="button" data-action="open-multi-uid" @click="multiUidOpen = true">เพิ่มหลาย UID ({{ extraUids.length }})</button>
        <component :is="router ? RouterLink : 'a'" :to="'/preview/v49/8'" :href="'/preview/v49/8'">คู่มือค้นหา UID</component>
      </div>
      <p v-if="selectedGame?.openIdOnly" class="v49-workflow__note">รายการเติมผ่าน OpenID ไม่สามารถขอคืนเครดิตอัตโนมัติได้เมื่อส่งคำสั่งแล้ว</p>
      <div v-if="screen.id === 9" class="v49-workflow__qr">
        <img :src="qrDemoImg" alt="ตัวอย่าง QR จำลอง">
        <small>QR ตัวอย่างสำหรับตรวจสอบหน้าจอเท่านั้น ไม่ใช่รายการชำระเงินจริง</small>
      </div>
      <button type="submit">เพิ่มลงตะกร้า</button>
    </form>

    <!-- Multi-UID Modal (fixes V49 QA issue) -->
    <div v-if="multiUidOpen" class="v49-modal" role="dialog" aria-modal="true" aria-label="เพิ่มหลาย UID" @keydown.esc="multiUidOpen = false">
      <div class="v49-modal__box">
        <h2>จัดการหลาย UID</h2>
        <div class="v49-workflow__row">
          <input v-model="newExtraUid" aria-label="UID เพิ่มเติม" placeholder="กรอก UID เพิ่มเติม" @keydown.enter.prevent="addExtraUid">
          <button type="button" @click="addExtraUid">เพิ่ม</button>
        </div>
        <ul><li v-for="u in extraUids" :key="u">{{ u }} <button type="button" @click="extraUids = extraUids.filter(x => x !== u)">ลบ</button></li></ul>
        <div class="v49-workflow__row">
          <button type="button" data-action="save-multi-uid" @click="saveMultiUid">บันทึกและปิด</button>
          <button type="button" data-action="close-multi-uid" @click="multiUidOpen = false">ปิด</button>
        </div>
      </div>
    </div>

    <!-- UID Guide (#8) -->
    <article v-else-if="screen.id === 8" class="v49-workflow__panel">
      <div class="v49-workflow__row">
        <button v-for="g in (['RoV', 'VALORANT', 'Free Fire'] as const)" :key="g" type="button" @click="uidGuideGame = g">{{ g }}</button>
      </div>
      <h2>วิธีดู UID ของ {{ uidGuideGame }}</h2>
      <ol>
        <li>เปิดเกม {{ uidGuideGame }} และเข้าสู่หน้าโปรไฟล์ผู้เล่น</li>
        <li>คัดลอกรหัส UID / Riot ID และตรวจตัวเลขให้ครบก่อนยืนยัน</li>
      </ol>
      <component :is="router ? RouterLink : 'a'" :to="'/preview/v49/7'" :href="'/preview/v49/7'">กลับไปหน้าเลือกแพ็กเกจ</component>
    </article>

    <!-- Social Order (#16) & History (#17) -->
    <form v-else-if="screen.section === 'social' && screen.page === 'order'" @submit.prevent="socialSubmit">
      <label>URL คอนเทนต์ (หนึ่ง URL ต่อบรรทัด)<textarea v-model="links" rows="4" placeholder="https://example.test/content"></textarea></label>
      <label>จำนวนต่อ URL<input v-model.number="quantity" type="number" min="100" max="100000" step="100"></label>
      <p>ราคาอ้างอิงตัวอย่าง 199 บาท / 1,000 หน่วย / URL</p>
      <button type="submit" :disabled="!!completedRequest">สร้างคำขอและชำระด้วยเครดิต TEST</button>
    </form>

    <div v-else-if="screen.id === 17" class="v49-workflow__panel">
      <h2>ประวัติคำขอบริการโซเชียล ({{ socialOrders.length }})</h2>
      <p v-if="!socialOrders.length">ยังไม่มีรายการ — สามารถสร้างคำขอตัวอย่างได้ที่หน้า #16</p>
      <ul v-else><li v-for="ord in socialOrders" :key="ord.id">{{ ord.id }} · ฿{{ money(ord.totalMinor) }} · {{ ord.status }}</li></ul>
    </div>

    <!-- Account Marketplace Contact (#20) & Report (#21) -->
    <form v-else-if="screen.id === 20" @submit.prevent="submitSellerContact">
      <label>ข้อความถึงผู้ลงประกาศ<textarea v-model="sellerMessage" rows="4" placeholder="สอบถามรายละเอียดบัญชีตัวอย่าง"></textarea></label>
      <button type="submit">ส่งข้อความตัวอย่าง</button>
    </form>

    <form v-else-if="screen.id === 21" @submit.prevent="submitListingReport">
      <label>เหตุผลในการรายงาน<select v-model="reportReason"><option>ข้อมูลไม่ตรง</option><option>สงสัยบัญชีไม่ปลอดภัย</option><option>อื่น ๆ</option></select></label>
      <label>รายละเอียดเพิ่มเติม<textarea v-model="reportDetail" rows="4" placeholder="ระบุเหตุผลตัวอย่าง"></textarea></label>
      <button type="submit">ส่งรายงานตัวอย่าง</button>
    </form>

    <!-- Gear Compare (#24) & Store Offers (#25) -->
    <div v-else-if="screen.id === 24 || screen.id === 25" class="v49-workflow__panel">
      <table>
        <thead><tr><th>สินค้า</th><th>หมวด</th><th>ราคา</th><th>รายละเอียด / ร้านค้าพันธมิตร</th></tr></thead>
        <tbody>
          <tr v-for="item in marketItems" :key="item.id">
            <td>{{ item.title }}</td><td>{{ item.category }}</td><td>฿{{ money(item.priceMinor) }}</td>
            <td>{{ item.meta?.partner || item.meta?.connection || item.description }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Membership Detail (#27) & Catalog (#26) & Compare (#28) -->
    <form v-else-if="screen.section === 'memberships' && ['details','catalog'].includes(screen.page)" @submit.prevent="membershipSubmit">
      <label>อีเมลผู้รับ<input v-model="recipient" name="recipient" type="email" autocomplete="off" placeholder="member@example.test"></label>
      <label>แพ็กเกจ
        <select v-model="selectedMembershipId">
          <option v-for="item in marketItems" :key="item.id" :value="item.id">{{ item.title }} · ฿{{ money(item.priceMinor) }}</option>
        </select>
      </label>
      <button type="submit">เพิ่มแพ็กเกจลงตะกร้า</button>
    </form>

    <div v-else class="v49-workflow__catalog">
      <article v-for="item in marketItems.filter(entry => !route?.query.item || entry.id === route.query.item)" :key="item.id">
        <small>{{ item.category || item.market }}</small>
        <h2>{{ item.title }}</h2>
        <p>{{ item.description }}</p>
        <p v-if="item.meta"><small v-for="(v, k) in item.meta" :key="k">{{ k }}: {{ v }} · </small></p>
        <strong>฿{{ money(item.priceMinor) }}</strong>
        <component v-if="detailScreens[screen.section] && screen.id !== detailScreens[screen.section]" :is="router ? RouterLink : 'a'" :to="{ path: `/preview/v49/${detailScreens[screen.section]}`, query: { item: item.id } }" :href="`/preview/v49/${detailScreens[screen.section]}?item=${encodeURIComponent(item.id)}`">ดูรายละเอียด</component>
        <component v-if="screen.id === 15 || screen.id === 19 || screen.id === 23" :is="router ? RouterLink : 'a'" :to="`/preview/v49/${screen.id === 15 ? 16 : screen.id === 19 ? 20 : 24}`" :href="`/preview/v49/${screen.id === 15 ? 16 : screen.id === 19 ? 20 : 24}`">{{ screen.id === 15 ? 'สร้างคำขอบริการ' : screen.id === 19 ? 'ติดต่อผู้ลงประกาศ' : 'เปรียบเทียบสินค้า' }}</component>
        <component v-if="screen.id === 19" :is="router ? RouterLink : 'a'" :to="'/preview/v49/21'" :href="'/preview/v49/21'">รายงานประกาศ</component>
      </article>
      <article v-if="!marketItems.length"><h2>{{ screen.title }}</h2><p>มุมมองนี้ใช้ข้อมูลตัวอย่างร่วมกับ workflow ของตลาด และไม่มีการส่งข้อมูลออกจาก Frontend</p></article>
    </div>

    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.v49-workflow { display: grid; gap: 1rem; }
.v49-workflow__hero { display: grid; grid-template-columns: minmax(0,1fr) minmax(10rem, 16rem); gap: 1rem; align-items: center; padding: 1rem; border: 1px solid var(--v49-line,#dce5ef); border-radius: 10px; background: var(--v49-surface,#fff); }
.v49-workflow__hero img { inline-size: 100%; block-size: 8rem; object-fit: cover; border-radius: 8px; }
.v49-workflow form, .v49-workflow__panel, .v49-workflow__catalog article { display: grid; gap: .75rem; min-inline-size: 0; overflow-x: auto; padding: 1rem; border: 1px solid var(--v49-line,#dce5ef); border-radius: 10px; background: var(--v49-surface,#fff); }
.v49-workflow__offer { display: grid; gap: .75rem; padding: 1rem; border: 1px solid var(--v49-line,#dce5ef); border-radius: 10px; background: var(--v49-surface,#fff); }.v49-workflow__offer h1 { margin: 0; font-size: 1.35rem; }.v49-workflow__offer dl { display: grid; margin: 0; }.v49-workflow__offer dl > div { display: flex; justify-content: space-between; gap: 1rem; padding-block: .7rem; border-block-end: 1px solid var(--v49-line,#dce5ef); }.v49-workflow__offer dd { margin: 0; font-weight: 800; }.v49-workflow__offer p { margin: 0; padding: .55rem .75rem; border-inline-start: 3px solid #4f9be6; border-radius: 6px; color: var(--v49-sub,#52667e); background: var(--v49-surface-soft,#eaf2fb); }.v49-workflow__offer button { inline-size: fit-content; }
.v49-workflow form { max-inline-size: 48rem; }
.v49-workflow label { display: grid; gap: .35rem; font-weight: 700; }
.v49-workflow :is(input,select,textarea,button) { min-block-size: 2.75rem; padding: .55rem .7rem; border: 1px solid var(--v49-control-line,#b8c8d9); border-radius: 8px; font: inherit; }
.v49-workflow button { color: #fff; background: #205b9c; font-weight: 800; }
.v49-workflow__row { display: flex; flex-wrap: wrap; gap: .6rem; align-items: center; }
.v49-workflow__note { color: var(--v49-sub,#52667e); font-size: .9rem; }
.v49-workflow__qr { display: grid; gap: .4rem; justify-items: start; }
.v49-workflow__qr img { inline-size: 8rem; block-size: 8rem; border-radius: 8px; border: 1px solid var(--v49-line,#dce5ef); }
.v49-workflow__catalog { display: grid; grid-template-columns: repeat(auto-fit,minmax(14rem,1fr)); gap: .75rem; }
.v49-workflow table { inline-size: 100%; border-collapse: collapse; }
.v49-workflow :is(th,td) { padding: .6rem; border-block-end: 1px solid var(--v49-line,#dce5ef); text-align: start; }
.v49-modal { position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; padding: 1rem; background: #09132299; }
.v49-modal__box { display: grid; gap: .75rem; inline-size: min(100%, 28rem); padding: 1.25rem; border-radius: 12px; background: var(--v49-surface,#fff); color: var(--v49-text,#172c46); border: 1px solid var(--v49-line,#dce5ef); }
@media (max-width: 640px) { .v49-workflow__hero { grid-template-columns: 1fr; } }
</style>
