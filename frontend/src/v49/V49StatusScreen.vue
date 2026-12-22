<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { V49Screen } from './screen-registry'

const props = defineProps<{ screen: V49Screen }>()
const retried = ref(false)
const detail = computed(() => ({
  10: 'รายการตัวอย่างอยู่ในคิวประมวลผล', 11: 'รายการตัวอย่างดำเนินการสำเร็จ', 12: 'ตรวจข้อมูลและลองใหม่หรือติดต่อฝ่ายช่วยเหลือ',
  35: 'กรุณาเข้าสู่ระบบอีกครั้ง', 103: 'รายการจะปรากฏที่นี่เมื่อมีข้อมูล', 104: 'โปรดลองอีกครั้งภายหลัง',
  105: retried.value ? 'ลองเชื่อมต่อแล้ว แต่ Preview ยังอยู่ในโหมดออฟไลน์' : 'ตรวจการเชื่อมต่อแล้วลองอีกครั้ง',
  106: 'เข้าสู่ระบบด้วยบทบาทที่มีสิทธิ์เพื่อดำเนินการต่อ',
}[props.screen.id] ?? 'สถานะตัวอย่างสำหรับ Frontend เท่านั้น'))
</script>

<template>
  <section class="v49-status" role="status">
    <span aria-hidden="true">{{ screen.id === 11 ? '✓' : screen.id === 12 || screen.id === 104 ? '!' : '○' }}</span>
    <h2>{{ screen.title }}</h2>
    <p>{{ detail }}</p>
    <div>
      <button v-if="[12,104,105].includes(screen.id)" type="button" data-action="retry-status" @click="retried = true">ลองอีกครั้ง</button>
      <RouterLink v-if="screen.id === 106 || screen.id === 35" to="/preview/v49/29">เข้าสู่ระบบ</RouterLink>
      <RouterLink v-else to="/preview/v49">กลับ UI Review</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.v49-status { display: grid; justify-items: center; gap: .75rem; max-inline-size: 40rem; margin: 2rem auto; padding: clamp(1.25rem,4vw,3rem); text-align: center; border: 1px solid var(--v49-line,#dce5ef); border-radius: 13px; background: var(--v49-surface,#fff); }.v49-status > span { display: grid; place-items: center; inline-size: 4rem; aspect-ratio: 1; border-radius: 50%; color: #fff; background: #205b9c; font-size: 2rem; }.v49-status div { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; }.v49-status :is(a,button) { min-block-size: 2.75rem; padding: .6rem 1rem; border: 1px solid #205b9c; border-radius: 8px; color: #fff; background: #205b9c; text-decoration: none; font: inherit; font-weight: 800; }
</style>
