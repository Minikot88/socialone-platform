import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '../audit/audit.service.js';
import { CommerceService } from '../commerce/commerce.service.js';
import { WalletOperationsService } from './wallet-operations.service.js';

const original = {
  id: 'reservation-id',
  status: 'posted',
  transaction_type: 'wallet_reserve',
  reference_type: 'wallet_reservation',
  reference_id: 'order-id',
  currency_code: 'THB',
  ledger_scope: 'test',
  fromFinanceLedgerEntriesTransactionId: [
    { account_id: 'wallet-account', entry_side: 'debit', amount_minor: 200n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: { id: 'wallet-id' } } },
    { account_id: 'held-account', entry_side: 'credit', amount_minor: 200n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: null } },
  ],
};

function fixture({ status = 'awaiting_payment', invalidReversal = false, terminal = false } = {}) {
  const reversal = {
    id: 'reversal-id',
    status: 'posted',
    reversal_of_id: original.id,
    transaction_type: 'reversal',
    reference_type: 'ledger_transaction',
    reference_id: original.id,
    posted_at: new Date('2026-01-01T00:00:00Z'),
    currency_code: 'THB',
    ledger_scope: 'test',
    fromFinanceLedgerEntriesTransactionId: [
      { account_id: 'held-account', entry_side: 'debit', amount_minor: 200n, currency_code: 'THB' },
      { account_id: 'wallet-account', entry_side: 'credit', amount_minor: invalidReversal ? 201n : 200n, currency_code: 'THB' },
    ],
  };
  let committed = { status, inventory: 'reserved', allocatedItem: 'item-id' as string | null, history: [] as string[], movements: [] as string[], events: [] as string[] };
  const ledger = { post: vi.fn() };
  const notifications = { createInApp: vi.fn() };
  const createTx = (draft: typeof committed) => {
    const order = () => ({ id: 'order-id', user_id: 'owner-id', order_number: 'SO-fixture', status: draft.status });
    return {
      $queryRaw: vi.fn(),
      commerceOrders: {
        findFirst: async ({ where }: { where: { user_id: string } }) => where.user_id === 'owner-id' ? order() : null,
        findUnique: async () => order(),
        update: async ({ data }: { data: { status: string } }) => { draft.status = data.status; },
      },
      commerceOrderStatusHistory: { create: async ({ data }: { data: { new_status: string } }) => { draft.history.push(data.new_status); } },
      financeLedgerTransactions: {
        findFirst: async ({ where }: { where: { reversal_of_id?: string; status?: string; transaction_type?: string; reference_type?: string } }) => {
          if (where.reversal_of_id === original.id && where.status === 'posted') return reversal;
          if (where.transaction_type === 'wallet_reserve') return { id: original.id };
          if (where.reference_type === 'wallet_reservation_action' && terminal) return { id: 'terminal-id', transaction_type: 'wallet_capture' };
          return null;
        },
        findUnique: async () => original,
      },
      commerceOrderItems: { findMany: async () => [{ id: 'item-id' }] },
      catalogInventoryMovements: {
        findMany: async () => [{ inventory_item_id: 'inventory-id', order_item_id: 'item-id' }],
        create: async ({ data }: { data: { movement_type: string } }) => { draft.movements.push(data.movement_type); },
      },
      catalogInventoryItems: { updateMany: async () => { draft.inventory = 'available'; return { count: 1 }; } },
      digitalDeliveryCodes: { updateMany: async () => { draft.allocatedItem = null; return { count: 1 }; } },
      auditEvents: { create: vi.fn().mockResolvedValue({ id: 'fixture-audit-event' }) },
      auditEventChanges: { createMany: vi.fn() },
      systemOutboxEvents: {
        create: async ({ data }: { data: { event_type: string } }) => { draft.events.push(data.event_type); return { id: 'event-id' }; },
      },
    };
  };
  const prisma = {
    async $transaction<T>(callback: (tx: ReturnType<typeof createTx>) => Promise<T>) {
      const draft = structuredClone(committed);
      const result = await callback(createTx(draft));
      committed = draft;
      return result;
    },
  };
  const wallet = new WalletOperationsService(prisma as never, ledger as never, notifications as never);
  const commerce = new CommerceService(prisma as never, wallet, notifications as never, {} as never, undefined, undefined, new AuditService(prisma as never));
  return { commerce, wallet, ledger, notifications, committed: () => committed };
}

describe('Order cancellation with a reversed wallet reserve', () => {
  it.each(['owner', 'admin'] as const)('lets the %s cancel and release stock without a second wallet release', async (actor) => {
    const { commerce, ledger, notifications, committed } = fixture();
    const cancellation = actor === 'owner'
      ? commerce.cancelOrder('owner-id', 'order-id', 'Customer cancelled')
      : commerce.adminOrderStatus('order-id', 'cancelled', 'admin-id', 'Approved cancellation');
    await expect(cancellation).resolves.toEqual({ id: 'order-id', status: 'cancelled' });
    expect(committed()).toEqual({
      status: 'cancelled', inventory: 'available', allocatedItem: null, history: ['cancelled'],
      movements: ['release'], events: ['commerce.order.cancelled'],
    });
    expect(ledger.post).not.toHaveBeenCalled();
    expect(notifications.createInApp).toHaveBeenCalledExactlyOnceWith(expect.anything(), expect.objectContaining({ type: 'order_status' }));
  });

  it('accepts a posted reserve reversal as the release for an already failed order', async () => {
    const { wallet, ledger, committed } = fixture({ status: 'failed' });
    await expect(wallet.releaseReservation(original.id)).resolves.toEqual({ ledgerTransactionId: 'reversal-id', replayed: true });
    await expect(wallet.releaseReservation(original.id)).resolves.toEqual({ ledgerTransactionId: 'reversal-id', replayed: true });
    expect(ledger.post).not.toHaveBeenCalled();
    expect(committed().events).toEqual([]);
  });

  it('requires a terminal order outcome even when the posted reversal is valid', async () => {
    const { wallet, ledger } = fixture();
    await expect(wallet.releaseReservation(original.id)).rejects.toThrow('Order outcome does not authorize this reservation action');
    expect(ledger.post).not.toHaveBeenCalled();
  });

  it('preserves the manual admin failure gate and order ownership', async () => {
    const { commerce, committed } = fixture();
    await expect(commerce.adminOrderStatus('order-id', 'failed', 'admin-id', 'Unverified outcome')).rejects.toThrow('Fulfillment status requires verified');
    await expect(commerce.cancelOrder('unrelated-user', 'order-id', 'Other order')).rejects.toThrow('Order not found');
    expect(committed()).toMatchObject({ status: 'awaiting_payment', inventory: 'reserved', allocatedItem: 'item-id', history: [], movements: [], events: [] });
  });

  it.each([{ invalidReversal: true }, { terminal: true }])('rolls back cancellation with conflicting journal evidence %j', async (options) => {
    const { commerce, ledger, committed } = fixture(options);
    await expect(commerce.cancelOrder('owner-id', 'order-id', 'Customer cancelled')).rejects.toThrow('reconciliation is required');
    expect(committed()).toMatchObject({ status: 'awaiting_payment', inventory: 'reserved', allocatedItem: 'item-id', history: [], movements: [], events: [] });
    expect(ledger.post).not.toHaveBeenCalled();
  });
});
