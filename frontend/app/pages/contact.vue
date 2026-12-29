<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../components/CustomerSurface.vue'

type User = {
  email_normalized: string
  username_normalized: string
  fromIdentityUserProfilesUserId?: { display_name?: string | null } | Array<{ display_name?: string | null }> | null
}
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  title: 'Contact Us', name: 'Name', email: 'Email', subject: 'Subject', message: 'Message',
  note: 'Before contacting us', guidance: 'Keep passwords and recovery codes out of support messages.',
  help: 'Help Center', send: 'Send ticket', signIn: 'Sign in to send a ticket', checking: 'Checking your session…',
  failed: 'Could not check your session.', retry: 'Try again', sent: 'Ticket sent', open: 'Open conversation',
  uncertain: 'The ticket may have been sent. Check your tickets before sending again.',
  denied: 'Sign in again to continue.', invalid: 'Enter a subject and message of at least 3 characters.',
  view: 'View my tickets',
} : {
  title: 'ติดต่อเรา', name: 'ชื่อ', email: 'อีเมล', subject: 'หัวข้อ', message: 'ข้อความ',
  note: 'ข้อควรทราบ', guidance: 'กรุณาเก็บรหัสผ่านและรหัสกู้คืนไว้เป็นส่วนตัว',
  help: 'ศูนย์ช่วยเหลือ', send: 'ส่งคำร้อง', signIn: 'เข้าสู่ระบบเพื่อส่งคำร้อง', checking: 'กำลังตรวจสอบเซสชัน…',
  failed: 'ตรวจสอบเซสชันไม่สำเร็จ', retry: 'ลองอีกครั้ง', sent: 'ส่งคำร้องแล้ว', open: 'เปิดบทสนทนา',
  uncertain: 'คำร้องอาจถูกส่งแล้ว กรุณาตรวจสอบคำร้องก่อนส่งอีกครั้ง',
  denied: 'กรุณาเข้าสู่ระบบอีกครั้ง', invalid: 'กรุณาระบุหัวข้อและข้อความอย่างน้อย 3 ตัวอักษร',
  view: 'ดูคำร้องของฉัน',
})
const session = ref<'pending' | 'signed-in' | 'guest' | 'error'>('pending')
const user = ref<User | null>(null)
const subject = ref('')
const message = ref('')
const busy = ref(false)
const uncertain = ref(false)
const ticketId = ref('')
const notice = ref('')
const feedback = ref<HTMLElement | null>(null)
const name = computed(() => {
  const profile = user.value?.fromIdentityUserProfilesUserId
  return (Array.isArray(profile) ? profile[0] : profile)?.display_name || user.value?.username_normalized || ''
})
const signInPath = computed(() => localePath({ path: '/auth/login', query: { returnTo: localePath('/contact') } }))
function clearPrivate() {
  user.value = null
  subject.value = ''
  message.value = ''
}
async function checkSession() {
  session.value = 'pending'
  try {
    user.value = await $api.getJson<User>('v1/users/me')
    session.value = 'signed-in'
  } catch (error) {
    clearPrivate()
    session.value = error instanceof ApiRequestError && error.status === 401 ? 'guest' : 'error'
  }
}
onMounted(checkSession)
async function submit() {
  if (session.value !== 'signed-in' || busy.value || uncertain.value || ticketId.value) return
  const input = { subject: subject.value.trim(), body: message.value.trim() }
  if (input.subject.length < 3 || input.body.length < 3) {
    notice.value = copy.value.invalid
    await nextTick()
    feedback.value?.focus()
    return
  }
  busy.value = true
  notice.value = ''
  try {
    const ticket = await $api.createSupportTicket<typeof input, { id: string }>(input)
    if (!ticket.id) { uncertain.value = true; notice.value = copy.value.uncertain }
    else { ticketId.value = ticket.id; clearPrivate() }
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      clearPrivate()
      session.value = 'guest'
      notice.value = copy.value.denied
    } else if (!(error instanceof ApiRequestError) || error.status === 408 || error.status >= 500) {
      uncertain.value = true
      notice.value = copy.value.uncertain
    } else {
      notice.value = english.value ? 'Could not send the ticket.' : 'ส่งคำร้องไม่สำเร็จ'
    }
  } finally {
    busy.value = false
    await nextTick()
    feedback.value?.focus()
  }
}
useSeoMeta({ title: () => copy.value.title })
</script>

<template>
  <CustomerSurface group="ข่าวสารและช่วยเหลือ" title="ติดต่อเรา" subtitle="Contact Us" icon="document">
    <template #heading><h1 class="page-title">{{ copy.title }}</h1></template>
    <div class="contact-layout" :lang="locale" data-v49-screen="67">
      <section class="contact-form-panel">
        <div v-if="ticketId" ref="feedback" tabindex="-1" role="status">
          <p>{{ copy.sent }}</p>
          <NuxtLink class="button-secondary" :to="localePath('/support/' + encodeURIComponent(ticketId))">{{ copy.open }}</NuxtLink>
        </div>
        <form v-else class="contact-form" @submit.prevent="submit">
          <label>{{ copy.name }}<input :value="name" :placeholder="copy.name" readonly autocomplete="name"></label>
          <label>{{ copy.email }}<input :value="user?.email_normalized ?? ''" :placeholder="copy.email" readonly type="email" autocomplete="email"></label>
          <label>{{ copy.subject }}<input v-model="subject" :placeholder="copy.subject" :disabled="session !== 'signed-in' || busy || uncertain" minlength="3" maxlength="180" required></label>
          <label>{{ copy.message }}<textarea v-model="message" :placeholder="copy.message" :disabled="session !== 'signed-in' || busy || uncertain" minlength="3" maxlength="8000" rows="3" required /></label>
          <p v-if="session === 'guest'" class="contact-notice" role="status">{{ copy.signIn }}</p>
          <p v-if="notice" ref="feedback" class="contact-notice" tabindex="-1" role="alert">{{ notice }}</p>
          <p v-if="session === 'pending'" class="contact-notice" role="status">{{ copy.checking }}</p>
          <div v-else-if="session === 'error'" class="contact-notice" role="alert">
            {{ copy.failed }} <button type="button" class="button-secondary" @click="checkSession">{{ copy.retry }}</button>
          </div>
          <NuxtLink v-if="session === 'guest'" class="form-submit" :to="signInPath">{{ copy.signIn }}</NuxtLink>
          <NuxtLink v-else-if="uncertain" class="button-secondary" :to="localePath('/support')">{{ copy.view }}</NuxtLink>
          <button v-else type="submit" class="form-submit" :disabled="session !== 'signed-in' || busy">{{ copy.send }}</button>
        </form>
      </section>
      <aside class="contact-note">
        <h2>{{ copy.note }}</h2><p>{{ copy.guidance }}</p>
        <NuxtLink class="button-secondary" :to="localePath('/help')">{{ copy.help }}</NuxtLink>
      </aside>
    </div>
  </CustomerSurface>
</template>

<style scoped>
.contact-layout { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); gap: 12px; align-items: start; }
.contact-form-panel, .contact-note { min-width: 0; padding: 15px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.contact-form { display: grid; gap: 12px; }
.contact-form label { display: grid; gap: 5px; font-size: 14px; font-weight: 700; }
.contact-form input, .contact-form textarea { width: 100%; min-width: 0; border: 1px solid var(--border); border-radius: 7px; padding: 8px 10px; background: var(--surface); color: var(--text); font: inherit; font-weight: 400; }
.contact-form input { height: 36px; padding: 5px 10px; }
.contact-form textarea { min-height: 56px; height: 56px; padding: 6px 10px; resize: vertical; }
.contact-form .form-submit { display: grid; place-items: center; min-height: 40px; text-align: center; text-decoration: none; }
.contact-note { background: linear-gradient(110deg, var(--surface-soft), var(--surface)); }
.contact-note h2 { margin: 0; font-size: 16px; font-weight: 700; }
.contact-note p { margin: 6px 0 12px; color: var(--muted); line-height: 1.7; }
.contact-note a { display: inline-flex; align-items: center; }
.contact-notice { margin: 0; padding: 7px 10px; border: 1px solid var(--border); border-left: 3px solid var(--primary); border-radius: 7px; color: var(--muted); background: var(--surface-soft); font-size: 14px; }
@media (max-width: 700px) { .contact-layout { grid-template-columns: minmax(0, 1fr); } }
</style>
