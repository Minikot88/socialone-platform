import { LOGICAL_LEDGER_ACCOUNTS } from './ledger-account-policy.js';

export type LedgerAccountProvisioningRow = { code: string; currency_code: string; ledger_scope: string; account_type: string; normal_side: string; status: string };
export type LedgerAccountDefinition = { code: string; accountType: string; normalSide: string };

export const GLOBAL_LEDGER_ACCOUNTS: LedgerAccountDefinition[] = [
  { code: LOGICAL_LEDGER_ACCOUNTS.paymentClearing.code, accountType: 'asset', normalSide: 'debit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.reservedWalletFunds.code, accountType: 'liability', normalSide: 'credit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.salesRevenue.code, accountType: 'revenue', normalSide: 'credit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.code, accountType: 'liability', normalSide: 'credit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.providerPayable.code, accountType: 'liability', normalSide: 'credit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.refundClearing.code, accountType: 'liability', normalSide: 'credit' },
  { code: LOGICAL_LEDGER_ACCOUNTS.paymentFees.code, accountType: 'expense', normalSide: 'debit' },
];

export type LedgerAccountProvisioningAction = { kind: 'create'; code: string; currencyCode: string; ledgerScope: 'test' | 'live'; accountType: string; normalSide: string } | { kind: 'already_ready'; code: string; currencyCode: string; ledgerScope: string } | { kind: 'conflict'; code: string; currencyCode: string; ledgerScope: string; reason: string };

export function planLedgerAccountProvisioning(existing: LedgerAccountProvisioningRow[], currencyCode = 'THB'): LedgerAccountProvisioningAction[] {
  const rows: LedgerAccountProvisioningAction[] = [];
  for (const definition of GLOBAL_LEDGER_ACCOUNTS) for (const ledgerScope of ['test', 'live'] as const) {
    const prior = existing.find((row) => row.code === definition.code && row.currency_code === currencyCode && row.ledger_scope === ledgerScope);
    if (!prior) rows.push({ kind: 'create', code: definition.code, currencyCode, ledgerScope, accountType: definition.accountType, normalSide: definition.normalSide });
    else if (prior.status !== 'active' || prior.account_type !== definition.accountType || prior.normal_side !== definition.normalSide) rows.push({ kind: 'conflict', code: definition.code, currencyCode, ledgerScope, reason: 'Existing account metadata or status differs; manual review required' });
    else rows.push({ kind: 'already_ready', code: definition.code, currencyCode, ledgerScope });
  }
  return rows;
}
