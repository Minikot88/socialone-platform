<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { referralCodeFrom } from "../utils/membership-view";
type Referral = Record<string, unknown>;
const { $api } = useNuxtApp();
const codeInput = ref("");
const busy = ref(false);
const message = ref("");
const failed = ref(false);
const { data, status, error, refresh } = await useAsyncData<Referral>(
  "membership-referrals",
  () => $api.getJson("v1/memberships/referrals/me"),
);
const code = computed(() => referralCodeFrom(data.value));
async function createCode() {
  busy.value = true;
  message.value = "";
  failed.value = false;
  try {
    await $api.postJson("v1/memberships/referrals/code", {});
    await refresh();
    message.value = "รหัสจากระบบได้รับการตรวจสอบและโหลดใหม่แล้ว";
  } catch (error) {
    failed.value = true;
    message.value =
      error instanceof ApiRequestError
        ? "สร้างรหัสแนะนำไม่สำเร็จ"
        : "เชื่อมต่อระบบไม่ได้";
  } finally {
    busy.value = false;
  }
}
async function attributeCode() {
  busy.value = true;
  message.value = "";
  failed.value = false;
  try {
    await $api.postJson("v1/memberships/referrals/attribute", {
      code: codeInput.value.trim(),
    });
    await refresh();
    message.value = "คำขอเชื่อมรหัสได้รับการตอบกลับจากระบบแล้ว";
  } catch (error) {
    failed.value = true;
    message.value =
      error instanceof ApiRequestError
        ? "เชื่อมรหัสไม่ได้ โปรดตรวจสอบรหัสและสถานะบัญชี"
        : "เชื่อมต่อระบบไม่ได้";
  } finally {
    busy.value = false;
  }
}
async function copyCode() {
  if (code.value) await navigator.clipboard.writeText(code.value);
}
</script>
<template>
  <section class="page-wrap" data-v49-screen="43">
    <p class="breadcrumb"><NuxtLink to="/account">บัญชี</NuxtLink> / แนะนำเพื่อน</p>
    <span class="eyebrow">V49 #43 · Referral</span>
    <h1 class="page-title">แนะนำเพื่อน</h1>
    <p class="page-intro">ดูหรือสร้างรหัสแนะนำจาก API และเชื่อมรหัสที่ได้รับ</p>
    <div v-if="status === 'pending'" class="state-panel" aria-live="polite">
      กำลังโหลดข้อมูลแนะนำ…
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError && error.status === 401
          ? "เข้าสู่ระบบเพื่อใช้ระบบแนะนำ"
          : "โหลดข้อมูลแนะนำไม่สำเร็จ"
      }}
      <NuxtLink
        v-if="error instanceof ApiRequestError && error.status === 401"
        to="/auth/login"
        >เข้าสู่ระบบ</NuxtLink
      ><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else
      ><section class="referral-card">
        <h2>รหัสแนะนำของคุณ</h2>
        <div v-if="code" class="code-row">
          <code>{{ code }}</code
          ><button class="button-secondary" @click="copyCode">คัดลอกรหัส</button>
        </div>
        <div v-else>
          <p>ยังไม่มีรหัสในข้อมูลบัญชี</p>
          <button class="form-submit" :disabled="busy" @click="createCode">
            {{ busy ? "กำลังขอรหัส…" : "สร้างรหัสแนะนำ" }}
          </button>
        </div>
      </section>
      <section class="referral-card">
        <h2>มีรหัสจากเพื่อนหรือไม่?</h2>
        <form class="attribute-form" @submit.prevent="attributeCode">
          <label class="form-field"
            >รหัสแนะนำ<input
              v-model.trim="codeInput"
              autocomplete="off"
              required
              maxlength="80" /></label
          ><button
            class="button-secondary"
            :disabled="busy || !codeInput.trim()"
          >
            {{ busy ? "กำลังตรวจสอบ…" : "เชื่อมรหัส" }}
          </button>
        </form>
      </section>
      <p
        v-if="message"
        :class="failed ? 'form-error' : 'form-success'"
        role="status"
      >
        {{ message }}
      </p></template
    >
  </section>
</template>
<style scoped>
.page-wrap {
  max-width: 860px;
  margin: auto;
}
.referral-card {
  margin: 18px 0;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.referral-card h2 {
  margin: 0 0 12px;
  font-size: 17px;
}
.code-row,
.attribute-form {
  display: flex;
  align-items: end;
  gap: 10px;
}
.code-row code {
  flex: 1;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow-wrap: anywhere;
}
.attribute-form .form-field {
  flex: 1;
}
.form-error {
  color: #b42318;
}
.form-success {
  color: #176b45;
}
@media (max-width: 600px) {
  .code-row,
  .attribute-form {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
