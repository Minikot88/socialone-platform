import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { WalletOperationsService } from './wallet-operations.service.js';

const wallet = { id: 'wallet-id', user_id: 'user-id', currency_code: 'THB', ledger_scope: 'live', ledger_account_id: 'wallet-account', status: 'active', balance_minor: 1000n, available_minor: 700n };
const txBase = () => ({
  $queryRaw: vi.fn(),
  commerceOrders: { findUnique: vi.fn().mockResolvedValue({ id: 'order-id', order_number: 'SO-TEST', user_id: 'user-id', currency_code: 'THB', total_minor: 500n, status: 'awaiting_payment', mode: 'live' }), findUniqueOrThrow: vi.fn().mockResolvedValue({ order_number: 'SO-TEST' }) },
  financeWallets: { findUnique: vi.fn().mockResolvedValue(wallet) },
  financeLedgerAccounts: {
    findUnique: vi.fn().mockResolvedValue({ code: 'wallet.customer.user-id', normal_side: 'credit', status: 'active', currency_code: 'THB', ledger_scope: 'live' }),
    findFirst: vi.fn().mockResolvedValue({ id: 'reserved-account', normal_side: 'credit' }),
  },
  financeLedgerTransactions: { findFirst: vi.fn().mockResolvedValue(null), findUnique: vi.fn() },
  commerceReceipts: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'receipt-id' }) },
  notificationPreferences: { findUnique: vi.fn().mockResolvedValue(null) },
  notificationNotifications: { create: vi.fn().mockResolvedValue({ id: 'notification-id' }) },
  notificationDeliveries: { create: vi.fn().mockResolvedValue({ id: 'delivery-id' }) },
  systemOutboxEvents: { create: vi.fn().mockResolvedValue({ id: 'outbox-id' }) },
});

function serviceFor(tx: ReturnType<typeof txBase>) {
  const prisma = { $transaction: vi.fn(async (callback: (value: typeof tx) => unknown) => callback(tx)) };
  const ledger = { post: vi.fn().mockResolvedValue({ id: 'ledger-id', replayed: false }) };
  const notifications = { createInApp: vi.fn().mockResolvedValue({ id: 'notification-id' }) };
  return { service: new WalletOperationsService(prisma as unknown as PrismaService, ledger as never, notifications as never), ledger, prisma };
}

describe('WalletOperationsService reservation lifecycle', () => {
  it('debits the persisted backend order total, not a caller-supplied amount', async () => {
    const tx = txBase(); const { service, ledger } = serviceFor(tx);
    await expect(service.debitForOrder('order-id', 'wallet-id', 'order_debit_key_0001')).resolves.toEqual({ ledgerTransactionId: 'ledger-id', amount_minor: '500', currency_code: 'THB', replayed: false });
    expect(ledger.post).toHaveBeenCalledWith(expect.objectContaining({
      transactionType: 'wallet_order_debit', referenceId: 'order-id',
      lines: expect.arrayContaining([expect.objectContaining({ amountMinor: 500n, side: 'debit' })]),
    }), expect.anything());
  });

  it('reserves backend order total and reduces only available balance projection', async () => {
    const tx = txBase(); const { service, ledger } = serviceFor(tx);
    await expect(service.reserveForOrder('order-id', 'wallet-id', 'reservation-key-0001')).resolves.toEqual({ reservationId: 'ledger-id', replayed: false });
    expect(ledger.post).toHaveBeenCalledWith(expect.objectContaining({
      transactionType: 'wallet_reserve', referenceType: 'wallet_reservation', referenceId: 'order-id',
      walletProjection: { walletId: 'wallet-id', balanceDelta: 0n, availableDelta: -500n },
      lines: expect.arrayContaining([expect.objectContaining({ amountMinor: 500n })]),
    }), expect.anything());
    expect(tx.systemOutboxEvents.create).toHaveBeenCalledOnce();
  });

  it('does not create a second reservation for the same order', async () => {
    const tx = txBase(); tx.financeLedgerTransactions.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'prior-reservation', currency_code: 'THB' });
    const { service, ledger } = serviceFor(tx);
    await expect(service.reserveForOrder('order-id', 'wallet-id', 'reservation-key-0002')).resolves.toEqual({ reservationId: 'prior-reservation', replayed: true });
    expect(ledger.post).not.toHaveBeenCalled();
  });

  it('captures a reservation only after the order is processing and reduces total balance once', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({ id: 'reservation-id', status: 'posted', transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: 'order-id', currency_code: 'THB', ledger_scope: 'live', fromFinanceLedgerEntriesTransactionId: [
      { account_id: 'wallet-account', entry_side: 'debit', amount_minor: 500n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: { id: 'wallet-id' } } },
      { account_id: 'reserved-account', entry_side: 'credit', amount_minor: 500n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: null } },
    ] });
    tx.commerceOrders.findUnique.mockResolvedValue({ status: 'processing' });
    const { service, ledger } = serviceFor(tx);
    await expect(service.captureReservation('reservation-id')).resolves.toEqual({ ledgerTransactionId: 'ledger-id', replayed: false });
    expect(ledger.post).toHaveBeenCalledWith(expect.objectContaining({
      transactionType: 'wallet_capture', referenceId: 'reservation-id',
      walletProjection: { walletId: 'wallet-id', balanceDelta: -500n, availableDelta: 0n },
    }), expect.anything());
  });

  it('returns the original capture instead of posting a duplicate capture', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({ id: 'reservation-id', status: 'posted', transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: 'order-id', currency_code: 'THB', ledger_scope: 'live', fromFinanceLedgerEntriesTransactionId: [] });
    tx.financeLedgerTransactions.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'existing-capture', transaction_type: 'wallet_capture' }).mockResolvedValueOnce(null);
    const { service, ledger } = serviceFor(tx);
    await expect(service.captureReservation('reservation-id')).resolves.toEqual({ ledgerTransactionId: 'existing-capture', replayed: true });
    expect(ledger.post).not.toHaveBeenCalled();
  });

  it('blocks a terminal action that was reversed and requires reconciliation', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({ id: 'reservation-id', status: 'posted', transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: 'order-id', currency_code: 'THB', ledger_scope: 'live', fromFinanceLedgerEntriesTransactionId: [] });
    tx.financeLedgerTransactions.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'reversed-capture', transaction_type: 'wallet_capture' }).mockResolvedValueOnce({ id: 'capture-reversal' });
    const { service, ledger } = serviceFor(tx);
    await expect(service.captureReservation('reservation-id')).rejects.toThrow('reconciliation is required');
    expect(ledger.post).not.toHaveBeenCalled();
  });

  it('releases only after a known failed or cancelled order and preserves total balance', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({ id: 'reservation-id', status: 'posted', transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: 'order-id', currency_code: 'THB', ledger_scope: 'live', fromFinanceLedgerEntriesTransactionId: [
      { account_id: 'wallet-account', entry_side: 'debit', amount_minor: 500n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: { id: 'wallet-id' } } },
      { account_id: 'reserved-account', entry_side: 'credit', amount_minor: 500n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: null } },
    ] });
    tx.commerceOrders.findUnique.mockResolvedValue({ status: 'unknown' });
    const { service, ledger } = serviceFor(tx);
    await expect(service.releaseReservation('reservation-id')).rejects.toThrow('Order outcome does not authorize this reservation action');
    expect(ledger.post).not.toHaveBeenCalled();
    tx.commerceOrders.findUnique.mockResolvedValue({ status: 'cancelled' });
    await expect(service.releaseReservation('reservation-id')).resolves.toEqual({ ledgerTransactionId: 'ledger-id', replayed: false });
    expect(ledger.post).toHaveBeenCalledWith(expect.objectContaining({
      transactionType: 'wallet_release',
      walletProjection: { walletId: 'wallet-id', balanceDelta: 0n, availableDelta: 500n },
    }), expect.anything());
  });

  it('returns the original release instead of applying it twice', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({ id: 'reservation-id', status: 'posted', transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: 'order-id', currency_code: 'THB', ledger_scope: 'live', fromFinanceLedgerEntriesTransactionId: [] });
    tx.financeLedgerTransactions.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'existing-release', transaction_type: 'wallet_release' }).mockResolvedValueOnce(null);
    const { service, ledger } = serviceFor(tx);
    await expect(service.releaseReservation('reservation-id')).resolves.toEqual({ ledgerTransactionId: 'existing-release', replayed: true });
    expect(ledger.post).not.toHaveBeenCalled();
  });

  it('does not reuse a reservation that already has a posted reversal', async () => {
    const tx = txBase();
    tx.financeLedgerTransactions.findFirst.mockImplementation(async ({ where }) => {
      if (where.transaction_type === 'wallet_reserve') return { id: 'reservation-id', currency_code: 'THB' };
      if (where.reversal_of_id === 'reservation-id' && where.status === 'posted') return { id: 'reserve-reversal' };
      return null;
    });
    const { service, ledger } = serviceFor(tx);
    await expect(service.reserveForOrder('order-id', 'wallet-id', 'order_reserve_key_0001')).rejects.toThrow('Wallet reservation was reversed; reconciliation is required');
    expect(ledger.post).not.toHaveBeenCalled();
    expect(tx.systemOutboxEvents.create).not.toHaveBeenCalled();
  });

  it.each([
    ['captureReservation', 'processing', 'Wallet reservation was reversed; reconciliation is required'],
    ['releaseReservation', 'cancelled', 'Wallet reservation reversal could not be verified; reconciliation is required'],
  ] as const)('rejects %s of an unverified reversal even when another hold leaves enough balance', async (action, status, error) => {
    const tx = txBase();
    tx.financeWallets.findUnique.mockResolvedValue({ ...wallet, available_minor: 300n });
    tx.commerceOrders.findUnique.mockResolvedValue({ status });
    tx.financeLedgerTransactions.findUnique.mockResolvedValue({
      id: 'reservation-id',
      status: 'posted',
      transaction_type: 'wallet_reserve',
      reference_type: 'wallet_reservation',
      reference_id: 'order-id',
      currency_code: 'THB',
      ledger_scope: 'live',
      fromFinanceLedgerEntriesTransactionId: [
        { account_id: 'wallet-account', entry_side: 'debit', amount_minor: 200n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: { id: 'wallet-id' } } },
        { account_id: 'reserved-account', entry_side: 'credit', amount_minor: 200n, currency_code: 'THB', relatedAccountId: { fromFinanceWalletsLedgerAccountId: null } },
      ],
    });
    tx.financeLedgerTransactions.findFirst.mockImplementation(async ({ where }) =>
      where.reversal_of_id === 'reservation-id' && where.status === 'posted' ? { id: 'reserve-reversal' } : null);
    const { service, ledger } = serviceFor(tx);
    await expect(service[action]('reservation-id')).rejects.toThrow(error);
    expect(ledger.post).not.toHaveBeenCalled();
    expect(tx.systemOutboxEvents.create).not.toHaveBeenCalled();
    expect(tx.commerceReceipts.create).not.toHaveBeenCalled();
  });
});
