<script setup lang="ts">
const { locale } = useI18n()
const localePath = useLocalePath()
const search = ref('')
const topicList = ref<HTMLUListElement | null>(null)
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  home: 'Home', title: 'Help Center', prompt: 'How can we help?', search: 'Find a solution',
  account: 'Account help', register: 'Create an account', recovery: 'Recover a password',
  security: 'Account security', empty: 'No help topics found.', keys: 'Press Enter to focus the first result.',
} : {
  home: 'หน้าแรก', title: 'ศูนย์ช่วยเหลือ', prompt: 'วันนี้ให้เราช่วยอะไรคุณ?', search: 'ค้นหาวิธีแก้ไขปัญหา',
  account: 'ความช่วยเหลือเกี่ยวกับบัญชี', register: 'สมัครสมาชิก', recovery: 'กู้คืนรหัสผ่าน',
  security: 'ความปลอดภัยบัญชี', empty: 'ไม่พบหัวข้อช่วยเหลือที่ตรงกับคำค้น', keys: 'กด Enter เพื่อไปยังผลลัพธ์แรก',
})
const topicIcons: Record<string, string> = {
  '/catalog/game-topup': 'M7 7h10c3 0 4 3 5 9 0 4-3 4-6 0H8c-3 4-6 4-6 0 1-6 2-9 5-9z M7 10v5m-2.5-2.5h5 M16 11h1m2 3h1',
  '/faq': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9 9a3 3 0 0 1 6 0c0 2-3 3-3 5 M12 17h.01',
  '/orders': 'M6 4h12v17H6z M9 2h6v4H9z M9 10h6m-6 4h6m-6 4h4',
  '/wallet': 'M3 5h17v15H3z M20 10h-6v6h6 M16 13h1',
  '/support/new': 'M3 5h18v14H3z M7 9h10m-10 4h7',
  '/support': 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M4 21v-2a8 8 0 0 1 16 0v2',
}
const topics = [
  { to: '/catalog/game-topup', th: 'วิธีค้นหา UID', en: 'Find your game UID', hintTh: 'เลือกเกมเพื่อดูคู่มือ', hintEn: 'Choose a game to see its guide', icon: '⌘' },
  { to: '/faq', th: 'คำถามที่พบบ่อย', en: 'Frequently asked questions', icon: '?' },
  { to: '/orders', th: 'ตรวจสอบคำสั่งซื้อ', en: 'Check an order', icon: '▤' },
  { to: '/wallet', th: 'กระเป๋าเงิน', en: 'Wallet', icon: '▱' },
  { to: '/support/new', th: 'สร้างคำร้อง', en: 'Create a support ticket', icon: '▣' },
  { to: '/support', th: 'คำร้องของฉัน', en: 'My support tickets', icon: '♙' },
]
const filteredTopics = computed(() => {
  const query = search.value.trim().toLowerCase()
  return topics.filter(topic => (topic.th + ' ' + topic.en).toLowerCase().includes(query))
})
const resultText = computed(() => {
  const count = filteredTopics.value.length
  if (!count) return copy.value.empty
  if (!english.value) return 'พบ ' + count + ' หัวข้อช่วยเหลือ'
  return count === 1 ? '1 help topic found.' : count + ' help topics found.'
})
function focusFirstTopic(event: KeyboardEvent) {
  if (event.isComposing) return
  const firstTopic = topicList.value?.querySelector('a')
  if (!firstTopic) return
  event.preventDefault()
  firstTopic.focus()
}
useSeoMeta({ title: () => copy.value.title })
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface group="ข่าวสารและช่วยเหลือ" title="ศูนย์ช่วยเหลือ" subtitle="Help Center" icon="help">
    <template #heading><h1 class="page-title">{{ copy.title }}</h1></template>
  <section class="help-page" :lang="locale" data-v49-screen="61">


    <section class="help-search" aria-labelledby="help-search-heading">
      <h2 id="help-search-heading">{{ copy.prompt }}</h2>
      <svg class="help-mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9 9a3 3 0 0 1 6 0c0 2-3 3-3 5 M12 17h.01"/></svg>
      <label class="sr-only" for="help-query">{{ copy.search }}</label>
      <div class="help-input"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
      <input
        id="help-query"
        v-model="search"
        type="search"
        :placeholder="copy.search"
        aria-controls="help-topics"
        aria-describedby="help-search-keys"
        @keydown.enter="focusFirstTopic"
      ></div>
      <p id="help-search-keys" class="sr-only">{{ copy.keys }}</p>
    </section>
    <p :class="{ 'sr-only': !search.trim() || filteredTopics.length }" role="status">{{ search.trim() ? resultText : '' }}</p>
    <ul id="help-topics" ref="topicList" class="topic-grid" role="list">
      <li v-for="topic in filteredTopics" :key="topic.to">
        <NuxtLink :to="localePath(topic.to)">
          <span class="topic-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="topicIcons[topic.to]"/></svg></span>
          <strong>{{ english ? topic.en : topic.th }}</strong>
          <small v-if="topic.hintTh" class="sr-only">{{ english ? topic.hintEn : topic.hintTh }}</small>
        </NuxtLink>
      </li>
    </ul>
    <nav v-if="!search.trim()" class="account-help" :aria-label="copy.account">
      <NuxtLink class="text-link" :to="localePath('/auth/register')">{{ copy.register }}</NuxtLink>
      <NuxtLink class="text-link" :to="localePath('/auth/recovery')">{{ copy.recovery }}</NuxtLink>
      <NuxtLink class="text-link" :to="localePath('/account/security')">{{ copy.security }}</NuxtLink>
    </nav>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.help-page { max-width: 960px; margin: auto; }
.help-heading, .help-search, .topic-grid a {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.help-heading { background: var(--surface-soft); }
.help-heading .page-title { margin: 0; }
.help-heading p { margin: 3px 0 0; color: var(--muted); }
.help-search { margin-block: 10px; background: var(--surface-soft); }
.help-search h2 { margin: 0 0 10px; font-size: 17px; }
.help-search input {
  width: 100%;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text);
  background: var(--surface);
}
.help-search input::placeholder { color: var(--muted); opacity: 1; }
.topic-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  padding: 0;
  margin: 0;
  list-style: none;
}
.topic-grid a { display: grid; height: 100%; justify-items: center; align-content: center; gap: 5px; text-align: center; overflow-wrap: anywhere; }
.topic-grid strong { font-size: 14px; }
.topic-grid small { color: var(--muted); }
.topic-icon { display: grid; place-items: center; width: 34px; height: 34px; color: var(--primary-text); background: var(--surface-soft); border-radius: 9px; }
.account-help { display: flex; flex-wrap: wrap; gap: 8px 15px; margin-top: 14px; }
.account-help a { white-space: normal; overflow-wrap: anywhere; }
@media (max-width: 700px) { .topic-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>

<style scoped>
.help-page { max-width: none; }
.help-search { position: relative; margin: 0 0 12px; padding: 20px; min-height: 126px; background: linear-gradient(110deg, var(--surface-soft), var(--surface)); }
.help-search h2 { font-size: 23px; font-weight: 750; margin: 0 0 12px; }
.help-mark { position: absolute; right: 36px; top: 50%; transform: translateY(-50%); width: 64px; height: 64px; color: var(--primary-text); }
.help-input { position: relative; width: min(650px, calc(100% - 100px)); }
.help-input svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 21px; height: 21px; color: var(--primary-text); pointer-events: none; }
.help-input input { min-height: 38px; padding: 6px 10px 6px 51px; }
.topic-grid { gap: 12px; }
.topic-grid a { min-height: 108px; gap: 10px; text-decoration: none; }
.topic-icon { width: 42px; height: 42px; border-radius: 9px; }
.topic-icon svg { width: 25px; height: 25px; }
@media (max-width: 700px) {
  .help-search { padding: 14px; min-height: 0; }
  .help-search h2 { font-size: 19px; }
  .help-mark { display: none; }
  .help-input { width: 100%; }
  .topic-grid { gap: 8px; }
}
</style>
