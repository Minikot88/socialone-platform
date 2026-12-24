export type PaymentProviderIntentInput = { intentId: string; amountMinor: string; currencyCode: string; expiresAt: Date; returnUrl: string };
export type PaymentProviderIntent = { providerReference: string; expiresAt: Date; checkoutUrl?: string; qrPayload?: string };
export type VerifiedPaymentNotification = { eventId: string; externalTransactionId: string; providerReference?: string; status: 'authorized' | 'settled' | 'failed' | 'reversed'; amountMinor: string; currencyCode: string; occurredAt: Date };
export type PaymentProviderRefundInput = { externalTransactionId: string; amountMinor: string; currencyCode: string; idempotencyKey: string };
export type PaymentProviderRefundResult = { externalRefundId: string; status: 'processing' | 'succeeded' | 'failed' | 'unknown'; verifiedAt: Date };
export type ProviderSettlementRecord = { externalTransactionId: string; amountMinor: string; currencyCode: string; feeMinor?: string; settledAt: Date };
export type ProviderReconciliationResult = { sourceReference: string; records: ProviderSettlementRecord[]; nextCursor?: string };

/** Provider contract only. An implementation must verify signatures and bind notifications to the stored intent before any financial state transition. */
export interface PaymentProviderAdapter {
  readonly code: string;
  createIntent(input: PaymentProviderIntentInput): Promise<PaymentProviderIntent>;
  getPaymentStatus(providerReference: string): Promise<VerifiedPaymentNotification>;
  verifyNotification(rawBody: Uint8Array, headers: Readonly<Record<string, string | undefined>>): Promise<VerifiedPaymentNotification>;
  requestRefund(input: PaymentProviderRefundInput): Promise<PaymentProviderRefundResult>;
  getSettlement(from: Date, to: Date, cursor?: string): Promise<ProviderReconciliationResult>;
  reconcile(from: Date, to: Date, cursor?: string): Promise<ProviderReconciliationResult>;
}
