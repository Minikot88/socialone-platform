<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Contact = { id: string; channel: string; value: string };
type Listing = { id: string; title: string; contacts: Contact[] };
const { data, status, error, refresh } = await useAsyncData<Listing>(
  () => `listing-contact:${id.value}`,
  () =>
    $api.getJson<Listing>(
      `v1/marketplace/listings/${encodeURIComponent(id.value)}`,
    ),
  { watch: [id] },
);
function href(contact: Contact) {
  if (
    contact.channel === "email" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(contact.value)
  )
    return `mailto:${contact.value}`;
  try {
    const url = new URL(contact.value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink :to="`/marketplace/accounts/${id}`">รายละเอียดประกาศ</NuxtLink> /
      ติดต่อผู้ลงประกาศ
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">ติดต่อผู้ลงประกาศ</h1>
    <div v-if="status === 'pending'" class="state-panel">
      กำลังโหลดช่องทางติดต่อ…
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "ไม่พบประกาศหรือช่องทางติดต่อ"
          : "โหลดข้อมูลไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data"
      ><h1 class="page-title">ติดต่อผู้ลงประกาศ</h1>
      <p class="page-intro">{{ data.title }}</p>
      <ul v-if="data.contacts.length" class="contact-list">
        <li v-for="contact in data.contacts" :key="contact.id">
          <span>{{ contact.channel }}</span
          ><a
            v-if="href(contact)"
            :href="href(contact)"
            target="_blank"
            rel="noopener noreferrer"
            >เปิดช่องทางติดต่อที่ยืนยันแล้ว</a
          ><span v-else>ช่องทางนี้ไม่สามารถเปิดอย่างปลอดภัยได้</span>
        </li>
      </ul>
      <div v-else class="state-panel empty-state">
        ไม่มีช่องทางติดต่อที่ยืนยันและเปิดเผย
      </div></template
    >
  </section>
</template>
<style scoped>
.contact-list {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 10px;
}
.contact-list li {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
}
</style>
