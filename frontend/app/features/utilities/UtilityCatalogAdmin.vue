<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useSession } from '../../stores/session'
import LocaleLink from '../../components/navigation/LocaleLink.vue'
import { useUtilityRepository } from './repository'

const props = defineProps<{ market: 'mobile' | 'prepaid' }>()
const session = useSession()
const repo = useUtilityRepository()
const allowed = computed(() => session.account?.role === 'admin' &&
  session.account.permissions.some(permission => permission === 'catalog' || permission === 'publish'))
const search = ref('')
const editing = ref<string | null>(null)
const deleting = ref<string | null>(null)
const message = ref('')
const error = ref('')
const form = reactive({ title: '', description: '', price: '', stock: '', published: false })
const items = computed(() => repo.catalog.list(props.market).filter(item =>
  item.title.toLowerCase().includes(search.value.trim().toLowerCase())))
function edit(id = '') {
  if (!allowed.value) return
  const item = id ? repo.catalog.find(id) : undefined
  editing.value = id
  Object.assign(form, { title: item?.title ?? '', description: item?.description ?? '',
    price: item ? String(item.priceMinor / 100) : '', stock: item?.stock == null ? '' : String(item.stock),
    published: item?.published ?? false })
  error.value = ''
}
function save() {
  if (!allowed.value || editing.value === null) return
  const price = Number(form.price)
  const stock = form.stock === '' ? null : Number(form.stock)
  if (!form.title.trim() || !form.price || !Number.isFinite(price) || price <= 0 ||
      (stock !== null && (!Number.isSafeInteger(stock) || stock < 0))) {
    error.value = 'กรุณาระบุชื่อ ราคา และจำนวนให้ถูกต้อง'
    return
  }
  const patch = { title: form.title, description: form.description, priceMinor: Math.round(price * 100), stock, published: form.published }
  const result = editing.value ? repo.catalog.update(editing.value, patch) : repo.catalog.create({ ...patch, market: props.market })
  if (!result.ok) { error.value = 'บันทึกไม่สำเร็จ'; return }
  editing.value = null
  message.value = 'บันทึกรายการจำลองแล้ว'
}
function remove() {
  if (!allowed.value || !deleting.value) return
  const result = repo.catalog.remove(deleting.value)
  deleting.value = null
  if (result.ok) message.value = 'ลบรายการจำลองแล้ว'
  else error.value = 'ลบไม่สำเร็จ'
}
</script>

<template>
  <section class="utility-admin">
    <header><div><p>SocialOne · Admin</p><h1>{{ market === 'mobile' ? 'จัดการเติมเงินมือถือ' : 'จัดการบัตรเติมเงิน' }}</h1></div>
      <LocaleLink to="/admin">กลับ Admin</LocaleLink></header>
    <p v-if="!allowed" role="alert">คุณไม่มีสิทธิ์จัดการแค็ตตาล็อก</p>
    <template v-else>
      <p>ข้อมูลจำลองในเครื่อง การเปลี่ยนแปลงจะแสดงในหน้าร้านบริการดิจิทัล</p>
      <div class="toolbar"><label>ค้นหา <input v-model="search" type="search"></label><button @click="edit()">เพิ่มรายการ</button>
        <LocaleLink :to="market === 'mobile' ? '/mobile-topup' : '/prepaid-cards'">ดูหน้าร้าน</LocaleLink></div>
      <p v-if="message" role="status">{{ message }}</p><p v-if="error" role="alert">{{ error }}</p>
      <form v-if="editing !== null" @submit.prevent="save">
        <h2>{{ editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ' }}</h2>
        <label>ชื่อ <input v-model="form.title" required maxlength="150"></label>
        <label>รายละเอียด <textarea v-model="form.description" maxlength="1000" /></label>
        <label>ราคา (บาท) <input v-model="form.price" type="number" min="0.01" step="0.01" required></label>
        <label>จำนวนคงเหลือ <input v-model="form.stock" type="number" min="0" step="1"></label>
        <label><input v-model="form.published" type="checkbox"> เผยแพร่</label>
        <div><button type="submit">บันทึก</button><button type="button" @click="editing = null">ยกเลิก</button></div>
      </form>
      <div v-if="deleting" role="alert" class="confirm">ยืนยันการลบรายการ?
        <button @click="remove">ยืนยันลบ</button><button @click="deleting = null">ยกเลิก</button></div>
      <p v-if="!items.length">ไม่พบรายการ</p>
      <article v-for="item in items" :key="item.id">
        <div><strong>{{ item.title }}</strong><p>{{ item.description }}</p></div>
        <span>{{ (item.priceMinor / 100).toFixed(2) }} ฿ · {{ item.published ? 'เผยแพร่' : 'ร่าง' }}</span>
        <div><button @click="edit(item.id)">แก้ไข</button><button @click="repo.catalog.togglePublish(item.id)">เปลี่ยนสถานะ</button>
          <button @click="deleting = item.id">ลบ</button></div>
      </article>
    </template>
  </section>
</template>

<style scoped>
.utility-admin,.utility-admin form { display:grid; gap:.85rem; min-width:0 }
.utility-admin header,.toolbar,.utility-admin article,.confirm { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.7rem }
.utility-admin article,.utility-admin form,.confirm { padding:.85rem; border:1px solid #879cb4; border-radius:.65rem }
.utility-admin label { display:grid; gap:.3rem }
.utility-admin input:not([type=checkbox]),.utility-admin textarea,.utility-admin button { padding:.45rem .7rem; border:1px solid #879cb4; border-radius:.45rem; font:inherit; color:inherit; background:transparent }
.utility-admin button { margin:.15rem; cursor:pointer }
.utility-admin h1,.utility-admin h2,.utility-admin p { margin:0 }
</style>
