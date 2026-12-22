type Listing = Record<string, unknown> & { id: number; title: string; state: string }
type Review = { id: number; listing_id: number; state: string; own: boolean }
type State = { listings: Listing[]; reviews: Review[] }

function key() {
  return 'socialone-local-frontend:classified-admin:' + (sessionStorage.getItem('socialone-v49:qa-mode') === '1' ? 'qa' : 'local')
}
function read(): State {
  try {
    const state = JSON.parse(sessionStorage.getItem(key()) ?? 'null') as State | null
    if (state && Array.isArray(state.listings) && Array.isArray(state.reviews)) return state
  } catch { /* Start with the isolated fixture. */ }
  return { listings: [{ id: 1, game_id: 1, title: 'Local sample listing', description: 'Fixture for review workflow',
    price_minor: 10000, currency: 'THB', rank: 'Gold', level: 20, skin_count: 3,
    seller_contact_kind: 'line', seller_contact_url: 'https://line.me/R/ti/p/@socialone-demo',
    seller_contact_consent_reference: 'fixture-consent', seller_contact_consent_at: '2026-01-01T00:00:00Z',
    ownership_evidence_reference: 'fixture-ownership', ownership_verified_at: '2026-01-01T00:00:00Z',
    game_policy_evidence_reference: 'fixture-policy', game_policy_verified_at: '2026-01-01T00:00:00Z',
    image_url: null, image_alt: null, image_rights_note: null, image_rights_source_url: null,
    image_rights_checked_at: null, image_rights_expires_at: null, state: 'pending_review' }],
    reviews: [{ id: 1, listing_id: 1, state: 'pending', own: false }] }
}
export function localGameAccountAdmin(route: string, body?: object): unknown {
  const url = new URL(route, 'http://local.invalid/')
  const path = url.pathname.slice(1)
  if (!path.startsWith('market/game-accounts/staff/')) return undefined
  const state = read()
  const save = () => sessionStorage.setItem(key(), JSON.stringify(state))
  const input = (body ?? {}) as Record<string, unknown>
  if (path.endsWith('/listings') && !body) return { listings: state.listings }
  if (path.endsWith('/reviews') && !body) return { reviews: state.reviews.filter(row => row.state === (url.searchParams.get('state') || 'pending')) }
  const review = /\/reviews\/(\d+)(\/decision)?$/.exec(path)
  if (review) {
    const item = state.reviews.find(row => row.id === Number(review[1]))
    const listing = state.listings.find(row => row.id === item?.listing_id)
    if (!item || !listing) throw new Error('Review not found')
    if (!review[2] && !body) return { listing, state: item.state, can_decide: item.state === 'pending' && !item.own, changed: false }
    if (!body || !review[2] || item.state !== 'pending' || item.own || !['approve','reject'].includes(String(input.decision)))
      throw new Error('Review cannot be decided')
    if (input.decision === 'reject' && String(input.reason ?? '').trim().length < 10) throw new Error('Reason is required')
    if (input.decision === 'approve' && ![listing.seller_contact_consent_reference, listing.ownership_evidence_reference, listing.game_policy_evidence_reference].every(Boolean))
      throw new Error('Evidence is incomplete')
    item.state = input.decision === 'approve' ? 'approved' : 'rejected'
    listing.state = input.decision === 'approve' ? 'published' : 'rejected'
    save(); return { id: listing.id, state: listing.state }
  }
  if (!body) return undefined
  const operation = /\/listings\/(\d+)(?:\/(review|archive|revoke-contact-consent))?$/.exec(path)
  if (operation) {
    const listing = state.listings.find(row => row.id === Number(operation[1]))
    if (!listing) throw new Error('Listing not found')
    const action = operation[2]
    if (action === 'review') {
      if (listing.state !== 'draft') throw new Error('Only drafts can be submitted')
      listing.state = 'pending_review'
      const id = Math.max(0, ...state.reviews.map(row => row.id)) + 1
      state.reviews.push({ id, listing_id: listing.id, state: 'pending', own: true })
      save(); return { id, state: 'pending' }
    }
    if (action === 'archive' || action === 'revoke-contact-consent') {
      listing.state = 'archived'
      state.reviews.filter(row => row.listing_id === listing.id && row.state === 'pending').forEach(row => { row.state = 'superseded' })
      save(); return { id: listing.id, state: listing.state }
    }
    if (!['draft','rejected'].includes(listing.state)) throw new Error('Listing cannot be edited')
    Object.assign(listing, input, { id: listing.id, state: 'draft' }); save()
    return { id: listing.id, state: listing.state }
  }
  if (path.endsWith('/listings')) {
    const id = Math.max(0, ...state.listings.map(row => row.id)) + 1
    state.listings.push({ ...input, id, title: String(input.title), state: 'draft' }); save()
    return { id, state: 'draft' }
  }
  return undefined
}
