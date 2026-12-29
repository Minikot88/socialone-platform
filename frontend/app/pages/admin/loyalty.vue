<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'

type TierStatus = 'inactive' | 'active' | 'retired'
type Tier = {
  id: string
  code: string
  name: string
  rank: number
  status: TierStatus
  qualification_rules: Record<string, unknown>
  benefits: Record<string, unknown>
}
type TierEditor = Pick<Tier, 'code' | 'name' | 'rank' | 'status'> & {
  original: Tier
  qualificationRules: string
  benefits: string
}
type TierForm = 'create' | 'edit'
type TierJsonField = 'qualificationRules' | 'benefits'
type Program = {
  id: string
  code: string
  name: string
  status: string
  qualification_enabled: boolean
  rewards_enabled: boolean
  fromDigitalLoyaltyTiersProgramId: Tier[]
  _count: { fromDigitalLoyaltyAccountsProgramId: number }
}
type ProgramPatch = Partial<Pick<Program, 'status' | 'qualification_enabled' | 'rewards_enabled'>>
type Qualification = { accountId: string; tierId: string; currentTierId: string | null; eligible: boolean; reason: string }
type QualificationUpdate = Qualification & { changed: boolean }

const qualificationMessages: Record<string, string> = {
  qualified: 'บัญชีผ่านเงื่อนไขและพร้อมให้ยืนยันการกำหนดระดับ',
  already_assigned: 'บัญชีอยู่ในระดับนี้แล้ว',
  program_inactive: 'โปรแกรมไม่อยู่ในช่วงที่เปิดใช้งาน',
  qualification_disabled: 'โปรแกรมยังไม่เปิดการตรวจคุณสมบัติ',
  account_inactive: 'บัญชี Loyalty ไม่ได้เปิดใช้งาน',
  tier_inactive: 'ระดับเป้าหมายยังไม่เปิดใช้งาน',
  unconfigured_policy: 'ระดับนี้ยังไม่มีเงื่อนไขคะแนนขั้นต่ำสำหรับการกำหนดด้วยตนเอง',
  current_tier_program_mismatch: 'ระดับปัจจุบันของบัญชีต้องได้รับการตรวจสอบ',
  downgrade_not_allowed: 'ระดับเป้าหมายต้องสูงกว่าระดับปัจจุบัน',
  insufficient_points: 'คะแนนคงเหลือยังไม่ถึงขั้นต่ำ',
}

const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData<Program[]>(
  'admin-loyalty-programs',
  () => $api.getJson<Program[]>('v1/memberships/admin/loyalty/programs').catch(asNuxtApiError),
  { server: false },
)
const program = reactive({ code: '', name: '' })
const tier = reactive({ programId: '', code: '', name: '', rank: 1, qualificationRules: '{}', benefits: '{}' })
const tierEditor = ref<TierEditor>()
const tierNameInput = ref<HTMLInputElement>()
const pageHeading = ref<HTMLElement>()
const retryProgramsButton = ref<HTMLButtonElement>()
const createTierForm = ref<HTMLFormElement>()
const editTierForm = ref<HTMLFormElement>()
const tierJsonError = reactive<Partial<Record<TierForm, TierJsonField>>>({})
let tierEditTrigger: HTMLButtonElement | null = null
const accountId = ref('')
const targetTierId = ref('')
const qualification = ref<Qualification>()
const programsWithTiers = computed(() => data.value?.filter(item => item.fromDigitalLoyaltyTiersProgramId.length) ?? [])
const tierSearch = ref('')
const compactTiers = ref(false)
let tierMedia: MediaQueryList | undefined
function updateTierLayout() { compactTiers.value = tierMedia?.matches ?? false }
onMounted(() => {
  tierMedia = window.matchMedia('(max-width: 760px)')
  updateTierLayout()
  tierMedia.addEventListener('change', updateTierLayout)
})
onBeforeUnmount(() => tierMedia?.removeEventListener('change', updateTierLayout))
const tierRows = computed(() => {
  const query = tierSearch.value.trim().toLocaleLowerCase()
  return (data.value ?? []).flatMap(program => program.fromDigitalLoyaltyTiersProgramId.map(tier => ({
    tier, programName: program.name,
  }))).filter(({ tier, programName }) => !query || [tier.name, tier.code, programName].some(value => value.toLocaleLowerCase().includes(query)))
})
function tierMinimum(tier: Tier) {
  const value = tier.qualification_rules?.minimum_points
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '—'
}
function tierBenefits(tier: Tier) {
  const entries = Object.entries(tier.benefits ?? {})
  return entries.length ? entries.map(([key, value]) => key + ': ' + (typeof value === 'object' ? JSON.stringify(value) : String(value))).join(' · ') : '—'
}
async function openCreateTier() {
  const form = createTierForm.value
  const disclosure = form?.closest('details')
  if (!form || !disclosure) return
  disclosure.open = true
  await nextTick()
  form.querySelector('select')?.focus()
}
const canAssignTier = computed(() => qualification.value?.eligible === true &&
  qualification.value.reason === 'qualified' &&
  qualification.value.accountId === accountId.value && qualification.value.tierId === targetTierId.value &&
  qualification.value.currentTierId !== targetTierId.value)
const busy = ref(false)
const message = ref('')
const failed = ref(false)
watch([accountId, targetTierId], () => { qualification.value = undefined })

async function retryPrograms() {
  const shouldRestoreFocus = document.activeElement === retryProgramsButton.value
  await refresh()
  await nextTick()
  if (shouldRestoreFocus && document.activeElement === document.body) {
    (retryProgramsButton.value ?? pageHeading.value)?.focus()
  }
}

async function save(task: () => Promise<unknown>, success: string, reload = true) {
  if (busy.value) return false

  busy.value = true
  message.value = ''
  failed.value = false
  try {
    await task()
  } catch (cause) {
    failed.value = true
    message.value = cause instanceof ApiRequestError && cause.status === 403 ? 'บัญชีนี้ไม่มีสิทธิ์บันทึก Loyalty' :
      cause instanceof ApiRequestError && cause.status === 409 ? 'ข้อมูลขัดแย้งกับรายการล่าสุด กรุณาตรวจสอบแล้วลองใหม่' :
      cause instanceof ApiRequestError ? cause.message : 'เชื่อมต่อระบบไม่ได้'
    busy.value = false
    return false
  }

  try {
    if (reload) {
      await refresh()
      failed.value = Boolean(error.value)
    }
  } catch {
    failed.value = true
  } finally {
    message.value = failed.value ? 'บันทึกแล้ว แต่โหลดรายการล่าสุดไม่สำเร็จ' : success
    busy.value = false
  }
  return true
}

async function createProgram() {
  const saved = await save(() => $api.postJson('v1/memberships/admin/loyalty/programs', {
    code: program.code,
    name: program.name,
    status: 'inactive',
    qualification_enabled: false,
    rewards_enabled: false,
  }), 'สร้างโปรแกรมแบบปิดใช้งานแล้ว')

  if (saved) {
    program.code = ''
    program.name = ''
  }
}

async function patchProgram(item: Program, patch: ProgramPatch) {
  if (busy.value) return
  if ((patch.status === 'active' || patch.rewards_enabled === true || patch.qualification_enabled === true) && !confirm('ยืนยันการเปิดค่ากำหนดนี้หรือไม่?')) return

  const saved = await save(() => $api.patchJson(`v1/memberships/admin/loyalty/programs/${encodeURIComponent(item.id)}`, patch), 'บันทึกโปรแกรมแล้ว')
  if (saved) qualification.value = undefined
}

function changeProgramStatus(item: Program, event: Event) {
  const select = event.target as HTMLSelectElement
  const selected = select.value
  select.value = item.status
  return patchProgram(item, { status: selected })
}

function changeProgramFlag(item: Program, key: 'qualification_enabled' | 'rewards_enabled', event: Event) {
  const input = event.target as HTMLInputElement
  const checked = input.checked
  input.checked = item[key]
  return patchProgram(item, { [key]: checked })
}

function parseObject(text: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected a JSON object')
  return value as Record<string, unknown>
}

function clearTierJsonError(mode: TierForm, field: TierJsonField) {
  if (tierJsonError[mode] === field) tierJsonError[mode] = undefined
}

function readTierJson(mode: TierForm, field: TierJsonField, text: string) {
  try {
    return parseObject(text)
  } catch {
    tierJsonError[mode] = field
    message.value = ''
    const form = mode === 'create' ? createTierForm.value : editTierForm.value
    void nextTick(() => {
      const input = form?.elements.namedItem(field)
      if (input instanceof HTMLTextAreaElement) input.focus()
    })
  }
}

async function createTier() {
  if (busy.value) return
  tierJsonError.create = undefined
  const qualificationRules = readTierJson('create', 'qualificationRules', tier.qualificationRules)
  if (!qualificationRules) return
  const benefits = readTierJson('create', 'benefits', tier.benefits)
  if (!benefits) return

  const saved = await save(() => $api.postJson(`v1/memberships/admin/loyalty/programs/${encodeURIComponent(tier.programId)}/tiers`, {
    code: tier.code,
    name: tier.name,
    rank: tier.rank,
    status: 'inactive',
    qualification_rules: qualificationRules,
    benefits,
  }), 'สร้างระดับแบบปิดใช้งานแล้ว')

  if (saved) {
    tier.code = ''
    tier.name = ''
    tier.rank = Math.min(tier.rank + 1, 1000)
  }
}

const formatObject = (value: Record<string, unknown>) => JSON.stringify(value ?? {}, null, 2)

async function openTierEditor(level: Tier, event: MouseEvent) {
  tierEditTrigger = event.currentTarget as HTMLButtonElement
  tierJsonError.edit = undefined
  tierEditor.value = {
    original: level, code: level.code, name: level.name, rank: level.rank, status: level.status,
    qualificationRules: formatObject(level.qualification_rules), benefits: formatObject(level.benefits),
  }
  message.value = ''
  await nextTick()
  tierNameInput.value?.focus()
}

async function closeTierEditor() {
  tierEditor.value = undefined
  await nextTick()
  const target = tierEditTrigger?.isConnected ? tierEditTrigger : pageHeading.value
  target?.focus()
  tierEditTrigger = null
}

async function updateTier() {
  const draft = tierEditor.value
  if (!draft || busy.value) return
  tierJsonError.edit = undefined
  const { original } = draft
  const patch: Partial<Omit<Tier, 'id'>> = {}
  if (draft.code !== original.code) patch.code = draft.code
  if (draft.name !== original.name) patch.name = draft.name
  if (draft.rank !== original.rank) patch.rank = draft.rank
  if (draft.status !== original.status) patch.status = draft.status
  if (draft.qualificationRules !== formatObject(original.qualification_rules)) {
    const rules = readTierJson('edit', 'qualificationRules', draft.qualificationRules)
    if (!rules) return
    patch.qualification_rules = rules
  }
  if (draft.benefits !== formatObject(original.benefits)) {
    const benefits = readTierJson('edit', 'benefits', draft.benefits)
    if (!benefits) return
    patch.benefits = benefits
  }
  if (!Object.keys(patch).length) { await closeTierEditor(); return }
  if (draft.status === 'active' && (patch.status || patch.rank !== undefined || patch.qualification_rules || patch.benefits) &&
    !confirm(`ยืนยันการบันทึกค่าที่มีผลกับระดับ ${draft.name} ที่เปิดใช้งานหรือไม่?`)) return
  const saved = await save(() => $api.patchJson(`v1/memberships/admin/loyalty/tiers/${encodeURIComponent(original.id)}`, patch), 'บันทึกระดับสมาชิกแล้ว')
  if (saved) {
    qualification.value = undefined
    await closeTierEditor()
  }
}

function qualificationPath() {
  return `v1/memberships/admin/loyalty/accounts/${encodeURIComponent(accountId.value)}/tiers/${encodeURIComponent(targetTierId.value)}/qualification`
}

async function previewQualification() {
  if (busy.value || !accountId.value || !targetTierId.value) return
  const path = qualificationPath()
  qualification.value = undefined
  message.value = ''
  busy.value = true
  try {
    const result = await $api.getJson<Qualification>(path)
    if (path === qualificationPath()) qualification.value = result
  } catch (cause) {
    failed.value = true
    message.value = cause instanceof ApiRequestError && cause.status === 404 ? 'ไม่พบบัญชีหรือระดับที่อยู่ในโปรแกรมเดียวกัน' :
      cause instanceof ApiRequestError && cause.status === 403 ? 'บัญชีนี้ไม่มีสิทธิ์ดูผลการตรวจคุณสมบัติ' : 'ตรวจคุณสมบัติไม่สำเร็จ กรุณาลองใหม่'
  } finally {
    busy.value = false
  }
}

async function applyQualification() {
  const preview = qualification.value
  if (!preview || !canAssignTier.value || busy.value || !confirm('ยืนยันการกำหนดระดับให้บัญชี Loyalty ที่ตรวจแล้วหรือไม่?')) return
  const path = qualificationPath()
  qualification.value = undefined
  const outcome: { result?: QualificationUpdate } = {}
  const saved = await save(async () => {
    outcome.result = await $api.patchJson<{ expected_current_tier_id: string | null }, QualificationUpdate>(path, { expected_current_tier_id: preview.currentTierId })
  }, 'กำหนดระดับสมาชิกแล้ว', false)
  const { result } = outcome
  if (saved && result) {
    qualification.value = { ...result, reason: 'already_assigned' }
    if (!result.changed) message.value = qualificationMessages.already_assigned ?? ''
  }
}
</script>

<template>
  <AdminWorkspace>
  <section class="loyalty-page" data-v49-screen="93">
    <p class="breadcrumb"><NuxtLink to="/admin">ผู้ดูแล</NuxtLink> / Loyalty</p>
    <h1 ref="pageHeading" tabindex="-1" class="page-title">จัดการสมาชิก VIP และคะแนนสะสม</h1>
    <p class="page-intro">VIP &amp; Loyalty</p>

    <div v-if="(status === 'pending' || status === 'idle') && !data" class="state-panel" role="status">กำลังโหลด…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{ error.statusCode === 403 ? 'ไม่มีสิทธิ์จัดการ Loyalty' : error.statusCode === 401 ? 'เข้าสู่ระบบเพื่อจัดการ Loyalty' : 'โหลดข้อมูลไม่สำเร็จ' }}
      <button ref="retryProgramsButton" type="button" class="button-secondary" @click="retryPrograms">ลองอีกครั้ง</button>
    </div>
    <template v-else>
      <section class="admin-card" aria-labelledby="loyalty-tier-list-title">
        <div class="tier-actions">
          <h2 id="loyalty-tier-list-title">ระดับสมาชิก</h2>
          <button class="form-submit" type="button" :disabled="busy" @click="openCreateTier">เพิ่มระดับสมาชิก</button>
        </div>
        <label>ค้นหาในรายการ<input v-model="tierSearch" type="search" placeholder="ค้นหาในรายการ"></label>
        <div v-if="compactTiers">
          <article v-for="{ tier: level, programName } in tierRows" :key="level.id" class="admin-card">
            <table width="100%" cellpadding="5" cellspacing="0">
              <tbody>
                <tr><th scope="row" align="left">ระดับสมาชิก</th><td><strong>{{ level.name }}</strong> · {{ programName }}</td></tr>
                <tr><th scope="row" align="left">คะแนนขั้นต่ำ</th><td>{{ tierMinimum(level) }}</td></tr>
                <tr><th scope="row" align="left">สิทธิพิเศษ</th><td>{{ tierBenefits(level) }}</td></tr>
                <tr><th scope="row" align="left">สถานะ</th><td>{{ level.status === 'active' ? 'พร้อมใช้งาน' : level.status === 'inactive' ? 'ปิดใช้งาน' : 'เก็บถาวร' }}</td></tr>
              </tbody>
            </table>
            <button class="button-secondary" type="button" :disabled="busy" :aria-label="'แก้ไขระดับ ' + level.name"
              :aria-expanded="tierEditor?.original.id === level.id" @click="openTierEditor(level, $event)">แก้ไข</button>
          </article>
        </div>
        <table v-else width="100%" cellpadding="8" cellspacing="0">
          <colgroup><col width="23%"><col width="19%"><col width="19%"><col width="21%"><col width="18%"></colgroup>
          <thead><tr><th scope="col" align="left">ระดับสมาชิก</th><th scope="col" align="left">คะแนนขั้นต่ำ</th><th scope="col" align="left">สิทธิพิเศษ</th><th scope="col" align="left">สถานะ</th><th scope="col" align="left">จัดการ</th></tr></thead>
          <tbody>
            <tr v-for="{ tier: level, programName } in tierRows" :key="level.id">
              <td><strong>{{ level.name }}</strong><br><small>{{ programName }}</small></td>
              <td>{{ tierMinimum(level) }}</td>
              <td>{{ tierBenefits(level) }}</td>
              <td>{{ level.status === 'active' ? 'พร้อมใช้งาน' : level.status === 'inactive' ? 'ปิดใช้งาน' : 'เก็บถาวร' }}</td>
              <td><button class="button-secondary" type="button" :disabled="busy" :aria-label="'แก้ไขระดับ ' + level.name"
                :aria-expanded="tierEditor?.original.id === level.id" @click="openTierEditor(level, $event)">แก้ไข</button></td>
            </tr>
          </tbody>
        </table>
        <p v-if="!tierRows.length" class="admin-note">{{ tierSearch ? 'ไม่พบระดับตามคำค้นหา' : 'ยังไม่มีระดับสมาชิก' }}</p>
      </section>
      <details class="admin-card">
        <summary>สร้างโปรแกรม</summary>
      <form @submit.prevent="createProgram">
        <h2>สร้างโปรแกรม</h2>
        <div class="form-grid">
          <label>Code<input v-model.trim="program.code" required pattern="[A-Za-z0-9_\-]+" minlength="2" maxlength="64" :disabled="busy"></label>
          <label>ชื่อ<input v-model.trim="program.name" required maxlength="160" :disabled="busy"></label>
        </div>
        <button class="form-submit" :disabled="busy">สร้างแบบ Inactive</button>
      </form>
      </details>

      <section class="admin-card">
        <h2>โปรแกรมที่ตั้งค่าไว้</h2>
        <p v-if="!data?.length" class="admin-note">ยังไม่มีโปรแกรมจริง</p>
        <article v-for="item in data" :key="item.id" class="program-row">
          <div>
            <strong>{{ item.name }}</strong>
            <small>{{ item.code }} · {{ item.status }} · {{ item._count.fromDigitalLoyaltyAccountsProgramId }} บัญชี</small>
          </div>
          <label>
            <input type="checkbox" :checked="item.qualification_enabled" :disabled="busy" @change="changeProgramFlag(item, 'qualification_enabled', $event)">
            Qualification
          </label>
          <label>
            <input type="checkbox" :checked="item.rewards_enabled" :disabled="busy" @change="changeProgramFlag(item, 'rewards_enabled', $event)">
            Rewards
          </label>
          <label>
            สถานะโปรแกรม
            <select :value="item.status" :disabled="busy" @change="changeProgramStatus(item, $event)">
              <option>inactive</option>
              <option>active</option>
              <option>suspended</option>
            </select>
          </label>
        </article>
      </section>

      <form v-if="tierEditor" ref="editTierForm" class="admin-card" aria-labelledby="loyalty-tier-editor-title" @submit.prevent="updateTier">
        <h2 id="loyalty-tier-editor-title">แก้ไขระดับ {{ tierEditor.original.name }}</h2>
        <div class="form-grid">
          <label>Code<input v-model.trim="tierEditor.code" required pattern="[A-Za-z0-9_\-]+" minlength="2" maxlength="64" :disabled="busy"></label>
          <label>ชื่อ<input ref="tierNameInput" v-model.trim="tierEditor.name" required maxlength="160" :disabled="busy"></label>
          <label>ลำดับ<input v-model.number="tierEditor.rank" type="number" min="1" max="1000" required :disabled="busy"></label>
          <label>สถานะระดับ<select v-model="tierEditor.status" :disabled="busy"><option>inactive</option><option>active</option><option>retired</option></select></label>
        </div>
        <label>Qualification rules JSON
          <textarea
            v-model="tierEditor.qualificationRules"
            name="qualificationRules" rows="3" :disabled="busy"
            :aria-invalid="tierJsonError.edit === 'qualificationRules' || undefined"
            :aria-describedby="tierJsonError.edit === 'qualificationRules' ? 'loyalty-qualification-rule-help loyalty-edit-rules-error' : 'loyalty-qualification-rule-help'"
            @input="clearTierJsonError('edit', 'qualificationRules')"
          />
        </label>
        <small v-if="tierJsonError.edit === 'qualificationRules'" id="loyalty-edit-rules-error" class="form-error" role="alert">Qualification rules ต้องเป็น JSON object</small>
        <small id="loyalty-qualification-rule-help">สำหรับการกำหนดระดับด้วยตนเอง ใช้ <code>policy</code> เป็น <code>manual_balance_points_v1</code> และระบุ <code>minimum_points</code> เป็นข้อความตัวเลขตามเกณฑ์ที่อนุมัติ</small>
        <label>Benefits JSON
          <textarea
            v-model="tierEditor.benefits"
            name="benefits" rows="3" :disabled="busy"
            :aria-invalid="tierJsonError.edit === 'benefits' || undefined"
            :aria-describedby="tierJsonError.edit === 'benefits' ? 'loyalty-edit-benefits-error' : undefined"
            @input="clearTierJsonError('edit', 'benefits')"
          />
        </label>
        <small v-if="tierJsonError.edit === 'benefits'" id="loyalty-edit-benefits-error" class="form-error" role="alert">Benefits ต้องเป็น JSON object</small>
        <div class="tier-actions">
          <button class="form-submit" :disabled="busy">บันทึกระดับ</button>
          <button class="button-secondary" type="button" :disabled="busy" @click="closeTierEditor">ยกเลิก</button>
        </div>
      </form>

      <details class="admin-card">
        <summary>เพิ่มระดับสมาชิก</summary>
      <form ref="createTierForm" aria-labelledby="loyalty-tier-create-title" @submit.prevent="createTier">
        <h2 id="loyalty-tier-create-title">เพิ่มระดับสมาชิก</h2>
        <label>โปรแกรม<select v-model="tier.programId" required :disabled="busy"><option value="" disabled>เลือกโปรแกรม</option><option v-for="item in data" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
        <div class="form-grid">
          <label>Code<input v-model.trim="tier.code" required pattern="[A-Za-z0-9_\-]+" minlength="2" maxlength="64" :disabled="busy"></label>
          <label>ชื่อ<input v-model.trim="tier.name" required maxlength="160" :disabled="busy"></label>
          <label>ลำดับ<input v-model.number="tier.rank" type="number" min="1" max="1000" required :disabled="busy"></label>
        </div>
        <label>Qualification rules JSON
          <textarea
            v-model="tier.qualificationRules"
            name="qualificationRules" rows="3" :disabled="busy"
            :aria-invalid="tierJsonError.create === 'qualificationRules' || undefined"
            :aria-describedby="tierJsonError.create === 'qualificationRules' ? 'loyalty-create-rules-error' : undefined"
            @input="clearTierJsonError('create', 'qualificationRules')"
          />
        </label>
        <small v-if="tierJsonError.create === 'qualificationRules'" id="loyalty-create-rules-error" class="form-error" role="alert">Qualification rules ต้องเป็น JSON object</small>
        <label>Benefits JSON
          <textarea
            v-model="tier.benefits"
            name="benefits" rows="3" :disabled="busy"
            :aria-invalid="tierJsonError.create === 'benefits' || undefined"
            :aria-describedby="tierJsonError.create === 'benefits' ? 'loyalty-create-benefits-error' : undefined"
            @input="clearTierJsonError('create', 'benefits')"
          />
        </label>
        <small v-if="tierJsonError.create === 'benefits'" id="loyalty-create-benefits-error" class="form-error" role="alert">Benefits ต้องเป็น JSON object</small>
        <button class="form-submit" :disabled="busy">สร้างระดับแบบ Inactive</button>
      </form>
      </details>

      <form v-if="programsWithTiers.length" class="admin-card" aria-labelledby="loyalty-qualification-title" @submit.prevent="previewQualification">
        <h2 id="loyalty-qualification-title">ตรวจคุณสมบัติเพื่อกำหนดระดับ</h2>
        <div class="form-grid">
          <label>UUID บัญชี Loyalty<input v-model.trim="accountId" required maxlength="36" pattern="[0-9A-Fa-f]{8}(-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}" :disabled="busy"></label>
          <label>ระดับเป้าหมาย<select v-model="targetTierId" required :disabled="busy"><option value="" disabled>เลือกระดับ</option><optgroup v-for="item in programsWithTiers" :key="item.id" :label="item.name"><option v-for="level in item.fromDigitalLoyaltyTiersProgramId" :key="level.id" :value="level.id">{{ level.name }} ({{ level.status }})</option></optgroup></select></label>
        </div>
        <p v-if="qualification" role="status">{{ qualificationMessages[qualification.reason] ?? 'ระบบยังยืนยันการกำหนดระดับนี้ไม่ได้' }}</p>
        <div class="tier-actions">
          <button class="button-secondary" :disabled="busy">ตรวจคุณสมบัติ</button>
          <button class="form-submit" type="button" :disabled="busy || !canAssignTier" @click="applyQualification">ยืนยันกำหนดระดับ</button>
        </div>
      </form>
    </template>
    <p v-if="message" :class="failed ? 'form-error' : 'form-success'" :role="failed ? 'alert' : 'status'">{{ message }}</p>
  </section>
  </AdminWorkspace>
</template>

<style scoped>.admin-page{max-width:1040px;margin:auto}.admin-card{margin:16px 0;padding:18px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.admin-card h2{margin-top:0;font-size:18px}.admin-card label{display:grid;gap:6px;margin:10px 0;font-size:13px;min-width:0}.admin-card input,.admin-card select,.admin-card textarea{min-width:0;padding:9px 11px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text);font:inherit}.form-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.program-row{display:grid;grid-template-columns:minmax(180px,1fr) auto auto 130px;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid var(--border)}.program-row small{display:block;color:var(--muted)}.program-row ul{grid-column:1/-1;margin:0;color:var(--muted)}.tier-row,.tier-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.tier-row{margin-block:6px;overflow-wrap:anywhere}.form-submit{min-height:40px;padding:0 15px;border:0;border-radius:8px;background:var(--primary);color:#fff;font-weight:700}.form-error{color:#b42318}.form-success{color:#176b45}.admin-note{color:var(--muted)}@media(max-width:760px){.form-grid,.program-row{grid-template-columns:minmax(0,1fr)}.program-row ul{grid-column:auto}}</style>
