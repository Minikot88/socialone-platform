<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import AdminWorkspace from '~/components/AdminWorkspace.vue'

type CategoryType = { id: string; name: string; code: string }
type Fields = { name: string; sort_order: number; active: boolean }
type Snapshot = Fields & { category_type_id: string; parent_id: string | null; code: string; slug: string }
type Category = Snapshot & {
  id: string
  relatedCategoryTypeId: Omit<CategoryType, 'id'>
  relatedParentId: { name: string } | null
  _count: { fromCatalogProductCategoriesCategoryId: number }
}
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const local = useLocalePath()
const label = (th: string, en: string) => locale.value === 'en' ? en : th
const base = 'v1/master-data/'
const rows = ref<Page<Category>>()
const types = ref<Page<CategoryType>>()
const status = ref<'loading' | 'ready' | 'failed' | 'denied' | 'login'>('loading')
const saving = ref(false)
const result = ref<'saved' | 'conflict' | 'invalid' | 'uncertain'>()
const locked = computed(() => saving.value || result.value === 'uncertain' || result.value === 'conflict')
const empty = (): Snapshot => ({ name: '', code: '', slug: '', category_type_id: '', parent_id: null, sort_order: 0, active: false })
const form = ref(empty())
const newType = reactive({ name: '', code: '' })
const selected = ref<Category>()
const editor = ref<HTMLElement>()
const feedback = ref<HTMLElement>()
const reset = () => {
  selected.value = undefined
  form.value = empty()
  newType.name = ''
  newType.code = ''
}
function denied(error: unknown) {
  if (!(error instanceof ApiRequestError && [401, 403].includes(error.status))) return false
  status.value = error.status === 401 ? 'login' : 'denied'
  reset()
  result.value = undefined
  types.value = rows.value = undefined
  return true
}
async function load(page = 1, typePage = 1, saved = false) {
  if (saving.value) return
  status.value = 'loading'
  result.value = saved ? 'saved' : undefined
  reset()
  rows.value = types.value = undefined
  try {
    const [categories, options] = await Promise.all([
      $api.getJson<Page<Category>>(base + 'admin/categories?page=' + page + '&pageSize=25', { cache: 'no-store' }),
      $api.getJson<Page<CategoryType>>(base + 'category-types?page=' + typePage + '&pageSize=100', { cache: 'no-store' }),
    ])
    if (!Array.isArray(categories.data) || !Array.isArray(options.data) || categories.page !== page || options.page !== typePage) throw new Error()
    rows.value = categories
    types.value = options
    status.value = 'ready'
  } catch (error) {
    if (!denied(error)) status.value = 'failed'
  }
}
onMounted(() => load())
function snapshot({ name, code, slug, sort_order, active, category_type_id, parent_id }: Category): Snapshot {
  return { name, code, slug, sort_order, active, category_type_id, parent_id }
}
function edit(row: Category, child = false) {
  if (locked.value) return
  result.value = undefined
  selected.value = child ? undefined : row
  form.value = child ? { ...empty(), category_type_id: row.category_type_id, parent_id: row.id } : snapshot(row)
  editor.value?.focus()
}
async function save(kind: 'type' | 'category') {
  if (locked.value || status.value !== 'ready') return
  const current = selected.value
  const draft = { ...form.value, name: form.value.name.trim(), code: current?.code ?? form.value.code.trim() }
  if (kind === 'category' && draft.active !== (current?.active ?? false) &&
    !window.confirm(label('ยืนยันการเปลี่ยนสถานะหมวดหมู่บนหน้าร้าน', 'Confirm changing storefront category visibility'))) return
  saving.value = true
  result.value = undefined
  try {
    if (kind === 'type') {
      const input = { code: newType.code.trim(), name: newType.name.trim() }
      const receipt = await $api.postJson<typeof input, CategoryType>(base + 'category-types', input)
      if (!receipt.id || receipt.code !== input.code || receipt.name !== input.name) throw new Error()
    } else {
      const changes = { original: current && snapshot(current), name: draft.name, active: draft.active, sort_order: draft.sort_order }
      const receipt = current
        ? await $api.patchJson<typeof changes, Snapshot & { id: string }>(base + 'admin/categories/' + current.id, changes)
        : await $api.postJson<Snapshot, Snapshot & { id: string }>(base + 'categories', draft)
      if (!receipt.id || (current && current.id !== receipt.id) ||
        (Object.keys(draft) as (keyof Snapshot)[]).some(key => draft[key] !== receipt[key])) throw new Error()
    }
  } catch (error) {
    if (!denied(error)) {
      const code = error instanceof ApiRequestError ? error.status : 0
      result.value = code === 400 ? 'invalid' : [404, 409].includes(code) ? 'conflict' : 'uncertain'
    }
    await nextTick()
    feedback.value?.focus()
    return
  } finally {
    saving.value = false
  }
  await load(current ? rows.value?.page : 1, 1, true)
}
</script>

<template>
  <AdminWorkspace>
    <section class="category-admin">
      <NuxtLink :to="local('/admin/catalog')">← {{ label('จัดการสินค้า', 'Product catalog') }}</NuxtLink>
      <h1>{{ label('หมวดหมู่สินค้า', 'Product categories') }}</h1>
      <p>{{ label('สร้างหมวดหมู่แล้วเปิดใช้งานเพื่อเชื่อมกับสินค้าฉบับร่าง การเปิดหมวดหมู่จะไม่เผยแพร่สินค้า', 'Activate a category to link it to drafts. This does not publish products.') }}</p>
      <div ref="feedback" role="status" tabindex="-1">
        <p v-if="result === 'saved'">{{ label('บันทึกแล้ว', 'Saved') }}</p>
        <p v-if="result === 'invalid'">{{ label('ตรวจสอบข้อมูลที่กรอก', 'Check the form fields.') }}</p>
        <p v-if="result === 'conflict'">{{ label('ข้อมูลเปลี่ยน รหัสซ้ำ หรือมีรายการที่ใช้งานอยู่ โปรดตรวจสอบอีกครั้ง', 'Data changed, a code is in use, or there are active dependencies. Refresh to check.') }}</p>
        <p v-if="result === 'uncertain'">{{ label('ยังยืนยันผลไม่ได้ โหลดรายการเพื่อตรวจสอบก่อนทำต่อ', 'Save unconfirmed. Reload and check the list before continuing.') }}</p>
        <p v-if="status === 'loading'">{{ label('กำลังโหลด…', 'Loading…') }}</p>
        <p v-if="status === 'failed'">{{ label('โหลดรายการไม่สำเร็จ', 'Could not load categories.') }}</p>
        <NuxtLink v-if="status === 'login'" :to="local('/auth/login')">{{ label('เข้าสู่ระบบ', 'Sign in') }}</NuxtLink>
        <p v-if="status === 'denied'">{{ label('ไม่มีสิทธิ์จัดการหมวดหมู่', 'Category management access denied.') }}</p>
        <button v-if="status === 'failed' || result === 'conflict' || result === 'uncertain'" type="button" class="button-secondary" @click="load()">{{ label('โหลดรายการอีกครั้ง', 'Reload list') }}</button>
      </div>

      <div v-if="status === 'ready' && rows && types" class="columns">
        <section class="panel">
          <h2>{{ label('หมวดหมู่ทั้งหมด', 'All categories') }} ({{ rows.total }})</h2>
          <p v-if="!rows.data.length">{{ label('ยังไม่มีหมวดหมู่ในหน้านี้', 'No categories on this page.') }}</p>
          <article v-for="row in rows.data" :key="row.id">
            <div>
              <strong>{{ row.name }}</strong> · {{ row.active ? label('เปิดใช้งาน', 'Active') : label('ปิดอยู่', 'Inactive') }}
              <p>{{ row.relatedCategoryTypeId.name }} / {{ row.relatedParentId?.name ? row.relatedParentId.name + ' / ' : '' }}{{ row.code }}</p>
              <small>{{ label('สินค้าที่เชื่อม', 'Linked products') }} {{ row._count.fromCatalogProductCategoriesCategoryId }} · {{ label('ลำดับ', 'Order') }} {{ row.sort_order }}</small>
            </div>
            <div class="actions">
              <button class="button-secondary" :disabled="locked" @click="edit(row)">{{ label('แก้ไข', 'Edit') }}</button>
              <button v-if="row.active" class="button-secondary" :disabled="locked" @click="edit(row, true)">{{ label('เพิ่มหมวดย่อย', 'Add child') }}</button>
            </div>
          </article>
          <div v-if="rows.total > rows.pageSize" class="actions">
            <button :disabled="locked || rows.page <= 1" @click="load(rows.page - 1)">{{ label('ก่อนหน้า', 'Previous') }}</button>
            {{ rows.page }}
            <button :disabled="locked || rows.page * rows.pageSize >= rows.total" @click="load(rows.page + 1)">{{ label('ถัดไป', 'Next') }}</button>
          </div>
        </section>
        <div>
          <details class="panel" :open="!types.total">
            <summary>{{ label('เพิ่มประเภทหมวดหมู่', 'Add category type') }}</summary>
            <form @submit.prevent="save('type')">
              <fieldset :disabled="locked">
                <label>{{ label('รหัสประเภท', 'Type code') }}<input v-model.trim="newType.code" maxlength="60" required></label>
                <label>{{ label('ชื่อประเภท', 'Type name') }}<input v-model.trim="newType.name" maxlength="160" required></label>
                <button class="button-secondary">{{ label('บันทึกประเภท', 'Save type') }}</button>
              </fieldset>
            </form>
          </details>
          <form class="panel" @submit.prevent="save('category')">
            <h2 ref="editor" tabindex="-1">{{ selected ? label('แก้ไขหมวดหมู่', 'Edit category') : label('เพิ่มหมวดหมู่', 'Add category') }}</h2>
            <fieldset :disabled="locked">
              <p v-if="selected || form.parent_id">{{ selected?.relatedCategoryTypeId.name ?? rows.data.find(row => row.id === form.parent_id)?.name }} / {{ selected?.code ?? label('หมวดย่อย', 'Child category') }}</p>
              <template v-else>
                <label>{{ label('ประเภท', 'Type') }}
                  <select v-model="form.category_type_id" required>
                    <option value="" disabled>{{ label('เลือกประเภท', 'Select type') }}</option>
                    <option v-for="item in types.data" :key="item.id" :value="item.id">{{ item.name }} ({{ item.code }})</option>
                  </select>
                </label>
                <div v-if="types.total > types.pageSize" class="actions">
                  <button type="button" :disabled="types.page <= 1" @click="load(rows.page, types.page - 1)">{{ label('ประเภทก่อนหน้า', 'Previous types') }}</button>
                  <button type="button" :disabled="types.page * types.pageSize >= types.total" @click="load(rows.page, types.page + 1)">{{ label('ประเภทถัดไป', 'More types') }}</button>
                </div>
              </template>
              <template v-if="!selected">
                <label>{{ label('รหัสหมวดหมู่', 'Category code') }}<input v-model.trim="form.code" required maxlength="60"></label>
                <label>Slug<input v-model.trim="form.slug" required maxlength="180" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="game-topup"></label>
              </template>
              <label>{{ label('ชื่อหมวดหมู่', 'Category name') }}<input v-model.trim="form.name" required maxlength="160"></label>
              <label>{{ label('ลำดับ', 'Sort order') }}<input v-model.number="form.sort_order" type="number" min="0" max="100000" required></label>
              <label class="actions"><input v-model="form.active" type="checkbox">{{ label('เปิดใช้งาน', 'Active') }}</label>
              <div class="actions">
                <button class="button-primary" :disabled="!form.category_type_id">{{ label('บันทึกหมวดหมู่', 'Save category') }}</button>
                <button v-if="selected || form.parent_id" type="button" class="button-secondary" @click="reset">{{ label('ยกเลิก', 'Cancel') }}</button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </section>
  </AdminWorkspace>
</template>

<style scoped>
.category-admin { min-width: 0; overflow-wrap: anywhere; }
.columns { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(290px, 1fr); gap: 18px; align-items: start; }
.panel { padding: 18px; min-width: 0; border: 1px solid var(--border); border-radius: 18px; background: var(--surface); margin-block: 12px; }
h1, h2 { margin: 12px 0; font-size: 1.4rem; }
h2 { font-size: 1.1rem; }
fieldset, label { display: grid; min-width: 0; gap: 6px; }
fieldset { border: 0; padding: 0; margin: 14px 0 0; gap: 14px; }
input:not([type=checkbox]), select { width: 100%; min-width: 0; padding: 10px; border: 1px solid var(--border); color: inherit; background: var(--surface); border-radius: 10px; }
article, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
article { justify-content: space-between; padding-block: 14px; border-top: 1px solid var(--border); }
article p { margin-block: 4px; }
summary, button { cursor: pointer; }
button:disabled { cursor: default; opacity: .6; }
@media (max-width: 920px) { .columns { grid-template-columns: minmax(0, 1fr); gap: 0; } }
</style>
