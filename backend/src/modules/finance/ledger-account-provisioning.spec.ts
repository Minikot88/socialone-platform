import { describe, expect, it } from 'vitest';
import { GLOBAL_LEDGER_ACCOUNTS, planLedgerAccountProvisioning } from './ledger-account-provisioning.js';

describe('ledger account provisioning plan', () => {
  it('plans only empty logical accounts and creates no journal or opening balance', () => {
    const plan = planLedgerAccountProvisioning([]);
    expect(plan).toHaveLength(GLOBAL_LEDGER_ACCOUNTS.length * 2);
    expect(plan.every((row) => row.kind === 'create' && row.currencyCode === 'THB')).toBe(true);
    expect(plan.some((row) => 'openingBalance' in row)).toBe(false);
  });

  it('does not repair or reactivate conflicting existing account rows', () => {
    const plan = planLedgerAccountProvisioning([{ code: 'payment.clearing', currency_code: 'THB', ledger_scope: 'live', account_type: 'asset', normal_side: 'debit', status: 'closed' }]);
    expect(plan.find((row) => row.code === 'payment.clearing' && row.ledgerScope === 'live')).toMatchObject({ kind: 'conflict' });
  });
});
