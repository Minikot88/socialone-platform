import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { parseMinor, requestDigest, assertRefundAllowed, walletReconciliationDifferences } from './finance-domain.js';
import { redactSensitiveText } from '../audit/audit.service.js';
import { isTransactionWriteConflict } from './finance-transaction-conflict.js';

export type PageQuery = { page?: number; pageSize?: number; q?: string };

function adminFinanceSearch(query?: string) {
  const term = query?.trim();
  if (!term) return undefined;
  const exactId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/iu.test(term) ? term.toLowerCase() : undefined;
  return { text: { contains: term.replace(/[\\%_]/gu, '\\$&'), mode: 'insensitive' as const }, exactId };
}

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async hasMfaSession(userId: string, sessionId: string): Promise<boolean> {
    return (await this.prisma.identityUserSessions.count({ where: { id: sessionId, user_id: userId, revoked_at: null, auth_strength: 'mfa' } })) === 1;
  }

  async provisionPermissionDefinitions(actorUserId: string, keys: readonly string[]) {
    return this.prisma.$transaction(async (tx) => {
      const rows = [];
      for (const key of keys) {
        const separator = key.lastIndexOf('.');
        rows.push(await tx.accessPermissions.upsert({ where: { key }, create: { key, resource: key.slice(0, separator), operation: key.slice(separator + 1), description: `Phase 06G Finance permission: ${key}` }, update: {} }));
      }
      await tx.auditEvents.create({ data: { actor_user_id: actorUserId, actor_type: 'user', action: 'finance.permissions.bootstrap', entity_schema: 'access', entity_type: 'permissions', outcome: 'success', reason: `count=${rows.length}`, role_snapshot: [] } });
      return { provisioned: rows.map((row) => row.key) };
    });
  }

  async walletsForUser(userId: string) {
    const rows = await this.prisma.financeWallets.findMany({
      where: { user_id: userId }, orderBy: { currency_code: 'asc' },
      select: { id: true, currency_code: true, ledger_scope: true, balance_minor: true, available_minor: true, status: true, row_version: true, created_at: true, updated_at: true },
    });
    return rows.map((row) => ({ ...row, balance_minor: row.balance_minor.toString(), available_minor: row.available_minor.toString(), reserved_minor: (row.balance_minor - row.available_minor).toString(), row_version: row.row_version.toString() }));
  }

  async walletHistory(userId: string, walletId: string, query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const wallet = await this.prisma.financeWallets.findFirst({ where: { id: walletId, user_id: userId }, select: { ledger_account_id: true } });
    if (!wallet) return null;
    const where = { relatedAccountId: { owner_user_id: userId }, account_id: wallet.ledger_account_id };
    const [rows, total] = await Promise.all([
      this.prisma.financeLedgerEntries.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ created_at: 'desc' }, { line_number: 'desc' }], select: { id: true, transaction_id: true, entry_side: true, amount_minor: true, currency_code: true, created_at: true, relatedTransactionId: { select: { transaction_type: true, reference_type: true, reference_id: true, description: true, posted_at: true } } } }),
      this.prisma.financeLedgerEntries.count({ where }),
    ]);
    return { data: rows.map((row) => ({ ...row, amount_minor: row.amount_minor.toString() })), total, page, pageSize };
  }

  paymentMethods() {
    return this.prisma.financePaymentMethods.findMany({ where: { status: 'enabled' }, orderBy: { name: 'asc' }, select: { id: true, code: true, name: true, method_type: true, currency_code: true } });
  }

  async paymentForUser(userId: string, paymentId: string) {
    const row = await this.prisma.financePaymentTransactions.findFirst({ where: { id: paymentId, relatedPaymentIntentId: { user_id: userId } }, select: { id: true, status: true, amount_minor: true, currency_code: true, verified_at: true, created_at: true, relatedPaymentIntentId: { select: { id: true, purpose: true, order_id: true, expires_at: true } }, relatedPaymentMethodId: { select: { code: true, name: true } } } });
    return row ? { ...row, amount_minor: row.amount_minor.toString() } : null;
  }

  async refundForUser(userId: string, refundId: string) {
    const row = await this.prisma.financeRefunds.findFirst({ where: { id: refundId, requested_by: userId }, select: { id: true, payment_transaction_id: true, order_id: true, amount_minor: true, currency_code: true, status: true, reason: true, completed_at: true, created_at: true } });
    return row ? { ...row, amount_minor: row.amount_minor.toString() } : null;
  }

  async requestRefund(userId: string, input: { paymentTransactionId: string; amountMinor: string; reason: string; idempotencyKey: string }) {
    let amount: bigint;
    try { amount = parseMinor(input.amountMinor); } catch { throw new BadRequestException('Invalid refund amount'); }
    const reason = redactSensitiveText(input.reason.trim());
    if (reason.length < 3 || reason.length > 500 || !/^[A-Za-z0-9_-]{16,128}$/u.test(input.idempotencyKey)) throw new BadRequestException('Invalid refund request');
    const digest = requestDigest({ paymentTransactionId: input.paymentTransactionId, amountMinor: input.amountMinor, reason });
    const idempotencyWhere = { principal_type_principal_id_operation_key: { principal_type: 'user', principal_id: userId, operation: 'finance.refund.request', key: input.idempotencyKey } };
    const findReplayRefund = (client: Pick<PrismaService, 'financeRefunds'>, id: string, keyId: string) => client.financeRefunds.findFirst({
      where: { id, requested_by: userId, payment_transaction_id: input.paymentTransactionId, idempotency_key_id: keyId },
      select: { id: true, amount_minor: true, currency_code: true, status: true, created_at: true },
    });
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.systemIdempotencyKeys.findUnique({ where: idempotencyWhere });
        if (existing) {
          if (!Buffer.from(existing.request_digest).equals(Buffer.from(digest))) throw new ConflictException('Idempotency key was used with a different request');
          if (!existing.result_id) throw new ConflictException('Refund request is still processing');
          const prior = await findReplayRefund(tx, existing.result_id, existing.id);
          if (!prior) throw new ConflictException('Previous refund result is unavailable');
          return { ...prior, amount_minor: prior.amount_minor.toString(), replayed: true };
        }
        const payment = await tx.financePaymentTransactions.findFirst({ where: { id: input.paymentTransactionId, relatedPaymentIntentId: { user_id: userId } }, select: { id: true, status: true, amount_minor: true, currency_code: true, verified_at: true, relatedPaymentIntentId: { select: { order_id: true } } } });
        if (!payment) throw new NotFoundException();
        await tx.$queryRaw`SELECT id FROM finance.payment_transactions WHERE id = ${payment.id}::uuid FOR UPDATE`;
        const totals = await tx.financeRefunds.aggregate({ where: { payment_transaction_id: payment.id, status: { in: ['requested', 'approved', 'processing', 'unknown', 'succeeded'] } }, _sum: { amount_minor: true } });
        const all = await tx.financeRefunds.findMany({ where: { payment_transaction_id: payment.id, status: { in: ['requested', 'approved', 'processing', 'unknown', 'succeeded'] } }, select: { amount_minor: true, status: true } });
        const completed = all.filter((refund) => refund.status === 'succeeded').reduce((sum, refund) => sum + refund.amount_minor, 0n);
        const pending = (totals._sum.amount_minor ?? 0n) - completed;
        try { assertRefundAllowed(payment.status, payment.verified_at, payment.amount_minor, completed, pending, amount); } catch { throw new BadRequestException('Payment is not eligible for this refund amount'); }
        const key = await tx.systemIdempotencyKeys.create({ data: { principal_type: 'user', principal_id: userId, operation: 'finance.refund.request', key: input.idempotencyKey, request_digest: Buffer.from(digest), result_type: 'finance.refund', expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });
        const refund = await tx.financeRefunds.create({ data: { payment_transaction_id: payment.id, order_id: payment.relatedPaymentIntentId.order_id, amount_minor: amount, currency_code: payment.currency_code, reason, requested_by: userId, idempotency_key_id: key.id } });
        await tx.systemIdempotencyKeys.update({ where: { id: key.id }, data: { result_id: refund.id, completed_at: new Date() } });
        await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: 'user', action: 'finance.refund.request', entity_schema: 'finance', entity_type: 'refunds', entity_id: refund.id, outcome: 'success', role_snapshot: [] } });
        return { id: refund.id, amount_minor: refund.amount_minor.toString(), currency_code: refund.currency_code, status: refund.status, created_at: refund.created_at, replayed: false };
      }, { isolationLevel: 'Serializable', maxWait: 3000, timeout: 8000 });
    } catch (error) {
      if (error instanceof ConflictException || error instanceof BadRequestException || error instanceof NotFoundException) throw error;
      if ((error as { code?: string })?.code === 'P2002' || isTransactionWriteConflict(error)) {
        const prior = await this.prisma.systemIdempotencyKeys.findUnique({ where: idempotencyWhere });
        if (prior) {
          if (!Buffer.from(prior.request_digest).equals(Buffer.from(digest))) throw new ConflictException('Idempotency key was used with a different request');
          if (prior.result_id) {
            const refund = await findReplayRefund(this.prisma, prior.result_id, prior.id);
            if (refund) return { ...refund, amount_minor: refund.amount_minor.toString(), replayed: true };
          }
        }
        throw new ConflictException('Refund request conflicted with another request; retry with the same idempotency key');
      }
      throw error;
    }
  }

  async decideRefund(actorUserId: string, refundId: string, decision: 'approved' | 'rejected', reason: string) {
    const safeReason = redactSensitiveText(reason.trim());
    if (safeReason.length < 3 || safeReason.length > 500) throw new BadRequestException('A decision reason is required');
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM finance.refunds WHERE id = ${refundId}::uuid FOR UPDATE`;
        const current = await tx.financeRefunds.findUnique({ where: { id: refundId }, select: { status: true } });
        if (!current) throw new NotFoundException();
        if (current.status !== 'requested') throw new ConflictException('Only requested refunds can be approved or rejected');
        const updated = await tx.financeRefunds.update({ where: { id: refundId }, data: { status: decision }, select: { id: true, status: true, updated_at: true } });
        const audit = await tx.auditEvents.create({ data: { actor_user_id: actorUserId, actor_type: 'user', action: `finance.refund.${decision}`, entity_schema: 'finance', entity_type: 'refunds', entity_id: refundId, outcome: 'success', reason: safeReason, role_snapshot: [] } });
        await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'status', before_redacted: current.status, after_redacted: decision, redaction_class: 'sensitive' } });
        return updated;
      }, { isolationLevel: 'Serializable', maxWait: 3000, timeout: 8000 });
    } catch (error) {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Refund decision conflicted with another update; refresh the refund');
      throw error;
    }
  }

  async adminWallets(query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const where = query.q ? { OR: [{ user_id: query.q }, { currency_code: { contains: query.q.toUpperCase() } }] } : {};
    const [data, total] = await Promise.all([
      this.prisma.financeWallets.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ created_at: 'desc' }, { id: 'asc' }], select: { id: true, user_id: true, currency_code: true, ledger_scope: true, balance_minor: true, available_minor: true, status: true, row_version: true, created_at: true, updated_at: true } }),
      this.prisma.financeWallets.count({ where }),
    ]);
    return { data: data.map((row) => ({ ...row, balance_minor: row.balance_minor.toString(), available_minor: row.available_minor.toString(), reserved_minor: (row.balance_minor - row.available_minor).toString(), row_version: row.row_version.toString() })), total, page, pageSize };
  }

  async adminWallet(walletId: string) {
    const row = await this.prisma.financeWallets.findUnique({ where: { id: walletId }, select: { id: true, user_id: true, currency_code: true, ledger_scope: true, balance_minor: true, available_minor: true, status: true, row_version: true, created_at: true, updated_at: true } });
    return row ? { ...row, balance_minor: row.balance_minor.toString(), available_minor: row.available_minor.toString(), reserved_minor: (row.balance_minor - row.available_minor).toString(), row_version: row.row_version.toString() } : null;
  }

  async setWalletStatus(actorUserId: string, walletId: string, status: 'active' | 'frozen', reason: string) {
    const safeReason = redactSensitiveText(reason.trim());
    if (safeReason.length < 3 || safeReason.length > 500) throw new BadRequestException('A reason is required');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM finance.wallets WHERE id = ${walletId}::uuid FOR UPDATE`;
      const before = await tx.financeWallets.findUnique({ where: { id: walletId }, select: { status: true, row_version: true } });
      if (!before) throw new NotFoundException();
      if (before.status === 'closed') throw new ConflictException('Closed wallets cannot be reactivated');
      const wallet = await tx.financeWallets.update({ where: { id: walletId }, data: { status, row_version: { increment: 1 } }, select: { id: true, status: true, row_version: true } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: actorUserId, actor_type: 'user', action: `finance.wallet.${status === 'frozen' ? 'freeze' : 'unfreeze'}`, entity_schema: 'finance', entity_type: 'wallets', entity_id: wallet.id, outcome: 'success', reason: safeReason, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'status', before_redacted: before.status, after_redacted: status, redaction_class: 'sensitive' } });
      return { ...wallet, row_version: wallet.row_version.toString() };
    }, { isolationLevel: 'Serializable', maxWait: 3000, timeout: 8000 }).catch((error: unknown) => {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Wallet status conflicted with another update; refresh the wallet');
      throw error;
    });
  }

  async adminPayments(query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const where = query.q ? { OR: [{ external_transaction_id: { contains: query.q, mode: 'insensitive' as const } }, { provider_reference: { contains: query.q, mode: 'insensitive' as const } }] } : {};
    const [data, total] = await Promise.all([
      this.prisma.financePaymentTransactions.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, payment_intent_id: true, status: true, amount_minor: true, currency_code: true, verified_at: true, created_at: true } }),
      this.prisma.financePaymentTransactions.count({ where }),
    ]);
    return { data: data.map((row) => ({ ...row, amount_minor: row.amount_minor.toString() })), total, page, pageSize };
  }

  async paymentReadiness() {
    const enabledMethods = await this.prisma.financePaymentMethods.count({ where: { status: 'enabled' } });
    return { available: false, enabledMethodCount: enabledMethods, reason: 'No verified payment provider adapter is configured' };
  }

  walletFundingReadiness() { return { available: false, reason: 'No verified payment provider adapter or clearing-account policy is configured' }; }
  walletReservationReadiness() { return { available: false, reason: 'Internal reserve/capture/release logic is implemented; required logical ledger account records must be provisioned and PostgreSQL concurrency behavior verified before use' }; }

  async paymentsForUser(userId: string, query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = { relatedPaymentIntentId: { user_id: userId } };
    const [data, total] = await Promise.all([
      this.prisma.financePaymentTransactions.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, status: true, amount_minor: true, currency_code: true, verified_at: true, created_at: true, relatedPaymentIntentId: { select: { id: true, purpose: true, order_id: true } }, relatedPaymentMethodId: { select: { code: true, name: true } } } }),
      this.prisma.financePaymentTransactions.count({ where }),
    ]);
    return { data: data.map((item) => ({ ...item, amount_minor: item.amount_minor.toString() })), total, page, pageSize };
  }

  async refundsForUser(userId: string, query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = { requested_by: userId };
    const [data, total] = await Promise.all([
      this.prisma.financeRefunds.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, payment_transaction_id: true, order_id: true, amount_minor: true, currency_code: true, status: true, reason: true, completed_at: true, created_at: true } }),
      this.prisma.financeRefunds.count({ where }),
    ]);
    return { data: data.map((item) => ({ ...item, amount_minor: item.amount_minor.toString() })), total, page, pageSize };
  }

  async adminLedger(query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const search = adminFinanceSearch(query.q);
    const where: Prisma.FinanceLedgerTransactionsWhereInput = search ? {
      OR: [
        { transaction_number: search.text }, { transaction_type: search.text }, { status: search.text }, { currency_code: search.text },
        ...(search.exactId ? [{ id: search.exactId }, { reference_id: search.exactId }] : []),
      ],
    } : {};
    const [data, total] = await Promise.all([
      this.prisma.financeLedgerTransactions.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ created_at: 'desc' }, { id: 'asc' }], select: { id: true, transaction_number: true, transaction_type: true, currency_code: true, ledger_scope: true, status: true, reference_type: true, reference_id: true, description: true, reversal_of_id: true, posted_at: true, created_at: true, fromFinanceLedgerEntriesTransactionId: { select: { account_id: true, entry_side: true, amount_minor: true, line_number: true } } } }),
      this.prisma.financeLedgerTransactions.count({ where }),
    ]);
    return { data: data.map((row) => ({ ...row, fromFinanceLedgerEntriesTransactionId: row.fromFinanceLedgerEntriesTransactionId.map((line) => ({ ...line, amount_minor: line.amount_minor.toString() })) })), total, page, pageSize };
  }

  async adminRefunds(query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const search = adminFinanceSearch(query.q);
    const where: Prisma.FinanceRefundsWhereInput = search ? {
      OR: [
        { status: search.text }, { currency_code: search.text },
        ...(search.exactId ? [
          { id: search.exactId }, { order_id: search.exactId },
          { payment_transaction_id: search.exactId }, { requested_by: search.exactId },
        ] : []),
      ],
    } : {};
    const [data, total] = await Promise.all([
      this.prisma.financeRefunds.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ created_at: 'desc' }, { id: 'asc' }], select: { id: true, payment_transaction_id: true, order_id: true, amount_minor: true, currency_code: true, status: true, reason: true, requested_by: true, created_at: true, completed_at: true } }),
      this.prisma.financeRefunds.count({ where }),
    ]);
    return { data: data.map((row) => ({ ...row, amount_minor: row.amount_minor.toString() })), total, page, pageSize };
  }

  async reconciliationRuns(query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    const [data, total] = await Promise.all([
      this.prisma.financeReconciliationRuns.findMany({ skip: (page - 1) * pageSize, take: pageSize, orderBy: { started_at: 'desc' }, select: { id: true, scope: true, started_at: true, finished_at: true, status: true, source_reference: true, summary: true, created_at: true } }),
      this.prisma.financeReconciliationRuns.count(),
    ]);
    return { data, total, page, pageSize };
  }

  async runInternalReconciliation(actorUserId: string, scope: 'wallet' | 'ledger' | 'payment') {
    const run = await this.prisma.financeReconciliationRuns.create({ data: { scope, status: 'running', summary: { mode: 'internal_read_only_comparison' } } });
    try {
      return await this.prisma.$transaction(async (tx) => {
        const accounts = scope === 'wallet' || scope === 'ledger' ? await tx.financeLedgerAccounts.findMany({ select: { id: true, currency_code: true, ledger_scope: true, normal_side: true, status: true, fromFinanceWalletsLedgerAccountId: { select: { id: true, user_id: true, balance_minor: true, available_minor: true, currency_code: true, ledger_scope: true, status: true } } } }) : [];
        const grouped = scope === 'wallet' || scope === 'ledger' ? await tx.financeLedgerEntries.groupBy({ by: ['account_id', 'entry_side'], where: { relatedTransactionId: { status: 'posted' } }, _sum: { amount_minor: true } }) : [];
        const reserveRows = scope === 'wallet' ? await tx.$queryRaw<Array<{ wallet_id: string; reserved_minor: bigint }>>`SELECT w.id AS wallet_id, COALESCE(SUM(e.amount_minor), 0)::bigint AS reserved_minor FROM finance.wallets w JOIN finance.ledger_entries e ON e.account_id = w.ledger_account_id JOIN finance.ledger_transactions reserve ON reserve.id = e.transaction_id LEFT JOIN finance.ledger_transactions terminal ON terminal.reference_type = 'wallet_reservation_action' AND terminal.reference_id = reserve.id AND terminal.transaction_type IN ('wallet_capture','wallet_release') AND terminal.status = 'posted' LEFT JOIN finance.ledger_transactions terminal_reversal ON terminal_reversal.reversal_of_id = terminal.id AND terminal_reversal.status = 'posted' LEFT JOIN finance.ledger_transactions reserve_reversal ON reserve_reversal.reversal_of_id = reserve.id AND reserve_reversal.status = 'posted' WHERE reserve.transaction_type = 'wallet_reserve' AND reserve.status = 'posted' AND e.entry_side = 'debit' AND reserve_reversal.id IS NULL AND (terminal.id IS NULL OR terminal_reversal.id IS NOT NULL) GROUP BY w.id` : [];
        const reservedByWallet = new Map(reserveRows.map((row) => [row.wallet_id, row.reserved_minor]));
        const totals = new Map<string, { debit: bigint; credit: bigint }>();
        for (const row of grouped) {
          const current = totals.get(row.account_id) ?? { debit: 0n, credit: 0n };
          if (row.entry_side === 'debit') current.debit = row._sum.amount_minor ?? 0n;
          if (row.entry_side === 'credit') current.credit = row._sum.amount_minor ?? 0n;
          totals.set(row.account_id, current);
        }
        const discrepancies: Array<{ entity_type: string; entity_id: string; difference_minor: bigint; currency_code: string }> = [];
        for (const account of accounts) {
          const total = totals.get(account.id) ?? { debit: 0n, credit: 0n };
          const ledgerBalance = account.normal_side === 'debit' ? total.debit - total.credit : total.credit - total.debit;
          if (scope === 'wallet' && account.fromFinanceWalletsLedgerAccountId) {
            const wallet = account.fromFinanceWalletsLedgerAccountId;
            const outstandingReserved = reservedByWallet.get(wallet.id) ?? 0n;
            const difference = walletReconciliationDifferences(wallet.balance_minor, wallet.available_minor, ledgerBalance, outstandingReserved);
            if (difference.balanceDifferenceMinor !== 0n) discrepancies.push({ entity_type: 'wallet_balance', entity_id: wallet.id, difference_minor: difference.balanceDifferenceMinor, currency_code: wallet.currency_code });
            if (difference.availableDifferenceMinor !== 0n) discrepancies.push({ entity_type: 'wallet_available', entity_id: wallet.id, difference_minor: difference.availableDifferenceMinor, currency_code: wallet.currency_code });
          }
          if (scope === 'ledger' && account.status === 'active' && ledgerBalance < 0n) discrepancies.push({ entity_type: 'ledger_account', entity_id: account.id, difference_minor: ledgerBalance, currency_code: account.currency_code });
        }
        let paymentsChecked = 0; let refundsChecked = 0;
        if (scope === 'payment') {
          const payments = await tx.financePaymentTransactions.findMany({ select: { id: true, status: true, verified_at: true, amount_minor: true, currency_code: true, ledger_transaction_id: true, relatedPaymentIntentId: { select: { purpose: true } }, relatedLedgerTransactionId: { select: { id: true, status: true, transaction_type: true, reference_type: true, reference_id: true, currency_code: true, fromFinanceLedgerEntriesTransactionId: { select: { amount_minor: true, entry_side: true, currency_code: true } } } } } });
          paymentsChecked = payments.length;
          for (const payment of payments) {
            if (payment.status !== 'settled' || !payment.verified_at || payment.relatedPaymentIntentId.purpose !== 'wallet_funding') continue;
            const ledger = payment.relatedLedgerTransactionId;
            const postedAmount = ledger?.fromFinanceLedgerEntriesTransactionId.filter((entry) => entry.entry_side === 'debit' && entry.currency_code === payment.currency_code).reduce((sum, entry) => sum + entry.amount_minor, 0n) ?? 0n;
            if (!ledger || ledger.id !== payment.ledger_transaction_id || ledger.status !== 'posted' || ledger.transaction_type !== 'wallet_funding' || ledger.reference_type !== 'payment_transaction' || ledger.reference_id !== payment.id || ledger.currency_code !== payment.currency_code || postedAmount !== payment.amount_minor) discrepancies.push({ entity_type: 'payment_transaction', entity_id: payment.id, difference_minor: payment.amount_minor - postedAmount, currency_code: payment.currency_code });
          }
          const refunds = await tx.financeRefunds.findMany({ where: { status: 'succeeded', order_id: { not: null } }, select: { id: true, amount_minor: true, currency_code: true, ledger_transaction_id: true, relatedLedgerTransactionId: { select: { id: true, status: true, transaction_type: true, reference_type: true, reference_id: true, currency_code: true, fromFinanceLedgerEntriesTransactionId: { select: { amount_minor: true, entry_side: true, currency_code: true } } } } } });
          refundsChecked = refunds.length;
          for (const refund of refunds) {
            const ledger = refund.relatedLedgerTransactionId;
            const postedAmount = ledger?.fromFinanceLedgerEntriesTransactionId.filter((entry) => entry.entry_side === 'credit' && entry.currency_code === refund.currency_code).reduce((sum, entry) => sum + entry.amount_minor, 0n) ?? 0n;
            if (!ledger || ledger.id !== refund.ledger_transaction_id || ledger.status !== 'posted' || ledger.transaction_type !== 'wallet_order_refund' || ledger.reference_type !== 'refund' || ledger.reference_id !== refund.id || ledger.currency_code !== refund.currency_code || postedAmount !== refund.amount_minor) discrepancies.push({ entity_type: 'refund', entity_id: refund.id, difference_minor: refund.amount_minor - postedAmount, currency_code: refund.currency_code });
          }
        }
        if (discrepancies.length) await tx.financeReconciliationItems.createMany({ data: discrepancies.map((item) => ({ run_id: run.id, entity_type: item.entity_type, entity_id: item.entity_id, difference_minor: item.difference_minor, currency_code: item.currency_code, status: 'open' })) });
        const finished = await tx.financeReconciliationRuns.update({ where: { id: run.id }, data: { status: 'completed', finished_at: new Date(), summary: { mode: 'internal_read_only_comparison', checked_accounts: accounts.length, payments_checked: paymentsChecked, refunds_checked: refundsChecked, discrepancies: discrepancies.length, auto_adjusted: false } }, select: { id: true, scope: true, status: true, started_at: true, finished_at: true, summary: true } });
        await tx.auditEvents.create({ data: { actor_user_id: actorUserId, actor_type: 'user', action: 'finance.reconciliation.run', entity_schema: 'finance', entity_type: 'reconciliation_runs', entity_id: run.id, outcome: 'success', reason: `scope=${scope}; discrepancies=${discrepancies.length}; auto_adjusted=false`, role_snapshot: [] } });
        return finished;
      }, { isolationLevel: 'RepeatableRead', maxWait: 3000, timeout: 15000 });
    } catch (error) {
      // The comparison transaction has rolled back or its commit outcome is unknown.
      await this.prisma.financeReconciliationRuns.updateMany({
        where: { id: run.id, status: 'running' },
        data: { status: 'failed', finished_at: new Date(), summary: { mode: 'internal_read_only_comparison', error: 'reconciliation_failed' } },
      }).catch(() => undefined);
      throw error;
    }
  }

  async reconciliationItems(runId: string, query: PageQuery) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = { run_id: runId };
    const [data, total] = await Promise.all([
      this.prisma.financeReconciliationItems.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'asc' }, select: { id: true, entity_type: true, entity_id: true, external_reference: true, difference_minor: true, currency_code: true, status: true, created_at: true } }),
      this.prisma.financeReconciliationItems.count({ where }),
    ]);
    return { data: data.map((item) => ({ ...item, difference_minor: item.difference_minor?.toString() ?? null })), total, page, pageSize };
  }
}
