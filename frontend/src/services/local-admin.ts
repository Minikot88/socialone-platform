type Row = { id: string; label: string; status: string; [key: string]: string | number | boolean | string[] | null }
type Store = Record<string, Row[]>
const menus = ['dashboard','customers','roles','membership','support','providers','games','packages','services','products','inventory','orders','payments','wallets','refunds','pricing','promotions','content','seo','notifications','system','security','reports']
const seed: Store = {
  customers: [{ id: '1', label: 'Local Customer', status: 'active', membership: 'standard' }],
  roles: [{ id: '1', label: 'Local Admin', status: 'active', permissions: ['catalog','publish'] }],
  membership: [{ id: 'standard', label: 'Standard', status: 'active', discount: 0 }],
  providers: [{ id: '24term', label: '24term', status: 'paused', interval_minutes: 60 }, { id: '24social', label: '24Social', status: 'paused', interval_minutes: 60 }],
  games: [{ id: '1', label: 'RoV', status: 'published', category: 'MOBA' }],
  packages: [{ id: '101', label: '100 คูปอง', status: 'published', price: 4900, cost: 4000 }],
  services: [{ id: '1', label: 'Local content planning', status: 'draft', category: 'Content', platform: 'YouTube', description: 'Local sample', unit: '1000', minimum: 1000, maximum: 10000, cost: 10000, price: 19900 }],
  reviews: [{ id: '1', label: 'services', status: 'pending', reference: '1' }],
  orders: [], payments: [], wallets: [], refunds: [], pricing: [], promotions: [], products: [], inventory: [], content: [], seo: [], notifications: [], support: [], reports: [],
}
function key() {
  let qa = false
  try { qa = sessionStorage.getItem('socialone-v49:qa-mode') === '1' } catch { /* Storage unavailable. */ }
  return 'socialone-local-frontend:admin:' + (qa ? 'qa' : 'local')
}
function read(): Store {
  const initial = structuredClone(seed)
  try {
    const raw = JSON.parse(localStorage.getItem(key()) ?? '{}') as Store
    for (const name of [...menus, 'reviews']) if (Array.isArray(raw[name])) initial[name] = raw[name]!.filter(row => row && typeof row.id === 'string' && typeof row.label === 'string' && typeof row.status === 'string')
  } catch { /* Invalid storage uses the local seed. */ }
  return initial
}
export function localAdminResponse(route: string, body?: object): unknown {
  const url = new URL(route, 'http://local.invalid/')
  const path = url.pathname.slice(1)
  const store = read()
  const save = () => localStorage.setItem(key(), JSON.stringify(store))
  const input = (body ?? {}) as Record<string, unknown>
  if (path === 'admin-center/menus' && !body) return {
    menus: menus.filter(id => id !== 'security').map(id => ({ id, bulk: false, editor: null })),
    review: true, approve: true, controls: [],
  }
  if (path === 'admin-center/security/audit' && !body) return { events: [], total: 0, page: 1, size: 25 }
  if (path === 'admin-center/system/status' && !body) return { revision: null, database: 'local fixture', mode: 'local', imported: null, observed_at: new Date().toISOString(), checks: [] }
  if (path === 'admin-center/roles/options' && !body) return { permissions: ['catalog','publish','users','orders','finance','support','provider','reports','roles','backup'].map(code => ({ code, label: code })) }
  const reviewDetail = /^admin-center\/reviews\/(\d+)$/.exec(path)
  if (!body && reviewDetail) {
    const review = store.reviews?.find(row => row.id === reviewDetail[1])
    const draft = review && store.services?.find(row => row.id === review.reference)
    if (!review || !draft) throw new Error('Review not found')
    return { draft, can_decide: review.status === 'pending', changed: false }
  }
  const decision = /^admin-center\/reviews\/(\d+)\/decision$/.exec(path)
  if (body && decision) {
    const review = store.reviews?.find(row => row.id === decision[1])
    if (!review || review.status !== 'pending' || !['approve', 'reject'].includes(String(input.decision))) throw new Error('Invalid review decision')
    const draft = store.services?.find(row => row.id === review.reference)
    if (!draft) throw new Error('Draft not found')
    review.status = input.decision === 'approve' ? 'approved' : 'rejected'
    draft.status = input.decision === 'approve' ? 'published' : 'draft'
    save(); return { ok: true }
  }
  const list = /^admin-center\/lists\/([a-z]+)$/.exec(path)
  if (!body && (list || path === 'admin-center/reviews')) {
    const name = list?.[1] ?? 'reviews'
    if (name === 'dashboard') {
      const rows = ['orders','customers','catalog','support','payments'].map(id => ({ id, label: id, status: 'active', total: (store[id] ?? []).length }))
      return { rows, total: rows.length, page: 1, size: 25 }
    }
    const q = (url.searchParams.get('q') ?? '').toLowerCase()
    const status = url.searchParams.get('status') ?? ''
    const rows = (store[name] ?? []).filter(row => (!q || JSON.stringify(row).toLowerCase().includes(q)) && (!status || row.status === status))
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const size = Math.min(100, Math.max(1, Number(url.searchParams.get('size')) || 25))
    return { rows: rows.slice((page - 1) * size, page * size), total: rows.length, page, size }
  }
  if (body && path === 'admin-center/services') {
    if (input.confirmed !== true || typeof input.name !== 'string' || !input.name.trim()) throw new Error('Invalid service')
    const rows = store.services ??= []
    const id = input.id == null ? String(Math.max(0, ...rows.map(row => Number(row.id) || 0)) + 1) : String(input.id)
    const row: Row = { id, label: input.name.trim().slice(0, 120), status: 'draft' }
    for (const field of ['category','platform','description','unit','minimum','maximum','cost','price','minimum_price','markup_bps']) {
      const value = input[field]
      if (typeof value === 'string' || typeof value === 'number' || value === null) row[field] = value
    }
    const index = rows.findIndex(item => item.id === id)
    if (index >= 0) rows[index] = row
    else rows.push(row)
    save(); return { ok: true, id }
  }
  if (body && path === 'admin-center/membership') {
    if (input.confirmed !== true || typeof input.id !== 'string' || typeof input.label !== 'string' || typeof input.discount !== 'number' || input.discount < 0 || input.discount > 50) throw new Error('Invalid membership')
    const rows = store.membership ??= []
    const row: Row = { id: input.id.slice(0, 30), label: input.label.slice(0, 80), status: 'active', discount: input.discount }
    const index = rows.findIndex(item => item.id === row.id)
    if (index >= 0) rows[index] = row
    else rows.push(row)
    save(); return { ok: true }
  }
  if (body && /^admin-center\/membership\/[^/]+\/delete$/.test(path) && input.confirmed === true) {
    const id = decodeURIComponent(path.split('/')[2] ?? '')
    store.membership = (store.membership ?? []).filter(row => row.id !== id)
    save(); return { ok: true }
  }
  if (body && path === 'admin/user') {
    const row = store.customers?.find(item => item.id === String(input.id))
    if (!row) throw new Error('Customer not found')
    row.status = input.suspended === 1 ? 'suspended' : 'active'
    if (typeof input.membership === 'string') row.membership = input.membership
    save(); return { ok: true }
  }
  return undefined
}
