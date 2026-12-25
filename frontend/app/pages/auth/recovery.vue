<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
const { $api } = useNuxtApp(); const email = ref(''); const busy = ref(false); const sent = ref(false); const errorText = ref('')
async function submit() { busy.value = true; errorText.value = ''; try { await $api.postJson('v1/auth/password-recovery', { email: email.value }); sent.value = true } catch (error) { errorText.value = error instanceof ApiRequestError ? 'ส่งคำขอไม่สำเร็จ กรุณาลองใหม่ภายหลัง' : 'เชื่อมต่อระบบไม่ได้' } finally { busy.value = false } }
</script>
<template><section class="auth-card"><span class="eyebrow">ความปลอดภัยบัญชี</span><h1 class="page-title">กู้คืนรหัสผ่าน</h1><p class="page-intro">กรอกอีเมลที่ใช้สมัคร หากบัญชีเข้าเงื่อนไข ระบบจะแจ้งขั้นตอนให้ทางอีเมล</p><form v-if="!sent" @submit.prevent="submit"><label class="form-field">อีเมล<input v-model.trim="email" type="email" autocomplete="email" required></label><button class="form-submit" :disabled="busy">{{ busy ? 'กำลังส่ง…' : 'ส่งคำขอกู้คืน' }}</button></form><p v-else class="form-success" role="status">รับคำขอแล้ว หากอีเมลมีสิทธิ์ ระบบจะส่งคำแนะนำให้</p><p v-if="errorText" class="form-error" role="alert">{{ errorText }}</p><NuxtLink to="/auth/login">กลับเข้าสู่ระบบ</NuxtLink></section></template>
<style scoped>.form-error{color:#b42318}.form-success{color:#176b45}</style>
