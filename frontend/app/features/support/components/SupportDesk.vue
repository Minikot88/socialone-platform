<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { locales } from '../../../i18n'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

const props = defineProps<{ staffDesk?: boolean; standalone?: boolean }>()
const session = useSession()
const route = useRoute()
const { t, te, locale } = useI18n()
const copy = (key: string) => t('customer.' + key)
const allowed = computed(() => props.staffDesk ? !!session.account?.permissions.includes('support') : session.account?.role === 'customer')
const statuses = ['open', 'in_progress', 'waiting_customer', 'closed'] as const
const priorities = ['low', 'normal', 'high'] as const
const orderKinds = ['shop', 'game', 'social'] as const
type Status = typeof statuses[number]
type Priority = typeof priorities[number]
type OrderKind = typeof orderKinds[number]
type SlaMilestone = 'first_response' | 'resolution'
type SlaOutcome = 'pending' | 'overdue' | 'met' | 'late' | 'unknown' | 'unanswered'
interface Ticket { id: number; subject: string; message: string; reply: string | null; status: Status; priority: Priority; assigned_to: number | null; order_kind: OrderKind | null; order_id: number | null }
interface TicketList { tickets: Ticket[]; next_before: number | null }
interface Thread {
  ticket: Ticket
  messages: { id: number; message: string; role: 'admin' | 'customer'; created: string }[]
  next_messages_before: number | null
  attachments: { id: number; message_id: number | null; name: string; size: number }[]
  history: { id: number; previous: Status | null; status: Status; baseline: boolean; recorded_at: string }[]
  sla: Record<SlaMilestone, { due_at: string; achieved_at: string | null; status: SlaOutcome }>
  feedback: { rating: number; comment: string } | null
}

const base = 'market/support/tickets'
const tickets = ref<Ticket[]>([])
const next = ref<number | null>(null)
const thread = ref<Thread>()
const failedSelectionId = ref<number | null>(null)
const staff = ref<{ id: number; name: string }[]>([])
const subject = ref('')
const message = ref('')
const response = ref('')
const createFile = ref<HTMLInputElement>()
const replyFile = ref<HTMLInputElement>()
const orderKind = ref<OrderKind | ''>('')
const orderId = ref<number>()
const priority = ref<Priority>('normal')
const ticketStatus = ref<Status>('open')
const assignee = ref<number | null>(null)
const rating = ref(5)
const comment = ref('')
const mine = ref(false)
const busy = ref(false)
const loading = ref(true)
const listError = ref('')
const error = ref('')
const status = ref('')
const visible = computed(() => tickets.value.filter(t => !mine.value || t.assigned_to === session.account?.id))
const unlistedAssignee = computed(() => assignee.value !== null && !staff.value.some(member => member.id === assignee.value))
const formatter = computed(() => new Intl.DateTimeFormat(locales.find(item => item.code === locale.value)?.htmlLang ?? 'th',
  { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }))
const date = (value: string) => formatter.value.format(new Date(value))
let identityRun = 0
let selectionRun = 0

async function load(append = false) {
  const run = identityRun
  const page = await api<TicketList>(base + (append ? '?before=' + next.value : ''))
  if (run !== identityRun) return
  tickets.value = append ? [...tickets.value, ...page.tickets] : page.tickets
  next.value = page.next_before
  if (!append && !props.staffDesk) listError.value = ''
}
async function loadDesk() {
  const run = identityRun
  listError.value = ''
  loading.value = true
  try {
    await load()
    if (run === identityRun && props.staffDesk) {
      const result = await api<{ assignees: typeof staff.value }>('market/staff/support-assignees')
      if (run === identityRun) staff.value = result.assignees
    }
  } catch (failure) {
    if (run === identityRun) listError.value = (failure as Error).message
  } finally {
    if (run === identityRun) loading.value = false
  }
}
watch(() => [session.account?.id, allowed.value, route.query.kind, route.query.order, route.query.listing], () => {
  ++identityRun
  ++selectionRun
  tickets.value = []
  thread.value = undefined
  failedSelectionId.value = null
  staff.value = []
  next.value = null
  error.value = ''
  status.value = ''
  subject.value = ''
  message.value = ''
  response.value = ''
  orderKind.value = ''
  orderId.value = undefined
  const { kind, order } = route.query
  const listing = route.query.listing
  if (allowed.value && !props.staffDesk && typeof listing === 'string' && /^[1-9]\d{0,14}$/.test(listing)) {
    subject.value = locale.value === 'th' ? `รายงานประกาศ #${listing}` : `Report listing #${listing}`
    message.value = locale.value === 'th' ? `เหตุผลในการรายงานประกาศ #${listing}: ` : `Reason for reporting listing #${listing}: `
  }
  if (allowed.value && !props.staffDesk && typeof kind === 'string' && orderKinds.includes(kind as OrderKind)
      && typeof order === 'string' && /^[1-9]\d{0,14}$/.test(order)) {
    orderKind.value = kind as OrderKind
    orderId.value = Number(order)
  }
  if (createFile.value) createFile.value.value = ''
  if (replyFile.value) replyFile.value.value = ''
  if (allowed.value) void loadDesk()
}, { immediate: true })

async function show(id: number) {
  const run = ++selectionRun
  const data = await api<Thread>(base + '/' + id)
  if (selectionRun !== run) return
  thread.value = data
  priority.value = data.ticket.priority
  ticketStatus.value = data.ticket.status
  assignee.value = data.ticket.assigned_to ?? null
  rating.value = data.feedback?.rating ?? 5
  comment.value = data.feedback?.comment ?? ''
  response.value = ''
  if (replyFile.value) replyFile.value.value = ''
}
async function select(id: number) {
  error.value = ''
  status.value = ''
  thread.value = undefined
  failedSelectionId.value = null
  try { await show(id) }
  catch (failure) {
    failedSelectionId.value = id
    error.value = (failure as Error).message
  }
}
async function more() {
  busy.value = true
  error.value = ''
  try { await load(true) }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function olderMessages() {
  const selected = thread.value
  if (!selected?.next_messages_before || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const page = await api<Thread>(base + '/' + selected.ticket.id + '?messages_before=' + selected.next_messages_before)
    if (thread.value !== selected) return
    selected.messages = [...page.messages, ...selected.messages]
    selected.next_messages_before = page.next_messages_before
  } catch (failure) {
    if (thread.value === selected) error.value = (failure as Error).message
  } finally { busy.value = false }
}
async function attachment(input?: HTMLInputElement) {
  const file = input?.files?.[0]
  if (!file) return undefined
  if (file.size > 1_048_576 || !/\.(png|jpe?g)$/i.test(file.name)) throw new Error(copy('ticketAttachmentTypeError'))
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] || '')
    reader.onerror = () => reject(new Error(copy('attachmentReadError')))
    reader.readAsDataURL(file)
  })
  return { name: file.name, data }
}
type Action = 'create' | 'reply' | 'assignment' | 'feedback'
async function send(action: Action) {
  if (busy.value || (action === 'create' && loading.value)) return
  const run = identityRun
  const id = thread.value?.ticket.id
  const csrf = session.account?.csrf
  busy.value = true
  error.value = ''
  status.value = ''
  try {
    const suffix = { reply: 'messages', assignment: 'assignment', feedback: 'feedback' }
    const path = action === 'create' ? base : base + '/' + id + '/' + suffix[action]
    let body: object
    if (action === 'create') {
      body = { subject: subject.value, message: message.value, order_kind: orderKind.value || null,
        order_id: orderKind.value ? orderId.value : null, attachment: await attachment(createFile.value) }
    } else if (action === 'reply') {
      body = { message: response.value, attachment: await attachment(replyFile.value) }
    } else if (action === 'assignment') {
      body = { priority: priority.value, status: ticketStatus.value, assigned_to: assignee.value }
    } else {
      body = { rating: rating.value, comment: comment.value }
    }
    if (run !== identityRun) return
    const saved = await api<{ id?: number }>(path, { body, csrf })
    if (run !== identityRun) return
    if (action === 'create') {
      subject.value = ''; message.value = ''; orderKind.value = ''; orderId.value = undefined
      if (createFile.value) createFile.value.value = ''
    }
    if (action === 'reply') {
      response.value = ''
      if (replyFile.value) replyFile.value.value = ''
    }
    status.value = { create: copy('ticketCreated'), reply: copy('messageSent'),
      assignment: copy('ticketSaved'), feedback: copy('feedbackSaved') }[action]
    const target = action === 'create' ? saved.id : id
    if (target) await show(target)
    if (run === identityRun) await load()
  } catch (failure) {
    if (run === identityRun) error.value = (failure as Error).message
  } finally { busy.value = false }
}
function filesFor(messageId: number | null) {
  return thread.value?.attachments.filter(file => file.message_id === messageId) ?? []
}
function fileUrl(file: number) {
  return '/api/v1/' + base + '/' + thread.value?.ticket.id + '/attachments/' + file
}
</script>

<template>
  <div v-if="standalone" class="page-heading"><h1>{{ $t('customer.support') }}</h1><LocaleLink to="/help">{{ $t('customer.openHelp') }}</LocaleLink></div>
  <section v-if="allowed" id="support-desk" class="surface support-desk space-y-5">
    <h2>{{ copy('supportThread') }}</h2>
    <p v-if="error" role="alert">{{ error }} <button v-if="failedSelectionId !== null" type="button" :disabled="busy" @click="select(failedSelectionId)">{{ copy('retry') }}</button></p><p v-if="status" role="status">{{ status }}</p>
    <form v-if="!staffDesk" class="grid gap-4 sm:grid-cols-2" @submit.prevent="send('create')">
      <label>{{ copy('subject') }}<input v-model="subject" minlength="3" maxlength="120" required></label>
      <label>{{ copy('linkedOrder') }}<select v-model="orderKind"><option value="">{{ copy('noOrder') }}</option><option v-for="key in orderKinds" :key="key" :value="key">{{ copy(key) }}</option></select></label>
      <label v-if="orderKind">{{ copy('orderNumber') }}<input v-model.number="orderId" type="number" min="1" required></label>
      <label class="sm:col-span-2">{{ copy('message') }}<textarea v-model="message" minlength="3" maxlength="2000" required></textarea></label>
      <label>{{ copy('ticketAttachment') }}<input ref="createFile" type="file" accept=".png,.jpg,.jpeg"></label>
      <p>{{ copy('supportPrivacy') }}</p>
      <div><button class="primary" :disabled="busy || loading">{{ copy('createTicket') }}</button></div>
    </form>
    <label v-else class="inline-choice"><input v-model="mine" type="checkbox">{{ copy('onlyAssignedToMe') }}</label>
    <h3>{{ staffDesk ? copy('supportQueue') : copy('myTickets') }}</h3>
    <p v-if="loading" role="status">{{ copy('loading') }}</p>
    <p v-else-if="listError" role="alert">
      {{ listError }} <button type="button" :disabled="busy" @click="loadDesk">{{ copy('retry') }}</button>
    </p>
    <p v-else-if="!visible.length">{{ te('customer.empty', locale) ? copy('empty') : t('ui.noResults') }}</p>
    <ul class="space-y-2">
      <li v-for="ticket in visible" :key="ticket.id">
        <button type="button" class="text-left" :disabled="busy" :aria-pressed="thread?.ticket.id === ticket.id" @click="select(ticket.id)">
          #{{ ticket.id }} {{ ticket.subject }} · {{ copy(ticket.status) }} · {{ copy(ticket.priority) }}
        </button>
      </li>
    </ul>
    <button v-if="next" type="button" :disabled="busy" @click="more">{{ copy('olderTickets') }}</button>
    <article v-if="thread" class="surface space-y-4">
      <h3>#{{ thread.ticket.id }} {{ thread.ticket.subject }}</h3>
      <p>{{ copy(thread.ticket.status) }} · {{ copy('priority') }} {{ copy(thread.ticket.priority) }}</p>
      <p v-if="thread.ticket.order_kind && thread.ticket.order_id">
        <LocaleLink v-if="!staffDesk" :to="'/history/' + thread.ticket.order_kind + '/' + thread.ticket.order_id">
          {{ copy(thread.ticket.order_kind) }} #{{ thread.ticket.order_id }}
        </LocaleLink>
        <template v-else>{{ copy(thread.ticket.order_kind) }} #{{ thread.ticket.order_id }}</template>
      </p>
      <p class="prose-text">{{ thread.ticket.message }}</p>
      <p v-for="file in filesFor(null)" :key="file.id"><a :href="fileUrl(file.id)" download>{{ t('customer.downloadFile', { name: file.name }) }} ({{ Math.ceil(file.size / 1024) }} KiB)</a></p>
      <p v-if="thread.ticket.reply" class="prose-text">{{ copy('team') }} · {{ thread.ticket.reply }}</p>
      <button v-if="thread.next_messages_before" type="button" :disabled="busy" @click="olderMessages">{{ copy('olderMessages') }}</button>
      <article v-for="item in thread.messages" :key="item.id" class="surface">
        <p>{{ copy(item.role === 'admin' ? 'team' : 'customer') }} · {{ date(item.created) }}</p><p class="prose-text">{{ item.message }}</p>
        <p v-for="file in filesFor(item.id)" :key="file.id"><a :href="fileUrl(file.id)" download>{{ t('customer.downloadFile', { name: file.name }) }} ({{ Math.ceil(file.size / 1024) }} KiB)</a></p>
      </article>
      <div class="tile-grid">
        <section class="space-y-2">
          <h4>{{ copy('ticketSla') }}</h4>
          <p>{{ copy('slaInfo') }}</p>
          <p v-for="(item, key) in thread.sla" :key="key">
            <strong>{{ copy(key) }}</strong> · {{ copy(item.status === 'pending' ? 'slaPending' : item.status) }}<br>
            {{ copy('due') }} {{ date(item.due_at) }}<template v-if="item.achieved_at"> · {{ copy('achieved') }} {{ date(item.achieved_at) }}</template>
          </p>
        </section>
        <section class="space-y-2">
          <h4>{{ copy('timeline') }}</h4>
          <ol class="space-y-2">
            <li v-for="step in thread.history" :key="step.id">
              <template v-if="step.previous">{{ copy(step.previous) }} → </template>{{ copy(step.status) }}
              · {{ step.baseline ? copy('originalStatus') + ' ' : '' }}{{ date(step.recorded_at) }}
            </li>
          </ol>
        </section>
      </div>
      <form class="space-y-3" @submit.prevent="send('reply')">
        <label>{{ copy('reply') }}<textarea v-model="response" minlength="3" maxlength="2000" required></textarea></label>
        <label>{{ copy('messageAttachment') }}<input ref="replyFile" type="file" accept=".png,.jpg,.jpeg"></label>
        <button :disabled="busy">{{ copy(thread.ticket.status === 'closed' ? 'reopenTicket' : 'sendMessage') }}</button>
      </form>
      <form v-if="staffDesk" class="grid gap-4 sm:grid-cols-2" @submit.prevent="send('assignment')">
        <label>{{ copy('priority') }}<select v-model="priority"><option v-for="key in priorities" :key="key" :value="key">{{ copy(key) }}</option></select></label>
        <label>{{ copy('status') }}<select v-model="ticketStatus"><option v-for="key in statuses" :key="key" :value="key">{{ copy(key) }}</option></select></label>
        <label>{{ copy('assignee') }}<select v-model="assignee"><option :value="null">{{ copy('unassigned') }}</option><option v-if="unlistedAssignee" :value="assignee" disabled>{{ copy('previousAssigneeUnavailable') }}</option><option v-for="member in staff" :key="member.id" :value="member.id">{{ member.name }} (#{{ member.id }})</option></select></label>
        <div><button :disabled="busy || unlistedAssignee">{{ copy('saveAssignment') }}</button></div>
      </form>
      <form v-else-if="thread.ticket.status === 'closed'" class="space-y-3" @submit.prevent="send('feedback')">
        <h4>{{ copy('rateSupport') }}</h4>
        <label>{{ copy('satisfaction') }}<select v-model="rating"><option v-for="score in 5" :key="score" :value="score">{{ score }} / 5</option></select></label>
        <label>{{ copy('feedback') }}<textarea v-model="comment" maxlength="1000"></textarea></label>
        <button :disabled="busy">{{ copy('save') }}</button>
      </form>
      <section v-if="staffDesk && thread.feedback" class="space-y-2">
        <h4>{{ copy('customerFeedback') }}</h4><p>{{ thread.feedback.rating }} / 5</p><p class="prose-text">{{ thread.feedback.comment }}</p>
      </section>
    </article>
  </section>
  <section v-else-if="session.account" class="surface">
    <LocaleLink :to="{ path: '/admin-market', query: { tab: 'support' } }">{{ copy('supportQueueLink') }}</LocaleLink>
  </section>
</template>

<style scoped>
.support-desk { display: grid; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); }
.support-desk :deep(form), .support-desk :deep(article), .support-desk :deep(section) { min-inline-size: 0; }
.support-desk :deep(input:not([type="checkbox"])), .support-desk :deep(select), .support-desk :deep(textarea) {
  box-sizing: border-box; inline-size: 100%; max-inline-size: 100%; min-inline-size: 0;
  min-block-size: var(--touch-control); padding: .55rem .7rem; overflow-wrap: anywhere;
}
.support-desk :deep(textarea) { min-block-size: 7rem; }
.support-desk :deep(button), .support-desk :deep(a) { min-block-size: var(--touch-control); max-inline-size: 100%; }
.support-desk :deep(button) { padding: .55rem .8rem; white-space: normal; overflow-wrap: anywhere; }
.support-desk :deep(p), .support-desk :deep(li), .support-desk :deep(h2), .support-desk :deep(h3), .support-desk :deep(h4) { overflow-wrap: anywhere; }
.support-desk :deep(.tile-grid) { gap: var(--space-grid); }
.support-desk :deep(ul) { min-inline-size: 0; }
.support-desk :deep(ul button) { inline-size: 100%; text-align: start; }
@media (max-width: 380px) {
  .support-desk { padding: .75rem; }
  .support-desk :deep(form.grid) { grid-template-columns: minmax(0, 1fr); }
}
</style>
