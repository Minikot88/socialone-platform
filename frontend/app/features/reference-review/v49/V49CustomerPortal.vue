<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useV49MockStore } from './mock-store'
import type { V49Screen } from './screen-registry'
import authHeroImg from '../../../assets/v49/fantasy-hero.webp'
import socialOneLogo from '../../../assets/v49/socialone-logo-dark.png'
import qrDemoImg from '../../../assets/v49/topup-demo-qr.png'
import activityRov from '../../../assets/v49/activity-rov-skin.webp'

const props = defineProps<{ screen: V49Screen }>()
const store = useV49MockStore()
const email = ref(store.repositories.customer.auth().email)
const otp = ref('123456')
const depositAmount = ref(200)
const paymentMethod = ref<'wallet' | 'qr'>('wallet')
const contactName = ref('')
const contactMsg = ref('')
const openFaq = ref<number | null>(0)
const notice = ref('')
const error = ref('')

const balance = computed(() => store.repositories.wallet.balanceMinor())
const cart = computed(() => store.repositories.orders.cart())
const orders = computed(() => store.repositories.orders.list())
const transactions = computed(() => store.repositories.wallet.transactions())
const tickets = computed(() => store.repositories.support.list())
const notifications = computed(() => store.repositories.customer.notifications())
const coupons = computed(() => store.repositories.customer.coupons())
const loyalty = computed(() => store.repositories.customer.loyalty())
const favorites = computed(() => store.repositories.customer.favorites().map(id => store.repositories.catalog.find(id)).filter(Boolean))
const money = (minor: number) => `฿${(minor / 100).toFixed(2)}`
const quickAccountLinks = [
  ['กระเป๋าเงิน', 45], ['ประวัติคำสั่งซื้อ', 50], ['รายการโปรด', 38],
  ['การแจ้งเตือน', 40], ['คะแนนสะสมและสิทธิพิเศษ', 41], ['คูปองของฉัน', 42],
  ['แนะนำเพื่อน', 43], ['เช็กอินรายวัน', 44], ['คำร้องของฉัน', 63],
] as const

function submitAuth() {
  error.value = ''; notice.value = ''
  if (!email.value.trim()) { error.value = 'กรุณากรอกอีเมล'; return }
  store.repositories.customer.login(email.value, 'customer')
  notice.value = `ดำเนินการ ${props.screen.title} แบบจำลองสำเร็จ (${email.value})`
}

function depositMock() {
  error.value = ''; notice.value = ''
  const minor = Math.round(depositAmount.value * 100)
  const res = store.repositories.wallet.credit(minor, `deposit-${Date.now()}`, 'เติมเครดิต TEST')
  if (!res.ok) { error.value = 'จำนวนเครดิตไม่ถูกต้อง'; return }
  notice.value = `เติมเครดิต TEST ${money(minor)} สำเร็จ (ยอดคงเหลือ ${money(res.value.balanceMinor)})`
}

function checkoutCart() {
  error.value = ''; notice.value = ''
  const res = store.repositories.orders.checkout({ requestId: `cart-${Date.now()}`, payment: paymentMethod.value })
  if (!res.ok) {
    error.value = res.code === 'empty_cart' ? 'ตะกร้าว่าง' : res.code === 'insufficient_balance' ? 'เครดิต TEST ไม่เพียงพอ' : 'ไม่สามารถชำระเงินได้'
    return
  }
  notice.value = `สร้างคำสั่งซื้อ ${res.value.id} (${res.value.status}) แล้ว`
}

function completeMockOrder(orderId: string) {
  store.repositories.orders.advanceStatus(orderId, 'completed')
  notice.value = `อัปเดต ${orderId} เป็นสำเร็จ พร้อมแสดงใบเสร็จตัวอย่าง`
}

function refundMockOrder(orderId: string) {
  error.value = ''; notice.value = ''
  const res = store.repositories.orders.requestRefund(orderId)
  if (!res.ok) {
    error.value = res.code === 'openid_no_refund' ? 'รายการเติมเกมผ่าน OpenID ไม่สามารถขอคืนเครดิตอัตโนมัติได้' : 'ไม่สามารถขอคืนเครดิตได้'
    return
  }
  notice.value = `คืนเครดิตจำลองสำหรับ ${orderId} แล้ว`
}

function doCheckIn() {
  const res = store.repositories.customer.checkIn()
  notice.value = res.ok ? `เช็กอินสำเร็จ +25 คะแนน (รวม ${res.points})` : 'วันนี้เช็กอินรับคะแนนตัวอย่างแล้ว'
}
</script>

<template>
  <section class="v49-portal v49-user-panel" :data-screen-id="screen.id">
    <!-- Auth (#29-#34) -->
    <div v-if="screen.id >= 29 && screen.id <= 34" class="v49-portal__auth">
      <aside class="v49-portal__auth-art">
        <img :src="authHeroImg" alt="ตัวละครแฟนตาซี SocialOne">
        <div>
          <img :src="socialOneLogo" class="v49-portal__auth-logo" alt="SocialOne">
          <h1>{{ screen.id === 29 ? 'เข้าสู่ระบบ SocialOne' : screen.title }}</h1>
          <p>ศูนย์รวมบริการเกมและดิจิทัล<br>ครบทั้ง 7 ตลาดในที่เดียว</p>
          <ul><li>ขั้นตอนเรียบง่าย</li><li>บริการหลากหลาย</li><li>โหมดทดสอบ</li></ul>
        </div>
      </aside>
      <form @submit.prevent="submitAuth">
        <strong class="v49-portal__auth-wordmark">SocialOne</strong>
        <h2>{{ screen.title }}</h2>
        <label>อีเมล<input v-model="email" type="email" placeholder="อีเมล" autocomplete="off"></label>
        <label v-if="[29,30,32].includes(screen.id)">รหัสผ่าน<input type="password" placeholder="รหัสผ่าน" value="sample-only" readonly autocomplete="off"></label>
        <label v-if="screen.id === 33 || screen.id === 34">รหัสยืนยัน 6 หลัก<input v-model="otp" maxlength="6" inputmode="numeric"></label>
        <div v-if="screen.id === 29" class="v49-portal__auth-options"><label><input type="checkbox"> จดจำฉัน</label><RouterLink to="/preview/v49/31">ลืมรหัสผ่าน?</RouterLink></div>
        <button type="submit">{{ screen.title }}</button>
        <p v-if="screen.id === 29">ยังไม่มีบัญชี? <RouterLink to="/preview/v49/30">สมัครสมาชิก</RouterLink></p>
        <p class="v49-portal__auth-safe">♢ ต้นแบบ UI — ไม่สร้างบัญชีหรือส่งรหัสผ่านจริง</p>
      </form>
    </div>

    <!-- Customer Dashboard (#36) -->
    <div v-else-if="screen.id === 36" class="v49-dashboard">
      <header class="v49-dashboard__title"><span aria-hidden="true">♙</span><div><h1>ภาพรวมบัญชีลูกค้า</h1><p>Customer Dashboard</p></div></header>
      <section class="v49-dashboard__hero">
        <div><h2>สวัสดี สมาชิก SocialOne</h2><p>บัญชีและรายการของคุณ</p><button type="button" @click="notice = 'เปิดทางลัดจัดการบัญชีแล้ว'">จัดการบัญชี</button></div>
        <div class="v49-dashboard__orb" aria-hidden="true"><span></span></div>
      </section>
      <section><h2 class="v49-dashboard__section-title">◆ ภาพรวมของฉัน</h2><div class="v49-dashboard__stats"><article><strong>เครดิตทดสอบ</strong><b>฿0.00</b><small>ข้อมูลตัวอย่าง</small></article><article><strong>รายการในตะกร้า</strong><b>0</b><small>ข้อมูลตัวอย่าง</small></article><article><strong>รายการโปรด</strong><b>0</b><small>ข้อมูลตัวอย่าง</small></article></div></section>
      <section><h2 class="v49-dashboard__section-title">◆ ทางลัดบัญชี</h2><div class="v49-dashboard__links"><RouterLink v-for="item in quickAccountLinks" :key="item[1]" :to="`/preview/v49/${item[1]}`">{{ item[0] }}</RouterLink></div></section>
    </div>

    <!-- Account / Favorites / Recent (#37-#39) -->
    <div v-else-if="screen.id >= 37 && screen.id <= 39" class="v49-portal__grid">
      <article class="v49-portal__card">
        <h3>ยอดเครดิต TEST</h3>
        <strong>{{ money(balance) }}</strong>
        <RouterLink to="/preview/v49/46">เติมเครดิต TEST</RouterLink>
        <button type="button" @click="notice = `อัปเดตข้อมูลบัญชีตัวอย่าง (${money(balance)}) แล้ว`">อัปเดตข้อมูลบัญชี</button>
      </article>
      <article class="v49-portal__card">
        <h3>คะแนนสะสม &amp; VIP</h3>
        <strong>{{ loyalty.points }} คะแนน ({{ loyalty.tier }})</strong>
        <RouterLink to="/preview/v49/44">เช็กอินรายวัน</RouterLink>
      </article>
      <article class="v49-portal__card">
        <h3>รายการโปรด ({{ favorites.length }})</h3>
        <ul><li v-for="fav in favorites" :key="fav!.id">{{ fav!.title }} — {{ money(fav!.priceMinor) }}</li></ul>
      </article>
    </div>

    <!-- Notifications (#40) -->
    <div v-else-if="screen.id === 40" class="v49-portal__stack">
      <article v-for="n in notifications" :key="n.id" class="v49-portal__card">
        <small>{{ n.category }} · {{ n.read ? 'อ่านแล้ว' : 'ใหม่' }}</small>
        <h3>{{ n.title }}</h3>
        <p>{{ n.detail }}</p>
        <button v-if="!n.read" type="button" @click="store.repositories.customer.markNotificationRead(n.id); notice = `อ่านการแจ้งเตือน ${n.id} แล้ว`">ทำเครื่องหมายว่าอ่านแล้ว</button>
      </article>
    </div>

    <!-- Loyalty / Coupons / Referral / Daily Check-in (#41-#44) -->
    <div v-else-if="screen.id >= 41 && screen.id <= 44" class="v49-portal__grid">
      <article class="v49-portal__card">
        <h3>เช็กอินรายวัน &amp; คะแนน</h3>
        <p>คะแนนสะสม: <strong>{{ loyalty.points }}</strong></p>
        <button type="button" @click="doCheckIn">{{ loyalty.checkedInToday ? 'เช็กอินแล้ววันนี้' : 'กดเช็กอิน +25 คะแนน' }}</button>
      </article>
      <article v-for="c in coupons" :key="c.code" class="v49-portal__card">
        <strong>{{ c.code }}</strong>
        <p>{{ c.title }} (ขั้นต่ำ {{ money(c.minSpendMinor) }})</p>
        <button type="button" @click="store.repositories.customer.claimCoupon(c.code)">{{ c.claimed ? 'เก็บแล้ว ✓' : 'เก็บคูปองตัวอย่าง' }}</button>
      </article>
    </div>

    <!-- Wallet / Deposit / Payment (#45-#47) -->
    <div v-else-if="screen.id >= 45 && screen.id <= 47" class="v49-portal__grid">
      <form class="v49-portal__card" @submit.prevent="depositMock">
        <h3>กระเป๋าเครดิต TEST: {{ money(balance) }}</h3>
        <label>จำนวนเติมเครดิตตัวอย่าง (บาท)<input v-model.number="depositAmount" type="number" min="10" max="50000"></label>
        <img :src="qrDemoImg" alt="QR จำลอง" class="v49-portal__qr">
        <button type="submit">เติมเครดิต TEST จำลอง</button>
      </form>
      <article class="v49-portal__card">
        <h3>ธุรกรรมล่าสุด ({{ transactions.length }})</h3>
        <ul><li v-for="tx in transactions" :key="tx.id">{{ tx.id }} · {{ tx.type }} · {{ money(tx.amountMinor) }}</li></ul>
      </article>
    </div>

    <!-- Shopping Cart & Checkout (#48-#49) -->
    <div v-else-if="screen.id === 48 || screen.id === 49" class="v49-portal__stack">
      <article class="v49-portal__card">
        <h3>ตะกร้าสินค้า ({{ cart.length }} รายการ)</h3>
        <p v-if="!cart.length">ยังไม่มีสินค้าในตะกร้า — เลือกสินค้าจากหน้าเติมเกม มือถือ หรือบัตรเติมเงิน</p>
        <ul v-else><li v-for="line in cart" :key="line.itemId">{{ line.itemId }} × {{ line.quantity }} = {{ money(line.unitPriceMinor * line.quantity) }}</li></ul>
        <label>วิธีชำระจำลอง
          <select v-model="paymentMethod">
            <option value="wallet">เครดิต TEST ({{ money(balance) }})</option>
            <option value="qr">QR ตัวอย่าง</option>
          </select>
        </label>
        <div class="v49-portal__row">
          <button type="button" @click="store.repositories.orders.addToCart('game-pack-100', 1); notice = 'เพิ่มสินค้าตัวอย่างลงตะกร้าเพื่อทดสอบแล้ว'">เพิ่มสินค้าตัวอย่าง</button>
          <button type="button" @click="checkoutCart">ยืนยันคำสั่งซื้อจำลอง</button>
          <button type="button" @click="store.repositories.orders.clearCart(); notice = 'ล้างตะกร้าจำลองแล้ว'">ล้างตะกร้า</button>
        </div>
      </article>
    </div>

    <!-- Order History / Tracking / Transactions / Refunds (#50-#53) -->
    <div v-else-if="screen.id >= 50 && screen.id <= 53" class="v49-portal__stack">
      <article v-if="!orders.length && screen.id !== 52" class="v49-portal__card">
        <p>ยังไม่มีคำสั่งซื้อจำลองในเซสชันนี้</p>
        <button type="button" @click="notice = 'ตรวจสอบประวัติคำสั่งซื้อล่าสุดแล้ว (0 รายการ)'">รีเฟรชรายการคำสั่งซื้อ</button>
        <RouterLink to="/preview/v49/107">ทดลองสร้างรายการ</RouterLink>
      </article>
      <article v-for="ord in orders" :key="ord.id" class="v49-portal__card">
        <strong>{{ ord.id }} · {{ ord.status }} · {{ money(ord.totalMinor) }}</strong>
        <small>วิธีชำระ: {{ ord.payment }} · {{ ord.createdAt }}</small>
        <p v-if="ord.receiptAvailable" class="v49-portal__receipt">ใบเสร็จตัวอย่าง (Non-Financial Mock Receipt): {{ ord.id }} · ชำระสำเร็จ</p>
        <div class="v49-portal__row">
          <button v-if="ord.status !== 'completed'" type="button" @click="completeMockOrder(ord.id)">จำลองดำเนินการสำเร็จ</button>
          <button type="button" @click="refundMockOrder(ord.id)">ขอคืนเครดิตตัวอย่าง</button>
        </div>
      </article>
      <article v-if="screen.id === 52" class="v49-portal__card">
        <h3>ประวัติธุรกรรมกระเป๋าเงิน ({{ transactions.length }})</h3>
        <ul><li v-for="tx in transactions" :key="tx.id">{{ tx.id }} · {{ tx.type }} · {{ money(tx.amountMinor) }} · คงเหลือ {{ money(tx.balanceMinor) }}</li></ul>
        <button type="button" @click="notice = `ตรวจสอบธุรกรรมทั้งหมด ${transactions.length} รายการแล้ว`">รีเฟรชประวัติธุรกรรม</button>
      </article>
    </div>

    <!-- Support Tickets & Conversation (#63, #65) -->
    <div v-else-if="screen.id === 63 || screen.id === 65" class="v49-portal__stack">
      <div class="v49-portal__row">
        <button type="button" @click="notice = `โหลดรายการคำร้องทั้งหมด ${tickets.length} รายการแล้ว`">อัปเดตสถานะคำร้อง</button>
        <RouterLink to="/preview/v49/64">สร้างคำร้องใหม่ (#64)</RouterLink>
      </div>
      <article v-for="t in tickets" :key="t.id" class="v49-portal__card">
        <strong>{{ t.id }} · {{ t.subject }} ({{ t.status }})</strong>
        <p>{{ t.detail }}</p>
        <small v-if="t.attachment">ไฟล์แนบ: {{ t.attachment.name }} ({{ t.attachment.status }})</small>
      </article>
    </div>

    <!-- News / Skins / Events lists (#54, #56, #58) -->
    <div v-else-if="[54,56,58].includes(screen.id)" class="v49-stories">
      <header><h1>{{ screen.title }}</h1><p>{{ screen.titleEn }}</p></header>
      <div class="v49-stories__toolbar"><input type="search" aria-label="ค้นหารายการ" placeholder="ค้นหารายการ"><select aria-label="เรียงลำดับ"><option>ล่าสุด</option><option>ยอดนิยม</option></select><button type="button" @click="notice = 'แสดงทุกรายการแล้ว'">ทั้งหมด</button><button type="button" @click="notice = 'แสดงรายการแนะนำแล้ว'">แนะนำ</button></div>
      <div class="v49-stories__grid">
        <article v-for="title in (screen.id === 56 ? ['สกินตัวอย่าง A','สกินตัวอย่าง B','ไอเทมกิจกรรม'] : screen.id === 54 ? ['ข่าวอัปเดตเกม','แพตช์ใหม่ประจำเดือน','เคล็ดลับผู้เล่น'] : ['กิจกรรม RoV','สนามอีสปอร์ต','เช็กอินรับรางวัล'])" :key="title">
          <div class="v49-stories__media" :class="{ 'v49-stories__media--image': screen.id !== 56 }"><img v-if="screen.id !== 56" :src="activityRov" alt=""><strong v-else>{{ title }}</strong><small>SOCIALONE</small></div>
          <h2>{{ title }}</h2><p>รายละเอียดและข้อมูลตัวอย่าง</p><div><button type="button" @click="notice = `เปิด ${title} แล้ว`">ดูรายละเอียด</button><button type="button" :aria-label="`บันทึก ${title}`">♡</button></div>
        </article>
      </div>
    </div>

    <!-- Story details and calendar (#55, #57, #59, #60) -->
    <div v-else-if="screen.id >= 54 && screen.id <= 60" class="v49-story-detail">
      <article><img :src="activityRov" alt="ภาพข่าวและสกินตัวอย่าง"><h1>{{ screen.title }}</h1><p>รวมข่าวสารเกม สกินใหม่ และตารางกิจกรรมประจำเดือนสำหรับ SocialOne Marketplace</p><button type="button" @click="notice = `เปิดอ่าน ${screen.title} แล้ว`">อ่านต่อ</button><RouterLink to="/preview/v49/58">ดูกิจกรรมทั้งหมด</RouterLink></article>
    </div>

    <!-- Help / FAQ / About / Contact / Policies (#61-#62, #66-#71) -->
    <div v-else class="v49-portal__stack">
      <article v-if="screen.id === 61 || screen.id === 62" class="v49-portal__card">
        <h3>คำถามที่พบบ่อย (FAQ)</h3>
        <div v-for="(q, idx) in ['เติมเกมใช้เวลากี่นาที?', 'ทำไมรายการ OpenID คืนเครดิตไม่ได้?', 'ข้อมูลในหน้า Preview เป็นของจริงหรือไม่?']" :key="q">
          <button type="button" @click="openFaq = openFaq === idx ? null : idx; notice = `แสดงคำตอบสำหรับ: ${q}`">{{ q }}</button>
          <p v-if="openFaq === idx">คำตอบตัวอย่าง: รายการทั้งหมดใน V49 Preview ใช้ Mock Store ภายในเบราว์เซอร์เท่านั้น ไม่มีการเชื่อมต่อระบบชำระเงินจริง</p>
        </div>
      </article>
      <form v-else-if="screen.id === 67" class="v49-portal__card" @submit.prevent="notice = 'ส่งข้อความติดต่อตัวอย่างแล้ว'">
        <h3>ติดต่อเรา (จำลอง)</h3>
        <label>ชื่อผู้ติดต่อ<input v-model="contactName" required></label>
        <label>ข้อความ<textarea v-model="contactMsg" rows="4" required></textarea></label>
        <button type="submit">ส่งข้อความ</button>
      </form>
      <article v-else class="v49-portal__card">
        <h2>{{ screen.title }}</h2>
        <p>เอกสารและนโยบายตัวอย่างสำหรับ SocialOne Marketplace V49 (Frontend-only)</p>
        <button type="button" @click="notice = `รับทราบเอกสาร ${screen.title} แล้ว`">รับทราบเอกสารตัวอย่าง</button>
      </article>
    </div>

    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.v49-portal { display: grid; gap: 1rem; }
.v49-portal__auth { display: grid; grid-template-columns: 1.04fr .96fr; min-block-size: 33.6rem; overflow: hidden; border: 1px solid var(--v49-line); border-radius: 12px; background: var(--v49-surface); }
.v49-portal__auth-art { position: relative; min-block-size: 33.6rem; overflow: hidden; color: #fff; background: #0c2442; }
.v49-portal__auth-art > img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: 71% center; }
.v49-portal__auth-art::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg,#0b2c50e8 0%,#0b2c5099 46%,#0b2c5020); }
.v49-portal__auth-art > div { position: relative; z-index: 1; display: grid; align-content: center; gap: 1rem; min-block-size: 100%; padding: 2.25rem; }
.v49-portal__auth-logo { inline-size: 11.5rem; block-size: auto; }
.v49-portal__auth-art h1 { max-inline-size: 28rem; margin: .5rem 0 0; font-size: clamp(2.5rem,4vw,4rem); line-height: 1.05; }
.v49-portal__auth-art p { font-size: 1.15rem; font-weight: 700; }
.v49-portal__auth-art ul { display: grid; gap: .75rem; padding: 0; list-style: none; font-weight: 800; }
.v49-portal__auth-art li::before { content: '◇'; margin-inline-end: .8rem; color: #a9d4ff; }
.v49-portal__auth form { display: grid; align-content: center; gap: .75rem; max-inline-size: 29rem; inline-size: 100%; margin: auto; padding: 2rem; }
.v49-portal__auth form h2 { margin: 1rem 0 .25rem; font-size: 1.75rem; }
.v49-portal__auth-wordmark { font-size: 1.45rem; }
.v49-portal__auth-options { display: flex; align-items: center; justify-content: space-between; }
.v49-portal__auth-options label { display: flex; grid-auto-flow: column; align-items: center; gap: .45rem; }
.v49-portal__auth-options input { inline-size: 1.15rem; min-block-size: 1.15rem; }
.v49-portal__auth-safe { margin-block-start: 1rem; color: var(--v49-sub); font-size: .88rem; }
.v49-portal__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: .75rem; }
.v49-portal__stack { display: grid; gap: .75rem; }
.v49-dashboard { display: grid; gap: .75rem; }
.v49-dashboard__title { display: flex; align-items: center; gap: .9rem; padding: 1rem; border: 1px solid var(--v49-line); border-radius: 12px; background: linear-gradient(90deg,var(--v49-surface),var(--v49-surface-soft)); }
.v49-dashboard__title > span { display: grid; place-items: center; inline-size: 2.5rem; block-size: 2.5rem; border: 1px solid var(--v49-line); border-radius: 9px; color: var(--v49-primary); background: var(--v49-surface); font-size: 1.35rem; }
.v49-dashboard__title :is(h1,p) { margin: 0; }.v49-dashboard__title h1 { font-size: 1.65rem; }
.v49-dashboard__hero { display: grid; grid-template-columns: 1.2fr .8fr; align-items: center; min-block-size: 15.6rem; padding: 2.15rem; border-radius: 15px; color: #fff; background: linear-gradient(110deg,#173758,#3d6f9e); }
.v49-dashboard__hero h2 { margin: 0 0 .5rem; font-size: 2.2rem; }.v49-dashboard__hero button { display: inline-flex; margin-block-start: .75rem; padding: .55rem .85rem; border: 0; border-radius: 8px; color: #205b9c; background: #fff; font-weight: 800; }
.v49-dashboard__orb { display: grid; place-items: center; block-size: 11.4rem; border: 1px solid #ffffff33; border-radius: 13px; background: radial-gradient(circle,#ffffff00 0 20%,#ffffff22 21% 21.5%,#ffffff00 22% 33%,#ffffff22 34% 34.5%,#ffffff00 35%); }
.v49-dashboard__orb span { inline-size: 4.5rem; block-size: 4.5rem; border: 6px double #fff; border-radius: 50%; background: #fff; }
.v49-dashboard__section-title { margin: .15rem 0 .55rem; font-size: 1.25rem; }.v49-dashboard__section-title::first-letter { color: #2876bd; }
.v49-dashboard__stats { display: grid; grid-template-columns: repeat(3,1fr); gap: .75rem; }.v49-dashboard__stats article { display: grid; gap: .25rem; min-block-size: 7rem; padding: 1rem; border: 1px solid var(--v49-line); border-radius: 10px; background: var(--v49-surface); }.v49-dashboard__stats b { font-size: 1.75rem; }.v49-dashboard__stats small { color: var(--v49-sub); }
.v49-dashboard__links { display: grid; grid-template-columns: repeat(3,1fr); gap: .75rem; }.v49-dashboard__links a { display: grid; place-items: center; min-block-size: 3.5rem; padding: .75rem; border: 1px solid var(--v49-line); border-radius: 10px; color: var(--v49-text); background: var(--v49-surface); font-weight: 800; text-align: center; text-decoration: none; }
.v49-portal__card { display: grid; gap: .6rem; padding: 1rem; border: 1px solid var(--v49-line); border-radius: 10px; background: var(--v49-surface); }
.v49-portal__card label { display: grid; gap: .3rem; font-weight: 700; }
.v49-portal :is(input, select, textarea, button) { min-block-size: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--v49-control-line); border-radius: 8px; font: inherit; }
.v49-portal button { color: #fff; background: #205b9c; font-weight: 800; }
.v49-portal__row { display: flex; flex-wrap: wrap; gap: .5rem; }
.v49-portal__qr { inline-size: 7rem; block-size: 7rem; border-radius: 8px; }
.v49-portal__thumb { inline-size: 100%; block-size: 12rem; object-fit: cover; border-radius: 8px; }
.v49-stories { display: grid; gap: .75rem; }.v49-stories > header { padding: .9rem 1rem; border: 1px solid var(--v49-line); border-radius: 10px; background: linear-gradient(90deg,var(--v49-surface),var(--v49-surface-soft)); }.v49-stories > header :is(h1,p) { margin: 0; }.v49-stories > header h1 { font-size: 1.4rem; }.v49-stories__toolbar { display: grid; grid-template-columns: 1fr auto auto auto; gap: .5rem; }.v49-stories__toolbar :is(input,select,button) { min-block-size: 2.75rem; padding: .5rem .7rem; border: 1px solid var(--v49-line); border-radius: 8px; background: var(--v49-surface); color: var(--v49-text); }.v49-stories__toolbar button:first-of-type { color: #fff; background: #205b9c; }.v49-stories__grid { display: grid; grid-template-columns: repeat(3,1fr); gap: .75rem; }.v49-stories__grid article { display: grid; gap: .5rem; overflow: hidden; border: 1px solid var(--v49-line); border-radius: 10px; background: var(--v49-surface); }.v49-stories__grid article > :not(.v49-stories__media) { margin-inline: .75rem; }.v49-stories__grid article > div:last-child { display: flex; justify-content: space-between; margin-block-end: .75rem; }.v49-stories__grid article button { min-block-size: 2.5rem; padding: .4rem .75rem; border: 1px solid var(--v49-line); border-radius: 8px; color: #fff; background: #205b9c; font-weight: 800; }.v49-stories__grid article h2 { margin-block: .2rem 0; font-size: 1rem; }.v49-stories__grid article p { margin-block: 0; color: var(--v49-sub); }.v49-stories__media { display: grid; place-content: center; min-block-size: 8.5rem; color: #fff; background: linear-gradient(135deg,#18487a,#377bb6); text-align: center; }.v49-stories__media img { inline-size: 100%; block-size: 8.5rem; object-fit: cover; }.v49-stories__media small { letter-spacing: .12em; }.v49-story-detail article { display: grid; gap: .75rem; padding: 1rem; border: 1px solid var(--v49-line); border-radius: 10px; background: var(--v49-surface); }.v49-story-detail img { inline-size: 100%; max-block-size: 24rem; object-fit: cover; border-radius: 8px; }.v49-story-detail h1 { margin: 0; }.v49-story-detail button { min-block-size: 2.75rem; border: 0; border-radius: 8px; color: #fff; background: #205b9c; font-weight: 800; }
.v49-portal__receipt { padding: .6rem; border-radius: 8px; background: var(--v49-surface-soft); font-weight: 700; }
@media (max-width: 760px) { .v49-portal__auth { grid-template-columns: 1fr; min-block-size: 0; }.v49-portal__auth-art { min-block-size: 6.5rem; }.v49-portal__auth-art > img { object-position: 70% 28%; }.v49-portal__auth-art > div { align-content: end; padding: 1rem; }.v49-portal__auth-art h1 { max-inline-size: 55%; margin: 0; font-size: 1.45rem; }.v49-portal__auth-logo,.v49-portal__auth-art p,.v49-portal__auth-art ul,.v49-portal__auth-wordmark,.v49-portal__auth form > h2 { display: none; }.v49-portal__auth form { gap: .65rem; max-inline-size: none; padding: .9rem .8rem 1rem; }.v49-portal__auth-safe { margin-block-start: .25rem; text-align: center; }.v49-dashboard__hero { grid-template-columns: 1fr; }.v49-dashboard__orb { display: none; }.v49-dashboard__stats,.v49-dashboard__links,.v49-stories__grid { grid-template-columns: 1fr; }.v49-stories__toolbar { grid-template-columns: 1fr auto; }.v49-stories__toolbar button { display: none; } }
</style>
