import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { redactSensitiveText } from '../audit/audit.service.js';
import { isTransactionWriteConflict } from './finance-transaction-conflict.js';
import { accountBalanceDelta, assertSufficientBalance, MAX_DATABASE_BIGINT, requestDigest, reversalWalletProjection, validateLedgerLines, type LedgerLine } from './finance-domain.js';

type PostLedgerInput = {
  actorUserId: string;
  idempotencyKey: string;
  transactionType: string;
  referenceType: string;
  referenceId: string;
  description: string;
  currencyCode: string;
  ledgerScope: string;
  lines: LedgerLine[];
  reversalOfId?: string;
  walletProjection?: { walletId: string; balanceDelta: bigint; availableDelta: bigint };
};

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async post(input: PostLedgerInput, dbTx?: Prisma.TransactionClient) {
    validateLedgerLines(input.lines, input.currencyCode, input.ledgerScope);
    const ids = [...new Set(input.lines.map((line) => line.accountId))].sort();
    if (ids.length !== input.lines.length) throw new ConflictException('Ledger posting must use a distinct account per line');
    const digest = Buffer.from(requestDigest({ ...input, lines: input.lines.map((line) => ({ ...line, amountMinor: line.amountMinor.toString() })) }));
    const execute = async (tx: Prisma.TransactionClient) => {
      await tx.$queryRaw`SELECT id FROM finance.ledger_accounts WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR UPDATE`;
      const accounts = await tx.financeLedgerAccounts.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, currency_code: true, ledger_scope: true, normal_side: true, fromFinanceWalletsLedgerAccountId: { select: { id: true, status: true, balance_minor: true, available_minor: true } } } });
      if (accounts.length !== ids.length || accounts.some((account) => account.status !== 'active' || account.currency_code !== input.currencyCode || account.ledger_scope !== input.ledgerScope)) throw new ConflictException('Ledger accounts are unavailable or incompatible');
      const walletIds = [...new Set([...accounts.flatMap((account) => account.fromFinanceWalletsLedgerAccountId ? [account.fromFinanceWalletsLedgerAccountId.id] : []), ...(input.walletProjection ? [input.walletProjection.walletId] : [])])].sort();
      if (walletIds.length) await tx.$queryRaw`SELECT id FROM finance.wallets WHERE id IN (${Prisma.join(walletIds.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR UPDATE`;
      const walletRows = walletIds.length ? await tx.financeWallets.findMany({ where: { id: { in: walletIds } }, select: { id: true, status: true, balance_minor: true, available_minor: true } }) : [];
      const walletById = new Map(walletRows.map((wallet) => [wallet.id, wallet]));
      const prior = await tx.systemIdempotencyKeys.findUnique({ where: { principal_type_principal_id_operation_key: { principal_type: 'user', principal_id: input.actorUserId, operation: 'finance.ledger.post', key: input.idempotencyKey } } });
      if (prior) {
        if (!Buffer.from(prior.request_digest).equals(digest)) throw new ConflictException('Idempotency key was used with a different request');
        if (!prior.result_id) throw new ConflictException('Ledger request is still processing');
        const result = await tx.financeLedgerTransactions.findUnique({ where: { id: prior.result_id }, select: { id: true, transaction_number: true, status: true, posted_at: true } });
        if (!result) throw new ConflictException('Previous ledger result is unavailable');
        return { ...result, replayed: true };
      }
      const key = await tx.systemIdempotencyKeys.create({ data: { principal_type: 'user', principal_id: input.actorUserId, operation: 'finance.ledger.post', key: input.idempotencyKey, request_digest: digest, result_type: 'finance.ledger_transaction', expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });
      const transaction = await tx.financeLedgerTransactions.create({ data: { transaction_number: `LED-${randomUUID()}`, idempotency_key_id: key.id, transaction_type: input.transactionType, currency_code: input.currencyCode, ledger_scope: input.ledgerScope, status: 'draft', reference_type: input.referenceType, reference_id: input.referenceId, description: input.description, actor_user_id: input.actorUserId, reversal_of_id: input.reversalOfId } });
      await tx.financeLedgerEntries.createMany({ data: input.lines.map((line, index) => ({ transaction_id: transaction.id, account_id: line.accountId, entry_side: line.side, amount_minor: line.amountMinor, currency_code: line.currencyCode, line_number: index + 1 })) });
      for (const account of accounts) {
        const linkedWallet = account.fromFinanceWalletsLedgerAccountId;
        if (!linkedWallet) continue;
        if (input.walletProjection?.walletId === linkedWallet.id) continue;
        const wallet = walletById.get(linkedWallet.id);
        if (!wallet) throw new ConflictException('Wallet account is inconsistent');
        const delta = input.lines.filter((line) => line.accountId === account.id).reduce((sum, line) => sum + accountBalanceDelta(line.side, line.amountMinor, account.normal_side as 'debit' | 'credit'), 0n);
        if (delta < 0n) {
          if (wallet.status !== 'active') throw new ConflictException('Frozen wallet cannot be debited');
          assertSufficientBalance(wallet.available_minor, -delta);
        }
        if (wallet.balance_minor + delta < 0n || wallet.balance_minor + delta > MAX_DATABASE_BIGINT || wallet.available_minor + delta < 0n || wallet.available_minor + delta > MAX_DATABASE_BIGINT) throw new ConflictException('Wallet projection would exceed its supported range');
        await tx.financeWallets.update({ where: { id: wallet.id }, data: { balance_minor: { increment: delta }, available_minor: { increment: delta }, row_version: { increment: 1 } } });
      }
      if (input.walletProjection) {
        const wallet = walletById.get(input.walletProjection.walletId);
        if (!wallet) throw new ConflictException('Wallet account is inconsistent');
        if (input.walletProjection.availableDelta < 0n) {
          if (wallet.status !== 'active') throw new ConflictException('Frozen wallet cannot be debited');
          assertSufficientBalance(wallet.available_minor, -input.walletProjection.availableDelta);
        }
        const balanceAfter = wallet.balance_minor + input.walletProjection.balanceDelta;
        const availableAfter = wallet.available_minor + input.walletProjection.availableDelta;
        if (balanceAfter < 0n || balanceAfter > MAX_DATABASE_BIGINT || availableAfter < 0n || availableAfter > balanceAfter) throw new ConflictException('Wallet projection would exceed its supported range');
        await tx.financeWallets.update({ where: { id: wallet.id }, data: { balance_minor: { increment: input.walletProjection.balanceDelta }, available_minor: { increment: input.walletProjection.availableDelta }, row_version: { increment: 1 } } });
      }
      const posted = await tx.financeLedgerTransactions.update({ where: { id: transaction.id }, data: { status: 'posted', posted_at: new Date() }, select: { id: true, transaction_number: true, status: true, posted_at: true } });
      await tx.systemIdempotencyKeys.update({ where: { id: key.id }, data: { result_id: posted.id, completed_at: new Date() } });
      await tx.auditEvents.create({ data: { actor_user_id: input.actorUserId, actor_type: 'system', action: 'finance.ledger.post', entity_schema: 'finance', entity_type: 'ledger_transactions', entity_id: posted.id, outcome: 'success', role_snapshot: [] } });
      return { ...posted, replayed: false };
    };
    return dbTx ? execute(dbTx) : this.prisma.$transaction(execute, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async reverse(actorUserId: string, transactionId: string, idempotencyKey: string, reason: string) {
    const safeReason = redactSensitiveText(reason.trim());
    if (!safeReason || safeReason.length > 500) throw new ConflictException('A reversal reason is required');
    return this.prisma.$transaction(async (tx) => {
      const header = await tx.financeLedgerTransactions.findUnique({ where: { id: transactionId }, select: { transaction_type: true, reference_id: true } });
      if (header?.transaction_type === 'wallet_capture' || header?.transaction_type === 'wallet_release') await tx.$queryRaw`SELECT id FROM finance.ledger_transactions WHERE id = ${header.reference_id}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM finance.ledger_transactions WHERE id = ${transactionId}::uuid FOR UPDATE`;
      const original = await tx.financeLedgerTransactions.findUnique({ where: { id: transactionId }, include: { fromFinanceLedgerEntriesTransactionId: { orderBy: { line_number: 'asc' }, include: { relatedAccountId: { select: { fromFinanceWalletsLedgerAccountId: { select: { id: true } } } } } } } });
      if (!original || original.status !== 'posted' || original.reversal_of_id) throw new NotFoundException('Posted transaction not found');
      if (original.transaction_type === 'wallet_reserve') {
        const closed = await tx.financeLedgerTransactions.findFirst({ where: { reference_type: 'wallet_reservation_action', reference_id: original.id, transaction_type: { in: ['wallet_capture', 'wallet_release'] }, status: 'posted' }, select: { id: true } });
        if (closed) throw new ConflictException('A closed reservation must be corrected through its terminal transaction');
      }
      let walletProjection: PostLedgerInput['walletProjection'];
      let walletEntry = original.fromFinanceLedgerEntriesTransactionId.find((entry) => entry.relatedAccountId.fromFinanceWalletsLedgerAccountId);
      if (original.transaction_type === 'wallet_capture') {
        const reservation = await tx.financeLedgerTransactions.findUnique({ where: { id: original.reference_id }, include: { fromFinanceLedgerEntriesTransactionId: { include: { relatedAccountId: { select: { fromFinanceWalletsLedgerAccountId: { select: { id: true } } } } } } } });
        walletEntry = reservation?.fromFinanceLedgerEntriesTransactionId.find((entry) => entry.relatedAccountId.fromFinanceWalletsLedgerAccountId);
      }
      if (walletEntry?.relatedAccountId.fromFinanceWalletsLedgerAccountId) walletProjection = reversalWalletProjection(original.transaction_type, walletEntry.relatedAccountId.fromFinanceWalletsLedgerAccountId.id, walletEntry.amount_minor);
      return this.post({ actorUserId, idempotencyKey, transactionType: 'reversal', referenceType: 'ledger_transaction', referenceId: original.id, reversalOfId: original.id, description: safeReason, currencyCode: original.currency_code, ledgerScope: original.ledger_scope, lines: original.fromFinanceLedgerEntriesTransactionId.map((entry) => ({ accountId: entry.account_id, currencyCode: entry.currency_code, ledgerScope: original.ledger_scope, side: entry.entry_side === 'debit' ? 'credit' : 'debit', amountMinor: entry.amount_minor })), ...(walletProjection ? { walletProjection } : {}) }, tx);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 12000 }).catch((error: unknown) => {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Ledger reversal conflicted with another update; refresh and retry with the same idempotency key');
      throw error;
    });
  }
}
