<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { legalSections } from '../../utils/membership-view'
import { legalRobots } from '../../utils/legal-robots'
definePageMeta({ validate: route => /^(terms|privacy|refunds|affiliate)$/.test(String(route.params.policy)) })
const route=useRoute();const policies:Record<string,{id:number;title:string;label:string;code:string}>={terms:{id:68,title:'ข้อกำหนดการใช้งาน',label:'Terms of Service',code:'terms'},privacy:{id:69,title:'นโยบายความเป็นส่วนตัว',label:'Privacy Policy',code:'privacy'},refunds:{id:70,title:'นโยบายคืนเงิน',label:'Refund Policy',code:'refunds'},affiliate:{id:71,title:'การเปิดเผยข้อมูล Affiliate',label:'Affiliate Disclosure',code:'affiliate'}}
const policy=computed(()=>policies[String(route.params.policy)]);const { $api }=useNuxtApp()
const {data,status,error,refresh}=await useAsyncData(()=>`legal:${policy.value?.code??'unknown'}`,()=>policy.value?$api.getJson<Record<string,unknown>>(`v1/content/legal/${encodeURIComponent(policy.value.code)}?locale=th-TH`):Promise.resolve(undefined),{watch:[()=>route.params.policy]})
const sections=computed(()=>legalSections(data.value));const title=computed(()=>typeof data.value?.title==='string'?data.value.title:policy.value?.title)
useSeoMeta({
  title: () => `${title.value ?? 'ข้อมูลนโยบาย'} | SocialOne`,
  robots: () => legalRobots(status.value, sections.value.length),
})
</script>
<template><section v-if="policy" class="policy-page" :data-v49-screen="policy.id"><p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / ข้อมูลนโยบาย</p><span class="eyebrow">V49 #{{policy.id}} · {{policy.label}}</span><h1 class="page-title">{{title}}</h1><div v-if="status==='pending'" class="state-panel" aria-live="polite">กำลังโหลดเอกสาร…</div><div v-else-if="error" class="state-panel error-panel" role="alert">{{error instanceof ApiRequestError&&error.status===404?'เอกสารฉบับเผยแพร่ยังไม่พร้อม':'โหลดเอกสารไม่สำเร็จ'}} <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div><div v-else-if="!sections.length" class="state-panel empty-state"><strong>ยังไม่มีเอกสารฉบับเผยแพร่</strong><p>ระบบไม่แสดงข้อความนโยบายที่ยังไม่ได้เผยแพร่</p><NuxtLink class="button-secondary" to="/support/new">ติดต่อทีมช่วยเหลือ</NuxtLink></div><article v-else class="policy-content"><section v-for="(section,index) in sections" :key="`${section.title??'section'}:${index}`"><h2 v-if="section.title">{{section.title}}</h2><p>{{section.text}}</p></section></article></section><section v-else class="policy-page"><h1 class="page-title">ไม่พบเอกสาร</h1><NuxtLink to="/">กลับหน้าร้าน</NuxtLink></section></template>
<style scoped>.policy-page{max-width:900px;margin:auto}.empty-state{margin-top:22px}.empty-state p{max-width:650px;line-height:1.7}.policy-content{margin-top:20px;padding:clamp(18px,4vw,34px);border:1px solid var(--border);border-radius:11px;background:var(--surface);line-height:1.8}.policy-content h2{margin-top:24px;font-size:18px}.policy-content p{white-space:pre-wrap}</style>
