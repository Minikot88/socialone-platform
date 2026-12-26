<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Tier = { id: string; code: string; name: string; rank: number; status: string }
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

const { $api } = useNuxtApp()
const { data, status, error, refresh } = await useAsyncData<Program[]>('admin-loyalty-programs', () => $api.getJson('v1/memberships/admin/loyalty/programs'))
const program = reactive({ code: '', name: '' })
const tier = reactive({ programId: '', code: '', name: '', rank: 1, qualificationRules: '{}', benefits: '{}' })
const busy = ref(false)
const message = ref('')
const failed = ref(false)

async function save(task: () => Promise<unknown>, success: string) {
  if (busy.value) return false

  busy.value = true
  message.value = ''
  failed.value = false
  try {
    await task()
  } catch (cause) {
    failed.value = true
    message.value = cause instanceof ApiRequestError ? cause.message : 'เชื่อมต่อระบบไม่ได้'
    busy.value = false
    return false
  }

  try {
    await refresh()
    failed.value = Boolean(error.value)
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
  if ((patch.status === 'active' || patch.rewards_enabled === true) && !confirm('ยืนยันการเปิดค่ากำหนดนี้หรือไม่?')) return

  await save(() => $api.patchJson(`v1/memberships/admin/loyalty/programs/${encodeURIComponent(item.id)}`, patch), 'บันทึกโปรแกรมแล้ว')
}

function changeProgramStatus(item: Program, event: Event) {
  const select = event.target as HTMLSelectElement
  const selected = select.value
  select.value = item.status
  return patchProgram(item, { status: selected })
}

function parseObject(text: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected a JSON object')
  return value as Record<string, unknown>
}

async function createTier() {
  if (busy.value) return
  let qualificationRules: Record<string, unknown>
  let benefits: Record<string, unknown>
  try {
    qualificationRules = parseObject(tier.qualificationRules)
    benefits = parseObject(tier.benefits)
  } catch {
    failed.value = true
    message.value = 'Qualification และ Benefits ต้องเป็น JSON object'
    return
  }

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
</script>

<template>
  <section class="admin-page" data-v49-screen="93">
    <p class="breadcrumb"><NuxtLink to="/admin">ผู้ดูแล</NuxtLink> / Loyalty</p>
    <span class="eyebrow">ADMIN · V49 #93</span>
    <h1>VIP และคะแนนสะสม</h1>
    <p class="page-intro">ตั้งค่าโปรแกรม ระดับ เงื่อนไข และสิทธิประโยชน์ โดยค่าเริ่มต้นปิด Qualification และ Rewards</p>

    <div v-if="status === 'pending' && !data" class="state-panel">กำลังโหลด…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{ error instanceof ApiRequestError && error.status === 403 ? 'ไม่มีสิทธิ์จัดการ Loyalty' : 'โหลดข้อมูลไม่สำเร็จ' }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else>
      <form class="admin-card" @submit.prevent="createProgram">
        <h2>สร้างโปรแกรม</h2>
        <div class="form-grid">
          <label>Code<input v-model.trim="program.code" required pattern="[A-Za-z0-9_\-]+" minlength="2" maxlength="64" :disabled="busy"></label>
          <label>ชื่อ<input v-model.trim="program.name" required maxlength="160" :disabled="busy"></label>
        </div>
        <button class="form-submit" :disabled="busy">สร้างแบบ Inactive</button>
      </form>

      <section class="admin-card">
        <h2>โปรแกรมที่ตั้งค่าไว้</h2>
        <p v-if="!data?.length" class="admin-note">ยังไม่มีโปรแกรมจริง</p>
        <article v-for="item in data" :key="item.id" class="program-row">
          <div>
            <strong>{{ item.name }}</strong>
            <small>{{ item.code }} · {{ item.status }} · {{ item._count.fromDigitalLoyaltyAccountsProgramId }} บัญชี</small>
          </div>
          <label>
            <input type="checkbox" :checked="item.qualification_enabled" :disabled="busy" @click.prevent="patchProgram(item, { qualification_enabled: !item.qualification_enabled })">
            Qualification
          </label>
          <label>
            <input type="checkbox" :checked="item.rewards_enabled" :disabled="busy" @click.prevent="patchProgram(item, { rewards_enabled: !item.rewards_enabled })">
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
          <ul v-if="item.fromDigitalLoyaltyTiersProgramId.length">
            <li v-for="level in item.fromDigitalLoyaltyTiersProgramId" :key="level.id">{{ level.rank }} · {{ level.name }} ({{ level.status }})</li>
          </ul>
        </article>
      </section>

      <form class="admin-card" @submit.prevent="createTier">
        <h2>เพิ่มระดับสมาชิก</h2>
        <label>โปรแกรม<select v-model="tier.programId" required :disabled="busy"><option value="" disabled>เลือกโปรแกรม</option><option v-for="item in data" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
        <div class="form-grid">
          <label>Code<input v-model.trim="tier.code" required pattern="[A-Za-z0-9_\-]+" minlength="2" maxlength="64" :disabled="busy"></label>
          <label>ชื่อ<input v-model.trim="tier.name" required maxlength="160" :disabled="busy"></label>
          <label>ลำดับ<input v-model.number="tier.rank" type="number" min="1" max="1000" required :disabled="busy"></label>
        </div>
        <label>Qualification rules JSON<textarea v-model="tier.qualificationRules" rows="3" :disabled="busy" /></label>
        <label>Benefits JSON<textarea v-model="tier.benefits" rows="3" :disabled="busy" /></label>
        <button class="form-submit" :disabled="busy">สร้างระดับแบบ Inactive</button>
      </form>
    </template>
    <p v-if="message" :class="failed ? 'form-error' : 'form-success'" :role="failed ? 'alert' : 'status'">{{ message }}</p>
  </section>
</template>

<style scoped>.admin-page{max-width:1040px;margin:auto}.admin-card{margin:16px 0;padding:18px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.admin-card h2{margin-top:0;font-size:18px}.admin-card label{display:grid;gap:6px;margin:10px 0;font-size:13px}.admin-card input,.admin-card select,.admin-card textarea{padding:9px 11px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text);font:inherit}.form-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.program-row{display:grid;grid-template-columns:minmax(180px,1fr) auto auto 130px;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid var(--border)}.program-row small{display:block;color:var(--muted)}.program-row ul{grid-column:1/-1;margin:0;color:var(--muted)}.form-submit{min-height:40px;padding:0 15px;border:0;border-radius:8px;background:var(--primary);color:#fff;font-weight:700}.form-error{color:#b42318}.form-success{color:#176b45}.admin-note{color:var(--muted)}@media(max-width:760px){.form-grid,.program-row{grid-template-columns:1fr}.program-row ul{grid-column:auto}}</style>
