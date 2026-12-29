<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
definePageMeta({ alias: ['/auth/verify-email'] })
const route = useRoute(); const { $api } = useNuxtApp(); const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '')
const busy = ref(false); const state = ref<'ready'|'done'|'error'>('ready'); const message = ref(''); const email = ref(''); const resendSent = ref(false)
const hydrated = ref(false)
onMounted(() => { hydrated.value = true })
async function verify() { if (busy.value || !token.value) return; busy.value = true; message.value = ''; try { await $api.postJson('v1/auth/verify-email', { token: token.value }); state.value = 'done'; message.value = 'ยืนยันอีเมลแล้ว สามารถเข้าสู่ระบบได้' } catch (error) { state.value = 'error'; message.value = error instanceof ApiRequestError && error.status < 500 ? 'ลิงก์ไม่ถูกต้อง หมดอายุ หรือถูกใช้แล้ว' : 'เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่' } finally { busy.value = false } }
async function resend() { if (busy.value) return; busy.value = true; message.value = ''; try { await $api.postJson('v1/auth/resend-verification', { email: email.value }); state.value = 'ready'; resendSent.value = true; message.value = 'รับคำขอแล้ว หากอีเมลมีสิทธิ์ ระบบจะส่งคำแนะนำให้' } catch { state.value = 'error'; message.value = 'ส่งคำขอไม่สำเร็จ กรุณาลองใหม่ภายหลัง' } finally { busy.value = false } }
import AuthWorkspace from '../../components/AuthWorkspace.vue'
</script>
<template>
  <AuthWorkspace :title="'ยืนยันบัญชี'"><section class="auth-card"><span class="eyebrow">ยืนยันบัญชี</span><h1 class="page-title">ยืนยันอีเมล</h1><p class="page-intro">ยืนยันการเป็นเจ้าของอีเมลก่อนเข้าสู่ระบบ</p><button v-if="token&&state!=='done'&&!resendSent" class="form-submit" :disabled="!hydrated || busy" @click="verify">{{ busy ? 'กำลังตรวจสอบ…' : 'ยืนยันอีเมล' }}</button><form v-if="(!token||state==='error')&&!resendSent" @submit.prevent="resend"><label class="form-field">อีเมล<input v-model.trim="email" type="email" autocomplete="email" required :disabled="!hydrated || busy"></label><button class="form-submit" :disabled="!hydrated || busy">{{ busy?'กำลังส่ง…':'ส่งลิงก์ยืนยันอีกครั้ง' }}</button></form><p v-if="message" :class="state==='error'?'form-error':'form-success'" role="status">{{ message }}</p><NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink></section>
  </AuthWorkspace>
</template>
<style scoped>.form-error{color:#b42318}.form-success{color:#176b45}</style>
