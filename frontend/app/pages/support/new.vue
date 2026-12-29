<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
type Category = { id: string; name: string; label?: string; title?: string };
type Categories = Category[] | { data?: Category[] };
const { $api } = useNuxtApp();
const route = useRoute();
const form = reactive({ subject: "", body: "", categoryId: "" });
const categories = ref<Category[]>([]);
const busy = ref(false);
const interactive = ref(false);
const errorText = ref("");
const needsLogin = ref(false);
const uncertain = ref(false);
const ticketId = ref("");
const submitError = ref<HTMLElement | null>(null);
const receipt = ref<HTMLElement | null>(null);
onMounted(async () => {
  interactive.value = true;
  try {
    const result = await $api.getJson<Categories>(
      "v1/support/ticket-categories",
    );
    categories.value = Array.isArray(result) ? result : (result.data ?? []);
  } catch {
    categories.value = [];
  }
});
async function submit() {
  if (!interactive.value || busy.value || needsLogin.value || uncertain.value || ticketId.value || form.subject.trim().length < 3 || form.body.trim().length < 3) return;
  const submissionFocus = document.activeElement;
  busy.value = true;
  errorText.value = "";
  try {
    const input = {
      subject: form.subject,
      body: form.body,
      ...(form.categoryId ? { categoryId: form.categoryId } : {}),
    };
    const ticket = await $api.createSupportTicket<typeof input, { id: string }>(input);
    if (typeof ticket?.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ticket.id)) {
      uncertain.value = true;
      errorText.value = "คำร้องอาจถูกส่งแล้ว กรุณาตรวจสอบคำร้องก่อนส่งอีกครั้ง";
    } else ticketId.value = ticket.id;
  } catch (e) {
    needsLogin.value = e instanceof ApiRequestError && e.status === 401;
    uncertain.value = !(e instanceof ApiRequestError) || e.status === 408 || e.status >= 500;
    errorText.value = uncertain.value
      ? "คำร้องอาจถูกส่งแล้ว กรุณาตรวจสอบคำร้องก่อนส่งอีกครั้ง"
      : needsLogin.value ? "เข้าสู่ระบบเพื่อส่งคำร้อง" : "ส่งคำร้องไม่สำเร็จ กรุณาลองใหม่";
  } finally {
    busy.value = false;
    await nextTick();
    const currentFocus = document.activeElement;
    if (currentFocus === document.body || currentFocus === submissionFocus) {
      const notice = ticketId.value ? receipt.value : submitError.value;
      const feedback = (ticketId.value || needsLogin.value) ? notice?.querySelector("a") : notice;
      feedback?.focus();
    }
  }
}
import CustomerSurface from '../../components/CustomerSurface.vue'
</script>
<template>
  <CustomerSurface group="ข่าวสารและช่วยเหลือ" title="สร้างคำร้อง" subtitle="Create Ticket" icon="help">
    <template #heading><h1 class="page-title">สร้างคำร้อง</h1></template>
  <section class="page-wrap ticket-layout">


    <div v-if="ticketId" ref="receipt" class="state-panel">
      <p id="ticket-created" role="status">ส่งคำร้องแล้ว</p>
      <NuxtLink :to="`/support/${ticketId}`" aria-describedby="ticket-created">เปิดบทสนทนา</NuxtLink>
    </div>
    <form v-else class="ticket-form" @submit.prevent="submit">
      <label class="form-field"
        >หมวดคำร้อง<select v-model="form.categoryId" :disabled="!interactive || busy">
          <option value="">เลือกหมวดหมู่ (ถ้ามี)</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">
            {{ c.name ?? c.label ?? c.title ?? "หมวดหมู่" }}
          </option>
        </select></label
      ><label class="form-field"
        >หัวข้อ<input
          v-model.trim="form.subject"
          minlength="3"
          maxlength="180"
          :disabled="!interactive || busy"
          required></label
      ><label class="form-field"
        >รายละเอียด<textarea
          v-model.trim="form.body"
          minlength="3"
          maxlength="8000"
          rows="4"
          :disabled="!interactive || busy"
          required
        />
      </label>
      <p class="page-intro">การแนบไฟล์ยังไม่พร้อมใช้งาน</p>
      <p v-if="errorText" ref="submitError" class="form-error" role="alert" tabindex="-1">
        {{ errorText }}
        <NuxtLink v-if="needsLogin" :to="{ path: '/auth/login', query: { returnTo: route.path } }"
          >เข้าสู่ระบบ</NuxtLink
        >
        <NuxtLink v-if="uncertain" to="/support">ดูคำร้องของฉัน</NuxtLink>
      </p>
      <button class="form-submit" type="submit" :disabled="!interactive || busy || needsLogin || uncertain">
        {{ busy ? "กำลังส่ง…" : "ส่งคำร้อง" }}
      </button>
    </form>
    <aside v-if="!ticketId" class="ticket-info"><h2>ข้อควรทราบ</h2><p>ระบุหัวข้อและรายละเอียดปัญหาเพื่อให้ทีมงานตรวจสอบคำร้องได้</p><NuxtLink class="button-secondary" to="/help">ศูนย์ช่วยเหลือ</NuxtLink></aside>
  </section>

  </CustomerSurface>
</template>
<style scoped>
.ticket-form {
  max-width: 700px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.form-field select,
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
:global(.dark .ticket-form .form-error) { color: #ffb0a3; }
</style>

<style scoped>
.ticket-layout { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); gap: 12px; align-items: start; }
.ticket-form { width: 100%; max-width: none; padding: 14px; }
.ticket-info { padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: linear-gradient(110deg, var(--surface-soft), var(--surface)); }
.ticket-info h2 { margin: 0 0 8px; font-size: 16px; font-weight: 700; }
.ticket-info p { margin: 0 0 12px; color: var(--muted); line-height: 1.6; }
.ticket-form :deep(.form-field) { font-weight: 700; }
@media (max-width: 700px) { .ticket-layout { grid-template-columns: minmax(0, 1fr); } }
</style>
