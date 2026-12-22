<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

type EntityType = 'game' | 'package' | 'social_service' | 'product' | 'game_account' | 'affiliate_gear' | 'affiliate_membership'
interface MarketItem {
  id: string; name: string; category: string | null; gate: 'eligible' | 'held'; visible: boolean
  override_category: string | null; sort_order: number; featured: boolean; visible_from: string | null; version: number
  original_visible_from?: string | null; original_visible_from_local?: string | null
}
const markets: { value: EntityType; label: string }[] = [
  { value: 'game', label: 'เกม' }, { value: 'package', label: 'แพ็กเกจเกม' },
  { value: 'social_service', label: 'บริการโซเชียล' }, { value: 'product', label: 'สินค้าเกม' },
  { value: 'game_account', label: 'บัญชีเกม' }, { value: 'affiliate_gear', label: 'อุปกรณ์เกม' },
  { value: 'affiliate_membership', label: 'สมาชิกและการสมัคร' },
]
const session = useSession()
const entityType = ref<EntityType>('game')
const items = ref<MarketItem[]>([])
const loading = ref(false)
const saving = ref<string | null>(null)
const error = ref('')
const notice = ref('')
const reason = ref('')
const query = ref('')
const page = ref(1)
const pageSize = 50
const total = ref(0)
const pages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const filtered = computed(() => items.value.filter(item => `${item.name} ${item.id} ${item.category ?? ''}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())))
const toLocalInput = (value: string | null) => {
  if (!value) return null
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

async function load() {
  loading.value = true; error.value = ''; notice.value = ''; items.value = []
  try {
    const params = new URLSearchParams({ entity_type: entityType.value, q: query.value.trim(), page: String(page.value), page_size: String(pageSize) })
    const response = await api<{ items: MarketItem[]; total: number }>(`merchandising/items?${params}`)
    total.value = response.total
    items.value = response.items.map(item => {
      const localSchedule = toLocalInput(item.visible_from)
      return { ...item, original_visible_from: item.visible_from,
        original_visible_from_local: localSchedule, visible_from: localSchedule }
    })
  } catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}
async function save(item: MarketItem) {
  if (saving.value || reason.value.trim().length < 10) return
  if (!window.confirm('ยืนยันบันทึกการเปลี่ยนแปลงของ ' + item.name + ' หรือไม่')) return
  saving.value = item.id; error.value = ''; notice.value = ''
  try {
    const updated = await api<{ version: number }>('merchandising/items', {
      csrf: session.account?.csrf,
      body: {
        entity_type: entityType.value, entity_id: item.id, expected_version: item.version,
        visible: item.visible, category: item.override_category?.trim() || null,
        sort_order: Number(item.sort_order), featured: item.featured,
        visible_from: item.visible_from === item.original_visible_from_local
          ? item.original_visible_from ?? null
          : item.visible_from ? new Date(item.visible_from).toISOString() : null,
        reason: reason.value.trim(), confirm: true,
      },
    })
    item.version = updated.version
    if (item.visible_from !== item.original_visible_from_local) {
      item.original_visible_from = item.visible_from ? new Date(item.visible_from).toISOString() : null
      item.original_visible_from_local = item.visible_from
    }
    notice.value = `บันทึก ${item.name} แล้ว`
    reason.value = ''
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = null }
}
onMounted(load)
</script>

<template>
  <section class="surface space-y-4" aria-labelledby="market-manager-title">
    <div class="section-heading"><div><h2 id="market-manager-title">จัดการรายการตลาด</h2><p>ปรับการแสดงผลของรายการที่ผ่านการตรวจและอนุมัติแล้ว</p></div>
      <button type="button" :disabled="loading" @click="load">โหลดใหม่</button>
    </div>
    <div class="commerce-toolbar grid gap-3 sm:grid-cols-2">
      <label>ตลาด<select v-model="entityType" :disabled="loading || !!saving" @change="page = 1; load()"><option v-for="market in markets" :key="market.value" :value="market.value">{{ market.label }}</option></select></label>
      <label>ค้นหารายการ<input v-model="query" type="search" autocomplete="off" @keydown.enter.prevent="page = 1; load()"></label>
    </div>
    <button type="button" :disabled="loading" @click="page = 1; load()">ค้นหา</button>
    <label>เหตุผลการเปลี่ยนแปลง<input v-model="reason" minlength="10" maxlength="1000" required placeholder="ระบุเหตุผลอย่างน้อย 10 ตัวอักษร"></label>
    <p v-if="loading" role="status">กำลังโหลดรายการตลาด…</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="!loading && !filtered.length" role="status">ไม่พบรายการตลาด</p>
    <div class="section-heading" aria-label="เปลี่ยนหน้ารายการ">
      <button type="button" :disabled="loading || page <= 1" @click="page--; load()">ก่อนหน้า</button>
      <span>หน้า {{ page }} / {{ pages }} · {{ total }} รายการ</span>
      <button type="button" :disabled="loading || page >= pages" @click="page++; load()">ถัดไป</button>
    </div>
    <div v-for="item in filtered" :key="entityType + ':' + item.id" class="surface space-y-3 p-4" :data-item="item.id">
      <div class="section-heading"><div><h3>{{ item.name }}</h3><small>#{{ item.id }} · {{ item.gate === 'eligible' ? 'ผ่านเกณฑ์เผยแพร่' : 'รอตรวจหรือยังไม่เผยแพร่' }}</small></div>
        <button type="button" :disabled="saving === item.id || item.gate !== 'eligible' || reason.trim().length < 10" @click="save(item)">{{ saving === item.id ? 'กำลังบันทึก…' : 'บันทึก' }}</button>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="inline-choice"><input v-model="item.visible" type="checkbox" :disabled="item.gate !== 'eligible'"> แสดงในตลาด</label>
        <label class="inline-choice"><input v-model="item.featured" type="checkbox" :disabled="item.gate !== 'eligible'"> รายการแนะนำ</label>
        <label>หมวดหมู่<input v-model="item.override_category" maxlength="100" placeholder="ใช้หมวดหมู่เดิม"></label>
        <label>ลำดับแสดง<input v-model.number="item.sort_order" type="number" min="-100000" max="100000"></label>
      </div>
      <label>เริ่มแสดงตามเวลา<input v-model="item.visible_from" type="datetime-local" :disabled="item.gate !== 'eligible'"></label>
    </div>
  </section>
</template>
