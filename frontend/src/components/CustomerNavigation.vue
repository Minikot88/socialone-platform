<script setup lang="ts">
import { ChevronDown, CircleHelp, LayoutDashboard, ShieldCheck, ShoppingBag, Wallet } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { stripLocale } from '../i18n'
import { useSession } from '../stores/session'

const route = useRoute()
const session = useSession()
const expanded = ref(false)
const toggle = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()

function closeMenu() {
  if (!expanded.value) return
  if (toggle.value?.getClientRects().length && menu.value?.contains(document.activeElement)) toggle.value.focus()
  expanded.value = false
}

function isCurrent(path: string) {
  const currentPath = stripLocale(route.path)
  return currentPath === '/' + path || currentPath.startsWith('/' + path + '/')
}

watch(() => stripLocale(route.path), closeMenu)

const groups = [
  { icon: LayoutDashboard, links: [['dashboard', 'dashboard'], ['notifications', 'notifications']] },
  { icon: Wallet, links: [['wallet', 'wallet'], ['deposit', 'deposit'], ['history', 'history'], ['payments', 'payments'], ['refunds', 'refunds']] },
  { icon: ShoppingBag, links: [['cart', 'cart'], ['purchases', 'purchases'], ['wishlist', 'wishlist'], ['followed-games', 'followedGames'], ['membership', 'membership']] },
  { icon: ShieldCheck, links: [['profile', 'profile'], ['settings', 'settings'], ['security', 'security'], ['sessions', 'sessions'], ['change-password', 'changePassword']] },
  { icon: CircleHelp, links: [['support', 'support']] },
] as const
</script>

<template>
  <nav class="customer-navigation" :aria-label="$t('customer.account')" @keydown.esc="closeMenu">
    <button ref="toggle" type="button" class="customer-menu-toggle" aria-controls="customer-menu-links"
      :aria-expanded="expanded" @click="expanded = !expanded">
      <span>{{ $t('customer.account') }}</span><ChevronDown :size="17" aria-hidden="true" />
    </button>
    <div id="customer-menu-links" ref="menu" class="customer-menu" :class="{ 'is-expanded': expanded }">
      <div v-for="group in groups" :key="group.links[0]?.[0]" class="customer-menu-group">
        <component :is="group.icon" class="customer-menu-icon" :size="17" aria-hidden="true" />
        <LocaleLink v-for="[path, key] in group.links" :key="path" :to="'/' + path"
          :aria-current="isCurrent(path) ? 'page' : undefined"
          :aria-label="path === 'notifications' ? $t('notifications.bell', { count: session.unreadNotifications }) : undefined">
          <span>{{ $t('customer.' + key) }}</span>
          <span v-if="path === 'notifications' && session.unreadNotifications" class="customer-menu-badge" aria-hidden="true">
            {{ session.unreadNotifications > 99 ? '99+' : session.unreadNotifications }}
          </span>
        </LocaleLink>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.customer-navigation { min-inline-size: 0; }
.customer-menu-toggle { display: none; }
.customer-menu-group { border-radius: var(--radius-card); background: linear-gradient(145deg, var(--surface-raised), var(--surface-sunken)); box-shadow: var(--shadow-card); }
.customer-menu-icon { color: var(--electric-strong); }
.customer-menu a { min-inline-size: 0; gap: .35rem; border: 1px solid transparent; transition: background var(--motion-fast), border-color var(--motion-fast), color var(--motion-fast); }
.customer-menu a > span:first-child { min-inline-size: 0; overflow-wrap: anywhere; }
.customer-menu a[aria-current="page"] { background: color-mix(in srgb, var(--electric), var(--surface-raised) 90%); border-color: color-mix(in srgb, var(--electric), var(--border) 55%); color: var(--electric-strong); }
.customer-navigation :is(a, button):focus-visible { outline: 3px solid var(--electric); outline-offset: 1px; }
.customer-menu-badge { flex: none; display: inline-flex; min-inline-size: 1.35rem; min-block-size: 1.35rem; align-items: center; justify-content: center; margin-inline-start: auto; padding-inline: .25rem; border-radius: 999px; background: var(--primary); color: #fff; font-size: .72rem; font-weight: 800; font-variant-numeric: tabular-nums; }
@media (max-width: 800px) {
  .customer-menu-toggle { display: flex; align-items: center; justify-content: space-between; gap: var(--space-grid); inline-size: 100%; min-block-size: var(--touch-control); padding-inline: var(--space-panel); text-align: start; overflow-wrap: anywhere; }
  .customer-menu-toggle svg { flex: none; }
  .customer-menu-toggle[aria-expanded="true"] svg { transform: rotate(180deg); }
  .customer-menu { display: none; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); overflow: visible; padding: 0; margin-block-start: var(--space-grid); }
  .customer-menu.is-expanded { display: grid; }
  .customer-menu-group { display: grid; grid-template-columns: auto repeat(2, minmax(0, 1fr)); gap: .2rem; align-content: start; align-items: stretch; box-shadow: none; }
  .customer-menu-icon { margin: .8rem .2rem 0; }
  .customer-menu a { grid-column: auto; min-block-size: var(--touch-control); padding-inline: .35rem; white-space: normal; }
}
</style>
