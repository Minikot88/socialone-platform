<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Message = {
  id: string;
  body: string;
  created_at: string;
  sender_type?: string;
};
type Ticket = {
  id: string;
  subject: string;
  status: string;
  body?: string;
  messages?: Message[];
};
const { data, status, error, refresh } = await useAsyncData<Ticket>(
  `support-ticket:${id.value}`,
  () =>
    $api.getJson<Ticket>(
      `v1/support/tickets/me/${encodeURIComponent(id.value)}`,
    ),
  { watch: [id] },
);
const body = ref("");
const sending = ref(false);
const notice = ref("");
async function send() {
  sending.value = true;
  notice.value = "";
  try {
    await $api.postJson(
      `v1/support/tickets/me/${encodeURIComponent(id.value)}/messages`,
      { body: body.value, attachmentAssetIds: [] },
    );
    body.value = "";
    await refresh();
  } catch (e) {
    notice.value =
      e instanceof ApiRequestError ? "ส่งข้อความไม่สำเร็จ" : "เชื่อมต่อระบบไม่ได้";
  } finally {
    sending.value = false;
  }
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/support">คำร้องช่วยเหลือ</NuxtLink> / บทสนทนา
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">
      รายละเอียดคำร้องช่วยเหลือ
    </h1>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดบทสนทนา…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError && error.status === 401
          ? "เข้าสู่ระบบเพื่อดูคำร้อง"
          : "ไม่พบคำร้องหรืออ่านข้อมูลไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data"
      ><h1 class="page-title">{{ data.subject }}</h1>
      <p class="page-intro">สถานะ: {{ data.status }}</p>
      <section class="conversation">
        <article v-if="data.body" class="message-card">
          <p>{{ data.body }}</p>
        </article>
        <article
          v-for="m in data.messages ?? []"
          :key="m.id"
          class="message-card"
        >
          <small
            >{{ m.sender_type ?? "ข้อความ" }} ·
            {{ new Date(m.created_at).toLocaleString("th-TH") }}</small
          >
          <p>{{ m.body }}</p>
        </article>
      </section>
      <form class="reply-form" @submit.prevent="send">
        <label class="form-field"
          >ข้อความตอบกลับ<textarea
            v-model.trim="body"
            rows="4"
            minlength="1"
            maxlength="8000"
            required
          />
        </label>
        <p v-if="notice" class="form-error" role="alert">{{ notice }}</p>
        <button class="form-submit" :disabled="sending">
          {{ sending ? "กำลังส่ง…" : "ส่งข้อความ" }}
        </button>
      </form></template
    >
  </section>
</template>
<style scoped>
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
.message-card p {
  white-space: pre-wrap;
}
.message-card small {
  color: var(--muted);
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
