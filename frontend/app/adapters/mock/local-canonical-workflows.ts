import {
  CreateCustomerReviewSchema, EmailVerificationConfirmSchema, MfaVerifyRequestSchema,
  ResendVerificationRequestSchema, type CustomerReview,
} from '@socialone/contracts'

const reviews: CustomerReview[] = [
  { id: 'sample-review-1', display_name: 'ผู้เล่นตัวอย่าง', rating: 5, body: 'การค้นหาแพ็กเกจทำได้ง่ายและรายละเอียดราคาอ่านชัดเจน', created_at: '2026-12-20T04:00:00.000Z', verified_purchase: false },
]
const challenges = new Map<string, { code: string; expires: number }>()
function randomDigits() {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return String((bytes[0]! * 1_000_000 + bytes[1]! * 10_000 + bytes[2]! * 100 + bytes[3]!) % 1_000_000).padStart(6, '0')
}

export function localCanonicalWorkflowResponse(route: string, body?: object): unknown | undefined {
  const url = new URL(route, 'http://local.invalid')
  const path = url.pathname.slice(1)
  if (path === 'customer-reviews' && !body) return { items: [...reviews], total: reviews.length, page: 1, page_size: 20,
    average_rating: reviews.length ? reviews.reduce((sum, row) => sum + row.rating, 0) / reviews.length : 0 }
  if (path === 'customer-reviews' && body) {
    const input = CreateCustomerReviewSchema.parse(body)
    const item: CustomerReview = { id: `sample-review-${crypto.randomUUID()}`, display_name: 'ผู้เล่นตัวอย่าง', rating: input.rating,
      body: input.body, created_at: new Date().toISOString(), verified_purchase: false }
    reviews.unshift(item)
    return item
  }
  if (path === 'customer/verification/request' && body) {
    const input = ResendVerificationRequestSchema.parse(body)
    const id = crypto.randomUUID()
    const code = randomDigits()
    challenges.set(id, { code, expires: Date.now() + 10 * 60_000 })
    return { challenge_id: id, accepted: true, expires_at: new Date(Date.now() + 10 * 60_000).toISOString(), recipient_hint: input.email.replace(/^(.).+(@.*)$/, '$1•••$2'), local_test_code: code }
  }
  if (path === 'customer/verification/confirm' && body) {
    const input = EmailVerificationConfirmSchema.parse(body)
    const challenge = challenges.get(input.challenge_id)
    if (!challenge || challenge.expires < Date.now() || challenge.code !== input.code) throw new Error('รหัสยืนยันไม่ถูกต้องหรือหมดอายุ')
    challenges.delete(input.challenge_id)
    return { verified: true, expires_at: null }
  }
  if (path === 'customer/mfa/enrollment' && body) {
    const id = crypto.randomUUID()
    const code = randomDigits()
    challenges.set(id, { code, expires: Date.now() + 5 * 60_000 })
    return { enrollment_id: id, provisioning_uri: `otpauth://totp/SocialOne:local-${id}?secret=LOCAL-ONLY&issuer=SocialOne`, expires_at: new Date(Date.now() + 5 * 60_000).toISOString(), local_test_code: code }
  }
  if (path === 'customer/mfa/verify' && body) {
    const input = MfaVerifyRequestSchema.parse(body)
    const challenge = challenges.get(input.challenge_id)
    if (!challenge || challenge.expires < Date.now() || challenge.code !== input.code) throw new Error('รหัสยืนยันไม่ถูกต้องหรือหมดอายุ')
    challenges.delete(input.challenge_id)
    return { verified: true, expires_at: null }
  }
  return undefined
}
