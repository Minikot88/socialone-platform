import { describe, expect, it } from 'vitest';
import { REQUIRED_PERMISSIONS } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { FinanceController } from './finance.controller.js';

describe('FinanceController authorization metadata', () => {
  it('keeps privileged finance routes behind permission guards with scoped permissions', () => {
    const routes = [
      ['adminWallets', 'finance.wallets.read'],
      ['reverseLedger', 'finance.ledger.reverse'],
      ['decideRefund', 'finance.refunds.approve'],
      ['processWalletRefund', 'finance.refunds.manage'],
      ['runReconciliation', 'finance.reconciliation.manage'],
    ] as const;
    for (const [method, permission] of routes) {
      const handler = FinanceController.prototype[method];
      expect(Reflect.getMetadata('__guards__', handler)).toContain(PermissionGuard);
      expect(Reflect.getMetadata(REQUIRED_PERMISSIONS, handler)).toContain(permission);
    }
  });
});
