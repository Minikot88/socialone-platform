<script setup lang="ts">
import CustomerSurface from '../components/CustomerSurface.vue'
import { asNuxtApiError } from "../utils/nuxt-api-error";

type Notice = { id: string; title: string; body: string; read_at: string | null; created_at: string };
type NoticePage = { data: Notice[]; total: number; unreadCount: number | null };
const { $api } = useNuxtApp();
const route = useRoute();
const page = ref(1);
const pageSize = 50;
const busy = ref(false);
const failure = ref("");
const heading = ref<HTMLHeadingElement>();
const actionError = ref<HTMLParagraphElement>();
const loadError = ref<HTMLDivElement>();
const { data, status, error, refresh } = await useAsyncData<NoticePage>(
  computed(() => `my-notifications:${page.value}`),
  async () => {
    const [list, unread] = await Promise.all([
      $api.listNotifications<Omit<NoticePage, 'unreadCount'>>(`page=${page.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
      $api.getJson<{ count: number }>('v1/notifications/unread-count').catch(() => null),
    ]);
    const count = typeof unread?.count === 'number' && Number.isSafeInteger(unread.count) && unread.count >= 0 ? unread.count : null;
    return { ...list, unreadCount: count };
  },
  { server: false },
);
const total = computed(() => data.value?.total ?? 0);
const hasUnread = computed(() => {
  const count = data.value?.unreadCount;
  return typeof count === 'number' ? count > 0 : !!data.value?.data.some(notice => !notice.read_at);
});
const needsSignIn = computed(() => error.value?.statusCode === 401);

async function retryNotifications() {
  if (status.value === "pending") return;
  heading.value?.focus();
  await refresh();
  await nextTick();
  if (document.activeElement !== heading.value || !error.value) return;
  const target = needsSignIn.value ? loadError.value?.querySelector("a") : loadError.value;
  target?.focus();
}

async function markRead(id?: string) {
  if (busy.value || status.value !== "success" || !total.value || (!id && !hasUnread.value)) return;
  heading.value?.focus();
  busy.value = true;
  failure.value = "";
  try {
    const path = id ? `v1/notifications/${encodeURIComponent(id)}/read` : "v1/notifications/read-all";
    await $api.postJson(path, {});
    await refresh();
  } catch {
    await refresh();
    failure.value = "อัปเดตสถานะการอ่านไม่สำเร็จ กรุณาลองใหม่";
    await nextTick();
    if (document.activeElement === heading.value) actionError.value?.focus();
  } finally {
    busy.value = false;
  }
}

function changePage(next: number) {
  heading.value?.focus();
  page.value = next;
}
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="การแจ้งเตือน" subtitle="Notifications" icon="user">
    <template #heading><h1 ref="heading" class="page-title" tabindex="-1">การแจ้งเตือน</h1></template>
    <section class="notifications-page">
      <p v-if="failure" ref="actionError" class="state-panel error-panel" role="alert" tabindex="-1">{{ failure }}</p>
      <div v-if="status === 'idle' || status === 'pending'" class="notice-panel notice-placeholder" role="status">กำลังโหลดการแจ้งเตือน…</div>
      <div v-else-if="error && !needsSignIn" ref="loadError" class="notice-panel notice-placeholder" role="alert" tabindex="-1">
        <template v-if="needsSignIn">
          เข้าสู่ระบบเพื่อดูการแจ้งเตือน
          <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
        </template>
        <template v-else-if="error.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูการแจ้งเตือน</template>
        <template v-else>
          โหลดการแจ้งเตือนไม่สำเร็จ
          <button class="button-secondary" type="button" @click="retryNotifications">ลองอีกครั้ง</button>
        </template>
      </div>
      <template v-else>
        <div v-if="needsSignIn" ref="loadError" class="notice-panel notice-sign-in" role="status" tabindex="-1">
          <p>เข้าสู่ระบบเพื่อดูการแจ้งเตือน</p>
          <NuxtLink class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
        </div>
        <div v-else class="notice-panel">
          <div v-if="hasUnread" class="notice-tools">
            <button class="button-secondary" type="button" :disabled="busy || status !== 'success'" @click="markRead()">
              ทำเครื่องหมายว่าอ่านแล้วทั้งหมด
            </button>
          </div>
          <p v-if="!data?.data.length" class="notice-empty" role="status">ไม่มีการแจ้งเตือน</p>
          <ul v-else class="notice-list">
            <li v-for="notice in data.data" :key="notice.id" :class="{ 'is-unread': !notice.read_at }">
              <div>
                <strong>{{ notice.title }}</strong>
                <p>{{ notice.body }}</p>
                <time :datetime="notice.created_at">{{ new Date(notice.created_at).toLocaleString('th-TH') }}</time>
              </div>
              <button v-if="!notice.read_at" class="button-secondary" type="button"
                :aria-label="'ทำเครื่องหมายว่าอ่านแล้ว: ' + notice.title" :disabled="busy" @click="markRead(notice.id)">อ่านแล้ว</button>
              <small v-else>อ่านแล้ว</small>
            </li>
          </ul>
          <nav v-if="page > 1 || total > pageSize" class="notice-pagination" aria-label="แบ่งหน้าการแจ้งเตือน">
            <button class="button-secondary" type="button" :disabled="busy || page <= 1" @click="changePage(page - 1)">ก่อนหน้า</button>
            <span aria-live="polite">หน้า {{ page }} จาก {{ Math.max(1, Math.ceil(total / pageSize)) }}</span>
            <button class="button-secondary" type="button" :disabled="busy || page * pageSize >= total" @click="changePage(page + 1)">ถัดไป</button>
          </nav>
        </div>
      </template>
        <section class="notification-info" aria-labelledby="price-notice-heading">
          <h2 id="price-notice-heading">แจ้งเตือนราคา</h2>
          <p>ยังไม่สามารถแสดงข้อมูลการติดตามราคาได้</p>
        </section>
        <section class="notification-info" aria-labelledby="renewal-notice-heading">
          <h2 id="renewal-notice-heading">แจ้งเตือนต่ออายุ</h2>
          <p>ยังไม่สามารถแสดงข้อมูลวันต่ออายุได้</p>
        </section>
        <NuxtLink v-if="!needsSignIn" class="text-link notification-settings" to="/account/notifications/preferences">ตั้งค่าการแจ้งเตือน</NuxtLink>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.notifications-page { display: grid; gap: 14px; }
.notice-panel, .notification-info { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.notice-panel { width: min(900px, 100%); margin-inline: auto; padding: 14px; }
.notice-sign-in, .notice-placeholder { min-height: 150px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
.notice-placeholder { color: var(--muted); }
.notice-sign-in p { margin: 0; color: var(--muted); font-size: 14px; }
.notice-tools { display: flex; justify-content: flex-end; margin-bottom: 8px; }
.notice-empty { margin: 0; padding: 15px 0; color: var(--muted); font-size: 14px; }
.notice-list { display: grid; padding: 0; margin: 0; list-style: none; }
.notice-list li { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 8px 0; }
.notice-list li + li { border-top: 1px solid var(--border); }
.notice-list li > div { flex: 1 1 180px; min-width: 0; overflow-wrap: anywhere; }
.notice-list strong { font-size: 15px; }
.notice-list p { margin: 3px 0; font-size: 14px; }
.notice-list time, .notice-list small { color: var(--muted); font-size: 13px; }
.notice-list .button-secondary { min-height: 36px; padding: 0 12px; font-size: 14px; }
.is-unread strong { color: var(--primary-text); }
.notification-info { padding: 16px; }
.notification-info h2 { margin: 0 0 6px; font-size: 17px; font-weight: 700; }
.notification-info p { margin: 0; color: var(--muted); font-size: 14px; }
.notification-settings { justify-self: start; font-size: 14px; }
.notice-pagination { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
@media (max-width: 700px) {
  .notice-panel, .notification-info { padding: 12px; }
  .notification-info h2 { font-size: 16px; }
}
</style>
