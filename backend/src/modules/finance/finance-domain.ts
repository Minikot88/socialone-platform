import { createHash } from 'node:crypto';

export const MAX_DATABASE_BIGINT = 9_223_372_036_854_775_807n;
const transitions: Record<string, readonly string[]> = {
  created: ['pending', 'succeeded', 'failed', 'cancelled', 'expired'],
  pending: ['succeeded', 'failed', 'cancelled', 'expired'],
  succeeded: [], failed: [], expired: [], cancelled: [],
};
const refundTransitions: Record<string, readonly string[]> = {
  requested: ['approved', 'rejected'], approved: ['processing', 'rejected'], processing: ['succeeded', 'failed', 'unknown'],
  unknown: ['succeeded', 'failed'], succeeded: [], failed: [], rejected: [],
};
const paymentTransactionTransitions: Record<string, readonly string[]> = { authorized: ['settled', 'failed', 'reversed'], settled: ['reversed'], failed: [], reversed: [] };

export function parseMinor(value: string, allowZero = false): bigint {
  const pattern = allowZero ? /^(0|[1-9]\d{0,18})$/u : /^[1-9]\d{0,18}$/u;
  if (!pattern.test(value)) throw new RangeError('Invalid minor-unit amount');
  const result = BigInt(value);
  if (result > MAX_DATABASE_BIGINT) throw new RangeError('Amount exceeds PostgreSQL BIGINT');
  return result;
}

export function parseMajorToMinor(value: string, minorUnit: number): bigint {
  if (!Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 6 || !/^\d+(?:\.\d+)?$/u.test(value)) throw new RangeError('Invalid currency amount');
  const [whole, fractional = ''] = value.split('.');
  if (fractional.length > minorUnit) throw new RangeError('Amount exceeds currency precision');
  const factor = 10n ** BigInt(minorUnit);
  const result = BigInt(whole!) * factor + BigInt((fractional + '0'.repeat(minorUnit)).slice(0, minorUnit) || '0');
  if (result > MAX_DATABASE_BIGINT) throw new RangeError('Amount exceeds PostgreSQL BIGINT');
  return result;
}

export function formatMinor(value: bigint, minorUnit: number): string {
  if (value < 0n || !Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 6) throw new RangeError('Invalid amount or precision');
  const factor = 10n ** BigInt(minorUnit); const whole = value / factor;
  if (!minorUnit) return whole.toString();
  return `${whole}.${(value % factor).toString().padStart(minorUnit, '0')}`;
}

export type LedgerLine = { accountId: string; currencyCode: string; ledgerScope: string; side: 'debit' | 'credit'; amountMinor: bigint };
export function validateLedgerLines(lines: LedgerLine[], currencyCode: string, ledgerScope: string): { debit: bigint; credit: bigint } {
  if (lines.length < 2 || lines.length > 100) throw new RangeError('Ledger needs 2 to 100 entries');
  let debit = 0n; let credit = 0n;
  for (const line of lines) {
    if (line.amountMinor <= 0n || line.amountMinor > MAX_DATABASE_BIGINT) throw new RangeError('Ledger amounts must be positive BIGINT values');
    if (line.currencyCode !== currencyCode || line.ledgerScope !== ledgerScope) throw new RangeError('Ledger currency and scope must match');
    if (line.side === 'debit') debit += line.amountMinor; else credit += line.amountMinor;
    if (debit > MAX_DATABASE_BIGINT || credit > MAX_DATABASE_BIGINT) throw new RangeError('Ledger total exceeds supported range');
  }
  if (debit !== credit) throw new RangeError('Ledger debits and credits must balance');
  return { debit, credit };
}

export function canTransitionPayment(from: string, to: string): boolean { return transitions[from]?.includes(to) ?? false; }
export function canTransitionRefund(from: string, to: string): boolean { return refundTransitions[from]?.includes(to) ?? false; }
export function canTransitionPaymentTransaction(from: string, to: string): boolean { return paymentTransactionTransitions[from]?.includes(to) ?? false; }
export function remainingRefundableMinor(settledMinor: bigint, completedRefundMinor: bigint, pendingRefundMinor: bigint): bigint {
  if ([settledMinor, completedRefundMinor, pendingRefundMinor].some((value) => value < 0n) || completedRefundMinor + pendingRefundMinor > settledMinor) return 0n;
  return settledMinor - completedRefundMinor - pendingRefundMinor;
}

export function assertSufficientBalance(availableMinor: bigint, debitMinor: bigint): void {
  if (availableMinor < 0n || debitMinor <= 0n || debitMinor > MAX_DATABASE_BIGINT) throw new RangeError('Invalid wallet debit');
  if (debitMinor > availableMinor) throw new RangeError('Insufficient available balance');
}

export function ledgerDifferenceMinor(debitMinor: bigint, creditMinor: bigint): bigint {
  if (debitMinor < 0n || creditMinor < 0n) throw new RangeError('Ledger totals cannot be negative');
  return debitMinor - creditMinor;
}

export function walletReconciliationDifferences(balanceMinor: bigint, availableMinor: bigint, ledgerLiabilityMinor: bigint, outstandingReservedMinor: bigint) {
  if ([balanceMinor, availableMinor, ledgerLiabilityMinor, outstandingReservedMinor].some((value) => value < 0n)) throw new RangeError('Wallet reconciliation amounts cannot be negative');
  return { balanceDifferenceMinor: balanceMinor - ledgerLiabilityMinor - outstandingReservedMinor, availableDifferenceMinor: availableMinor - ledgerLiabilityMinor };
}

export function accountBalanceDelta(side: 'debit' | 'credit', amountMinor: bigint, normalSide: 'debit' | 'credit'): bigint {
  if (amountMinor <= 0n || amountMinor > MAX_DATABASE_BIGINT) throw new RangeError('Invalid ledger amount');
  return side === normalSide ? amountMinor : -amountMinor;
}

export function reversalWalletProjection(transactionType: string, walletId: string, amountMinor: bigint): { walletId: string; balanceDelta: bigint; availableDelta: bigint } | undefined {
  if (!walletId || amountMinor <= 0n || amountMinor > MAX_DATABASE_BIGINT) throw new RangeError('Invalid wallet reversal projection');
  if (transactionType === 'wallet_reserve') return { walletId, balanceDelta: 0n, availableDelta: amountMinor };
  if (transactionType === 'wallet_release') return { walletId, balanceDelta: 0n, availableDelta: -amountMinor };
  if (transactionType === 'wallet_capture') return { walletId, balanceDelta: amountMinor, availableDelta: 0n };
  return undefined;
}

export function assertRefundAllowed(paymentStatus: string, verifiedAt: Date | null, settledMinor: bigint, completedMinor: bigint, pendingMinor: bigint, requestedMinor: bigint): void {
  if (paymentStatus !== 'settled' || !verifiedAt) throw new RangeError('Refund requires a verified settled payment');
  if (requestedMinor <= 0n || requestedMinor > remainingRefundableMinor(settledMinor, completedMinor, pendingMinor)) throw new RangeError('Refund exceeds the remaining refundable amount');
}

function canonical(value: unknown): string {
  if (typeof value === 'bigint') return JSON.stringify(value.toString());
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
export function requestDigest(value: unknown): Uint8Array { return createHash('sha256').update(canonical(value)).digest(); }
