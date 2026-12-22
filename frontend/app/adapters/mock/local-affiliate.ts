type RecordData = Record<string, string | number | boolean>
type Sources = { networks: RecordData[]; partners: RecordData[]; feeds: RecordData[]; latest_policy_checks: Record<string, RecordData> }

// Explicitly labelled local examples. They have no merchant links or live prices.
const publicOffers = [
  { id: 101, type: 'gear', title: 'Mechanical Gaming Keyboard', category: 'gear_keyboard', brand: 'Local sample',
    price_minor: 229000, currency: 'THB', region: 'TH', platforms: ['PC'], specifications: { connection: 'USB' }, is_sample: true },
  { id: 102, type: 'gear', title: 'Wireless Gaming Mouse', category: 'gear_mouse', brand: 'Local sample',
    price_minor: 129000, currency: 'THB', region: 'TH', platforms: ['PC'], specifications: { connection: 'Wireless' }, is_sample: true },
  { id: 201, type: 'membership', title: 'Gaming Monthly Plan', category: 'membership_gaming', provider_name: 'Local sample',
    price_minor: 29900, currency: 'THB', region: 'TH', subscription_period: 'Monthly', features: ['Game library'], is_sample: true },
  { id: 202, type: 'membership', title: 'Gaming Annual Plan', category: 'membership_gaming', provider_name: 'Local sample',
    price_minor: 299000, currency: 'THB', region: 'TH', subscription_period: 'Yearly', features: ['Game library'], is_sample: true },
]

export function localAffiliatePublicResponse(route: string): unknown {
  const url = new URL(route, 'http://local.invalid/')
  if (url.pathname === '/affiliate/offers') return { offers: publicOffers.filter(offer => offer.type === url.searchParams.get('type')) }
  const match = /^\/affiliate\/offers\/(\d+)$/.exec(url.pathname)
  if (match) return { offer: publicOffers.find(offer => offer.id === Number(match[1])) }
  return undefined
}

function storageKey() {
  return 'socialone-local-frontend:affiliate:' + (sessionStorage.getItem('socialone-v49:qa-mode') === '1' ? 'qa' : 'local')
}

function readSources(): Sources {
  const seed: Sources = { networks: [{ id: 1, name: 'Local network', enabled: false, updated_at: '2026-01-01T00:00:00Z' }], partners: [], feeds: [], latest_policy_checks: {} }
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey()) ?? 'null') as Sources | null
    if (stored && Array.isArray(stored.networks) && Array.isArray(stored.partners) && Array.isArray(stored.feeds) && stored.latest_policy_checks) return stored
  } catch { /* Invalid local data uses the seed. */ }
  return seed
}

// Local fixtures never contact a provider or validate a remote URL.
export function localAffiliateResponse(route: string, body?: object): unknown {
  const path = new URL(route, 'http://local.invalid/').pathname.slice(1)
  if (!path.startsWith('affiliate/staff/')) return undefined
  const sources = readSources()
  const save = () => localStorage.setItem(storageKey(), JSON.stringify(sources))
  if (!body && path === 'affiliate/staff/sources') return sources
  const input = (body ?? {}) as Record<string, unknown>
  const match = /^affiliate\/staff\/(networks|partners|feeds)$/.exec(path)
  if (body && match) {
    const kind = match[1] as 'networks' | 'partners' | 'feeds'
    const rows = sources[kind]
    const id = input.id === undefined ? Math.max(0, ...rows.map(row => Number(row.id))) + 1 : Number(input.id)
    if (input.id !== undefined && !rows.some(row => row.id === id)) throw new Error('Local record not found')
    if (typeof input.enabled !== 'boolean') throw new Error('Invalid local record')
    const row: RecordData = { id, enabled: input.enabled, updated_at: new Date().toISOString() }
    if (kind !== 'feeds') {
      if (typeof input.name !== 'string' || !input.name.trim()) throw new Error('Name is required')
      row.name = input.name.trim().slice(0, 120)
    }
    if (kind === 'partners') {
      if (!sources.networks.some(n => n.id === Number(input.network_id)) || typeof input.destination_host !== 'string' || !input.destination_host.trim()) throw new Error('Invalid partner')
      row.network_id = Number(input.network_id); row.destination_host = input.destination_host.trim()
    }
    if (kind === 'feeds') {
      if (!sources.partners.some(p => p.id === Number(input.partner_id)) || !['gear', 'membership'].includes(String(input.type)) || typeof input.source_url !== 'string') throw new Error('Invalid feed')
      const url = new URL(input.source_url)
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !Number.isInteger(input.interval_minutes) || Number(input.interval_minutes) < 1) throw new Error('Invalid feed URL or interval')
      row.partner_id = Number(input.partner_id); row.type = String(input.type); row.source_url = input.source_url; row.interval_minutes = Number(input.interval_minutes)
    }
    const index = rows.findIndex(item => item.id === id)
    if (index < 0) rows.push(row); else rows[index] = row
    save(); return row
  }
  const checks = /^affiliate\/staff\/feeds\/(\d+)\/(policy-checks|validate)$/.exec(path)
  if (checks && sources.feeds.some(feed => feed.id === Number(checks[1]))) {
    const id = checks[1]!
    if (body && checks[2] === 'validate') {
      const check = { id: String(Date.now()), outcome: 'validated', created_at: new Date().toISOString() }
      sources.latest_policy_checks[id] = check; save(); return check
    }
    if (!body && checks[2] === 'policy-checks') {
      const check = sources.latest_policy_checks[id]
      return { checks: check ? [check] : [], next_before_id: null }
    }
  }
  return undefined
}
