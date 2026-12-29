import { ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { LOGICAL_LEDGER_ACCOUNTS, accountCode } from './ledger-account-policy.js';
import { parseMinor, requestDigest, remainingRefundableMinor } from './finance-domain.js';
import { isTransactionWriteConflict } from './finance-transaction-conflict.js';
import type { LedgerLine } from './finance-domain.js';
import { LedgerService } from './ledger.service.js';
import { redactSensitiveText } from '../audit/audit.service.js';
import { NotificationService } from '../notification/notification.service.js';

type LockedWallet = { id: string; user_id: string; currency_code: string; ledger_scope: string; ledger_account_id: string; status: string; balance_minor: bigint; available_minor: bigint };

@Injectable()
export class WalletOperationsService {
  constructor(private readonly prisma: PrismaService, private readonly ledger: LedgerService, private readonly notifications: NotificationService) {}

  private idemKey(operation: string, key: string) {
    return `${operation}_${createHash('sha256').update(key).digest('hex').slice(0, 48)}`;
  }

  private async account(tx: Prisma.TransactionClient, code: string, currencyCode: string, ledgerScope: string, normalSide: 'debit' | 'credit') {
    const account = await tx.financeLedgerAccounts.findFirst({ where: { code, currency_code: currencyCode, ledger_scope: ledgerScope, status: 'active' }, select: { id: true, currency_code: true, ledger_scope: true, normal_side: true } });
    if (!account || account.normal_side !== normalSide) throw new ServiceUnavailableException('Required logical ledger account is not provisioned consistently');
    return account;
  }

  private async walletSnapshot(tx: Prisma.TransactionClient, walletId: string): Promise<LockedWallet> {
    const wallet = await tx.financeWallets.findUnique({ where: { id: walletId }, select: { id: true, user_id: true, currency_code: true, ledger_scope: true, ledger_account_id: true, status: true, balance_minor: true, available_minor: true } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  private async assertCustomerWalletAccount(tx: Prisma.TransactionClient, wallet: LockedWallet) {
    const account = await tx.financeLedgerAccounts.findUnique({ where: { id: wallet.ledger_account_id }, select: { code: true, normal_side: true, status: true, currency_code: true, ledger_scope: true } });
    if (!account || account.code !== accountCode('customerWalletLiability', wallet.user_id) || account.normal_side !== 'credit' || account.status !== 'active' || account.currency_code !== wallet.currency_code || account.ledger_scope !== wallet.ledger_scope) throw new ServiceUnavailableException('Customer wallet liability account is not provisioned consistently');
  }

  private postedReservationReversal(tx: Prisma.TransactionClient, reservationId: string) {
    return tx.financeLedgerTransactions.findFirst({
      where: { reversal_of_id: reservationId, status: 'posted' },
      select: {
        id: true, transaction_type: true, reference_type: true, reference_id: true, posted_at: true, currency_code: true, ledger_scope: true,
        fromFinanceLedgerEntriesTransactionId: { select: { account_id: true, entry_side: true, amount_minor: true, currency_code: true } },
      },
    });
  }

  async creditVerifiedPayment(paymentTransactionId: string, idempotencyKey: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM finance.payment_transactions WHERE id = ${paymentTransactionId}::uuid FOR UPDATE`;
      const payment = await tx.financePaymentTransactions.findUnique({ where: { id: paymentTransactionId }, select: { id: true, status: true, verified_at: true, amount_minor: true, currency_code: true, ledger_transaction_id: true, relatedPaymentIntentId: { select: { user_id: true, purpose: true, mode: true, order_id: true, amount_minor: true, currency_code: true } } } });
      if (!payment || payment.status !== 'settled' || !payment.verified_at || payment.relatedPaymentIntentId.purpose !== 'wallet_funding' || payment.relatedPaymentIntentId.order_id) throw new ConflictException('Only a verified settled wallet funding payment can credit a wallet');
      if (payment.amount_minor !== payment.relatedPaymentIntentId.amount_minor || payment.currency_code !== payment.relatedPaymentIntentId.currency_code) throw new ConflictException('Verified payment amount or currency does not match its intent');
      if (payment.ledger_transaction_id) return { ledgerTransactionId: payment.ledger_transaction_id, replayed: true };
      const wallet = await tx.financeWallets.findFirst({ where: { user_id: payment.relatedPaymentIntentId.user_id, currency_code: payment.currency_code, ledger_scope: payment.relatedPaymentIntentId.mode }, select: { id: true, user_id: true, currency_code: true, ledger_scope: true, ledger_account_id: true, status: true, balance_minor: true, available_minor: true } });
      if (!wallet || wallet.status !== 'active') throw new ConflictException('Active wallet is unavailable');
      await this.assertCustomerWalletAccount(tx, wallet);
      const clearing = await this.account(tx, LOGICAL_LEDGER_ACCOUNTS.paymentClearing.code, payment.currency_code, payment.relatedPaymentIntentId.mode, 'debit');
      const posted = await this.ledger.post({ actorUserId: payment.relatedPaymentIntentId.user_id, idempotencyKey: this.idemKey('verified_payment_credit', idempotencyKey), transactionType: 'wallet_funding', referenceType: 'payment_transaction', referenceId: payment.id, description: 'Verified wallet funding payment', currencyCode: payment.currency_code, ledgerScope: payment.relatedPaymentIntentId.mode, lines: [
        { accountId: clearing.id, currencyCode: payment.currency_code, ledgerScope: payment.relatedPaymentIntentId.mode, side: 'debit', amountMinor: payment.amount_minor },
        { accountId: wallet.ledger_account_id, currencyCode: payment.currency_code, ledgerScope: payment.relatedPaymentIntentId.mode, side: 'credit', amountMinor: payment.amount_minor },
      ] }, tx);
      if (payment.ledger_transaction_id && payment.ledger_transaction_id !== posted.id) throw new ConflictException('Payment was already posted to a different ledger transaction');
      await tx.financePaymentTransactions.update({ where: { id: payment.id }, data: { ledger_transaction_id: posted.id } });
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `finance:wallet-credit:${payment.id}`, aggregate_type: 'wallet', aggregate_id: wallet.id, event_type: 'finance.wallet.credited', payload: { paymentTransactionId: payment.id, amountMinor: payment.amount_minor.toString(), currencyCode: payment.currency_code } } });
      await this.notifications.createInApp(tx, { userId: wallet.user_id, type: 'wallet_transaction', title: 'Wallet credited', body: `Your wallet was credited ${payment.amount_minor.toString()} ${payment.currency_code}.`, refType: 'wallet', refId: wallet.id, outboxEventId: event.id });
      return { ledgerTransactionId: posted.id, replayed: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async debitForOrder(orderId: string, walletId: string, idempotencyKey: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findUnique({ where: { id: orderId }, select: { id: true, order_number: true, user_id: true, currency_code: true, total_minor: true, status: true, mode: true } });
      if (!order || order.status !== 'awaiting_payment' || order.total_minor <= 0n) throw new ConflictException('Order is not ready for wallet payment');
      const wallet = await this.walletSnapshot(tx, walletId);
      if (wallet.user_id !== order.user_id || wallet.currency_code !== order.currency_code || wallet.ledger_scope !== order.mode || wallet.status !== 'active') throw new ConflictException('Wallet is incompatible with this order');
      await this.assertCustomerWalletAccount(tx, wallet);
      const reservation = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (reservation) throw new ConflictException('Order already has a wallet reservation; capture or release that reservation instead');
      const existing = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_order_debit', reference_type: 'order', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (existing) return { ledgerTransactionId: existing.id, amount_minor: order.total_minor.toString(), currency_code: order.currency_code, replayed: true };
      const revenue = await this.account(tx, LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.code, order.currency_code, order.mode, 'credit');
      const posted = await this.ledger.post({ actorUserId: order.user_id, idempotencyKey: this.idemKey('order_debit', idempotencyKey), transactionType: 'wallet_order_debit', referenceType: 'order', referenceId: order.id, description: 'Wallet payment for authorized order', currencyCode: order.currency_code, ledgerScope: order.mode, lines: [
        { accountId: wallet.ledger_account_id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'debit', amountMinor: order.total_minor },
        { accountId: revenue.id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'credit', amountMinor: order.total_minor },
      ] }, tx);
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `finance:order-wallet-debit:${order.id}`, aggregate_type: 'order', aggregate_id: order.id, event_type: 'finance.order.wallet_debited', payload: { orderId: order.id, amountMinor: order.total_minor.toString(), currencyCode: order.currency_code, ledgerTransactionId: posted.id } } });
      await this.notifications.createInApp(tx, { userId: order.user_id, type: 'wallet_transaction', title: 'Wallet payment processed', body: `Wallet payment for order ${order.order_number} was processed.`, refType: 'order', refId: order.id, outboxEventId: event.id });
      await this.issueReceipt(tx, order.id, order.order_number, order.currency_code, order.total_minor);
      return { ledgerTransactionId: posted.id, amount_minor: order.total_minor.toString(), currency_code: order.currency_code, replayed: posted.replayed };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async reserveForOrder(orderId: string, walletId: string, idempotencyKey: string, dbTx?: Prisma.TransactionClient) {
    const execute = async (tx: Prisma.TransactionClient) => {
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findUnique({ where: { id: orderId }, select: { id: true, order_number: true, user_id: true, currency_code: true, total_minor: true, status: true, mode: true } });
      if (!order || order.status !== 'awaiting_payment' || order.total_minor <= 0n) throw new ConflictException('Order is not ready for wallet reservation');
      const wallet = await this.walletSnapshot(tx, walletId);
      if (wallet.user_id !== order.user_id || wallet.currency_code !== order.currency_code || wallet.ledger_scope !== order.mode || wallet.status !== 'active') throw new ConflictException('Wallet is incompatible with this order');
      await this.assertCustomerWalletAccount(tx, wallet);
      const priorDebit = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_order_debit', reference_type: 'order', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (priorDebit) throw new ConflictException('Order already has a wallet debit and cannot be reserved again');
      const existing = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: order.id, status: 'posted' }, select: { id: true, currency_code: true } });
      if (existing) {
        if (await this.postedReservationReversal(tx, existing.id)) throw new ConflictException('Wallet reservation was reversed; reconciliation is required');
        return { reservationId: existing.id, replayed: true };
      }
      const reserved = await this.account(tx, LOGICAL_LEDGER_ACCOUNTS.reservedWalletFunds.code, order.currency_code, order.mode, 'credit');
      const posted = await this.ledger.post({ actorUserId: order.user_id, idempotencyKey: this.idemKey('wallet_reserve', idempotencyKey), transactionType: 'wallet_reserve', referenceType: 'wallet_reservation', referenceId: order.id, description: 'Reserve wallet funds for authorized order', currencyCode: order.currency_code, ledgerScope: order.mode, lines: [
        { accountId: wallet.ledger_account_id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'debit', amountMinor: order.total_minor },
        { accountId: reserved.id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'credit', amountMinor: order.total_minor },
      ], walletProjection: { walletId: wallet.id, balanceDelta: 0n, availableDelta: -order.total_minor } }, tx);
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `finance:wallet-reserve:${order.id}`, aggregate_type: 'order', aggregate_id: order.id, event_type: 'finance.wallet.funds_reserved', payload: { orderId: order.id, reservationId: posted.id, amountMinor: order.total_minor.toString(), currencyCode: order.currency_code } } });
      await this.notifications.createInApp(tx, { userId: order.user_id, type: 'wallet_transaction', title: 'Wallet funds reserved', body: `Funds for order ${order.order_number} are reserved.`, refType: 'order', refId: order.id, outboxEventId: event.id });
      return { reservationId: posted.id, replayed: posted.replayed };
    };
    return dbTx ? execute(dbTx) : this.prisma.$transaction(execute, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async captureReservation(reservationId: string, dbTx?: Prisma.TransactionClient) {
    return this.closeReservation(reservationId, 'capture', dbTx);
  }

  async releaseReservation(reservationId: string, dbTx?: Prisma.TransactionClient) {
    return this.closeReservation(reservationId, 'release', dbTx);
  }

  async requestWalletOrderRefund(userId: string, input: { orderId: string; amountMinor: string; reason: string; idempotencyKey: string }) {
    let amount: bigint;
    try { amount = parseMinor(input.amountMinor); } catch { throw new ConflictException('Invalid wallet refund amount'); }
    const reason = redactSensitiveText(input.reason.trim());
    if (reason.length < 3 || reason.length > 500 || !/^[A-Za-z0-9_-]{16,128}$/u.test(input.idempotencyKey)) throw new ConflictException('Invalid wallet refund request');
    const digest = Buffer.from(requestDigest({ orderId: input.orderId, amountMinor: amount.toString(), reason }));
    const operation = 'finance.wallet_order_refund.request';
    const idempotencyWhere = { principal_type_principal_id_operation_key: { principal_type: 'user', principal_id: userId, operation, key: input.idempotencyKey } };
    const replayRefund = async (client: Pick<PrismaService, 'financeRefunds'>, id: string, keyId: string) => {
      const refund = await client.financeRefunds.findFirst({
        where: { id, requested_by: userId, order_id: input.orderId, idempotency_key_id: keyId, payment_transaction_id: null },
        select: { id: true, amount_minor: true, currency_code: true, status: true, created_at: true },
      });
      if (!refund) throw new ConflictException('Previous refund result is unavailable');
      return { ...refund, amount_minor: refund.amount_minor.toString(), replayed: true };
    };
    try {
      return await this.prisma.$transaction(async (tx) => {
      const prior = await tx.systemIdempotencyKeys.findUnique({ where: idempotencyWhere });
      if (prior) {
        if (!Buffer.from(prior.request_digest).equals(digest)) throw new ConflictException('Idempotency key was used with a different request');
        if (!prior.result_id) throw new ConflictException('Refund request is still processing');
        return replayRefund(tx, prior.result_id, prior.id);
      }
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${input.orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findFirst({ where: { id: input.orderId, user_id: userId }, select: { id: true, currency_code: true, total_minor: true, status: true, mode: true, completed_at: true } });
      if (!order || !['processing', 'completed', 'partially_refunded', 'refunded'].includes(order.status)) throw new NotFoundException('Wallet-paid order not found');
      const debit = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_order_debit', reference_type: 'order', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (!debit) throw new ConflictException('Order has no posted wallet debit');
      const existing = await tx.financeRefunds.findMany({ where: { order_id: order.id, status: { in: ['requested', 'approved', 'processing', 'unknown', 'succeeded'] } }, select: { amount_minor: true, status: true } });
      const completed = existing.filter((refund) => refund.status === 'succeeded').reduce((sum, refund) => sum + refund.amount_minor, 0n);
      const pending = existing.filter((refund) => refund.status !== 'succeeded').reduce((sum, refund) => sum + refund.amount_minor, 0n);
      if (amount > remainingRefundableMinor(order.total_minor, completed, pending)) throw new ConflictException('Refund exceeds the remaining refundable amount');
      const key = await tx.systemIdempotencyKeys.create({ data: { principal_type: 'user', principal_id: userId, operation, key: input.idempotencyKey, request_digest: digest, result_type: 'finance.refund', expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });
      const refund = await tx.financeRefunds.create({ data: { order_id: order.id, amount_minor: amount, currency_code: order.currency_code, reason, requested_by: userId, idempotency_key_id: key.id } });
      await tx.systemIdempotencyKeys.update({ where: { id: key.id }, data: { result_id: refund.id, completed_at: new Date() } });
      await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: 'user', action: 'finance.wallet_refund.request', entity_schema: 'finance', entity_type: 'refunds', entity_id: refund.id, outcome: 'success', role_snapshot: [] } });
      return { id: refund.id, amount_minor: refund.amount_minor.toString(), currency_code: refund.currency_code, status: refund.status, created_at: refund.created_at, replayed: false };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'P2002' || isTransactionWriteConflict(error)) {
        const prior = await this.prisma.systemIdempotencyKeys.findUnique({ where: idempotencyWhere });
        if (prior) {
          if (!Buffer.from(prior.request_digest).equals(digest)) throw new ConflictException('Idempotency key was used with a different request');
          if (prior.result_id) return replayRefund(this.prisma, prior.result_id, prior.id);
        }
        throw new ConflictException('Refund request conflicted with another request; retry with the same idempotency key');
      }
      throw error;
    }
  }

  async processApprovedWalletRefund(refundId: string, actorUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM finance.refunds WHERE id = ${refundId}::uuid FOR UPDATE`;
      const refund = await tx.financeRefunds.findUnique({ where: { id: refundId }, select: { id: true, order_id: true, payment_transaction_id: true, amount_minor: true, currency_code: true, status: true, requested_by: true, ledger_transaction_id: true } });
      if (!refund || !refund.order_id || refund.payment_transaction_id) throw new NotFoundException('Wallet order refund not found');
      if (refund.status === 'succeeded' && refund.ledger_transaction_id) return { ledgerTransactionId: refund.ledger_transaction_id, replayed: true };
      if (refund.status !== 'approved') throw new ConflictException('Refund must be approved before wallet credit');
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${refund.order_id}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findUnique({ where: { id: refund.order_id }, select: { id: true, user_id: true, currency_code: true, total_minor: true, mode: true, status: true } });
      if (!order || order.user_id !== refund.requested_by || order.currency_code !== refund.currency_code) throw new ConflictException('Refund order ownership or currency mismatch');
      const wallet = await tx.financeWallets.findFirst({ where: { user_id: order.user_id, currency_code: order.currency_code, ledger_scope: order.mode }, select: { id: true, user_id: true, currency_code: true, ledger_scope: true, ledger_account_id: true, status: true, balance_minor: true, available_minor: true } });
      if (!wallet || wallet.status === 'closed') throw new ConflictException('Customer wallet is unavailable for refund');
      await this.assertCustomerWalletAccount(tx, wallet);
      const priorRefunds = await tx.financeRefunds.findMany({ where: { order_id: order.id, id: { not: refund.id }, status: { in: ['requested', 'approved', 'processing', 'unknown', 'succeeded'] } }, select: { amount_minor: true, status: true } });
      const completed = priorRefunds.filter((item) => item.status === 'succeeded').reduce((sum, item) => sum + item.amount_minor, 0n);
      const pending = priorRefunds.filter((item) => item.status !== 'succeeded').reduce((sum, item) => sum + item.amount_minor, 0n);
      if (refund.amount_minor > remainingRefundableMinor(order.total_minor, completed, pending)) throw new ConflictException('Refund exceeds the remaining refundable amount');
      const recognized = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'order_revenue_recognition', reference_type: 'order', reference_id: order.id, status: 'posted' }, select: { id: true } });
      const revenue = await this.account(tx, recognized ? LOGICAL_LEDGER_ACCOUNTS.salesRevenue.code : LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.code, order.currency_code, order.mode, 'credit');
      const posted = await this.ledger.post({ actorUserId, idempotencyKey: this.idemKey('wallet_refund', refund.id), transactionType: 'wallet_order_refund', referenceType: 'refund', referenceId: refund.id, description: 'Approved wallet order refund', currencyCode: order.currency_code, ledgerScope: order.mode, lines: [
        { accountId: revenue.id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'debit', amountMinor: refund.amount_minor },
        { accountId: wallet.ledger_account_id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'credit', amountMinor: refund.amount_minor },
      ] }, tx);
      await tx.financeRefunds.update({ where: { id: refund.id }, data: { status: 'succeeded', ledger_transaction_id: posted.id, completed_at: new Date() } });
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `finance:wallet-refund:${refund.id}`, aggregate_type: 'wallet', aggregate_id: wallet.id, event_type: 'finance.wallet.refunded', payload: { refundId: refund.id, amountMinor: refund.amount_minor.toString(), currencyCode: order.currency_code, ledgerTransactionId: posted.id } } });
      await this.notifications.createInApp(tx, { userId: order.user_id, type: 'refund_status', title: 'Refund completed', body: `A refund of ${refund.amount_minor.toString()} ${order.currency_code} for your order was credited to your wallet.`, refType: 'refund', refId: refund.id, outboxEventId: event.id });
      return { ledgerTransactionId: posted.id, replayed: posted.replayed };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 }).catch((error: unknown) => {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Wallet refund conflicted with another request; refresh before retrying');
      throw error;
    });
  }

  async recognizeDeliveredOrder(orderId: string, actorUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findUnique({ where: { id: orderId }, select: { id: true, user_id: true, currency_code: true, status: true, mode: true } });
      if (!order || order.status !== 'completed') throw new ConflictException('Revenue can be recognized only after confirmed order completion');
      const previous = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'order_revenue_recognition', reference_type: 'order', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (previous) return { ledgerTransactionId: previous.id, replayed: true };
      const reservations = await tx.financeLedgerTransactions.findMany({ where: { transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: order.id, status: 'posted' }, select: { id: true } });
      const candidates = await tx.financeLedgerTransactions.findMany({ where: { status: 'posted', OR: [
        { transaction_type: 'wallet_order_debit', reference_type: 'order', reference_id: order.id },
        ...(reservations.length ? [{ transaction_type: 'wallet_capture', reference_type: 'wallet_reservation_action', reference_id: { in: reservations.map((item) => item.id) } }] : []),
      ] }, select: { id: true } });
      const reversed = candidates.length ? await tx.financeLedgerTransactions.findMany({ where: { reversal_of_id: { in: candidates.map((item) => item.id) }, status: 'posted' }, select: { reversal_of_id: true } }) : [];
      const reversedIds = new Set(reversed.flatMap((item) => item.reversal_of_id ? [item.reversal_of_id] : []));
      const sourceIds = candidates.map((item) => item.id).filter((id) => !reversedIds.has(id));
      if (!sourceIds.length) throw new ConflictException('No unreversed posted wallet order debit is eligible for revenue recognition');
      const deferred = await this.account(tx, LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.code, order.currency_code, order.mode, 'credit');
      const deferredEntries = await tx.financeLedgerEntries.findMany({ where: { transaction_id: { in: sourceIds }, account_id: deferred.id, entry_side: 'credit' }, select: { amount_minor: true } });
      const refundTransactions = await tx.financeRefunds.findMany({ where: { order_id: order.id, status: 'succeeded', ledger_transaction_id: { not: null } }, select: { ledger_transaction_id: true } });
      const deferredRefundEntries = refundTransactions.length ? await tx.financeLedgerEntries.findMany({ where: { transaction_id: { in: refundTransactions.flatMap((item) => item.ledger_transaction_id ? [item.ledger_transaction_id] : []) }, account_id: deferred.id, entry_side: 'debit' }, select: { amount_minor: true } }) : [];
      const amount = deferredEntries.reduce((sum, entry) => sum + entry.amount_minor, 0n) - deferredRefundEntries.reduce((sum, entry) => sum + entry.amount_minor, 0n);
      if (amount <= 0n) return { recognized: false, reason: 'No deferred wallet revenue remains to recognize' };
      const sales = await this.account(tx, LOGICAL_LEDGER_ACCOUNTS.salesRevenue.code, order.currency_code, order.mode, 'credit');
      const posted = await this.ledger.post({ actorUserId, idempotencyKey: this.idemKey('revenue_recognition', order.id), transactionType: 'order_revenue_recognition', referenceType: 'order', referenceId: order.id, description: 'Recognize deferred sales revenue after delivery', currencyCode: order.currency_code, ledgerScope: order.mode, lines: [
        { accountId: deferred.id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'debit', amountMinor: amount },
        { accountId: sales.id, currencyCode: order.currency_code, ledgerScope: order.mode, side: 'credit', amountMinor: amount },
      ] }, tx);
      await tx.systemOutboxEvents.create({ data: { event_key: `finance:revenue-recognition:${order.id}`, aggregate_type: 'order', aggregate_id: order.id, event_type: 'finance.order.revenue_recognized', payload: { orderId: order.id, amountMinor: amount.toString(), currencyCode: order.currency_code, ledgerTransactionId: posted.id } } });
      return { ledgerTransactionId: posted.id, amount_minor: amount.toString(), currency_code: order.currency_code, replayed: posted.replayed };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 12000 }).catch((error: unknown) => {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Revenue recognition conflicted with another request; refresh before retrying');
      throw error;
    });
  }

  private async closeReservation(reservationId: string, action: 'capture' | 'release', dbTx?: Prisma.TransactionClient) {
    const execute = async (tx: Prisma.TransactionClient) => {
      await tx.$queryRaw`SELECT id FROM finance.ledger_transactions WHERE id = ${reservationId}::uuid FOR UPDATE`;
      const reservation = await tx.financeLedgerTransactions.findUnique({
        where: { id: reservationId },
        include: { fromFinanceLedgerEntriesTransactionId: { select: {
          account_id: true, entry_side: true, amount_minor: true, currency_code: true,
          relatedAccountId: { select: { fromFinanceWalletsLedgerAccountId: { select: { id: true } } } },
        } } },
      });
      if (!reservation || reservation.status !== 'posted' || reservation.transaction_type !== 'wallet_reserve' || reservation.reference_type !== 'wallet_reservation') throw new NotFoundException('Active wallet reservation not found');
      const reversal = await this.postedReservationReversal(tx, reservationId);
      const terminal = await tx.financeLedgerTransactions.findFirst({ where: { reference_type: 'wallet_reservation_action', reference_id: reservationId, transaction_type: { in: ['wallet_capture', 'wallet_release'] }, status: 'posted' }, select: { id: true, transaction_type: true } });
      if (reversal && (action === 'capture' || terminal)) throw new ConflictException('Wallet reservation was reversed; reconciliation is required');
      if (terminal) {
        if (await tx.financeLedgerTransactions.findFirst({ where: { reversal_of_id: terminal.id, status: 'posted' }, select: { id: true } })) throw new ConflictException('Reservation terminal action was reversed; reconciliation is required');
        if (terminal.transaction_type !== `wallet_${action}`) throw new ConflictException('Reservation was already closed with a different action');
        return { ledgerTransactionId: terminal.id, replayed: true };
      }
      const walletEntry = reservation.fromFinanceLedgerEntriesTransactionId.find((entry) => entry.relatedAccountId.fromFinanceWalletsLedgerAccountId);
      const reservedEntry = reservation.fromFinanceLedgerEntriesTransactionId.find((entry) => entry.entry_side === 'credit' && !entry.relatedAccountId.fromFinanceWalletsLedgerAccountId);
      const order = await tx.commerceOrders.findUnique({ where: { id: reservation.reference_id }, select: { status: true } });
      if (!order || (action === 'capture' && !['processing', 'completed'].includes(order.status)) || (action === 'release' && !['failed', 'cancelled'].includes(order.status))) throw new ConflictException('Order outcome does not authorize this reservation action');
      if (reversal) {
        const originalEntries = reservation.fromFinanceLedgerEntriesTransactionId;
        const reversedEntries = reversal.fromFinanceLedgerEntriesTransactionId;
        const sameJournal = reversal.posted_at && reversal.transaction_type === 'reversal' && reversal.reference_type === 'ledger_transaction' &&
          reversal.reference_id === reservation.id && reversal.currency_code === reservation.currency_code && reversal.ledger_scope === reservation.ledger_scope;
        const validReserve = originalEntries.length === 2 && walletEntry?.entry_side === 'debit' && reservedEntry &&
          walletEntry.account_id !== reservedEntry.account_id && walletEntry.amount_minor > 0n && walletEntry.amount_minor === reservedEntry.amount_minor;
        const exactInverse = sameJournal && validReserve && reversedEntries.length === 2 &&
          originalEntries.every((entry) => entry.currency_code === reservation.currency_code && reversedEntries.some((reversed) =>
            reversed.account_id === entry.account_id && reversed.amount_minor === entry.amount_minor && reversed.currency_code === entry.currency_code &&
            reversed.entry_side === (entry.entry_side === 'debit' ? 'credit' : 'debit')));
        if (!exactInverse) {
          throw new ConflictException('Wallet reservation reversal could not be verified; reconciliation is required');
        }
        return { ledgerTransactionId: reversal.id, replayed: true };
      }
      if (!walletEntry || !reservedEntry) throw new ConflictException('Reservation journal is incomplete');
      const wallet = await this.walletSnapshot(tx, walletEntry.relatedAccountId.fromFinanceWalletsLedgerAccountId!.id);
      await this.assertCustomerWalletAccount(tx, wallet);
      const amount = walletEntry.amount_minor;
      const revenue = action === 'capture' ? await this.account(tx, order.status === 'completed' ? LOGICAL_LEDGER_ACCOUNTS.salesRevenue.code : LOGICAL_LEDGER_ACCOUNTS.deferredRevenue.code, reservation.currency_code, reservation.ledger_scope, 'credit') : undefined;
      const lines: LedgerLine[] = action === 'capture'
        ? [{ accountId: reservedEntry.account_id, currencyCode: reservation.currency_code, ledgerScope: reservation.ledger_scope, side: 'debit', amountMinor: amount }, { accountId: revenue!.id, currencyCode: reservation.currency_code, ledgerScope: reservation.ledger_scope, side: 'credit', amountMinor: amount }]
        : [{ accountId: reservedEntry.account_id, currencyCode: reservation.currency_code, ledgerScope: reservation.ledger_scope, side: 'debit', amountMinor: amount }, { accountId: wallet.ledger_account_id, currencyCode: reservation.currency_code, ledgerScope: reservation.ledger_scope, side: 'credit', amountMinor: amount }];
      const posted = await this.ledger.post({ actorUserId: wallet.user_id, idempotencyKey: this.idemKey(`wallet_${action}`, reservationId), transactionType: `wallet_${action}`, referenceType: 'wallet_reservation_action', referenceId: reservationId, description: `Wallet reservation ${action}`, currencyCode: reservation.currency_code, ledgerScope: reservation.ledger_scope, lines, walletProjection: action === 'capture' ? { walletId: wallet.id, balanceDelta: -amount, availableDelta: 0n } : { walletId: wallet.id, balanceDelta: 0n, availableDelta: amount } }, tx);
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `finance:wallet-${action}:${reservationId}`, aggregate_type: 'order', aggregate_id: reservation.reference_id, event_type: `finance.wallet.funds_${action === 'capture' ? 'captured' : 'released'}`, payload: { orderId: reservation.reference_id, reservationId, amountMinor: amount.toString(), currencyCode: reservation.currency_code, ledgerTransactionId: posted.id } } });
      await this.notifications.createInApp(tx, { userId: wallet.user_id, type: 'wallet_transaction', title: action === 'capture' ? 'Wallet payment captured' : 'Wallet reservation released', body: action === 'capture' ? `Wallet funds for order ${reservation.reference_id} were captured.` : `Reserved wallet funds for order ${reservation.reference_id} were released.`, refType: 'order', refId: reservation.reference_id, outboxEventId: event.id });
      if (action === 'capture') {
        const order = await tx.commerceOrders.findUniqueOrThrow({ where: { id: reservation.reference_id }, select: { order_number: true } });
        await this.issueReceipt(tx, reservation.reference_id, order.order_number, reservation.currency_code, amount);
      }
      return { ledgerTransactionId: posted.id, replayed: posted.replayed };
    };
    return dbTx ? execute(dbTx) : this.prisma.$transaction(execute, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  private async issueReceipt(tx: Prisma.TransactionClient, orderId: string, orderNumber: string, currencyCode: string, amountMinor: bigint) {
    const existing = await tx.commerceReceipts.findUnique({ where: { order_id: orderId }, select: { id: true } });
    if (existing) return existing;
    return tx.commerceReceipts.create({ data: { order_id: orderId, receipt_number: `R-${orderNumber}`, currency_code: currencyCode, amount_minor: amountMinor, issuer_snapshot: { name: 'SocialOne', document_type: 'payment_receipt' } } });
  }
}
