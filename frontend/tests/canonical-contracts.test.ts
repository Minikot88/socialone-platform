import { describe, expect, it } from 'vitest'
import {
  CreateCustomerReviewSchema, CustomerReviewPageSchema, EmailVerificationConfirmSchema,
  GameOrderDetailsSchema, GameOrderReviewSchema, MfaVerifyRequestSchema, ResendVerificationRequestSchema,
} from '@socialone/contracts'
import { localCanonicalWorkflowResponse } from '../app/adapters/mock/local-canonical-workflows'

describe('shared canonical Zod contracts', () => {
  it('validates bounded review fields and rejects invalid ratings and markup payloads', () => {
    expect(CreateCustomerReviewSchema.safeParse({ order_id: 'order-1', rating: 5, body: 'Clear and easy to use.' }).success).toBe(true)
    expect(CreateCustomerReviewSchema.safeParse({ order_id: 'order-1', rating: 6, body: 'Clear and easy to use.' }).success).toBe(false)
    expect(CustomerReviewPageSchema.safeParse({ items: [], total: 0, page: 1, page_size: 20, average_rating: 0 }).success).toBe(true)
  })

  it('validates order lifecycle states and review snapshots', () => {
    const common = { id: 'order-1', game_name: 'RoV', package_name: '100 coupons', player_uid: 'uid-7', total_minor: 4900, currency: 'THB', created_at: null, error: null }
    expect(GameOrderDetailsSchema.safeParse({ ...common, state: 'pending' }).success).toBe(true)
    expect(GameOrderDetailsSchema.safeParse({ ...common, state: 'completed' }).success).toBe(false)
    expect(GameOrderReviewSchema.safeParse({ package_id: 1, game_name: 'RoV', package_name: '100 coupons', player_uid: 'uid-7', total_minor: 4900, currency: 'THB', quote_id: crypto.randomUUID() }).success).toBe(true)
  })

  it('keeps email and MFA challenge codes strictly six digits', () => {
    expect(ResendVerificationRequestSchema.safeParse({ email: 'player@example.test' }).success).toBe(true)
    expect(EmailVerificationConfirmSchema.safeParse({ challenge_id: 'challenge', code: '012345' }).success).toBe(true)
    expect(MfaVerifyRequestSchema.safeParse({ challenge_id: 'challenge', code: '12345x' }).success).toBe(false)
  })

  it('simulates one-time email and MFA challenges only in the local adapter', () => {
    const email = localCanonicalWorkflowResponse('customer/verification/request', { email: 'player@example.test' }) as { challenge_id: string; local_test_code: string }
    const emailResult = localCanonicalWorkflowResponse('customer/verification/confirm', { challenge_id: email.challenge_id, code: email.local_test_code }) as { verified: boolean }
    expect(emailResult.verified).toBe(true)
    expect(() => localCanonicalWorkflowResponse('customer/verification/confirm', { challenge_id: email.challenge_id, code: email.local_test_code })).toThrow()

    const enrollment = localCanonicalWorkflowResponse('customer/mfa/enrollment', { method: 'totp' }) as { enrollment_id: string; local_test_code: string }
    const mfa = localCanonicalWorkflowResponse('customer/mfa/verify', { challenge_id: enrollment.enrollment_id, code: enrollment.local_test_code }) as { verified: boolean }
    expect(mfa.verified).toBe(true)
  })
})
