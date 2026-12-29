<script setup lang="ts">
const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const listingPath = computed(() => `/marketplace/accounts/${encodeURIComponent(id.value)}`)
type Contact = { id: string; channel: string; value: string }
type Listing = { id: string; title: string; contacts: Contact[] }
const channelLabels = new Map([['website', 'เว็บไซต์'], ['email', 'อีเมล'], ['discord', 'Discord'], ['telegram', 'Telegram']])
const ready = ref(false)
const retryButton = ref<HTMLButtonElement>()
const result = ref<HTMLElement>()
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  () => 'listing-contact:' + id.value,
  async () => {
    try { return await $api.getJson<Listing>('v1/marketplace/listings/' + encodeURIComponent(id.value)) }
    catch (cause) { return asNuxtApiError(cause) }
  },
)
function href(contact: Contact) {
  if (contact.channel === 'email') {
    const [mailbox, domain, extra] = contact.value.split('@')
    if (!mailbox || !domain || extra !== undefined || /\s/u.test(mailbox) || !/^[a-z0-9.-]+\.[a-z0-9-]+$/iu.test(domain)) return
    return `mailto:${encodeURIComponent(mailbox)}@${domain}`
  }
  if (!['website', 'discord', 'telegram'].includes(contact.channel)) return
  try {
    const url = new URL(contact.value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {
    return undefined
  }
}

const contacts = computed(() => data.value?.contacts.map(contact => ({
  id: contact.id,
  label: channelLabels.get(contact.channel) ?? 'ช่องทางอื่น',
  href: href(contact),
})) ?? [])

async function retryContacts() {
  await refresh()
  await nextTick()
  if (retryButton.value) retryButton.value.focus()
  else result.value?.focus()
}
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink :to="listingPath">รายละเอียดประกาศ</NuxtLink> / ติดต่อผู้ลงประกาศ</p>
    <header class="market-title-banner"><span aria-hidden="true" class="market-title-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></span><div><h1>ติดต่อผู้ลงประกาศ</h1><p>Contact Seller</p></div></header>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดช่องทางติดต่อ…</p>
    <div v-else-if="error?.statusCode === 404" class="contact-layout">
      <section class="contact-panel" aria-label="ช่องทางติดต่อที่ไม่พร้อมใช้งาน">
        <label>ชื่อผู้ลงประกาศ<input disabled placeholder="ไม่พบประกาศที่เผยแพร่"></label>
        <label>ช่องทางติดต่อ<input disabled placeholder="ไม่มีช่องทางติดต่อ"></label>
        <label>ข้อความถึงผู้ลงประกาศ<textarea disabled rows="3" placeholder="ยังไม่พร้อมติดต่อ" /></label>
        <p ref="result" class="contact-note" role="status" tabindex="-1">ไม่พบประกาศที่เผยแพร่ จึงไม่สามารถเปิดช่องทางติดต่อได้</p>
        <button type="button" class="button-primary" disabled>ติดต่อผู้ลงประกาศ</button>
      </section>
      <aside class="contact-panel"><h2>ข้อควรทราบ</h2><p>ตรวจสอบข้อมูลผู้ลงประกาศก่อนติดต่อ</p><NuxtLink class="button-secondary" to="/help">ศูนย์ช่วยเหลือ</NuxtLink></aside>
    </div>
    <div v-else-if="error" class="state-panel error-panel contact-error" role="alert">
      <span>โหลดช่องทางติดต่อไม่สำเร็จ</span>
      <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryContacts">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data">
      <template v-if="contacts.length">
        <p ref="result" class="listing-title" tabindex="-1">{{ data.title }}</p>
        <ul class="contact-list">
          <li v-for="contact in contacts" :key="contact.id">
            <span>{{ contact.label }}</span>
            <a v-if="contact.href" :href="contact.href" target="_blank" rel="noopener noreferrer" :aria-label="`เปิดช่องทางติดต่อ ${contact.label}`">เปิดช่องทางติดต่อ</a>
            <span v-else>เปิดช่องทางนี้ไม่ได้</span>
          </li>
        </ul>
      </template>
      <p v-else ref="result" class="state-panel empty-state" tabindex="-1">ไม่มีช่องทางติดต่อที่ยืนยันและเปิดเผย</p>
      <NuxtLink :to="`${listingPath}/report`" class="button-secondary">รายงานประกาศ</NuxtLink>
    </template>
  </section>
</template>

<style scoped>
.listing-title { overflow-wrap: anywhere; }
.contact-error { flex-wrap: wrap; }
.contact-list { list-style: none; padding: 0; display: grid; gap: 8px; }
.contact-list li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; padding: 14px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); overflow-wrap: anywhere; }

.market-title-banner { display:flex; align-items:center; gap:14px; min-height:84px; padding:14px; margin:10px auto; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.market-title-icon { display:grid; place-items:center; width:38px; height:38px; border:1px solid var(--border); border-radius:9px; color:var(--primary-text); background:var(--surface); font-size:23px; }
.market-title-icon svg { width:22px; height:22px; }
.market-title-banner h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.market-title-banner p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.report-form, .contact-list li { border-radius:10px; padding:14px; } .report-form { max-width:731px; }
.market-title-banner { max-width:1160px; }
.contact-layout { display:grid; grid-template-columns:minmax(0,1.75fr) minmax(0,1fr); gap:12px; max-width:1160px; margin:10px auto; align-items:start; }
.contact-panel { min-width:0; padding:15px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.contact-panel label { display:grid; gap:6px; margin-bottom:14px; font-weight:700; font-size:14px; }
.contact-panel input,.contact-panel textarea { width:100%; padding:9px; border:1px solid var(--border); border-radius:7px; background:var(--surface-soft); color:var(--muted); }
.contact-panel h2 { font-size:16px; margin:0; }
.contact-panel .button-primary { width:100%; background:var(--primary); border-color:var(--primary); color:white; opacity:.75; cursor:not-allowed; }
.contact-note { padding:8px; border:1px solid var(--border); border-radius:7px; color:var(--muted); background:var(--surface-soft); }
@media(max-width:760px) { .contact-layout { grid-template-columns:minmax(0,1fr); } }
</style>
