<script setup lang="ts">
import { localRole, setLocalRole, type LocalRole } from '../adapters/mock/local-catalog'
import { ref } from 'vue'
const role = ref<LocalRole>(localRole())
function changeRole() {
  setLocalRole(role.value)
  window.location.reload()
}
</script>
<template>
  <aside class="local-notice" aria-label="Local frontend test">
    <span>Local frontend · ข้อมูลจำลอง ไม่มีธุรกรรมจริง</span>
    <label>Test role
      <select v-model="role" @change="changeRole">
        <option value="guest">Guest</option>
        <option value="customer">Customer</option>
        <option value="admin">Admin</option>
      </select>
    </label>
  </aside>
</template>
<style scoped>
.local-notice { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.4rem; padding:.3rem 1rem; background:#153557; color:#fff; font-size:.8rem }
.local-notice label { display:flex; align-items:center; gap:.4rem }
.local-notice select { color:#172c46; background:#fff; border-radius:.3rem; padding:.25rem }
</style>
