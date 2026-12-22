<script setup lang="ts">
import { AtSign, Camera, Facebook, Gamepad2, Globe2, MessageCircle, Music2, Network, ShoppingBag, Twitch, Youtube } from 'lucide-vue-next'
import { computed } from 'vue'

const props = defineProps<{ platform: string }>()
const icons = { Facebook, Instagram: Camera, YouTube: Youtube, TikTok: Music2, X: AtSign, Twitch, LINE: MessageCircle,
  Shopee: ShoppingBag, Roblox: Gamepad2, Kick: Gamepad2, Web: Globe2 }
const icon = computed(() => icons[props.platform as keyof typeof icons] || Network)
</script>

<template>
  <span class="platform-icon" :data-platform="platform" aria-hidden="true"><component :is="icon" :size="22" /></span>
</template>
