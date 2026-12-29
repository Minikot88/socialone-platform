<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from "@socialone/api-client";
import { asNuxtApiError } from "../../../utils/nuxt-api-error";

type TicketStatus = "open" | "in_progress" | "waiting_customer" | "resolved" | "closed";
type Assignee = { id: string; username_normalized: string | null };
type TicketAttachment = { id: string; mime_type: string; byte_size: string };
type Ticket = {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: string;
  canManage: boolean;
  nextStatuses: TicketStatus[];
  relatedAssigneeId: Assignee | null;
  fromSupportTicketMessagesTicketId: { id: string; body: string; author_type: string; created_at: string; attachments?: TicketAttachment[] }[];
};
const statusLabels: Record<TicketStatus, string> = {
  open: "เปิด",
  in_progress: "กำลังดำเนินการ",
  waiting_customer: "รอลูกค้าตอบ",
  resolved: "แก้ไขแล้ว",
  closed: "ปิดแล้ว",
};

const route = useRoute();
const { $api } = useNuxtApp();
const endpoint = computed(() => `v1/support/admin/tickets/${encodeURIComponent(String(route.params.id))}`);
const { data: ticket, status, error, refresh } = await useAsyncData(
  computed(() => `admin-ticket:${route.params.id}`),
  () => $api.getJson<Ticket>(endpoint.value).catch(asNuxtApiError),
  { server: false },
);
const attachmentNumber = new Intl.NumberFormat("th-TH");
const canDisplayAttachments = computed(() =>
  status.value === "success" && !error.value && ticket.value?.id === String(route.params.id),
);

function attachmentSize(value: string) {
  if (typeof value !== "string" || !/^[0-9]{1,19}$/u.test(value)) return "ไม่ระบุขนาด";
  return attachmentNumber.format(BigInt(value)) + " ไบต์";
}

const body = ref("");
const newStatus = ref<TicketStatus | "">("");
const reason = ref("");
const busy = ref(false);
const message = ref("");
const failure = ref("");
type PendingReply = { path: string; text: string; checked: boolean };
const pendingReply = ref<PendingReply | null>(null);
const replyCheckBusy = ref(false);
const assignmentOpen = ref(false);
const assignmentBusy = ref(false);
const assignmentFailure = ref("");
const assigneeSearch = ref("");
const assignees = ref<Assignee[]>([]);
const assigneePage = ref(1);
const assigneeHasNextPage = ref(false);
const selectedAssignee = ref("");
const expectedAssignee = ref<string | null>(null);
const assignmentReason = ref("");
const assignmentButton = ref<HTMLButtonElement>();
const assigneeSearchInput = ref<HTMLInputElement>();
let assigneeRequest = 0;
let ticketGeneration = 0;
function isCurrent(generation: number, path: string) {
  return generation === ticketGeneration && endpoint.value === path;
}
const assigneeOptions = computed(() => {
  const current = ticket.value?.relatedAssigneeId;
  if (!current || assignees.value.some(candidate => candidate.id === current.id)) return assignees.value;
  return [current, ...assignees.value];
});

function assigneeLabel(assignee: Assignee) {
  return assignee.username_normalized || `เจ้าหน้าที่ ${assignee.id.slice(-8)}`;
}

function cancelUpdate() {
  newStatus.value = "";
  reason.value = "";
  failure.value = "";
}

function cancelAssignment() {
  assigneeRequest += 1;
  assignmentOpen.value = false;
  assignmentBusy.value = false;
  assignmentFailure.value = "";
  assigneeSearch.value = "";
  assignmentReason.value = "";
  assignees.value = [];
  assigneePage.value = 1;
  assigneeHasNextPage.value = false;
}

watch(endpoint, () => {
  ticketGeneration++;
  cancelAssignment();
  pendingReply.value = null;
  replyCheckBusy.value = false;
  body.value = "";
  newStatus.value = "";
  reason.value = "";
  busy.value = false;
  failure.value = "";
  message.value = "";
}, { flush: "sync" });

async function closeAssignment() {
  const generation = ticketGeneration;
  const path = endpoint.value;
  cancelAssignment();
  await nextTick();
  if (isCurrent(generation, path)) assignmentButton.value?.focus();
}

async function loadAssignees(page = 1) {
  if (!ticket.value?.canManage || !assignmentOpen.value || assignmentBusy.value) return;
  const path = endpoint.value;
  const generation = ticketGeneration;
  const request = ++assigneeRequest;
  assignmentBusy.value = true;
  assignmentFailure.value = "";
  assignees.value = [];
  assigneeHasNextPage.value = false;
  selectedAssignee.value = expectedAssignee.value ?? "";
  try {
    const search = assigneeSearch.value.trim();
    const query = new URLSearchParams({ page: String(page), ...(search ? { q: search } : {}) });
    const result = await $api.getJson<{ data: Assignee[]; page: number; pageSize: number; total: number }>(`v1/support/admin/ticket-assignees?${query}`);
    if (request === assigneeRequest && isCurrent(generation, path) && assignmentOpen.value) {
      assignees.value = result.data;
      assigneePage.value = result.page;
      assigneeHasNextPage.value = result.page * result.pageSize < result.total;
    }
  } catch {
    if (request === assigneeRequest && isCurrent(generation, path) && assignmentOpen.value) assignmentFailure.value = "โหลดผู้รับผิดชอบไม่สำเร็จ";
  } finally {
    if (request === assigneeRequest) assignmentBusy.value = false;
  }
}

async function openAssignment() {
  if (!ticket.value?.canManage) return;
  const path = endpoint.value;
  const generation = ticketGeneration;
  expectedAssignee.value = ticket.value.relatedAssigneeId?.id ?? null;
  assignmentOpen.value = true;
  await loadAssignees();
  await nextTick();
  if (assignmentOpen.value && isCurrent(generation, path)) assigneeSearchInput.value?.focus();
}

async function checkReply() {
  const pending = pendingReply.value;
  const generation = ticketGeneration;
  if (!pending || replyCheckBusy.value || endpoint.value !== pending.path) return;
  replyCheckBusy.value = true;
  failure.value = "";
  try {
    const latest = await $api.getJson<Ticket>(pending.path, { cache: "no-store" });
    if (!isCurrent(generation, pending.path) || pendingReply.value !== pending) return;
    if (latest.id !== String(route.params.id) || !Array.isArray(latest.fromSupportTicketMessagesTicketId)) {
      throw new Error("Unexpected ticket response");
    }
    ticket.value = latest;
    pendingReply.value = { ...pending, checked: true };
    message.value = "โหลดบทสนทนาล่าสุดแล้ว ตรวจสอบก่อนเลือกดำเนินการ";
  } catch (cause) {
    if (!isCurrent(generation, pending.path) || pendingReply.value !== pending) return;
    failure.value = "โหลดบทสนทนาล่าสุดไม่สำเร็จ กรุณาตรวจสอบอีกครั้ง";
    if (cause instanceof ApiRequestError && [401, 403, 404].includes(cause.status)) {
      ticket.value = undefined;
      pendingReply.value = null;
      body.value = "";
      failure.value = "ไม่สามารถดูคำร้องนี้ได้ กรุณาตรวจสอบสิทธิ์";
    }
  } finally {
    if (isCurrent(generation, pending.path)) replyCheckBusy.value = false;
  }
}

function resolveReply(keepDraft: boolean) {
  if (!pendingReply.value?.checked || replyCheckBusy.value) return;
  if (!keepDraft) body.value = "";
  pendingReply.value = null;
  message.value = keepDraft ? "ตรวจสอบแล้ว สามารถส่งข้อความอีกครั้งได้" : "ล้างร่างข้อความแล้ว";
}

async function save(action: "reply" | "status" | "assignment") {
  if (busy.value || !ticket.value?.canManage || ticket.value.id !== String(route.params.id)) return;
  const snapshot = ticket.value;
  const path = endpoint.value;
  const generation = ticketGeneration;
  if (action === "reply" && (pendingReply.value || !body.value.trim() || snapshot.status === "closed")) return;
  if (action === "status" && (!newStatus.value || !snapshot.nextStatuses.includes(newStatus.value) || reason.value.trim().length < 3)) return;
  if (action === "assignment" && (!assignmentOpen.value || assignmentBusy.value ||
    selectedAssignee.value === (expectedAssignee.value ?? "") || assignmentReason.value.trim().length < 3 ||
    (selectedAssignee.value && !assigneeOptions.value.some(assignee => assignee.id === selectedAssignee.value)))) return;
  busy.value = true;
  failure.value = "";
  message.value = "";
  let restoreAssignmentFocus = false;
  let replyAcknowledged = false;
  try {
    if (action === "reply") {
      await $api.postJson(`${path}/messages`, { body: body.value, attachmentAssetIds: [] });
      replyAcknowledged = true;
      if (!isCurrent(generation, path)) return;
      body.value = "";
      message.value = "ส่งข้อความแล้ว";
    } else if (action === "status") {
      await $api.patchJson(path, { status: newStatus.value, reason: reason.value });
      if (!isCurrent(generation, path)) return;
      cancelUpdate();
      message.value = "เปลี่ยนสถานะแล้ว";
    } else {
      await $api.patchJson(path, {
        assigneeId: selectedAssignee.value || null,
        expectedAssigneeId: expectedAssignee.value,
        reason: assignmentReason.value.trim(),
      });
      if (!isCurrent(generation, path)) return;
      cancelAssignment();
      restoreAssignmentFocus = true;
      message.value = "บันทึกผู้รับผิดชอบแล้ว";
    }
    await refresh();
  } catch (cause) {
    if (!isCurrent(generation, path)) return;
    if (action === "reply" && replyAcknowledged) {
      failure.value = "ส่งข้อความแล้ว แต่โหลดบทสนทนาล่าสุดไม่สำเร็จ";
      return;
    }
    if (action === "reply" && (!(cause instanceof ApiRequestError) || cause.status >= 500)) {
      pendingReply.value = { path, text: body.value, checked: false };
      failure.value = "ยังยืนยันผลการส่งข้อความไม่ได้ กรุณาตรวจสอบบทสนทนาก่อนส่งอีกครั้ง";
      return;
    }
    if (action === "assignment" && cause instanceof ApiRequestError && cause.status === 409) {
      const draftReason = assignmentReason.value;
      cancelAssignment();
      assignmentReason.value = draftReason;
      restoreAssignmentFocus = true;
      failure.value = "คำร้องเปลี่ยนแปลงแล้ว กรุณาเปิดการมอบหมายใหม่";
      await refresh().catch(() => undefined);
      return;
    }
    failure.value = cause instanceof ApiRequestError && cause.status === 403
      ? "บัญชีนี้ไม่มีสิทธิ์แก้ไขคำร้อง"
      : "บันทึกไม่สำเร็จ กรุณาลองใหม่";
  } finally {
    if (isCurrent(generation, path)) busy.value = false;
    if (restoreAssignmentFocus && isCurrent(generation, path)) {
      await nextTick();
      if (isCurrent(generation, path)) assignmentButton.value?.focus();
    }
  }
}
</script>

<template>
  <AdminWorkspace>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/admin/support">คำร้องช่วยเหลือ</NuxtLink> / บทสนทนา</p>
    <h1 class="page-title">{{ ticket?.id === String(route.params.id) ? ticket.subject : "รายละเอียดคำร้องผู้ดูแล" }}</h1>
    <p v-if="status === 'idle' || status === 'pending'" role="status">กำลังโหลดคำร้อง…</p>
    <p v-if="message" role="status">{{ message }}</p>
    <div v-if="error" class="state-panel error-panel" role="alert">
      {{ error.statusCode === 403 ? "บัญชีนี้ไม่มีสิทธิ์ดูคำร้อง" : error.statusCode === 401 ? "เข้าสู่ระบบเพื่อดูคำร้อง" : "โหลดคำร้องไม่สำเร็จ" }}
      <NuxtLink v-if="error.statusCode === 401" to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      <button class="button-secondary" type="button" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <p v-if="failure && (!ticket || ticket.id !== String(route.params.id))" role="alert">{{ failure }}</p>
    <template v-if="ticket && ticket.id === String(route.params.id)">
      <p>{{ statusLabels[ticket.status] }} · ผู้รับผิดชอบ {{ ticket.relatedAssigneeId ? assigneeLabel(ticket.relatedAssigneeId) : "ยังไม่ได้มอบหมาย" }}</p>
      <div class="thread">
        <article v-for="entry in ticket.fromSupportTicketMessagesTicketId" :key="entry.id" class="state-panel">
          <small>{{ entry.author_type === "admin" ? "เจ้าหน้าที่" : "ลูกค้า" }} ·
            <time :datetime="entry.created_at">{{ new Date(entry.created_at).toLocaleString("th-TH") }}</time>
          </small>
          <p>{{ entry.body }}</p>
          <div v-if="canDisplayAttachments && entry.attachments?.length" class="message-attachments">
            <span>ไฟล์แนบ</span>
            <ul aria-label="ไฟล์แนบ">
              <li v-for="attachment in entry.attachments" :key="attachment.id">
                {{ attachment.mime_type }} · {{ attachmentSize(attachment.byte_size) }}
              </li>
            </ul>
          </div>
        </article>
      </div>
      <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
      <div v-if="pendingReply" class="ticket-buttons">
        <button v-if="!pendingReply.checked" type="button" class="button-secondary" :disabled="replyCheckBusy" @click="checkReply">ตรวจสอบบทสนทนาล่าสุด</button>
        <template v-else>
          <button type="button" class="button-secondary" @click="resolveReply(false)">พบข้อความแล้ว ล้างร่าง</button>
          <button type="button" class="button-secondary" @click="resolveReply(true)">ยังไม่พบข้อความ เก็บร่างไว้</button>
        </template>
      </div>
      <template v-if="ticket.canManage">
        <button v-if="!assignmentOpen" ref="assignmentButton" type="button" class="button-secondary" :disabled="busy" @click="openAssignment">เปลี่ยนผู้รับผิดชอบ</button>
        <form v-else class="ticket-action" aria-label="มอบหมายผู้รับผิดชอบ" @submit.prevent="save('assignment')">
          <label class="form-field">ค้นหาเจ้าหน้าที่
            <input ref="assigneeSearchInput" v-model.trim="assigneeSearch" maxlength="120" :disabled="busy || assignmentBusy" @keydown.enter.prevent="loadAssignees()">
          </label>
          <div class="ticket-buttons">
            <button class="button-secondary" type="button" :disabled="busy || assignmentBusy" @click="loadAssignees()">ค้นหา</button>
            <button v-if="assigneePage > 1" class="button-secondary" type="button" :disabled="busy || assignmentBusy" @click="loadAssignees(assigneePage - 1)">ก่อนหน้า</button>
            <button v-if="assigneeHasNextPage" class="button-secondary" type="button" :disabled="busy || assignmentBusy" @click="loadAssignees(assigneePage + 1)">ถัดไป</button>
          </div>
          <p v-if="assignmentBusy" role="status">กำลังโหลดเจ้าหน้าที่…</p>
          <p v-if="assignmentFailure" class="error-panel" role="alert">{{ assignmentFailure }}</p>
          <label class="form-field">เลือกผู้รับผิดชอบ
            <select v-model="selectedAssignee" :disabled="busy || assignmentBusy">
              <option value="">ยังไม่ได้มอบหมาย</option>
              <option v-for="assignee in assigneeOptions" :key="assignee.id" :value="assignee.id">{{ assigneeLabel(assignee) }}</option>
            </select>
          </label>
          <label class="form-field">เหตุผลการมอบหมาย
            <textarea v-model.trim="assignmentReason" rows="2" minlength="3" maxlength="500" required :disabled="busy" />
          </label>
          <div class="ticket-buttons">
            <button class="form-submit" :disabled="busy || assignmentBusy || selectedAssignee === (expectedAssignee ?? '') || assignmentReason.length < 3">บันทึกผู้รับผิดชอบ</button>
            <button class="button-secondary" type="button" :disabled="busy" @click="closeAssignment">ยกเลิกการมอบหมาย</button>
          </div>
        </form>
        <form v-if="ticket.status !== 'closed'" class="ticket-action" @submit.prevent="save('reply')">
          <label class="form-field">ข้อความตอบกลับ
            <textarea v-model.trim="body" rows="4" maxlength="8000" required :disabled="busy || !!pendingReply" />
          </label>
          <button class="form-submit" :disabled="busy || !!pendingReply || !body">ส่งข้อความ</button>
        </form>
        <form v-if="ticket.nextStatuses.length" class="ticket-action" @submit.prevent="save('status')">
          <label class="form-field">สถานะใหม่
            <select v-model="newStatus" required :disabled="busy">
              <option value="" disabled>เลือกสถานะ</option>
              <option v-for="next in ticket.nextStatuses" :key="next" :value="next">{{ statusLabels[next] }}</option>
            </select>
          </label>
          <label class="form-field">เหตุผล
            <textarea v-model.trim="reason" rows="2" minlength="3" maxlength="500" required :disabled="busy" />
          </label>
          <div class="ticket-buttons">
            <button class="form-submit" :disabled="busy || !newStatus || reason.length < 3">เปลี่ยนสถานะ</button>
            <button class="button-secondary" type="button" :disabled="busy" @click="cancelUpdate">ยกเลิก</button>
          </div>
        </form>
      </template>
    </template>
  </section>
  </AdminWorkspace>
</template>

<style scoped>
.thread, .ticket-action {
  max-width: 760px;
  margin: 16px 0;
}
.thread article p {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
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
.ticket-action input, .ticket-action select, .ticket-action textarea {
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.ticket-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
