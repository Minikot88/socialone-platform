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
    <span class="local-notice__label"><span aria-hidden="true" />QA</span>
    <label><span class="sr-only">Test role</span>
      <select v-model="role" aria-label="Test role" @change="changeRole">
        <option value="guest">Guest</option>
        <option value="customer">Customer</option>
        <option value="admin">Admin</option>
      </select>
    </label>
  </aside>
</template>
<style scoped>
.local-notice { position:relative; z-index:2; display:flex; align-items:center; justify-content:flex-end; gap:.45rem; inline-size:fit-content; max-inline-size:calc(100% - 1.5rem); margin:.4rem max(.75rem,env(safe-area-inset-right)) .75rem auto; padding:.28rem .38rem .28rem .55rem; background:#10243fe8; color:#eef5ff; border:1px solid #8ca7c966; border-radius:999px; box-shadow:0 3px 12px #0d1a2d22; font-size:.67rem }
.local-notice__label { display:flex; align-items:center; gap:.36rem; white-space:nowrap }
.local-notice__label > span { width:.38rem; height:.38rem; border-radius:50%; background:#38d4ed; box-shadow:0 0 8px #38d4ed90 }
.local-notice label { display:flex; align-items:center }
.local-notice select { min-block-size:1.75rem; color:#172c46; background:#fff; border:0; border-radius:999px; padding:.12rem .5rem; font-size:.69rem }
</style>
