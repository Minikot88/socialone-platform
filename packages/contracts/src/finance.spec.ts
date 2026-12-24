import { describe, expect, it } from 'vitest';
import { financePaymentReadinessSchema, financeRefundRequestSchema, financeWalletSchema } from './index.js';

describe('Finance API contracts', () => {
  it('serializes money as integer minor-unit strings and validates refund idempotency', () => {
    expect(financeWalletSchema.safeParse({ id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', currency_code: 'THB', ledger_scope: 'live', balance_minor: '100', available_minor: '80', reserved_minor: '20', row_version: '1', status: 'active' }).success).toBe(true);
    expect(financeWalletSchema.safeParse({ id: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', currency_code: 'THB', ledger_scope: 'live', balance_minor: 100, available_minor: '80', reserved_minor: '20', row_version: '1', status: 'active' }).success).toBe(false);
    const refund = { paymentTransactionId: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', amountMinor: '500', reason: 'duplicate payment', idempotencyKey: 'refund_request_key_0001' };
    expect(financeRefundRequestSchema.safeParse(refund).success).toBe(true);
    expect(financeRefundRequestSchema.safeParse({ ...refund, orderId: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d' }).success).toBe(false);
    expect(financeRefundRequestSchema.safeParse({ orderId: 'b2e1e6a9-9c1e-4555-ae58-b9bf0f2b4f8d', amountMinor: '500', reason: 'order refund', idempotencyKey: 'wallet_refund_request_01' }).success).toBe(true);
    expect(financeRefundRequestSchema.safeParse({ ...refund, amountMinor: 500 }).success).toBe(false);
  });
  it('represents unavailable external payment providers without implying success', () => {
    expect(financePaymentReadinessSchema.parse({ available: false, enabledMethodCount: 0, reason: 'No verified payment provider adapter is configured' }).available).toBe(false);
  });
});
