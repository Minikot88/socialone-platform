<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import { api, uploadAsset } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
interface Asset { id: number; entity: string; reference: string; role: string; url: string; alt: string; source_url: string; license_note: string; status: string; owner_name: string; rights_url: string; usage_scope: string; provenance: string; rights_checked_at: string | null; rights_expires_at: string | null; http_status: number | null; media_type: string | null; health_checked_at: string | null; target_name?: string|null; quality?: {is_genuine_art:boolean;issues:string[]} }
const rows = ref<Asset[]>([])
const verifiedArtCount = ref(0)
const query = ref('')
const error = ref('')
const busy = ref(false)
const session = useSession()
const props = defineProps<{ assetId?: number }>()
const fixture = ref(false)
const selectedId = ref<number>()
const selected = computed(() => rows.value.find(r => r.id === selectedId.value))
const selectedPreview = computed(() => selected.value?.url.startsWith('/api/v1/media/')
  ? selected.value.url.replace('/api/v1/media/', '/api/v1/market/staff/assets/') + '/preview'
  : selected.value?.url ?? '')
const queued = ref(false)
const uploadFile = ref<File>()
const uploadPreview = ref('')
const uploadState = ref('')
const form = reactive({ entity: 'game', reference: '', role: 'cover', url: '', alt: '', source_url: '', license_note: '', status: 'pending', owner_name: '', rights_url: '', usage_scope: 'unverified', provenance: 'unverified', rights_checked_at: '', rights_expires_at: '' })
function localTime(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
async function load() {
  const result = await api<{ assets: Asset[]; verified_art_count?: number }>('market/staff/assets?asset_id=' + (props.assetId ?? 0))
  rows.value = result.assets
  verifiedArtCount.value = result.verified_art_count ?? rows.value.filter(row=>row.quality?.is_genuine_art).length
  fixture.value = document.documentElement.dataset.fixtures === 'true' && session.account?.permissions.includes('roles') === true
}
function edit(a: Asset) {
  selectedId.value = a.id; queued.value = false
  const { entity, reference, role, url, alt, source_url, license_note, status, owner_name, rights_url, usage_scope, provenance } = a
  Object.assign(form, { entity, reference, role, url, alt, source_url, license_note, owner_name, rights_url, usage_scope, provenance,
    rights_checked_at: localTime(a.rights_checked_at), rights_expires_at: localTime(a.rights_expires_at),
    status: status === 'approved' && !fixture.value ? 'pending' : status })
}
async function save() {
  if (busy.value) return
  busy.value = true; error.value = ''
  try {
    const saved = await api<{ id: number }>('market/staff/assets', { body: { ...form,
      rights_checked_at: form.rights_checked_at ? new Date(form.rights_checked_at).toISOString() : null,
      rights_expires_at: form.rights_expires_at ? new Date(form.rights_expires_at).toISOString() : null,
    }, csrf: session.account?.csrf })
    selectedId.value = saved.id
    toast.success('บันทึกสถานะและหลักฐานสิทธิ์ภาพแล้ว')
    try { await load() } catch (e) { error.value = (e as Error).message }
  }
  catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
function chooseUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  uploadFile.value = file
  if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value)
  uploadPreview.value = file ? URL.createObjectURL(file) : ''
  uploadState.value = ''
}
async function upload() {
  if (!uploadFile.value || busy.value) return
  busy.value = true; error.value = ''; uploadState.value = 'uploading'
  try {
    const saved = await uploadAsset<{ id: number; url: string }>(uploadFile.value, {
      entity: form.entity, reference: form.reference, role: form.role, alt: form.alt,
      source_url: form.source_url, license_note: form.license_note, owner_name: form.owner_name,
    }, session.account?.csrf ?? '')
    selectedId.value = saved.id; form.url = window.location.origin + saved.url; form.status = 'pending'
    uploadState.value = 'success'; toast.success('Image uploaded for review'); await load()
  } catch (e) { error.value = (e as Error).message; uploadState.value = 'error' }
  finally { busy.value = false }
}
onMounted(async () => {
  try {
    await load()
    if (props.assetId && rows.value[0]) edit(rows.value[0])
  } catch (failure) { error.value = (failure as Error).message }
})
onBeforeUnmount(() => { if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value) })
async function checkHealth() {
  if (!selectedId.value) return
  busy.value = true; error.value = ''
  try { await api(`market/staff/assets/${selectedId.value}/check`, { body: {}, csrf: session.account?.csrf }); queued.value = true }
  catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
async function refresh() {
  if (busy.value) return
  busy.value = true; error.value = ''
  try { await load() } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
</script>
<template>
  <section class="surface asset-manager space-y-3" aria-labelledby="assets-title">
    <div class="section-heading"><div><p class="eyebrow">ASSET LIBRARY</p><h2 id="assets-title">{{ $t('assetManager.001') }}</h2></div><span>{{ rows.length }} {{ $t('assetManager.002') }} · {{ verifiedArtCount }} verified art</span></div>
    <p>{{ $t('assetManager.003') }}</p>
    <LocaleLink :to="{ path: '/admin', query: { section: 'images' } }">รายการรูปภาพและส่งตรวจ</LocaleLink>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="selected" class="asset-quality" :data-genuine-art="selected.quality?.is_genuine_art === true"><p>HTTP {{ selected.http_status ?? '—' }} · {{ selected.media_type || '—' }} · {{ selected.health_checked_at || $t('realContent.unverified') }}</p><p role="status">{{ selected.quality?.is_genuine_art ? 'Verified artwork' : 'Not counted as art' }}<span v-if="selected.quality?.issues?.length"> · {{ selected.quality.issues.join(', ') }}</span></p><p v-if="selected.target_name">Target: {{ selected.target_name }}</p></div>
    <img v-if="selectedPreview" :src="selectedPreview" alt="Selected asset preview" width="160" height="120" loading="lazy">
    <div class="asset-actions">
      <button v-if="selected" type="button" :disabled="busy" @click="checkHealth">{{ $t('realContent.checkImage') }}</button>
      <button type="button" :disabled="busy" @click="refresh">{{ $t('realContent.refresh') }}</button>
    </div>
    <p v-if="queued" role="status">{{ $t('realContent.queued') }}</p>
    <label>{{ $t('assetManager.004') }}<input v-model="query" type="search" :placeholder="$t('assetManager.005')"></label>
    <div class="asset-list"><button v-for="a in rows.filter(r => (r.alt + r.reference + (r.target_name || '')).toLowerCase().includes(query.toLowerCase()))" :key="a.id" type="button" :aria-pressed="selectedId === a.id" @click="edit(a)"><span dir="auto">{{ a.alt }}</span><small>{{ a.target_name || a.entity + ' #' + a.reference }} · {{ a.status }} · {{ a.quality?.is_genuine_art ? 'Verified art' : 'Not counted as art' }}</small><small v-if="a.quality?.issues.length">{{ a.quality.issues.join(', ') }}</small></button></div>
    <form class="form-grid" @submit.prevent="save">
      <label>{{ $t('ui.category') }}<select v-model="form.entity"><option value="game">{{ $t('assetManager.006') }}</option><option value="package">{{ $t('ui.package') }}</option><option value="product">{{ $t('assetManager.007') }}</option><option value="article">{{ $t('assetManager.008') }}</option><option value="promotion">{{ $t('common.promotions') }}</option></select></label>
      <label>{{ $t('assetManager.009') }}<input v-model="form.reference" required maxlength="80"></label>
      <label>{{ $t('assetManager.010') }}<select v-model="form.role"><option v-for="role in ['cover','icon','banner','gallery','logo','character','screenshot','package','currency']" :key="role" :value="role">{{ $t('realContent.roles.' + role) }}</option></select></label>
      <label>{{ $t('assetManager.011') }}<select v-model="form.status"><option value="pending">{{ $t('assetManager.012') }}</option><option v-if="fixture" value="approved">{{ $t('assetManager.013') }}</option><option value="disabled">{{ $t('assetManager.014') }}</option></select></label>
      <label>Image URL<input v-model="form.url" type="url" required></label>
      <label>{{ $t('assetManager.015') }}<input v-model="form.alt" required minlength="3" maxlength="180"></label>
      <label>{{ $t('assetManager.016') }}<input v-model="form.source_url" type="url" required></label>
      <label>{{ $t('assetManager.017') }}<textarea v-model="form.license_note" required minlength="10" maxlength="1000"></textarea></label>
      <label>{{ $t('assetManager.019') }}<input type="file" accept="image/png,image/jpeg" @change="chooseUpload"></label>
      <img v-if="uploadPreview" :src="uploadPreview" alt="Selected upload preview" width="160" height="120">
      <button type="button" :disabled="busy || !uploadFile || !form.reference || !form.alt || !form.source_url || !form.license_note" @click="upload">{{ busy && uploadState === 'uploading' ? $t('assetManager.020') : uploadState === 'error' ? $t('assetManager.022') : $t('assetManager.019') }}</button>
      <p v-if="uploadState === 'success'" role="status">{{ $t('assetManager.021') }}</p>
      <p v-if="uploadState === 'error'" role="status">{{ $t('assetManager.022') }}</p>
      <label>{{ $t('realContent.owner') }}<input v-model="form.owner_name" maxlength="180"></label>
      <label>{{ $t('realContent.rights') }}<input v-model="form.rights_url" type="url"></label>
      <label>{{ $t('realContent.scope') }}<select v-model="form.usage_scope"><option value="unverified">{{ $t('realContent.unverified') }}</option><option value="commercial">{{ $t('realContent.commercial') }}</option><option value="editorial">{{ $t('realContent.editorial') }}</option></select></label>
      <label>{{ $t('realContent.provenance') }}<select v-model="form.provenance"><option value="unverified">{{ $t('realContent.unverified') }}</option><option value="official">{{ $t('realContent.official') }}</option><option value="owner">{{ $t('realContent.ownerSupplied') }}</option></select></label>
      <label>{{ $t('realContent.checked') }}<input v-model="form.rights_checked_at" type="datetime-local"></label>
      <label>{{ $t('realContent.expires') }}<input v-model="form.rights_expires_at" type="datetime-local"></label>
      <button class="primary" type="submit" :disabled="busy">{{ $t('assetManager.018') }}</button>
    </form>
  </section>
</template>

<style scoped>
.asset-manager { min-inline-size: 0; overflow-wrap: anywhere; }
.asset-manager > :deep(a) { display: inline-flex; align-items: center; min-block-size: var(--touch-control); max-inline-size: 100%; }
.asset-list, .form-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); }
.asset-list { max-block-size: min(15rem, 40dvh); }
.asset-list button { text-align: start; }
.asset-actions { display: flex; flex-wrap: wrap; gap: var(--space-grid); }
.asset-quality { padding: var(--space-grid); border-inline-start: .25rem solid var(--border); background: var(--surface-raised); }
.asset-quality[data-genuine-art="true"] { border-color: var(--success); }
.form-grid { display: grid; gap: var(--space-grid); align-items: end; }
.asset-manager :is(input, select, textarea) { inline-size: 100%; min-inline-size: 0; }
.asset-manager button { min-inline-size: 0; max-inline-size: 100%; min-block-size: var(--touch-control); white-space: normal; }
</style>
