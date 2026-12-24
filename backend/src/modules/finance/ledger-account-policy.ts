export const LOGICAL_LEDGER_ACCOUNTS = {
  customerWalletLiability: { codePrefix: 'wallet.customer.', normalSide: 'credit' },
  paymentClearing: { code: 'payment.clearing', normalSide: 'debit' },
  reservedWalletFunds: { code: 'wallet.reserved', normalSide: 'credit' },
  salesRevenue: { code: 'sales.revenue', normalSide: 'credit' },
  deferredRevenue: { code: 'sales.deferred', normalSide: 'credit' },
  providerPayable: { code: 'provider.payable', normalSide: 'credit' },
  refundClearing: { code: 'refund.clearing', normalSide: 'credit' },
  paymentFees: { code: 'payment.fees', normalSide: 'debit' },
} as const;

export type LogicalLedgerAccount = keyof typeof LOGICAL_LEDGER_ACCOUNTS;

export function accountCode(account: LogicalLedgerAccount, ownerUserId?: string): string {
  const definition = LOGICAL_LEDGER_ACCOUNTS[account];
  if ('code' in definition) return definition.code;
  if (!ownerUserId) throw new Error('Customer wallet ledger account requires an owner');
  return `${definition.codePrefix}${ownerUserId}`;
}
