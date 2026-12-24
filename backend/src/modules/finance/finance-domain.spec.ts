import { describe, expect, it } from 'vitest';
import { accountBalanceDelta, assertRefundAllowed, assertSufficientBalance, canTransitionPayment, canTransitionPaymentTransaction, canTransitionRefund, formatMinor, ledgerDifferenceMinor, parseMajorToMinor, parseMinor, remainingRefundableMinor, requestDigest, reversalWalletProjection, validateLedgerLines, walletReconciliationDifferences } from './finance-domain.js';
import { accountCode, LOGICAL_LEDGER_ACCOUNTS } from './ledger-account-policy.js';
import { redactSensitiveText } from '../audit/audit.service.js';

describe('financial domain invariants', () => {
  it('defines logical account roles without provisioning database rows', () => {
    expect(accountCode('customerWalletLiability', 'user-id')).toBe('wallet.customer.user-id');
    expect(LOGICAL_LEDGER_ACCOUNTS.paymentClearing.normalSide).toBe('debit');
    expect(LOGICAL_LEDGER_ACCOUNTS.reservedWalletFunds.normalSide).toBe('credit');
    expect(LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.normalSide).toBe('credit');
  });
  it('parses and formats money exactly using currency precision', () => {
    expect(parseMajorToMinor('123.45', 2)).toBe(12345n);
    expect(formatMinor(12345n, 2)).toBe('123.45');
    expect(() => parseMajorToMinor('1.001', 2)).toThrow();
    expect(() => parseMinor('9223372036854775808')).toThrow();
    expect(parseMinor('0', true)).toBe(0n);
  });
  it('requires balanced, same-currency, same-scope double-entry lines', () => {
    const lines = [{ accountId: 'a', currencyCode: 'THB', ledgerScope: 'live', side: 'debit' as const, amountMinor: 100n }, { accountId: 'b', currencyCode: 'THB', ledgerScope: 'live', side: 'credit' as const, amountMinor: 100n }];
    expect(validateLedgerLines(lines, 'THB', 'live')).toEqual({ debit: 100n, credit: 100n });
    expect(() => validateLedgerLines([{ ...lines[0]!, amountMinor: 101n }, lines[1]!], 'THB', 'live')).toThrow();
    expect(() => validateLedgerLines([{ ...lines[0]!, ledgerScope: 'test' }, lines[1]!], 'THB', 'live')).toThrow();
  });
  it('enforces forward-only payment/refund transitions and refund caps', () => {
    expect(canTransitionPayment('pending', 'succeeded')).toBe(true);
    expect(canTransitionPayment('succeeded', 'pending')).toBe(false);
    expect(canTransitionPaymentTransaction('authorized', 'settled')).toBe(true);
    expect(canTransitionPaymentTransaction('failed', 'settled')).toBe(false);
    expect(canTransitionRefund('requested', 'approved')).toBe(true);
    expect(canTransitionRefund('succeeded', 'processing')).toBe(false);
    expect(remainingRefundableMinor(1000n, 250n, 300n)).toBe(450n);
    expect(remainingRefundableMinor(1000n, 800n, 300n)).toBe(0n);
    expect(() => assertRefundAllowed('settled', new Date(), 1000n, 250n, 300n, 451n)).toThrow();
    expect(() => assertRefundAllowed('settled', null, 1000n, 0n, 0n, 10n)).toThrow();
  });
  it('rejects insufficient funds and reports reconciliation differences without adjusting balances', () => {
    expect(() => assertSufficientBalance(99n, 100n)).toThrow('Insufficient available balance');
    expect(() => assertSufficientBalance(100n, 100n)).not.toThrow();
    expect(ledgerDifferenceMinor(100n, 90n)).toBe(10n);
    expect(ledgerDifferenceMinor(90n, 100n)).toBe(-10n);
    expect(walletReconciliationDifferences(1000n, 700n, 700n, 300n)).toEqual({ balanceDifferenceMinor: 0n, availableDifferenceMinor: 0n });
    expect(walletReconciliationDifferences(1000n, 699n, 700n, 300n).availableDifferenceMinor).toBe(-1n);
    expect(accountBalanceDelta('credit', 100n, 'credit')).toBe(100n);
    expect(accountBalanceDelta('debit', 100n, 'credit')).toBe(-100n);
    expect(reversalWalletProjection('wallet_reserve', 'wallet', 100n)).toEqual({ walletId: 'wallet', balanceDelta: 0n, availableDelta: 100n });
    expect(reversalWalletProjection('wallet_capture', 'wallet', 100n)).toEqual({ walletId: 'wallet', balanceDelta: 100n, availableDelta: 0n });
  });
  it('creates a stable payload digest independent of object key order', () => {
    expect(Buffer.from(requestDigest({ z: '1', a: 2 })).equals(Buffer.from(requestDigest({ a: 2, z: '1' })))).toBe(true);
  });
  it('redacts credentials from financial audit reasons', () => {
    expect(redactSensitiveText('refund approved; token=private-value Bearer private-token')).toBe('refund approved; token=[REDACTED] Bearer [REDACTED]');
  });
});
