<script setup lang="ts">
import { asNuxtApiError } from "../../utils/nuxt-api-error";

type Ticket = { id: string; subject: string; status: string; updated_at: string };
type Result = { data: Ticket[]; total: number };
const { $api } = useNuxtApp();
const query = ref("");
const selection = ref({ page: 1, filter: "" });
const page = computed({ get: () => selection.value.page, set: page => { selection.value = { ...selection.value, page }; } });
const filter = computed(() => selection.value.filter);
const pageSize = 25;
const endpointQuery = computed(() => {
  const params = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize) });
  if (filter.value) params.set("q", filter.value);
  return params.toString();
});
const { data, status, error, refresh } = await useAsyncData<Result>(
  computed(() => `my-support-tickets:${endpointQuery.value}`),
  () => $api.listMySupportTickets<Result>(endpointQuery.value).catch(asNuxtApiError),
  { server: false },
);
const total = computed(() => data.value?.total ?? 0);
const searchInput = ref<HTMLInputElement>();
async function previousAfterError() {
  if (page.value <= 1) return;
  page.value--;
  await nextTick();
  searchInput.value?.focus();
}

function search() {
  selection.value = { page: 1, filter: query.value.trim() };
}
import CustomerSurface from '../../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface wide group="ข่าวสารและช่วยเหลือ" title="คำร้องของฉัน" subtitle="My Tickets" icon="help">
    <template #heading><h1 class="page-title">คำร้องของฉัน</h1></template>
  <section class="page-wrap">

    <section class="ticket-records" aria-label="รายการคำร้อง">
      <form class="ticket-search" @submit.prevent="search">
        <label class="sr-only" for="ticket-query">ค้นหาหัวข้อ</label>
        <input id="ticket-query" ref="searchInput" v-model="query" type="search" maxlength="120" placeholder="ค้นหาในรายการ" :disabled="error?.statusCode === 401 || error?.statusCode === 403">
        <button class="button-secondary" :disabled="status === 'pending' || error?.statusCode === 401 || error?.statusCode === 403">ค้นหาคำร้อง</button>
      </form>
      <div class="ticket-table-scroll" role="region" aria-label="ตารางคำร้อง" tabindex="0">
        <table class="ticket-table">
          <thead><tr><th scope="col">เลขคำร้อง</th><th scope="col">หัวข้อ</th><th scope="col">อัปเดตล่าสุด</th><th scope="col">สถานะ</th><th scope="col">จัดการ</th></tr></thead>
          <tbody>
            <tr v-if="status === 'idle' || status === 'pending'"><td colspan="5" class="ticket-empty" role="status">กำลังโหลดคำร้อง…</td></tr>
            <tr v-else-if="error"><td colspan="5" class="ticket-empty" :role="error.statusCode === 401 || error.statusCode === 403 ? 'status' : 'alert'">
              {{ error.statusCode === 401 ? 'เข้าสู่ระบบเพื่อดูคำร้อง' : error.statusCode === 403 ? 'ไม่สามารถเข้าถึงคำร้อง' : 'โหลดคำร้องไม่สำเร็จ' }}
              <NuxtLink v-if="error.statusCode === 401" class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: '/support' } }">เข้าสู่ระบบ</NuxtLink>
              <button v-else-if="error.statusCode !== 403" type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
            </td></tr>
            <tr v-else-if="!data?.data.length"><td colspan="5" class="ticket-empty" role="status">{{ filter ? 'ไม่พบคำร้องตามคำค้น' : 'ยังไม่มีคำร้อง' }}</td></tr>
            <tr v-for="ticket in !error && status === 'success' ? data?.data ?? [] : []" :key="ticket.id">
              <td>{{ ticket.id }}</td><td>{{ ticket.subject }}</td>
              <td><time :datetime="ticket.updated_at">{{ new Date(ticket.updated_at).toLocaleString('th-TH') }}</time></td>
              <td>{{ ticket.status }}</td><td><NuxtLink :to="'/support/' + encodeURIComponent(ticket.id)">เปิดบทสนทนา</NuxtLink></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="status === 'success' && !error" class="ticket-count">ทั้งหมด {{ total }} รายการ</p>
    </section>
    <nav v-if="!error && (page > 1 || total > pageSize)" class="ticket-pagination" aria-label="แบ่งหน้าคำร้อง">
      <button class="button-secondary" :disabled="page === 1" @click="page--">ก่อนหน้า</button>
      <span>หน้า {{ page }} จาก {{ Math.max(1, Math.ceil(total / pageSize)) }}</span>
      <button class="button-secondary" :disabled="page * pageSize >= total" @click="page++">ถัดไป</button>
    </nav>
    <nav v-if="error && error.status !== 401 && error.status !== 403 && page > 1" class="ticket-pagination" aria-label="แบ่งหน้าคำร้อง">
      <button class="button-secondary" type="button" @click="previousAfterError">ก่อนหน้า</button>
    </nav>
    <NuxtLink to="/support/new" class="button-primary new-ticket">สร้างคำร้อง</NuxtLink>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.ticket-search, .ticket-pagination, .ticket-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.ticket-search {
  align-items: end;
  margin: 14px 0;
}
.ticket-search .form-field {
  flex: 1 1 180px;
  margin: 0;
}
.ticket-list {
  display: grid;
  gap: 8px;
  padding: 0;
  list-style: none;
}
.ticket-list li {
  padding: 15px;
  justify-content: space-between;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
  overflow-wrap: anywhere;
}
.ticket-list p {
  margin: 5px 0;
  color: var(--muted);
}
</style>

<style scoped>
.ticket-search { padding:12px; margin:10px 0 0; border:1px solid var(--border); border-radius:10px 10px 0 0; background:var(--surface); }
.ticket-search .form-field { gap:4px; }
.ticket-gate { border-radius:0 0 10px 10px; justify-content:center; flex-wrap:wrap; min-height:100px; }
.new-ticket { margin-top:10px; display:inline-flex; }
@media(max-width:700px) { .ticket-search { gap:8px; } .ticket-search button { padding:6px 8px; font-size:12px; } }
</style>

<style scoped>
.ticket-records { border: 1px solid var(--border); border-radius: 10px; padding: 14px; background: var(--surface); }
.ticket-search { margin: 0 0 12px; padding: 0; border: 0; border-radius: 0; align-items: center; }
.ticket-search input { flex: 1 1 180px; min-width: 0; min-height: 36px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); background: var(--surface); }
.ticket-table-scroll { overflow: auto; }
.ticket-table { width: 100%; border-collapse: collapse; text-align: start; font-size: 14px; }
.ticket-table th, .ticket-table td { padding: 10px 12px; text-align: start; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
.ticket-table th { background: var(--surface-soft); font-weight: 700; }
.ticket-table .ticket-empty { height: 76px; text-align: center; color: var(--muted); border: 0; }
.ticket-empty a, .ticket-empty button { margin-inline-start: 8px; }
.ticket-count { margin: 10px 0 0; color: var(--muted); font-size: 13px; }
@media (max-width: 700px) { .ticket-records { padding: 10px; } .ticket-table { min-width: 530px; } }
</style>
