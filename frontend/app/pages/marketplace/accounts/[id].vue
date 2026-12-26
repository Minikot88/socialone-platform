<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
const nestedAction = computed(
  () => route.path.endsWith("/contact") || route.path.endsWith("/report"),
);
type Contact = { id: string; channel: string; value: string };
type Listing = {
  id: string;
  title: string;
  description: string;
  status: string;
  published_at?: string;
  created_at: string;
  game?: { name: string; slug: string };
  rank?: string;
  level?: string;
  region_code?: string;
  contacts: Contact[];
};
const { data, status, error, refresh } = await useAsyncData<Listing>(
  `classified:${id.value}`,
  () =>
    $api.getJson<Listing>(
      `v1/marketplace/listings/${encodeURIComponent(id.value)}`,
    ),
  { watch: [id] },
);
const reason = ref("");
const details = ref("");
const busy = ref(false);
const sent = ref(false);
const reportError = ref("");
const reasons = [
  ["scam", "สงสัยหลอกลวง"],
  ["prohibited", "เนื้อหาต้องห้าม"],
  ["misleading", "ข้อมูลชวนเข้าใจผิด"],
  ["duplicate", "ประกาศซ้ำ"],
  ["unsafe_contact", "ช่องทางติดต่อไม่ปลอดภัย"],
  ["other", "อื่น ๆ"],
];
async function report() {
  busy.value = true;
  reportError.value = "";
  try {
    await $api.postJson(
      `v1/marketplace/listings/${encodeURIComponent(id.value)}/reports`,
      { reason_code: reason.value, details: details.value || undefined },
    );
    sent.value = true;
  } catch (e) {
    reportError.value =
      e instanceof ApiRequestError && e.status === 401
        ? "เข้าสู่ระบบเพื่อส่งรายงาน"
        : "ส่งรายงานไม่สำเร็จ";
  } finally {
    busy.value = false;
  }
}
function href(c: Contact) {
  if (c.channel === "email" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(c.value))
    return `mailto:${c.value}`;
  try {
    const url = new URL(c.value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
</script>
<template>
  <NuxtPage v-if="nestedAction" />
  <section v-else class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/marketplace/accounts">ตลาดไอดีเกม</NuxtLink> /
      รายละเอียดประกาศ
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">รายละเอียดประกาศไอดีเกม</h1>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดประกาศ…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "ไม่พบประกาศที่เผยแพร่"
          : "โหลดประกาศไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data"
      ><h1 class="page-title">{{ data.title }}</h1>
      <p class="page-intro">
        {{ data.game?.name }} · เผยแพร่
        {{
          new Date(data.published_at ?? data.created_at).toLocaleDateString(
            "th-TH",
          )
        }}
      </p>
      <div class="listing-layout">
        <article class="listing-card">
          <p>{{ data.description }}</p>
          <dl>
            <template v-if="data.rank"
              ><dt>Rank</dt>
              <dd>{{ data.rank }}</dd></template
            ><template v-if="data.level"
              ><dt>Level</dt>
              <dd>{{ data.level }}</dd></template
            ><template v-if="data.region_code"
              ><dt>Region</dt>
              <dd>{{ data.region_code }}</dd></template
            >
          </dl>
          <section>
            <h2>ช่องทางผู้ลงประกาศ</h2>
            <ul v-if="data.contacts.length">
              <li v-for="contact in data.contacts" :key="contact.id">
                <span>{{ contact.channel }}</span>
                <a
                  v-if="href(contact)"
                  :href="href(contact)"
                  target="_blank"
                  rel="noopener noreferrer"
                  >เปิดช่องทางติดต่อ</a
                ><span v-else>ช่องทางนี้เปิดจากเว็บไซต์ไม่ได้</span>
              </li>
            </ul>
            <p v-else class="disabled-note">ไม่มีช่องทางติดต่อที่ยืนยันและเปิดเผย</p>
          </section>
        </article>
        <section class="report-card">
          <h2>รายงานประกาศ</h2>
          <p v-if="sent" class="form-success" role="status">
            ส่งรายงานให้ทีมตรวจสอบแล้ว
          </p>
          <form v-else @submit.prevent="report">
            <label class="form-field"
              >เหตุผล<select v-model="reason" required>
                <option value="">เลือกเหตุผล</option>
                <option
                  v-for="[value, label] in reasons"
                  :key="value"
                  :value="value"
                >
                  {{ label }}
                </option>
              </select></label
            ><label class="form-field"
              >รายละเอียดเพิ่มเติม<textarea
                v-model.trim="details"
                maxlength="2000"
                rows="4"
              />
            </label>
            <p v-if="reportError" class="form-error" role="alert">
              {{ reportError }}
              <NuxtLink
                v-if="reportError.startsWith('เข้าสู่ระบบ')"
                to="/auth/login"
                >เข้าสู่ระบบ</NuxtLink
              >
            </p>
            <button class="button-secondary" :disabled="busy || !reason">
              {{ busy ? "กำลังส่ง…" : "ส่งรายงาน" }}
            </button>
          </form>
        </section>
      </div></template
    >
  </section>
</template>
<style scoped>
.listing-layout {
  display: grid;
  grid-template-columns: 1.3fr minmax(250px, 0.7fr);
  gap: 14px;
  margin-top: 18px;
}
.listing-card,
.report-card {
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
}
.listing-card dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px;
}
.listing-card dd {
  margin: 0;
}
.listing-card ul {
  padding-left: 20px;
}
.listing-card li {
  margin: 8px 0;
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
.form-success {
  color: #176b45;
}
@media (max-width: 700px) {
  .listing-layout {
    grid-template-columns: 1fr;
  }
}
</style>
