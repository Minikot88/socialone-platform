<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { asNuxtApiError } from "../../utils/nuxt-api-error";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Attachment = {
  id: string;
  mime_type: string;
  byte_size: string;
};
type Message = {
  id: string;
  body: string;
  created_at: string;
  author_type: string;
  attachments?: Attachment[];
};
type TicketStatus = "open" | "in_progress" | "waiting_staff" | "waiting_customer" | "resolved" | "closed";
type Ticket = {
  id: string;
  subject: string;
  status: TicketStatus;
  fromSupportTicketMessagesTicketId: Message[];
};
const statusLabels: Record<TicketStatus, string> = {
  open: "เปิดคำร้อง",
  in_progress: "กำลังดำเนินการ",
  waiting_staff: "กำลังดำเนินการ",
  waiting_customer: "รอข้อมูลจากคุณ",
  resolved: "แก้ไขแล้ว",
  closed: "ปิดแล้ว",
};
const { data, status, error, refresh } = await useAsyncData<Ticket>(
  computed(() => `support-ticket:${id.value}`),
  () =>
    $api.getJson<Ticket>(
      `v1/support/tickets/me/${encodeURIComponent(id.value)}`,
    ).catch(asNuxtApiError),
  { server: false },
);
const attachmentNumber = new Intl.NumberFormat("th-TH");
const canDisplayAttachments = computed(() =>
  status.value === "success" && !error.value && data.value?.id === id.value,
);

function attachmentSize(value: string) {
  if (!/^[0-9]{1,19}$/u.test(value)) return "ไม่ระบุขนาด";
  return attachmentNumber.format(BigInt(value)) + " ไบต์";
}

const body = ref("");
const sending = ref(false);
let conversationGeneration = 0;
const deniedStatus = ref<401 | 403 | null>(null);
const notice = ref("");
const sent = ref(false);
const uncertain = ref(false);
const checked = ref(false);
const feedback = ref<HTMLParagraphElement>();
const heading = ref<HTMLHeadingElement>();
const retryButton = ref<HTMLButtonElement>();
watch(id, () => {
  conversationGeneration++;
  sending.value = false;
  deniedStatus.value = null;
  body.value = "";
  notice.value = "";
  sent.value = false;
  uncertain.value = false;
  checked.value = false;
});
async function checkReply() {
  const ticketId = id.value;
  await refresh();
  if (id.value !== ticketId) return;
  checked.value = status.value === "success" && !error.value && data.value?.id === ticketId;
  await nextTick();
  (checked.value ? heading.value : retryButton.value)?.focus();
}
function discardUncertainReply() {
  if (!uncertain.value || !checked.value) return;
  body.value = "";
  notice.value = "";
  uncertain.value = false;
  checked.value = false;
}
async function reloadConversation() {
  const ticketId = id.value;
  await refresh();
  await nextTick();
  if (id.value !== ticketId) return;
  const target = error.value ? retryButton.value : heading.value;
  target?.focus();
}
async function send() {
  if (sending.value || uncertain.value || !body.value.trim() || status.value !== "success" || error.value || data.value?.id !== id.value || data.value.status === "closed") return;
  const ticketId = id.value;
  const generation = conversationGeneration;
  const trigger = document.activeElement;
  sending.value = true;
  notice.value = "";
  sent.value = false;
  try {
    const receipt = await $api.postJson<{ body: string; attachmentAssetIds: string[] }, { id?: string }>(
      `v1/support/tickets/me/${encodeURIComponent(ticketId)}/messages`,
      { body: body.value, attachmentAssetIds: [] },
    );
    if (id.value !== ticketId || conversationGeneration !== generation) return;
    if (typeof receipt?.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt.id)) {
      uncertain.value = true;
      notice.value = "อาจส่งข้อความแล้ว กรุณาตรวจสอบบทสนทนาก่อนเริ่มข้อความใหม่";
      return;
    }
    body.value = "";
    sent.value = true;
  } catch (e) {
    if (id.value !== ticketId || conversationGeneration !== generation) return;
    if (e instanceof ApiRequestError && (e.status === 401 || e.status === 403)) {
      deniedStatus.value = e.status;
      body.value = "";
      notice.value = "";
      return;
    }
    uncertain.value = !(e instanceof ApiRequestError) || e.status === 408 || e.status >= 500;
    if (uncertain.value) {
      notice.value = "อาจส่งข้อความแล้ว กรุณาตรวจสอบบทสนทนาก่อนเริ่มข้อความใหม่";
    } else if (e instanceof ApiRequestError && e.status === 401) {
      notice.value = "เข้าสู่ระบบอีกครั้งเพื่อส่งข้อความ";
    } else if (e instanceof ApiRequestError && e.status === 409) {
      notice.value = "ส่งข้อความไม่ได้ในสถานะปัจจุบัน กรุณาโหลดคำร้องอีกครั้ง";
    } else {
      notice.value = "ส่งข้อความไม่สำเร็จ กรุณาลองใหม่";
    }
  } finally {
    if (sent.value && id.value === ticketId && conversationGeneration === generation) await refresh();
    if (conversationGeneration !== generation) return;
    sending.value = false;
    await nextTick();
    if (uncertain.value && id.value === ticketId && conversationGeneration === generation && (document.activeElement === trigger || document.activeElement === document.body)) feedback.value?.focus();
  }
}
import CustomerSurface from '../../components/CustomerSurface.vue'
</script>
<template>
  <CustomerSurface wide group="ข่าวสารและช่วยเหลือ" title="รายละเอียดคำร้องและการสนทนา" subtitle="Ticket Conversation" icon="help">
    <template #heading><h1 class="page-title">รายละเอียดคำร้องและการสนทนา</h1></template>
  <div class="ticket-container"><section class="page-wrap ticket-surface">


    <div v-if="!data && (status === 'idle' || status === 'pending')" class="state-panel" role="status">กำลังโหลดบทสนทนา…</div>
    <p v-if="sent" role="status">ส่งข้อความแล้ว</p>
    <div v-if="error" class="support-gate" :role="error.status === 401 ? 'status' : 'alert'">
      <strong>{{
        error.status === 401
          ? "เข้าสู่ระบบเพื่อดูคำร้อง"
          : "ไม่พบคำร้องหรืออ่านข้อมูลไม่สำเร็จ"
      }}</strong>
      <NuxtLink v-if="error.status === 401" class="text-link" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      <button v-if="error.status !== 401" ref="retryButton" type="button" class="button-secondary" @click="reloadConversation">ลองอีกครั้ง</button>
    </div>
    <div v-if="deniedStatus" class="support-gate" role="alert" tabindex="-1">
      <strong>{{ deniedStatus === 401 ? "เข้าสู่ระบบเพื่อดูคำร้อง" : "ไม่สามารถเข้าถึงคำร้อง" }}</strong>
      <NuxtLink v-if="deniedStatus === 401" class="text-link" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
    </div>
    <template v-if="!deniedStatus && data && status === 'success' && !error && data.id === id">
      <h2 ref="heading" class="ticket-subject" tabindex="-1">{{ data.subject }}</h2>
      <p class="ticket-status">{{ statusLabels[data.status] ?? "ไม่ทราบสถานะ" }}</p>
      <section class="ticket-attachments" aria-label="ไฟล์แนบ">
        <strong>ไฟล์แนบ</strong>
        <p v-if="!data.fromSupportTicketMessagesTicketId.some(message => message.attachments?.length)">ไม่มีไฟล์แนบ</p>
        <p v-else>ดูรายละเอียดไฟล์แนบในข้อความ</p>
      </section>
      <section class="conversation" aria-label="บทสนทนา">
        <article
          v-for="m in data.fromSupportTicketMessagesTicketId"
          :key="m.id"
          class="message-card"
        >
          <small>
            {{ m.author_type === "admin" ? "เจ้าหน้าที่" : "ลูกค้า" }} ·
            <time :datetime="m.created_at">{{ new Date(m.created_at).toLocaleString("th-TH") }}</time>
          </small>
          <p>{{ m.body }}</p>
          <div v-if="canDisplayAttachments && m.attachments?.length" class="message-attachments">
            <span>ไฟล์แนบ</span>
            <ul aria-label="ไฟล์แนบ">
              <li v-for="attachment in m.attachments" :key="attachment.id">
                {{ attachment.mime_type }} · {{ attachmentSize(attachment.byte_size) }}
              </li>
            </ul>
          </div>
        </article>
      </section>
      <p v-if="data.status === 'closed'" class="state-panel">คำร้องนี้ปิดแล้ว</p>
      <form v-else class="reply-form" @submit.prevent="send">
        <label class="form-field"
          >ข้อความตอบกลับ<textarea
            v-model.trim="body"
            rows="4"
            minlength="1"
            maxlength="8000"
            :disabled="sending || uncertain"
            required
          />
        </label>
        <p v-if="notice" ref="feedback" class="form-error" role="alert" tabindex="-1">{{ notice }}</p>
        <div v-if="uncertain" class="reply-recovery">
          <button v-if="!checked" type="button" class="button-secondary" @click="checkReply">ตรวจสอบบทสนทนา</button>
          <button v-else type="button" class="button-secondary" @click="discardUncertainReply">เริ่มข้อความใหม่</button>
        </div>
        <button class="form-submit" :disabled="sending || uncertain">
          {{ sending ? "กำลังส่ง…" : "ส่งข้อความ" }}
        </button>
      </form>
    </template>
  </section></div>

  </CustomerSurface>
</template>
<style scoped>
.ticket-subject,
.message-card p {
  overflow-wrap: anywhere;
}
.conversation {
  display: grid;
  gap: 9px;
  max-width: 760px;
  margin: 18px 0;
}
.message-card,
.reply-form {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.message-card {
  min-width: 0;
}
.message-card p {
  white-space: pre-wrap;
}
.message-card small {
  color: var(--muted);
}
.message-attachments {
  margin-top: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
  overflow-wrap: anywhere;
}
.message-attachments ul {
  margin: 6px 0 0;
  padding-inline-start: 20px;
}
.reply-form {
  max-width: 760px;
}
.form-field textarea {
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.form-error {
  color: #b42318;
}
</style>

<style scoped>
.support-gate { margin-top:10px; flex-wrap:wrap; }
.ticket-subject { margin:10px 0 4px; font-size:20px; }
.ticket-attachments { padding:12px; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.ticket-attachments p { margin:4px 0 0; color:var(--muted); font-size:13px; }
.message-card { max-width: min(85%, 650px); background:var(--surface-soft); }
.reply-form { margin-top:12px; }
@media(max-width:700px) { .reply-form { padding:10px; } .message-card { padding:12px; } }
</style>

<style scoped>
.ticket-container { width:min(900px, 100%); margin:10px auto 16px; }
.ticket-surface { width:100%; margin:0; padding:14px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.support-gate { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; min-height:72px; margin:0; padding:8px 2px; color:var(--text); }
.support-gate .text-link { display:inline-flex; align-items:center; justify-content:center; min-height:38px; padding:0 14px; border-radius:7px; background:var(--primary); color:white; }
.ticket-subject { margin:0 0 4px; font-size:20px; font-weight:700; }
.ticket-status { display:inline-block; margin:0 0 12px; padding:3px 9px; border-radius:999px; background:var(--surface-soft); color:var(--primary-text); font-size:13px; font-weight:700; }
.ticket-attachments { padding:14px; }
.conversation { max-width:none; margin:16px 0 10px; gap:8px; }
.message-card { width:fit-content; max-width:80%; padding:10px 14px; border:0; border-radius:10px; }
.message-card p { margin:0; }
.reply-form { max-width:none; margin-top:10px; padding:0; border:0; display:grid; grid-template-columns:minmax(0,1fr) minmax(120px,1fr); align-items:end; gap:8px; }
.reply-form .form-field { min-width:0; }
.reply-form .form-field textarea { min-height:40px; }
.reply-form .form-error { grid-column:1 / -1; }
.reply-recovery { grid-column:1 / -1; }
.reply-form .form-submit { min-height:40px; }
@media(max-width:700px) {
  .ticket-surface { padding:12px; }
  .reply-form { grid-template-columns:minmax(0,1fr); }
  .message-card { max-width:95%; }
}
</style>
