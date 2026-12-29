<script setup lang="ts">
type Loyalty = {
  available: boolean
  program?: { name: string; qualification_enabled: boolean; rewards_enabled: boolean }
  tiers?: Array<{ id: string; name: string; rank: number }>
  account?: {
    status: string
    balance_points: string
    relatedCurrentTierId?: { name: string }
    fromDigitalLoyaltyTransactionsAccountId?: Array<{ id: string; entry_type: string; points_delta: string; created_at: string }>
  } | null
}

const rewardLinks = [
  { to: '/coupons', title: 'คูปองและโปรโมชัน', description: 'ดูคูปองและโปรโมชันที่เปิดเผย' },
  { to: '/referral', title: 'แนะนำเพื่อน', description: 'ดูข้อมูลการแนะนำเพื่อน' },
  { to: '/check-in', title: 'เช็กอินรายวัน', description: 'ดูสถานะการเช็กอินรายวัน' },
]
const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData(
  'membership-loyalty',
  async () => {
    try { return await $api.getJson<Loyalty>('v1/memberships/loyalty/me') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="คะแนนสะสมและสิทธิพิเศษ" subtitle="Loyalty &amp; Rewards" icon="user">
    <template #heading><h1 class="page-title">คะแนนสะสมและสิทธิพิเศษ</h1></template>
    <section class="loyalty-page" data-v49-screen="41">
      <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดข้อมูลสมาชิก…</p>
      <div v-else-if="error && error.statusCode !== 401" class="state-panel error-panel" role="alert">
        <template v-if="error.statusCode === 401">เข้าสู่ระบบเพื่อดูข้อมูลสมาชิก <NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink></template>
        <template v-else>โหลดข้อมูลสมาชิกไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></template>
      </div>
      <section v-else-if="error?.statusCode === 401" class="loyalty-panel" aria-labelledby="locked-loyalty">
        <h2 id="locked-loyalty">ระดับสมาชิก</h2>
        <div class="loyalty-stats">
          <div v-for="label in ['คะแนนสะสม', 'ระดับสมาชิก', 'สิทธิพิเศษ']" :key="label">
            <span>{{ label }}</span><strong>—</strong><small>เข้าสู่ระบบเพื่อดูข้อมูล</small>
          </div>
        </div>
        <NuxtLink class="button-secondary locked-link" :to="{ path: '/auth/login', query: { returnTo: '/loyalty' } }">เข้าสู่ระบบ</NuxtLink>
      </section>
      <p v-else-if="!data?.available" class="state-panel">โปรแกรมสมาชิกยังไม่เปิดใช้งาน</p>
      <template v-else>
        <section class="loyalty-panel" aria-labelledby="loyalty-overview">
          <h2 id="loyalty-overview">ระดับสมาชิก</h2>
          <div class="loyalty-stats">
            <div><span>คะแนนสะสม</span><strong>{{ data.account?.balance_points ?? '—' }}</strong><small>{{ data.account ? 'คะแนนคงเหลือ' : 'ยังไม่มีบัญชีสมาชิก' }}</small></div>
            <div><span>ระดับสมาชิก</span><strong>{{ data.account?.relatedCurrentTierId?.name ?? '—' }}</strong><small>ระดับปัจจุบัน</small></div>
            <div><span>สิทธิพิเศษ</span><strong>{{ data.program?.rewards_enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน' }}</strong><small>สถานะการให้รางวัล</small></div>
          </div>
          <h3 v-if="data.tiers?.length" class="tier-heading">ระดับสมาชิกที่ตั้งค่าไว้</h3>
          <div v-if="data.tiers?.length" class="tier-grid">
            <article v-for="tier in data.tiers" :key="tier.id" class="tier-card">
              <div class="tier-art"><strong>{{ tier.name }}</strong><span>SOCIALONE</span></div>
              <div class="tier-copy"><strong>{{ tier.name }}</strong><span>ระดับ {{ tier.rank }}</span><small v-if="tier.name === data.account?.relatedCurrentTierId?.name">ระดับปัจจุบัน</small></div>
            </article>
          </div>
        </section>
        <section class="loyalty-panel loyalty-details">
          <h2>{{ data.program?.name ?? 'โปรแกรมสมาชิก' }}</h2>
          <p v-if="data.account">สถานะบัญชีสมาชิก {{ data.account.status }}</p>
          <p v-else>บัญชีนี้ยังไม่มีสถานะสมาชิก</p>
          <p v-if="!data.program?.rewards_enabled">โปรแกรมยังปิดการให้รางวัล</p>
          <section v-if="data.account?.fromDigitalLoyaltyTransactionsAccountId?.length">
            <h3>ประวัติคะแนนล่าสุด</h3>
            <ul><li v-for="entry in data.account.fromDigitalLoyaltyTransactionsAccountId" :key="entry.id">
              {{ entry.entry_type }} {{ entry.points_delta }} · <time :datetime="entry.created_at">{{ new Date(entry.created_at).toLocaleDateString('th-TH') }}</time>
            </li></ul>
          </section>
        </section>
      </template>
      <section class="rewards-section">
        <h2>เมนูที่เกี่ยวข้อง</h2>
        <nav class="rewards-nav" aria-label="สิทธิพิเศษสมาชิก">
          <NuxtLink v-for="link in rewardLinks" :key="link.to" :to="link.to" class="reward-card">
            <span class="reward-art" aria-hidden="true"><strong>{{ link.title }}</strong><small>SOCIALONE</small></span>
            <span class="reward-copy"><strong>{{ link.title }}</strong><span>{{ link.description }}</span><span class="reward-action">ดูรายละเอียด</span></span>
          </NuxtLink>
        </nav>
      </section>
    </section>
  </CustomerSurface>
</template>
<style scoped>
.loyalty-panel { border: 1px solid var(--border); background: var(--surface); border-radius: 10px; padding: 15px; margin-bottom: 14px; }
.loyalty-panel h2, .tier-heading { font-size: 20px; font-weight: 800; margin: 0 0 12px; }
.loyalty-stats, .tier-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.loyalty-stats > div { display: flex; flex-direction: column; justify-content: center; min-height: 112px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; background: linear-gradient(145deg, var(--surface), var(--surface-soft) 130%); }
.loyalty-stats span, .loyalty-stats small, .tier-copy span, .tier-copy small { color: var(--muted); font-size: 13px; }
.loyalty-stats span { font-weight: 700; margin-bottom: 4px; }
.loyalty-stats strong { font-size: 26px; line-height: 1.35; margin-bottom: 4px; overflow-wrap: anywhere; }
.tier-heading { margin: 14px 0 10px; }
.tier-card { overflow: hidden; border: 1px solid var(--border); border-radius: 10px; }
.tier-art { min-height: 134px; display: grid; align-content: center; justify-items: center; gap: 8px; padding: 12px; text-align: center; color: white; background: linear-gradient(120deg, #204573, #3974ad); }
.tier-art strong { font-size: clamp(20px, 2vw, 27px); }
.tier-art span { font-size: 12px; font-weight: 700; letter-spacing: .1em; color: #c2ddf9; }
.tier-copy { display: grid; gap: 4px; padding: 12px; }
.loyalty-details { overflow-wrap: anywhere; }
.locked-link { margin-top: 12px; }
.rewards-nav { display: flex; flex-wrap: wrap; gap: 12px; margin: 12px 0; }
@media (max-width: 700px) { .loyalty-stats, .tier-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .loyalty-panel { padding: 12px; } .loyalty-stats strong { font-size: 20px; } .tier-art { min-height: 94px; } }
</style>

<style scoped>
.rewards-section h2 { font-size:18px; margin:12px 0 6px; }
.rewards-nav { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin:8px 0; }
.rewards-nav a { display:flex; align-items:center; gap:8px; min-height:52px; padding:10px; border:1px solid var(--border); border-radius:9px; background:var(--surface); color:var(--primary-text); font-weight:700; text-decoration:none; }
.rewards-nav .store-icon { width:20px; height:20px; flex:none; }
@media(max-width:600px) { .rewards-nav { grid-template-columns:repeat(2,minmax(0,1fr)); } .loyalty-stats > div { min-height:94px; padding:10px; } }
</style>

<style scoped>
.loyalty-panel[aria-labelledby="locked-loyalty"] { margin-bottom:0; border-radius:10px 10px 0 0; border-bottom:0; }
.loyalty-panel[aria-labelledby="locked-loyalty"] + .rewards-section { border-radius:0 0 10px 10px; border-top:0; margin-top:0; }
.rewards-section { padding:15px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.rewards-section h2 { margin:0 0 10px; font-size:20px; font-weight:750; }
.rewards-nav { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin:0; }
.rewards-nav .reward-card { display:flex; flex-direction:column; align-items:stretch; gap:0; min-height:0; padding:0; overflow:hidden; color:var(--text); font-weight:400; }
.reward-art { position:relative; display:grid; place-content:center; justify-items:center; gap:8px; min-height:134px; padding:12px; overflow:hidden; color:white; background:linear-gradient(120deg,#204573,#3974ad); text-align:center; }
.reward-art::after { content:""; position:absolute; width:160px; height:160px; right:-65px; top:-70px; border:2px dashed rgb(255 255 255 / 25%); border-radius:50%; pointer-events:none; }
.reward-art strong { font-size:clamp(20px,2vw,27px); font-weight:750; }
.reward-art small { font-size:12px; font-weight:700; letter-spacing:.1em; color:#c2ddf9; }
.reward-copy { display:flex; flex-direction:column; align-items:flex-start; gap:6px; padding:12px; }
.reward-copy > span:not(.reward-action) { color:var(--muted); font-size:13px; }
.reward-action { margin-top:4px; padding:7px 10px; border-radius:6px; background:var(--primary); color:white; font-size:13px; font-weight:700; }
@media(max-width:700px) {
  .rewards-section { padding:12px; }
  .rewards-nav { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
  .reward-art { min-height:94px; }
  .reward-art strong { font-size:18px; }
  .reward-copy { padding:9px; }
}
</style>
