<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ source: string }>()

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function inline(value: string) {
  return escapeHtml(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
}

const html = computed(() => {
  const lines = props.source.split(/\r?\n/)
  const blocks: string[] = []
  for (let index = 0; index < lines.length;) {
    const line = lines[index] ?? ''
    if (!line.trim()) { index += 1; continue }
    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      const level = heading[1]!.length + 1
      blocks.push(`<h${level}>${inline(heading[2]!)}</h${level}>`)
      index += 1
      continue
    }
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = []
      while (index < lines.length && /^\s*-\s+/.test(lines[index] ?? '')) {
        items.push(`<li>${inline((lines[index] ?? '').replace(/^\s*-\s+/, ''))}</li>`)
        index += 1
      }
      blocks.push(`<ul>${items.join('')}</ul>`)
      continue
    }
    blocks.push(`<p>${inline(line)}</p>`)
    index += 1
  }
  return blocks.join('')
})
</script>

<template><div class="safe-rich-content" v-html="html" /></template>
