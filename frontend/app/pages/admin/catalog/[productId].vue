<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
type Variant = { id: string; sku: string; name: string; quantity: string; status: string; fulfillment_mode: string }
type AdminProduct = { id: string; name: string; slug: string; description: string | null; product_type: string; status: string; canonical_id: string; row_version: number; fromCatalogProductVariantsProductId: Variant[] }
const route = useRoute(); const { $api } = useNuxtApp(); const productId = computed(() => String(route.params.productId ?? ''))
const { data, status, error, refresh } = await useAsyncData<AdminProduct>(`admin-catalog-product:${productId.value}`, () => $api.getJson(`v1/catalog/admin/products/${encodeURIComponent(productId.value)}`))
const form = reactive({ name: '', slug: '', description: '' }); const busy = ref(false); const message = ref(''); const failed = ref(false)
watch(data, (product) => { if (product) { form.name = product.name; form.slug = product.slug; form.description = product.description ?? '' } }, { immediate: true })
async function save() {
  if (!data.value || data.value.status !== 'draft') return
  busy.value = true; message.value = ''; failed.value = false
  try { await $api.patchJson(`v1/catalog/products/${encodeURIComponent(productId.value)}`, { name: form.name.trim(), slug: form.slug.trim(), description: form.description }); message.value = 'บันทึกรายละเอียดสินค้าแล้ว'; await refresh() }
  catch (error) { failed.value = true; message.value = error instanceof ApiRequestError && error.status === 409 ? 'ข้อมูลถูกแก้ไขพร้อมกัน กรุณาโหลดใหม่' : 'บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลและสิทธิ์' }
  finally { busy.value = false }
}
const errorMessage = computed(() => error.value instanceof ApiRequestError && error.value.status === 403 ? 'บัญชีนี้ไม่มีสิทธิ์จัดการ Catalog' : error.value instanceof ApiRequestError && error.value.status === 404 ? 'ไม่พบสินค้า' : 'โหลดสินค้าไม่สำเร็จ')
</script>
<template>
  <section class="catalog-admin-detail" data-v49-screen-id="79">
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / <NuxtLink to="/admin/catalog">Catalog</NuxtLink> / รายละเอียดสินค้า</p>
    <div class="detail-heading"><div><span class="eyebrow">ADMIN · V49</span><h1>จัดการสินค้า</h1><p>แก้ไขข้อมูลสินค้า draft; สถานะเผยแพร่และราคาไม่เปลี่ยนจากหน้านี้</p></div><NuxtLink class="button-secondary" to="/admin/catalog">กลับรายการ</NuxtLink></div>
    <div v-if="status==='pending'" class="state-panel" aria-live="polite">กำลังโหลดสินค้า…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert"><strong>{{ errorMessage }}</strong><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
    <template v-else-if="data">
      <div class="detail-card"><dl class="metadata"><dt>Canonical ID</dt><dd>{{ data.canonical_id }}</dd><dt>ประเภท</dt><dd>{{ data.product_type }}</dd><dt>สถานะ</dt><dd>{{ data.status }}</dd><dt>Row version</dt><dd>{{ data.row_version }}</dd></dl></div>
      <form class="detail-card" @submit.prevent="save"><label class="form-field">ชื่อสินค้า<input v-model.trim="form.name" maxlength="240" required :disabled="data.status!=='draft'"></label><label class="form-field">Slug<input v-model.trim="form.slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxlength="160" required :disabled="data.status!=='draft'"></label><label class="form-field">รายละเอียด<textarea v-model="form.description" maxlength="10000" rows="5" :disabled="data.status!=='draft'" /></label><p v-if="data.status!=='draft'" class="admin-note">แก้ไขผ่านหน้านี้เปิดเฉพาะ draft เพื่อป้องกันการเปลี่ยนข้อมูลที่เผยแพร่</p><button class="form-submit" :disabled="busy || data.status!=='draft'">{{ busy ? 'กำลังบันทึก…' : 'บันทึก Draft' }}</button><p v-if="message" :class="failed?'form-error':'form-success'" role="status">{{ message }}</p></form>
      <section class="detail-card"><h2>แพ็กเกจและ variants</h2><div v-if="data.fromCatalogProductVariantsProductId.length" class="table-frame"><table><thead><tr><th>SKU</th><th>ชื่อ</th><th>จำนวน</th><th>Fulfillment</th><th>สถานะ</th></tr></thead><tbody><tr v-for="variant in data.fromCatalogProductVariantsProductId" :key="variant.id"><td>{{ variant.sku }}</td><td>{{ variant.name }}</td><td>{{ variant.quantity }}</td><td>{{ variant.fulfillment_mode }}</td><td>{{ variant.status }}</td></tr></tbody></table></div><p v-else class="admin-note">ไม่มี variants ในข้อมูลจริง</p></section>
    </template>
  </section>
</template>
<style scoped>
.catalog-admin-detail{max-width:980px;margin:auto}.detail-heading{display:flex;align-items:center;justify-content:space-between;margin:20px 0}.detail-heading h1{margin:5px 0;font-size:27px}.detail-heading p{margin:0;color:var(--muted)}.detail-card{margin:14px 0;padding:17px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.metadata{display:grid;grid-template-columns:130px 1fr;gap:8px 14px;margin:0;font-size:13px}.metadata dt{color:var(--muted)}.metadata dd{margin:0;overflow-wrap:anywhere}.form-field{display:grid;gap:6px;margin:13px 0;font-size:13px}.form-field input,.form-field textarea{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit}.form-field input:disabled,.form-field textarea:disabled{opacity:.65}.form-submit{min-height:40px;padding:0 15px;border:0;border-radius:8px;color:#fff;background:var(--primary);font-weight:700}.form-submit:disabled{opacity:.55}.form-error{color:#b42318}.form-success{color:#176b45}.admin-note{color:var(--muted);font-size:12px}.table-frame{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:10px;text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}th{font-size:11px;color:var(--muted)}@media(max-width:620px){.detail-heading{align-items:flex-start}.metadata{grid-template-columns:100px 1fr}}
</style>
