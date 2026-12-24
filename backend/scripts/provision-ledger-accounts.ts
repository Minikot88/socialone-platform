import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { GLOBAL_LEDGER_ACCOUNTS, planLedgerAccountProvisioning } from '../src/modules/finance/ledger-account-provisioning.js';

const apply = process.argv.includes('--apply');
if (apply && process.env.SOCIALONE_LEDGER_PROVISIONING_APPROVED !== 'true') throw new Error('Provisioning is blocked until the owner approval flag is set in the local environment');

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const prisma = app.get(PrismaService);
  const currency = await prisma.masterCurrencies.findUnique({ where: { code: 'THB' }, select: { name: true, minor_unit: true, active: true } });
  if (currency && (currency.name !== 'Thai Baht' || currency.minor_unit !== 2 || !currency.active)) throw new Error('Existing THB currency metadata conflicts with the ledger policy; no writes made');
  const existing = await prisma.financeLedgerAccounts.findMany({ where: { code: { in: GLOBAL_LEDGER_ACCOUNTS.map((item) => item.code) }, currency_code: 'THB', ledger_scope: { in: ['test', 'live'] } }, select: { code: true, currency_code: true, ledger_scope: true, account_type: true, normal_side: true, status: true } });
  const plan = planLedgerAccountProvisioning(existing);
  const conflicts = plan.filter((item) => item.kind === 'conflict');
  if (conflicts.length) throw new Error('Existing ledger account metadata conflicts with the provisioning policy; no writes made');
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'read_only_plan', create_count: plan.filter((item) => item.kind === 'create').length, already_ready_count: plan.filter((item) => item.kind === 'already_ready').length, currency_reference: currency ? 'already_ready' : apply ? 'created' : 'create_required', currency: 'THB', minor_unit: 2, codes: [...new Set(plan.map((item) => item.code))], scopes: ['test', 'live'], opening_balances_created: false, ledger_transactions_created: false }));
  if (apply) {
    await prisma.$transaction(async (tx) => {
      if (!currency) await tx.masterCurrencies.create({ data: { code: 'THB', name: 'Thai Baht', minor_unit: 2, active: true } });
      for (const item of plan) if (item.kind === 'create') await tx.financeLedgerAccounts.upsert({ where: { code_currency_code_ledger_scope: { code: item.code, currency_code: item.currencyCode, ledger_scope: item.ledgerScope } }, create: { code: item.code, currency_code: item.currencyCode, ledger_scope: item.ledgerScope, account_type: item.accountType, normal_side: item.normalSide, status: 'active' }, update: {} });
    }, { isolationLevel: 'Serializable', maxWait: 3000, timeout: 10000 });
  }
} finally {
  await app.close();
}
