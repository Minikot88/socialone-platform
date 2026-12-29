<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../../components/CustomerSurface.vue'

type Address = {
  id: string; label: string | null; recipient: string; phone_e164: string | null
  line1: string; line2: string | null; city: string; region: string | null
  postal_code: string | null; country_code: string; is_default: boolean
}
type AddressInput = {
  label: string; recipient: string; phoneE164?: string; line1: string; line2: string
  city: string; region: string; postalCode: string; countryCode: string; isDefault: boolean
}
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const copy = computed(() => locale.value === 'en' ? {
  account: 'Account', title: 'Saved addresses', loading: 'Loading addresses…', retry: 'Try again',
  signIn: 'Sign in', signInPrompt: 'Sign in to manage your addresses', loadFailed: 'Could not load addresses.',
  empty: 'No saved addresses.', add: 'Add address', edit: 'Edit', remove: 'Delete', save: 'Save address',
  cancel: 'Cancel', confirm: 'Confirm deletion', deletePrompt: 'Delete this address?', default: 'Default address',
  makeDefault: 'Set as default', label: 'Label', recipient: 'Recipient', phone: 'Phone (international format)',
  line1: 'Address line 1', line2: 'Address line 2', city: 'City', region: 'Region',
  postal: 'Postal code', country: 'Country code', required: 'Complete the required fields.',
  invalidPhone: 'Enter a phone number in international format, such as +66812345678.',
  invalidCountry: 'Enter a two-letter country code.', phoneClear: 'This form cannot remove an existing phone number.',
  saved: 'Address saved.', deleted: 'Address deleted.', missing: 'Address is no longer available.',
  failed: 'Could not save the change. Check the details and try again.',
  uncertain: 'The result could not be confirmed. Review the refreshed addresses before making another change.',
  recheck: 'Refresh addresses', listChanged: 'Another creation completed. Review the refreshed addresses before starting again.',
  storageBlocked: 'Safe creation is unavailable. Recheck browser storage before creating an address.', storageCheck: 'Recheck browser storage',
  expired: 'The retry window expired. Review the current addresses before discarding the old request.', discardExpired: 'I reviewed addresses, discard expired request',
  resume: 'Resume pending creation', pending: 'A previous creation may still complete. Re-enter the original details to confirm or retry it.',
  mismatch: 'These details differ from the original request. Restore the original details to continue.',
  conflict: 'The server could not safely replay this request. Check your device clock and review the addresses before discarding it.',
  accountChanged: 'The account changed or access was denied. Sign in to the original account before retrying.',
  secureFailed: 'Could not prepare a safe retry. No request was sent.',
  changed: 'The original address was saved but has since changed. Review the current address.', acknowledge: 'I reviewed the list, dismiss conflict',
} : {
  account: 'บัญชี', title: 'ที่อยู่ที่บันทึกไว้', loading: 'กำลังโหลดที่อยู่…', retry: 'ลองอีกครั้ง',
  signIn: 'เข้าสู่ระบบ', signInPrompt: 'เข้าสู่ระบบเพื่อจัดการที่อยู่', loadFailed: 'โหลดที่อยู่ไม่สำเร็จ',
  empty: 'ยังไม่มีที่อยู่ที่บันทึกไว้', add: 'เพิ่มที่อยู่', edit: 'แก้ไข', remove: 'ลบ', save: 'บันทึกที่อยู่',
  cancel: 'ยกเลิก', confirm: 'ยืนยันการลบ', deletePrompt: 'ลบที่อยู่นี้หรือไม่', default: 'ที่อยู่หลัก',
  makeDefault: 'ตั้งเป็นที่อยู่หลัก', label: 'ชื่อเรียก', recipient: 'ชื่อผู้รับ', phone: 'เบอร์โทรระหว่างประเทศ',
  line1: 'ที่อยู่บรรทัด 1', line2: 'ที่อยู่บรรทัด 2', city: 'เมืองหรืออำเภอ', region: 'จังหวัดหรือรัฐ',
  postal: 'รหัสไปรษณีย์', country: 'รหัสประเทศ', required: 'กรุณากรอกข้อมูลที่จำเป็น',
  invalidPhone: 'กรอกเบอร์โทรระหว่างประเทศ เช่น +66812345678',
  invalidCountry: 'กรอกรหัสประเทศ 2 ตัวอักษร', phoneClear: 'แบบฟอร์มนี้ไม่สามารถลบเบอร์โทรเดิมได้',
  saved: 'บันทึกที่อยู่แล้ว', deleted: 'ลบที่อยู่แล้ว', missing: 'ไม่พบที่อยู่นี้แล้ว',
  failed: 'เปลี่ยนแปลงไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง',
  uncertain: 'ยังยืนยันผลไม่ได้ กรุณาตรวจสอบรายการที่โหลดใหม่ก่อนเปลี่ยนแปลงอีกครั้ง',
  recheck: 'โหลดที่อยู่อีกครั้ง', listChanged: 'มีการสร้างที่อยู่จากอีกหน้าต่างแล้ว กรุณาตรวจสอบรายการก่อนเริ่มใหม่',
  storageBlocked: 'ยังสร้างอย่างปลอดภัยไม่ได้ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์', storageCheck: 'ตรวจสอบพื้นที่จัดเก็บอีกครั้ง',
  expired: 'หมดเวลาลองคำขอเดิมแล้ว กรุณาตรวจสอบที่อยู่ปัจจุบันก่อนยกเลิกคำขอเดิม', discardExpired: 'ตรวจสอบที่อยู่แล้ว ยกเลิกคำขอที่หมดเวลา',
  resume: 'ดำเนินการสร้างที่อยู่เดิมต่อ', pending: 'คำขอสร้างเดิมอาจสำเร็จภายหลัง กรุณากรอกข้อมูลเดิมเพื่อยืนยันหรือลองอีกครั้ง',
  mismatch: 'ข้อมูลต่างจากคำขอเดิม กรุณากรอกข้อมูลเดิมเพื่อดำเนินการต่อ',
  conflict: 'เซิร์ฟเวอร์ไม่สามารถลองคำขอนี้ได้อย่างปลอดภัย กรุณาตรวจสอบนาฬิกาและรายการที่อยู่ก่อนยกเลิก',
  accountChanged: 'บัญชีเปลี่ยนไปหรือถูกปฏิเสธสิทธิ์ กรุณาเข้าสู่บัญชีเดิมก่อนลองอีกครั้ง',
  secureFailed: 'เตรียมการลองใหม่อย่างปลอดภัยไม่สำเร็จ ยังไม่ได้ส่งคำขอ',
  changed: 'ที่อยู่เดิมถูกบันทึกและเปลี่ยนแปลงภายหลัง กรุณาตรวจสอบที่อยู่ปัจจุบัน', acknowledge: 'ตรวจสอบรายการแล้ว ปิดข้อขัดแย้ง',
})
const fields = [
  { key: 'label', label: 'label', max: 60 }, { key: 'recipient', label: 'recipient', max: 160, required: true },
  { key: 'phone', label: 'phone', max: 16 }, { key: 'line1', label: 'line1', max: 200, required: true },
  { key: 'line2', label: 'line2', max: 200 }, { key: 'city', label: 'city', max: 100, required: true },
  { key: 'region', label: 'region', max: 100 }, { key: 'postal', label: 'postal', max: 24 },
  { key: 'country', label: 'country', max: 2, required: true },
] as const
type Field = typeof fields[number]['key']
const empty = () => ({ label: '', recipient: '', phone: '', line1: '', line2: '', city: '', region: '', postal: '', country: '', isDefault: false })
const form = reactive(empty())
const addresses = ref<Address[]>([])
const state = ref<'loading' | 'ready' | 'failed' | 'signIn'>('loading')
const busy = ref(false)
const mode = ref<'create' | 'edit' | 'delete' | null>(null)
const selected = ref<Address | null>(null)
const error = ref('')
const notice = ref('')
const heading = ref<HTMLElement | null>(null)
const editor = ref<HTMLFormElement | null>(null)
const alert = ref<HTMLElement | null>(null)
type PendingCreate = { version: 1; key: string; issuedAt: number; signature: string }
type StorageIssue = 'checking' | 'unavailable' | 'invalid' | 'expired' | null
const pendingKey = ref('')
const pendingRecord = ref<PendingCreate | null>(null)
const storageIssue = ref<StorageIssue>('checking')
const resuming = ref(false)
const conflictReviewed = ref(false)
const lastResolved = ref<string | null>(null)
const expiredListReady = ref(false)
let formRevision: string | null = null
const storageKey = 'socialone.address.create.pending.v4'
const keyPattern = /^v1_([0-9]{13})_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
const bytes = (value: string) => Uint8Array.from(value.match(/.{2}/gu) ?? [], part => parseInt(part, 16))
class StorageProblem extends Error {
  constructor(public readonly issue: 'invalid' | 'unavailable') { super(issue) }
}
function validateRecord(value: unknown): PendingCreate | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object') throw new StorageProblem('invalid')
  if (Object.keys(value).sort().join(',') !== 'issuedAt,key,signature,version') throw new StorageProblem('invalid')
  const item = value as Partial<PendingCreate>
  if (item.version !== 1 || typeof item.key !== 'string' || !keyPattern.test(item.key) ||
    !Number.isSafeInteger(item.issuedAt) || !item.issuedAt || item.issuedAt < 0 || item.issuedAt > Date.now() ||
    Number(keyPattern.exec(item.key)?.[1]) !== item.issuedAt ||
    typeof item.signature !== 'string' || !/^[0-9a-f]{64}$/u.test(item.signature)) throw new StorageProblem('invalid')
  return item as PendingCreate
}
function readSession(): PendingCreate | null {
  const raw = sessionStorage.getItem(storageKey)
  if (raw === null) return null
  try { const parsed = validateRecord(JSON.parse(raw)); if (!parsed) throw new StorageProblem('invalid'); return parsed }
  catch { throw new StorageProblem('invalid') }
}
const equalRecord = (a: PendingCreate | null, b: PendingCreate | null) =>
  JSON.stringify(a) === JSON.stringify(b)
const expired = (record: PendingCreate) => Date.now() - record.issuedAt >= 29 * 86400000

function openRetryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('socialone-address-retry', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keys')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new StorageProblem('unavailable'))
  })
}
async function signingKey(): Promise<CryptoKey> {
  const generated = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
  const db = await openRetryDb()
  return await new Promise<CryptoKey>((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite'), store = tx.objectStore('keys')
    const read = store.get('hmac')
    let key: CryptoKey
    read.onsuccess = () => {
      key = (read.result as CryptoKey | undefined) ?? generated
      if (!read.result) store.add(key, 'hmac')
    }
    tx.oncomplete = () => { db.close(); resolve(key) }
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error ?? new StorageProblem('unavailable')) }
  })
}
const payloadBytes = (record: Pick<PendingCreate, 'key' | 'issuedAt'>, owner: string, body: AddressInput) =>
  new TextEncoder().encode(JSON.stringify([record.key, record.issuedAt, owner, body]))
async function newRequest(owner: string, body: AddressInput): Promise<PendingCreate> {
  const issuedAt = Date.now()
  const record = { version: 1 as const, key: 'v1_' + issuedAt + '_' + crypto.randomUUID(), issuedAt }
  if (!keyPattern.test(record.key)) throw new StorageProblem('invalid')
  const signature = await crypto.subtle.sign('HMAC', await signingKey(), payloadBytes(record, owner, body))
  return { ...record, signature: hex(new Uint8Array(signature)) }
}
async function matchesRequest(record: PendingCreate, owner: string, body: AddressInput) {
  return await crypto.subtle.verify('HMAC', await signingKey(), bytes(record.signature), payloadBytes(record, owner, body))
}

// The IndexedDB transaction serializes reservations across tabs. Session storage
// is checked on every operation and never contains address fields.
async function syncPending(mode: 'read' | 'reserve' | 'clear', proposed?: PendingCreate, expectedRevision: string | null = null):
  Promise<{ record: PendingCreate | null; changed: boolean; revision: string | null }> {
  const db = await openRetryDb()
  return await new Promise((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite'), store = tx.objectStore('keys')
    const request = store.get('pending')
    let result: { record: PendingCreate | null; changed: boolean; revision: string | null } = { record: null, changed: false, revision: null }
    let failure: unknown
        request.onsuccess = () => {
      const resolved = store.get('resolved')
      resolved.onsuccess = () => {
        try {
          const revision = resolved.result ?? null
          if (revision !== null && (typeof revision !== 'string' || !keyPattern.test(revision))) throw new StorageProblem('invalid')
          result.revision = revision
          let shared = validateRecord(request.result)
          let session = readSession()
          if (session && resolved.result === session.key) {
            sessionStorage.removeItem(storageKey)
            if (sessionStorage.getItem(storageKey) !== null) throw new StorageProblem('unavailable')
            session = null
          }
          if (session && shared && !equalRecord(session, shared)) throw new StorageProblem('invalid')
          if (session && !shared) {
            shared = session
            store.put(shared, 'pending')
          }
          if (mode === 'clear') {
            if (!proposed || !equalRecord(shared, proposed)) throw new StorageProblem('invalid')
            sessionStorage.removeItem(storageKey)
            if (sessionStorage.getItem(storageKey) !== null) throw new StorageProblem('unavailable')
            store.put(proposed.key, 'resolved')
            store.delete('pending')
            result = { record: null, changed: true, revision: proposed.key }
          } else {
            let record = shared
            if (mode === 'reserve' && !record && revision === expectedRevision) {
              if (!proposed) throw new StorageProblem('invalid')
              record = proposed
              store.put(record, 'pending')
              result.changed = true
            }
            if (record && !session) {
              sessionStorage.setItem(storageKey, JSON.stringify(record))
              if (!equalRecord(readSession(), record)) throw new StorageProblem('unavailable')
            }
            result.record = record
          }
        } catch (cause) { failure = cause; tx.abort() }
      }
    }
tx.oncomplete = () => { db.close(); resolve(result) }
    tx.onerror = tx.onabort = () => { db.close(); reject(failure ?? tx.error ?? new StorageProblem('unavailable')) }
  })
}
function applyRecord(record: PendingCreate | null) {
  pendingRecord.value = record
  pendingKey.value = record?.key ?? ''
  storageIssue.value = record && expired(record) ? 'expired' : null
  expiredListReady.value = false
}
async function restorePending() {
  storageIssue.value = 'checking'
  try {
    const { record, revision } = await syncPending('read')
    lastResolved.value = revision
    applyRecord(record)
    return storageIssue.value === null
  } catch (cause) {
    storageIssue.value = cause instanceof StorageProblem ? cause.issue : 'unavailable'
    return false
  }
}
async function clearPending() {
  const expected = pendingRecord.value
  if (!expected) return false
  try {
    const result = await syncPending('clear', expected)
    lastResolved.value = result.revision
    applyRecord(null); conflictReviewed.value = false
    return true
  } catch (cause) {
    storageIssue.value = cause instanceof StorageProblem ? cause.issue : 'unavailable'
    return false
  }
}
async function focusAlert() { await nextTick(); alert.value?.focus() }
function closeEditor() { mode.value = null; selected.value = null; resuming.value = false; Object.assign(form, empty()) }
function signIn() {
  addresses.value = []; closeEditor(); state.value = 'signIn'; error.value = ''; notice.value = ''
}
async function load() {
  state.value = 'loading'
  try {
    const rows = await $api.getJson<Address[]>('v1/users/me/addresses')
    if (!Array.isArray(rows)) throw new Error('Invalid response')
    addresses.value = rows; state.value = 'ready'
    return true
  } catch (cause) {
    addresses.value = []; closeEditor()
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) signIn()
    else state.value = 'failed'
    return false
  }
}
async function retry() {
  if (busy.value) return
  busy.value = true
  try { const loaded = await load(); if (storageIssue.value === 'expired') expiredListReady.value = loaded; await nextTick(); heading.value?.focus() } finally { busy.value = false }
}
onMounted(async () => { await restorePending(); await retry() })
async function open(kind: 'create' | 'edit' | 'delete', item?: Address, resume = false) {
  if (busy.value || state.value !== 'ready' || (kind === 'create' && (storageIssue.value || !!pendingKey.value !== resume))) return
  if (kind === 'create') {
    busy.value = true
    try {
      if (!await restorePending() || !!pendingKey.value !== resume) return
      formRevision = lastResolved.value
    } finally { busy.value = false }
  }
  resuming.value = kind === 'create' && resume
  error.value = ''; notice.value = ''; selected.value = item ?? null; mode.value = kind
  Object.assign(form, item ? {
    label: item.label ?? '', recipient: item.recipient, phone: item.phone_e164 ?? '',
    line1: item.line1, line2: item.line2 ?? '', city: item.city, region: item.region ?? '',
    postal: item.postal_code ?? '', country: item.country_code, isDefault: item.is_default,
  } : empty())
  await nextTick()
  editor.value?.querySelector<HTMLElement>(kind === 'delete' ? '[data-cancel]' : 'input')?.focus()
}
async function cancel() {
  if (busy.value) return
  closeEditor(); error.value = ''
  await nextTick(); heading.value?.focus()
}
function input(): AddressInput | null {
  error.value = ''
  if (!form.recipient.trim() || !form.line1.trim() || !form.city.trim()) error.value = copy.value.required
  else if (!/^[a-z]{2}$/i.test(form.country.trim())) error.value = copy.value.invalidCountry
  else if (form.phone.trim() && !/^\+[1-9]\d{7,14}$/.test(form.phone.trim())) error.value = copy.value.invalidPhone
  else if (selected.value?.phone_e164 && !form.phone.trim()) error.value = copy.value.phoneClear
  if (error.value) { void focusAlert(); return null }
  return {
    label: form.label.trim(), recipient: form.recipient.trim(),
    ...(form.phone.trim() ? { phoneE164: form.phone.trim() } : {}),
    line1: form.line1.trim(), line2: form.line2.trim(), city: form.city.trim(),
    region: form.region.trim(), postalCode: form.postal.trim(), countryCode: form.country.trim().toUpperCase(),
    isDefault: form.isDefault,
  }
}
function sameAddress(row: Address, body: AddressInput) {
  return row.label === body.label && row.recipient === body.recipient &&
    (row.phone_e164 ?? '') === (body.phoneE164 ?? '') && row.line1 === body.line1 &&
    (row.line2 ?? '') === body.line2 && row.city === body.city && (row.region ?? '') === body.region &&
    (row.postal_code ?? '') === body.postalCode && row.country_code === body.countryCode &&
    row.is_default === body.isDefault
}
async function acknowledgeConflict() {
  if (busy.value || state.value !== 'ready' || !conflictReviewed.value) return
  busy.value = true
  try { if (await clearPending()) notice.value = '' } finally { busy.value = false }
}
async function discardExpired() {
  if (busy.value || state.value !== 'ready' || storageIssue.value !== 'expired' || !expiredListReady.value) return
  busy.value = true
  try { if (await clearPending()) notice.value = '' } finally { busy.value = false }
}
async function recheckStorage() {
  if (busy.value) return
  busy.value = true
  try { await restorePending(); const loaded = await load(); if (storageIssue.value === 'expired') expiredListReady.value = loaded } finally { busy.value = false }
}
async function submit() {
  if (busy.value || state.value !== 'ready' || !mode.value) return
  const action = mode.value
  const id = selected.value?.id
  const body = action === 'delete' ? null : input()
  if (action !== 'delete' && !body) return
  if (action !== 'create' && !id) return
  busy.value = true; error.value = ''; notice.value = ''
  let dispatched = false, freshKey = false
  try {
    if (action === 'delete') {
      const result = await $api.deleteJson<{ deleted: boolean }>('v1/users/me/addresses/' + encodeURIComponent(id!))
      notice.value = result?.deleted === true ? copy.value.deleted : copy.value.missing
    } else {
      let result: Address
      if (action === 'create') {
        const expected = pendingRecord.value
        if (!await restorePending() || (resuming.value ? !equalRecord(expected, pendingRecord.value) : !!pendingRecord.value || formRevision !== lastResolved.value)) {
          if (!resuming.value && !storageIssue.value && !pendingRecord.value) { notice.value = copy.value.listChanged; await load() }
          closeEditor(); return
        }
        const owner = await $api.getJson<{ id: string }>('v1/users/me', { cache: 'no-store' })
        if (!owner?.id) throw new Error('Account unavailable')
        if (resuming.value) {
          if (!pendingRecord.value || !await matchesRequest(pendingRecord.value, owner.id, body!)) {
            error.value = copy.value.mismatch; await focusAlert(); return
          }
        } else {
          const proposed = await newRequest(owner.id, body!)
          const reservation = await syncPending('reserve', proposed, formRevision)
          lastResolved.value = reservation.revision
          applyRecord(reservation.record)
          if (!reservation.changed || storageIssue.value) {
            closeEditor()
            if (!reservation.record && !storageIssue.value) { notice.value = copy.value.listChanged; await load() }
            return
          }
          freshKey = true
        }
        const reserved = pendingRecord.value
        if (!reserved || !await restorePending() || !equalRecord(reserved, pendingRecord.value)) {
          closeEditor(); return
        }
        dispatched = true
        result = await $api.postJson<AddressInput & { idempotencyKey: string; expectedUserId: string }, Address>('v1/users/me/addresses',
          { ...body!, idempotencyKey: reserved.key, expectedUserId: owner.id })
      } else {
        dispatched = true
        result = await $api.patchJson<AddressInput, Address>('v1/users/me/addresses/' + encodeURIComponent(id!), body!)
      }
      if (!result?.id) throw new Error('Unconfirmed response')
      if (action === 'create') {
        await clearPending()
        notice.value = sameAddress(result, body!) ? copy.value.saved : copy.value.changed
      } else notice.value = copy.value.saved
    }
    closeEditor()
    await load()
    await nextTick(); heading.value?.focus()
  } catch (cause) {
    if (action === 'create' && !dispatched && cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      signIn()
    } else if (action === 'create' && !dispatched) {
      storageIssue.value = cause instanceof StorageProblem ? cause.issue : 'unavailable'
      closeEditor()
    } else if (action === 'create' && cause instanceof ApiRequestError && cause.status === 409) {
      closeEditor(); notice.value = copy.value.conflict; conflictReviewed.value = true; await load()
    } else if (cause instanceof ApiRequestError && cause.status === 401) {
      signIn()
    } else if (action === 'create' && cause instanceof ApiRequestError && cause.status === 403) {
      closeEditor(); notice.value = copy.value.accountChanged; await load()
    } else if (cause instanceof ApiRequestError && (cause.status === 403 || cause.status === 404)) {
      closeEditor(); notice.value = copy.value.missing; await load()
    } else if (cause instanceof ApiRequestError && cause.status >= 400 && cause.status < 500) {
      if (action === 'create' && freshKey && (cause.status === 400 || cause.status === 422)) await clearPending()
      error.value = copy.value.failed; await focusAlert()
    } else {
      closeEditor(); notice.value = copy.value.uncertain; await load()
    }
    if (state.value !== 'ready') { await nextTick(); heading.value?.focus() }
  } finally { busy.value = false }
}
</script>

<template>
  <CustomerSurface :group="copy.account" :title="copy.title" subtitle="Saved addresses" icon="user">
    <section class="addresses" :lang="locale">
      <h2 v-if="state === 'ready'" ref="heading" tabindex="-1">{{ copy.title }}</h2>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="state === 'loading'" role="status">{{ copy.loading }}</p>
    <div v-else-if="state === 'signIn'" class="account-locked" role="status">
      <span class="locked-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></span>
      <h2>{{ copy.title }}</h2><p>{{ copy.signInPrompt }}</p>
      <NuxtLink class="locked-link" :to="{ path: localePath('/auth/login'), query: { returnTo: route.path } }">{{ copy.signIn }}</NuxtLink>
    </div>
      <div v-else-if="state === 'failed'" role="alert">
        <p>{{ copy.loadFailed }}</p><button class="button-secondary" type="button" :disabled="busy" @click="retry">{{ copy.recheck }}</button>
      </div>
      <template v-else>
        <div v-if="storageIssue && !mode" role="status" class="state-panel">
          <p>{{ storageIssue === 'expired' ? copy.expired : copy.storageBlocked }}</p>
          <button v-if="storageIssue === 'expired' && expiredListReady" type="button" class="button-secondary" :disabled="busy" @click="discardExpired">{{ copy.discardExpired }}</button>
          <button type="button" class="button-secondary" :disabled="busy" @click="recheckStorage">{{ copy.storageCheck }}</button>
        </div>
        <button v-if="conflictReviewed && !mode && !storageIssue" type="button" class="button-secondary" :disabled="busy" @click="acknowledgeConflict">{{ copy.acknowledge }}</button>
        <p v-if="pendingKey && !mode && !storageIssue" role="status">{{ copy.pending }}</p>
        <button v-if="!mode && pendingKey && !storageIssue" class="button-secondary" type="button" :disabled="busy" @click="open('create', undefined, true)">{{ copy.resume }}</button>
        <button v-else-if="!mode && !storageIssue" class="form-submit" type="button" :disabled="busy" @click="open('create')">{{ copy.add }}</button>
        <form v-if="mode" ref="editor" class="editor" novalidate @submit.prevent="submit">
          <template v-if="mode === 'delete'">
            <h3>{{ copy.deletePrompt }}</h3><p>{{ selected?.recipient }} · {{ selected?.line1 }}</p>
          </template>
          <template v-else>
            <label v-for="field in fields" :key="field.key" class="form-field">
              {{ copy[field.label] }}
              <input v-model="form[field.key as Field]" :maxlength="field.max" :required="'required' in field"
                :type="field.key === 'phone' ? 'tel' : 'text'" :disabled="busy">
            </label>
            <label><input v-model="form.isDefault" type="checkbox" :disabled="busy"> {{ copy.makeDefault }}</label>
          </template>
          <p v-if="error" ref="alert" role="alert" tabindex="-1">{{ error }}</p>
          <div class="actions">
            <button class="button-secondary" type="button" data-cancel :disabled="busy" @click="cancel">{{ copy.cancel }}</button>
            <button class="form-submit" type="submit" :disabled="busy">{{ mode === 'delete' ? copy.confirm : copy.save }}</button>
          </div>
        </form>
        <p v-if="!addresses.length">{{ copy.empty }}</p>
        <article v-for="item in addresses" :key="item.id" class="address-card">
          <h3>{{ item.label || item.recipient }} <small v-if="item.is_default"> · {{ copy.default }}</small></h3>
          <p>{{ item.recipient }}</p><p>{{ [item.line1, item.line2, item.city, item.region, item.postal_code, item.country_code].filter(Boolean).join(', ') }}</p>
          <p v-if="item.phone_e164">{{ item.phone_e164 }}</p>
          <div class="actions">
            <button class="button-secondary" type="button" :disabled="busy || !!mode" @click="open('edit', item)">{{ copy.edit }}</button>
            <button class="button-secondary" type="button" :disabled="busy || !!mode" @click="open('delete', item)">{{ copy.remove }}</button>
          </div>
        </article>
      </template>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.addresses, .editor { display: grid; gap: 12px; }
.addresses h2, .address-card h3, .address-card p { margin: 0; }
.editor, .address-card { border: 1px solid var(--border); border-radius: 10px; padding: 16px; background: var(--surface); }
.address-card { display: grid; gap: 6px; overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.addresses > button, .editor button { justify-self: start; }
@media (max-width: 700px) { .editor, .address-card { padding: 10px; } }
.account-locked { display: grid; justify-items: center; align-content: center; gap: 9px; min-height: 254px; padding: 24px 16px; text-align: center; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.locked-icon { display: grid; place-items: center; width: 66px; height: 66px; color: var(--primary-text); background: var(--surface-soft); border: 1px solid var(--border); border-radius: 15px; }
.locked-icon svg { width: 35px; height: 35px; }
.account-locked h2, .account-locked p { margin: 0; }
.account-locked h2 { font-size: 20px; font-weight: 700; }
.account-locked p { color: var(--muted); font-size: 14px; }
.locked-link { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 13px; border-radius: 7px; background: var(--primary); color: white; font-size: 14px; font-weight: 700; text-decoration: none; }
@media (max-width: 700px) { .account-locked { min-height: 220px; } }
</style>
