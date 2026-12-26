<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
type Category = { id: string; name: string; label?: string; title?: string };
type Categories = Category[] | { data?: Category[] };
const { $api } = useNuxtApp();
const form = reactive({ subject: "", body: "", categoryId: "" });
const categories = ref<Category[]>([]);
const busy = ref(false);
const errorText = ref("");
const sent = ref(false);
onMounted(async () => {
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
  busy.value = true;
  errorText.value = "";
  try {
    await $api.createSupportTicket({
      subject: form.subject,
      body: form.body,
      ...(form.categoryId ? { categoryId: form.categoryId } : {}),
    });
    sent.value = true;
  } catch (e) {
    errorText.value =
      e instanceof ApiRequestError && e.status === 401
        ? "เข้าสู่ระบบเพื่อส่งคำร้อง"
        : "ส่งคำร้องไม่สำเร็จ กรุณาลองใหม่";
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/support">คำร้องช่วยเหลือ</NuxtLink> / สร้างคำร้อง
    </p>
    <h1 class="page-title">สร้างคำร้อง</h1>
    <div v-if="sent" class="state-panel">
      ส่งคำร้องแล้ว <NuxtLink to="/support">ดูรายการคำร้อง</NuxtLink>
    </div>
    <form v-else class="ticket-form" @submit.prevent="submit">
      <label class="form-field"
        >หมวดคำร้อง<select v-model="form.categoryId">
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
          required /></label
      ><label class="form-field"
        >รายละเอียด<textarea
          v-model.trim="form.body"
          minlength="3"
          maxlength="8000"
          rows="7"
          required
        />
      </label>
      <p class="page-intro">การแนบไฟล์ยังไม่พร้อมใช้งาน</p>
      <p v-if="errorText" class="form-error" role="alert">
        {{ errorText }}
        <NuxtLink v-if="errorText.startsWith('เข้าสู่ระบบ')" to="/auth/login"
          >เข้าสู่ระบบ</NuxtLink
        >
      </p>
      <button class="form-submit" :disabled="busy">
        {{ busy ? "กำลังส่ง…" : "ส่งคำร้อง" }}
      </button>
    </form>
  </section>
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
</style>
