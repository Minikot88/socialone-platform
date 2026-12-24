import { describe, expect, it } from 'vitest';
import { activityQuerySchema, promotionEvaluationRequestSchema, promotionEvaluationResponseSchema } from './index.js';

describe('content API contracts', () => {
  it('requires a target type when targeting an activity', () => {
    expect(activityQuerySchema.safeParse({ target_id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d' }).success).toBe(false);
    expect(activityQuerySchema.safeParse({ target_type: 'game', target_id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d' }).success).toBe(true);
  });
  it('requires minor-unit strings for promotion previews', () => {
    const request = { code: 'WELCOME', market_id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', currency_code: 'THB', subtotal_minor: '12000', items: [{ product_id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', line_subtotal_minor: '12000' }] };
    expect(promotionEvaluationRequestSchema.safeParse(request).success).toBe(true);
    expect(promotionEvaluationRequestSchema.safeParse({ ...request, subtotal_minor: 12000 }).success).toBe(false);
    expect(promotionEvaluationResponseSchema.safeParse({ eligible: true, reason: 'eligible', discount_minor: '1200', payable_minor: '10800', stacking: false, redemption_reserved: false }).success).toBe(true);
  });
});
