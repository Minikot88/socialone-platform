<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { v49Screen, v49Screens, type V49ScreenRole } from './screen-registry'
import { useV49Theme } from './theme'
import './v49.css'

const route = useRoute()
const query = ref('')
const role = ref<'all' | V49ScreenRole>('all')
const selected = computed(() => v49Screen(Number(route.params.screenId)))
const filtered = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase('th')
  return v49Screens.filter(screen => (role.value === 'all' || screen.role === role.value) &&
    (!needle || `${screen.id} ${screen.title} ${screen.titleEn}`.toLocaleLowerCase('th').includes(needle)))
})
const target = computed(() => selected.value ? `/preview/${selected.value.section}/${selected.value.page}` : '')
const { theme, toggleTheme } = useV49Theme()
</script>

<template>
  <main class="v49-review" :data-v49-theme="theme">
    <header class="v49-review__hero">
      <p>SocialOne Marketplace · Version 49</p>
      <h1>UI Review · 110 หน้าจอ</h1>
      <p>Canonical deep links สำหรับตรวจ User และ Admin ใน Frontend mock เท่านั้น</p>
      <button type="button" data-action="toggle-theme" :aria-pressed="theme === 'dark'" @click="toggleTheme">
        {{ theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด' }}
      </button>
    </header>

    <section v-if="selected" class="v49-review__selected" :data-screen-id="selected.id">
      <p>Screen {{ selected.id }} · {{ selected.role === 'admin' ? 'Admin' : 'User' }}</p>
      <h2>{{ selected.title }}</h2>
      <p lang="en">{{ selected.titleEn }}</p>
      <RouterLink :to="target">เปิดหน้าจอที่เชื่อมกับ workflow นี้</RouterLink>
      <RouterLink to="/preview/v49">กลับรายการ 110 หน้า</RouterLink>
    </section>

    <template v-else>
      <form class="v49-review__filters" role="search" @submit.prevent>
        <label>ค้นหาหน้าจอ
          <input v-model="query" type="search" autocomplete="off" placeholder="เลขหน้า ชื่อไทย หรือ English name">
        </label>
        <label>กลุ่ม
          <select v-model="role">
            <option value="all">ทั้งหมด 110 หน้า</option>
            <option value="user">User 77 หน้า</option>
            <option value="admin">Admin 33 หน้า</option>
          </select>
        </label>
      </form>
      <p role="status">แสดง {{ filtered.length }} จาก 110 หน้า</p>
      <ol class="v49-review__grid">
        <li v-for="screen in filtered" :key="screen.id">
          <RouterLink :to="screen.path">
            <span>{{ screen.id }}</span>
            <strong>{{ screen.title }}</strong>
            <small>{{ screen.titleEn }} · {{ screen.role }}</small>
          </RouterLink>
        </li>
      </ol>
    </template>
  </main>
</template>

<style scoped>
.v49-review { max-inline-size: 90rem; margin-inline: auto; padding: clamp(1rem, 3vw, 2.5rem); min-block-size: 100vh; }
.v49-review__hero,.v49-review__selected { padding: clamp(1rem, 3vw, 2rem); border: 1px solid var(--v49-line); border-radius: 13px; background: var(--v49-surface); }
.v49-review__hero h1 { margin-block: .35rem; }
.v49-review__hero button { min-block-size: 2.75rem; padding: .55rem .8rem; border: 1px solid var(--v49-line); border-radius: 8px; color: var(--v49-text); background: var(--v49-surface-soft); font-weight: 800; }
.v49-review__filters { display: grid; grid-template-columns: minmax(0, 2fr) minmax(12rem, 1fr); gap: .75rem; margin-block: 1rem; }
.v49-review__filters label { display: grid; gap: .35rem; font-weight: 700; }
.v49-review__filters input,.v49-review__filters select { min-block-size: 2.75rem; padding: .55rem .7rem; border: 1px solid var(--v49-control-line); border-radius: 8px; background: var(--v49-control); color: inherit; font: inherit; }
.v49-review__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: .7rem; padding: 0; list-style: none; }
.v49-review__grid a,.v49-review__selected a { display: grid; gap: .25rem; min-block-size: 100%; padding: .8rem; border: 1px solid var(--v49-line); border-radius: 9px; color: inherit; background: var(--v49-surface); text-decoration: none; }
.v49-review__grid a:hover,.v49-review__grid a:focus-visible,.v49-review__selected a:focus-visible { border-color: #3877b5; box-shadow: 0 0 0 3px #3877b52b; }
.v49-review__grid span { inline-size: fit-content; padding: .15rem .45rem; border-radius: 999px; color: #fff; background: #205b9c; font-weight: 800; }
.v49-review__grid small { color: var(--v49-sub); }
.v49-review__selected { display: grid; gap: .7rem; margin-block-start: 1rem; }
.v49-review__selected a { min-block-size: auto; background: var(--v49-surface-soft); }
@media (max-width: 640px) { .v49-review__filters { grid-template-columns: 1fr; } .v49-review__grid { grid-template-columns: 1fr; } }
</style>
