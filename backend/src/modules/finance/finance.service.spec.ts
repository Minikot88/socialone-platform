import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { FinanceService } from './finance.service.js';

describe('FinanceService object scoping and serialization', () => {
  it('scopes payment detail to the authenticated user and serializes BIGINT as text', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'payment-id', status: 'settled', amount_minor: 9007199254740993n, currency_code: 'THB', verified_at: new Date(), created_at: new Date(), relatedPaymentIntentId: { id: 'intent-id', purpose: 'order', order_id: null, expires_at: new Date() }, relatedPaymentMethodId: { code: 'qr', name: 'QR' } });
    const service = new FinanceService({ financePaymentTransactions: { findFirst } } as unknown as PrismaService);
    const result = await service.paymentForUser('user-id', 'payment-id');
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'payment-id', relatedPaymentIntentId: { user_id: 'user-id' } } }));
    expect(result?.amount_minor).toBe('9007199254740993');
  });

  it('returns not-found for a wallet that is not owned by the requesting account', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new FinanceService({ financeWallets: { findFirst } } as unknown as PrismaService);
    await expect(service.walletHistory('owner-id', 'other-wallet-id', { page: 1, pageSize: 25 })).resolves.toBeNull();
    expect(findFirst).toHaveBeenCalledWith({ where: { id: 'other-wallet-id', user_id: 'owner-id' }, select: { ledger_account_id: true } });
  });
});
