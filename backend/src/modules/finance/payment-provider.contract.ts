export type PaymentProviderIntentInput = { intentId: string; amountMinor: string; currencyCode: string; expiresAt: Date; returnUrl: string };
export type PaymentProviderIntent = { providerReference: string; expiresAt: Date; checkoutUrl?: string; qrPayload?: string };
export type VerifiedPaymentNotification = { eventId: string; externalTransactionId: string; providerReference?: string; status: 'authorized' | 'settled' | 'failed' | 'reversed'; amountMinor: string; currencyCode: string; occurredAt: Date };
export type PaymentProviderRefundInput = { externalTransactionId: string; amountMinor: string; currencyCode: string; idempotencyKey: string };
export type PaymentProviderRefundResult = { externalRefundId: string; status: 'processing' | 'succeeded' | 'failed' | 'unknown'; verifiedAt: Date };

/** Provider contract only. An implementation must verify signatures and bind notifications to the stored intent before any financial state transition. */
export interface PaymentProviderAdapter {
  readonly code: string;
  createIntent(input: PaymentProviderIntentInput): Promise<PaymentProviderIntent>;
  verifyNotification(rawBody: Uint8Array, headers: Readonly<Record<string, string | undefined>>): Promise<VerifiedPaymentNotification>;
  requestRefund(input: PaymentProviderRefundInput): Promise<PaymentProviderRefundResult>;
}
