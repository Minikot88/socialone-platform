<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const route = useRoute(); const { $api } = useNuxtApp(); const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '')
const busy = ref(false); const state = ref<'ready'|'done'|'error'>('ready'); const message = ref('')
async function verify() { if (!token.value) { state.value = 'error'; message.value = 'ลิงก์ยืนยันไม่มี token'; return }; busy.value = true; try { await $api.postJson('v1/auth/verify-email', { token: token.value }); state.value = 'done'; message.value = 'ยืนยันอีเมลแล้ว สามารถเข้าสู่ระบบได้' } catch (error) { state.value = 'error'; message.value = error instanceof ApiRequestError ? 'ลิงก์ไม่ถูกต้อง หมดอายุ หรือถูกใช้แล้ว' : 'เชื่อมต่อระบบไม่ได้' } finally { busy.value = false } }
</script>
<template><section class="auth-card"><span class="eyebrow">ยืนยันบัญชี</span><h1 class="page-title">ยืนยันอีเมล</h1><p class="page-intro">ยืนยันการเป็นเจ้าของอีเมลก่อนเข้าสู่ระบบ</p><button v-if="state==='ready'" class="form-submit" :disabled="busy" @click="verify">{{ busy ? 'กำลังตรวจสอบ…' : 'ยืนยันอีเมล' }}</button><p v-if="message" :class="state==='error'?'form-error':'form-success'" role="status">{{ message }}</p><NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink></section></template>
<style scoped>.form-error{color:#b42318}.form-success{color:#176b45}</style>
