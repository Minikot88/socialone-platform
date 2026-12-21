<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { RouterLink, routeLocationKey } from 'vue-router'
import V49StatusScreen from './V49StatusScreen.vue'
import V49UtilityMarket from './V49UtilityMarket.vue'
import V49WorkflowScreen from './V49WorkflowScreen.vue'
import { useV49MockStore } from './mock-store'
import { v49Screen, v49Screens } from './screen-registry'
import { useV49Theme } from './theme'
import './v49.css'

type AdminRow = { id: string; name: string; status: 'ร่าง' | 'เผยแพร่'; updated: string }

const props = defineProps<{ screenId?: number }>()
const route = inject(routeLocationKey, null)
const resolvedId = computed(() => props.screenId ?? Number(route?.params.screenId))
const screen = computed(() => v49Screen(resolvedId.value))
const previous = computed(() => screen.value && v49Screen(screen.value.id - 1))
const next = computed(() => screen.value && v49Screen(screen.value.id + 1))
const workflowPath = computed(() => screen.value ? `/preview/${screen.value.section}/${screen.value.page}` : '/preview/v49')
const store = useV49MockStore()
const notice = ref('')
const search = ref('')
const rows = ref<AdminRow[]>([
  { id: 'V49-001', name: 'รายการตัวอย่างสำหรับตรวจหน้าจอ', status: 'ร่าง', updated: '21 ธ.ค. 2569' },
  { id: 'V49-002', name: 'รายการเผยแพร่ตัวอย่าง', status: 'เผยแพร่', updated: '20 ธ.ค. 2569' },
])
const adminFormOpen = ref(false)
const editingId = ref('')
const recordName = ref('')
let recordSequence = 0
const supportSubject = ref('')
const supportDetail = ref('')
const supportAttachment = ref<File>()
const { theme, toggleTheme } = useV49Theme()

const isMarket = computed(() => !!screen.value && ['games','social','accounts','gear','memberships'].includes(screen.value.section))
const isUtility = computed(() => screen.value?.section === 'mobile' || screen.value?.section === 'prepaid')
const utilityMarket = computed<'mobile' | 'prepaid'>(() => screen.value?.section === 'prepaid' ? 'prepaid' : 'mobile')
const isStatus = computed(() => !!screen.value && ['system'].includes(screen.value.section) || !!screen.value && [10,11,12,35].includes(screen.value.id))
const isAdmin = computed(() => screen.value?.role === 'admin')
const filteredScreens = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase('th')
  return needle ? v49Screens.filter(item => `${item.id} ${item.title} ${item.titleEn}`.toLocaleLowerCase('th').includes(needle)).slice(0, 12) : []
})

function simulate(label = 'บันทึกการเปลี่ยนแปลงตัวอย่างแล้ว') { notice.value = label }
function openAdd() { editingId.value = ''; recordName.value = ''; adminFormOpen.value = true; notice.value = '' }
function openEdit(row: AdminRow) { editingId.value = row.id; recordName.value = row.name; adminFormOpen.value = true; notice.value = '' }
function saveRecord() {
  const name = recordName.value.trim()
  if (!name) return
  if (editingId.value) {
    const row = rows.value.find(item => item.id === editingId.value)
    if (row) { row.name = name; row.updated = 'เมื่อสักครู่' }
  } else {
    rows.value.push({ id: `V49-NEW-${++recordSequence}`, name, status: 'ร่าง', updated: 'เมื่อสักครู่' })
  }
  adminFormOpen.value = false
  notice.value = 'บันทึกรายการตัวอย่างแล้ว'
}
function publish(row: AdminRow) { row.status = row.status === 'เผยแพร่' ? 'ร่าง' : 'เผยแพร่'; notice.value = `เปลี่ยนสถานะ ${row.id} แล้ว` }
function remove(row: AdminRow) {
  if (typeof confirm === 'function' && !confirm(`ลบ ${row.name} หรือไม่`)) return
  rows.value = rows.value.filter(item => item.id !== row.id)
  notice.value = 'ลบรายการตัวอย่างแล้ว'
}
function chooseAttachment(event: Event) { supportAttachment.value = (event.target as HTMLInputElement).files?.[0] }
function submitSupport() {
  const file = supportAttachment.value
  const result = store.repositories.support.createTicket({
    requestId: `canonical-ticket-${store.repositories.support.list().length + 1}`,
    subject: supportSubject.value,
    detail: supportDetail.value,
    attachment: file ? { name: file.name, type: file.type, size: file.size } : undefined,
  })
  notice.value = result.ok ? `${result.value.id} · ${result.value.attachment?.name || 'ไม่มีไฟล์'} · ${result.value.attachment ? 'แนบแล้ว' : 'สร้างแล้ว'}` : `ไม่สามารถสร้างคำร้อง: ${result.code}`
}
</script>

<template>
  <main v-if="screen" class="v49-canonical" :data-canonical-screen="screen.id" :data-role="screen.role" :data-v49-theme="theme">
    <nav class="v49-canonical__rail" aria-label="Canonical screen navigation">
      <RouterLink to="/preview/v49">110 หน้าจอ</RouterLink>
      <RouterLink v-if="previous" :to="previous.path">← {{ previous.id }}</RouterLink>
      <span>{{ screen.id }} / 110</span>
      <RouterLink v-if="next" :to="next.path">{{ next.id }} →</RouterLink>
      <button type="button" data-action="toggle-theme" :aria-pressed="theme === 'dark'" @click="toggleTheme">
        {{ theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด' }}
      </button>
    </nav>
    <header class="v49-canonical__heading">
      <p>SocialOne V49 · {{ screen.role === 'admin' ? 'Admin' : 'User' }}</p>
      <h1>{{ screen.title }}</h1>
      <p lang="en">{{ screen.titleEn }}</p>
      <RouterLink :to="workflowPath" data-action="open-workflow">เปิด workflow เต็มของหน้านี้</RouterLink>
    </header>

    <V49StatusScreen v-if="isStatus" :screen="screen" />
    <V49UtilityMarket v-else-if="isUtility" :market="utilityMarket" :page="screen.page" />
    <V49WorkflowScreen v-else-if="isMarket" :screen="screen" />

    <section v-else-if="isAdmin" class="v49-admin">
      <div class="v49-admin__toolbar">
        <label>ค้นหา<input type="search" placeholder="ค้นหารายการ"></label>
        <label>สถานะ<select><option>ทั้งหมด</option><option>ร่าง</option><option>เผยแพร่</option></select></label>
        <button type="button" data-action="add-record" @click="openAdd">เพิ่มรายการ</button>
      </div>
      <form v-if="adminFormOpen" data-admin-form @submit.prevent="saveRecord">
        <h2>{{ editingId ? 'แก้ไขรายการ' : 'เพิ่มรายการ' }}</h2>
        <label>ชื่อรายการ<input v-model="recordName" name="record-name" required maxlength="120"></label>
        <div><button type="submit">บันทึก</button><button type="button" @click="adminFormOpen = false">ยกเลิก</button></div>
      </form>
      <div class="v49-admin__table-wrap"><table><thead><tr><th>รหัส</th><th>รายการ</th><th>สถานะ</th><th>อัปเดต</th><th>Action</th></tr></thead><tbody>
        <tr v-for="row in rows" :key="row.id" :data-record="row.id"><td>{{ row.id }}</td><td>{{ row.name }}</td><td>{{ row.status }}</td><td>{{ row.updated }}</td><td><div class="v49-admin__actions">
          <button type="button" data-action="edit-record" @click="openEdit(row)">แก้ไข</button>
          <button type="button" data-action="publish-record" @click="publish(row)">{{ row.status === 'เผยแพร่' ? 'พัก' : 'เผยแพร่' }}</button>
          <button type="button" data-action="delete-record" @click="remove(row)">ลบ</button>
        </div></td></tr>
      </tbody></table></div>
      <p v-if="screen.id === 77" class="v49-canonical__note">Provider และ Sync เป็นสถานะจำลองแบบ read-only ไม่มี secret หรือ network action</p>
      <p v-if="screen.id === 89 || screen.id === 90 || screen.id === 99" class="v49-canonical__note">ตัวเลขทางการเงินทั้งหมดเป็น fixture และไม่ใช่ยอดเงินจริง</p>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>

    <section v-else-if="screen.id === 64" class="v49-user-panel">
      <form @submit.prevent="submitSupport">
        <label>หัวข้อ<input v-model="supportSubject" name="subject" required></label>
        <label>รายละเอียด<textarea v-model="supportDetail" name="detail" required rows="5"></textarea></label>
        <label>ไฟล์แนบ<input type="file" accept="image/png,image/jpeg,application/pdf,text/plain" @change="chooseAttachment"></label>
        <p v-if="supportAttachment">{{ supportAttachment.name }} · พร้อมแนบ</p>
        <button type="submit">สร้างคำร้อง</button>
      </form>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>

    <section v-else-if="screen.id === 2" class="v49-user-panel">
      <label>ค้นหาทุกหน้า<input v-model="search" type="search" placeholder="เกม บริการ หรือหน้าช่วยเหลือ"></label>
      <ul v-if="filteredScreens.length"><li v-for="item in filteredScreens" :key="item.id"><RouterLink :to="item.path">{{ item.id }} · {{ item.title }}</RouterLink></li></ul>
      <p v-else>กรอกคำค้นหาเพื่อดูผลลัพธ์</p>
    </section>

    <section v-else class="v49-user-panel">
      <p>มุมมอง {{ screen.title }} ใช้ข้อมูลตัวอย่างร่วมกับ V49 mock store และไม่ส่งข้อมูลออกจาก Frontend</p>
      <form v-if="['auth','customer'].includes(screen.section) || (screen.id >= 29 && screen.id <= 53)" @submit.prevent="simulate()">
        <label v-if="screen.id <= 35">อีเมล<input type="email" value="sample@example.test" autocomplete="off"></label>
        <label v-if="screen.id <= 35">รหัสทดสอบ<input type="password" value="sample-only" readonly autocomplete="off"></label>
        <label v-else>ข้อมูลตัวอย่าง<input :value="screen.title" readonly></label>
        <button type="submit">{{ screen.id <= 35 ? 'ดำเนินการแบบจำลอง' : 'บันทึกตัวอย่าง' }}</button>
      </form>
      <div v-else class="v49-user-panel__cards"><article><h2>{{ screen.title }}</h2><p>เนื้อหาและสถานะตัวอย่างตาม Canonical ID {{ screen.id }}</p><button type="button" @click="simulate('เปิดรายละเอียดตัวอย่างแล้ว')">เปิดรายละเอียด</button></article></div>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>
  </main>
  <main v-else class="v49-canonical v49-canonical--missing">
    <p role="alert">ไม่พบหน้าจอ Canonical ที่ขอ</p><RouterLink to="/preview/v49">กลับรายการ 110 หน้า</RouterLink>
  </main>
</template>

<style scoped>
.v49-canonical { min-block-size:100vh; padding:clamp(.75rem,2vw,1.5rem); }.v49-canonical__rail { position:sticky; z-index:5; inset-block-start:0; display:flex; align-items:center; flex-wrap:wrap; gap:.65rem; padding:.6rem; border:1px solid var(--v49-line); border-radius:9px; background:color-mix(in srgb,var(--v49-surface),transparent 4%); }.v49-canonical__rail span { margin-inline:auto; }.v49-canonical__rail a { color:var(--v49-primary); }.v49-canonical__rail button { padding:.45rem .7rem; border:1px solid var(--v49-line); border-radius:8px; color:var(--v49-text); background:var(--v49-surface); }.v49-canonical__heading { margin-block:1rem; padding:1rem; border-radius:13px; color:#fff; background:linear-gradient(120deg,#12345b,#205b9c); }.v49-canonical__heading :is(p,h1) { margin-block:.25rem; }.v49-canonical__heading a { display:inline-flex; align-items:center; min-block-size:2.75rem; margin-block-start:.6rem; padding:.5rem .75rem; border:1px solid #ffffff66; border-radius:8px; color:#fff; background:#ffffff14; font-weight:800; text-decoration:none; }.v49-admin,.v49-user-panel { display:grid; gap:1rem; }.v49-admin__toolbar,.v49-admin form,.v49-user-panel,.v49-user-panel form,.v49-user-panel article { padding:1rem; border:1px solid var(--v49-line); border-radius:10px; background:var(--v49-surface); }.v49-admin__toolbar { display:flex; flex-wrap:wrap; align-items:end; gap:.6rem; }.v49-admin label,.v49-user-panel label,.v49-admin form { display:grid; gap:.35rem; }.v49-admin :is(input,select,button),.v49-user-panel :is(input,select,textarea,button) { min-block-size:2.75rem; padding:.55rem .7rem; border:1px solid var(--v49-control-line); border-radius:8px; font:inherit; }.v49-admin button,.v49-user-panel button { color:#fff; background:#205b9c; font-weight:800; }.v49-admin__table-wrap { overflow-x:auto; border:1px solid var(--v49-line); border-radius:10px; background:var(--v49-surface); }.v49-admin table { inline-size:100%; min-inline-size:46rem; border-collapse:collapse; }.v49-admin :is(th,td) { padding:.7rem; border-block-end:1px solid var(--v49-line); text-align:start; }.v49-admin__actions { display:flex; gap:.35rem; }.v49-admin__actions button:last-child { color:#8b1f1f; background:var(--v49-surface); border-color:#e8b5b5; }.v49-user-panel form { max-inline-size:44rem; }.v49-user-panel__cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(15rem,1fr)); gap:.75rem; }.v49-canonical__note { color:var(--v49-sub); }.v49-canonical--missing { display:grid; place-content:center; gap:1rem; text-align:center; }
@media (max-width:640px) { .v49-canonical__rail { position:static; }.v49-canonical__rail a { font-size:.85rem; }.v49-canonical__rail span { order:-1; inline-size:100%; text-align:center; }.v49-admin__toolbar { display:grid; }.v49-admin__actions { flex-wrap:wrap; } }
</style>
