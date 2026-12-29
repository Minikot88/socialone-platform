import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { ConfigService } from '@nestjs/config';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService } from './catalog.service.js';

const ruleId = '00000000-0000-4000-8000-000000000010';
const marketId = '00000000-0000-4000-8000-000000000011';
const actorId = '00000000-0000-4000-8000-000000000012';
const requestId = '00000000-0000-4000-8000-000000000013';
const input = { market_id: marketId, currency_code: 'THB', rule_type: 'markup_fixed', fixed_minor: 25, active: false };

function fixture(initialActive?: boolean) {
  type Storage = { rule?: { id: string; active: boolean }; events: unknown[] };
  let committed: Storage = {
    rule: initialActive === undefined ? undefined : { id: ruleId, active: initialActive },
    events: [],
  };
  const auditError = new Error('isolated audit write failure');
  const auditWrite = vi.fn();
  let publishedCount = 0;
  const model = (storage: Storage) => ({
    catalogProducts: { count: async () => publishedCount },
    $queryRaw: async (_sql: TemplateStringsArray, ...values: unknown[]) => {
      storage.rule = { id: ruleId, active: values[9] as boolean };
      return [{ id: ruleId, market_id: values[0], product_id: values[1], variant_id: values[2], currency_code: values[3],
        rule_type: values[4], rate: values[5], fixed_minor: values[6], minimum_minor: values[7], priority: values[8], active: values[9] }];
    },
    catalogPricingRules: {
      create: async ({ data }: { data: { active: boolean; fixed_minor: bigint; minimum_minor: bigint } }) => {
        storage.rule = { id: ruleId, active: data.active };
        return { ...data, ...storage.rule };
      },
      update: async ({ data }: { data: { active: boolean } }) => {
        if (!storage.rule) throw new Error('Missing fixture rule');
        storage.rule = { ...storage.rule, ...data };
        return storage.rule;
      },
      findUnique: async ({ where }: { where: { id: string } }) => storage.rule?.id === where.id
        ? { ...storage.rule, market_id: marketId, product_id: null, variant_id: null } : null,
      updateMany: async ({ where, data }: { where: { id: string; active?: boolean }; data: { active: boolean } }) => {
        if (storage.rule?.id !== where.id) return { count: 0 };
        if (where.active !== undefined && storage.rule.active !== where.active) return { count: 0 };
        storage.rule = { ...storage.rule, ...data };
        return { count: 1 };
      },
    },
    auditEvents: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        auditWrite(data);
        storage.events.push(data);
        return { id: ruleId };
      },
    },
  });
  const prisma = {
    ...model(committed),
    $transaction: async (run: (tx: ReturnType<typeof model>) => Promise<unknown>) => {
      const pending: Storage = { rule: committed.rule && { ...committed.rule }, events: [...committed.events] };
      const result = await run(model(pending));
      committed = pending;
      return result;
    },
  } as unknown as PrismaService;
  const catalogs = new CatalogService(prisma, new AuditService(prisma));
  return { catalogs, auditWrite, auditError, stored: () => committed, setPublishedCount: (count: number) => { publishedCount = count; } };
}

describe('pricing rule transactions', () => {
  it('requires the owner-approved pricing policy before activating rules', async () => {
    const created = fixture();
    await expect(created.catalogs.createPricingRule({ ...input, active: true }, actorId)).rejects.toMatchObject({ status: 503 });
    expect(created.stored()).toEqual({ rule: undefined, events: [] });
    const existing = fixture(false);
    await expect(existing.catalogs.setPricingRuleStatus(ruleId, { active: true }, actorId)).rejects.toMatchObject({ status: 503 });
    expect(existing.stored()).toEqual({ rule: { id: ruleId, active: false }, events: [] });
  });
  it('does not change active pricing for published products', async () => {
    const f = fixture(true);
    f.setPublishedCount(1);
    await expect(f.catalogs.setPricingRuleStatus(ruleId, { active: false }, actorId)).rejects.toMatchObject({ status: 409 });
    await expect(f.catalogs.createPricingRule({ ...input, active: true }, actorId)).rejects.toMatchObject({ status: 409 });
    expect(f.stored().events).toEqual([]);
  });
  it('keeps expanded scopes disabled until the verified migration is enabled', async () => {
    const { catalogs } = fixture();
    for (const scope of [{ global_scope: true }, { provider_id: marketId }, { category_id: marketId }]) {
      await expect(catalogs.createPricingRule({ ...scope, currency_code: 'THB', rule_type: 'markup_fixed', fixed_minor: 25 }, actorId)).rejects.toMatchObject({ status: 503 });
    }
    await expect(catalogs.createPricingRule({ ...input, global_scope: true }, actorId)).rejects.toThrow();
  });

  it('creates explicitly scoped draft rules when the expanded schema is enabled', async () => {
    const create = vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...data, id: ruleId }));
    const prisma = { $transaction: async (run: (tx: unknown) => Promise<unknown>) => run({ catalogPricingRules: { create } }) } as unknown as PrismaService;
    const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService;
    const config = { get: () => true } as unknown as ConfigService;
    const catalogs = new CatalogService(prisma, audit, config);
    for (const scope of [{ global_scope: true }, { provider_id: marketId }, { category_id: marketId }]) {
      const result = await catalogs.createPricingRule({ ...scope, currency_code: 'THB', rule_type: 'markup_fixed', fixed_minor: 25 }, actorId);
      expect(result).toMatchObject({ ...scope, active: false, fixed_minor: '25' });
      expect(create).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining(scope) }));
    }
    expect(audit.record).toHaveBeenCalledTimes(3);
  });
  it('rolls back a new rule on audit failure and writes an exact audited rule on retry', async () => {
    const { catalogs, auditWrite, auditError, stored } = fixture();
    auditWrite.mockImplementationOnce(() => { throw auditError; });
    await expect(catalogs.createPricingRule(input, actorId, requestId)).rejects.toBe(auditError);
    expect(stored()).toEqual({ rule: undefined, events: [] });

    await expect(catalogs.createPricingRule(input, actorId, requestId)).resolves.toMatchObject({
      id: ruleId, active: false, fixed_minor: '25', minimum_minor: '0',
    });
    expect(stored().rule).toEqual({ id: ruleId, active: false });
    expect(stored().events).toEqual([expect.objectContaining({
      actor_user_id: actorId, action: 'catalog.pricing_rule.create',
      entity_id: ruleId, outcome: 'success', request_id: requestId,
    })]);
  });

  it('preserves a rule status on audit failure and records the successful transition', async () => {
    const { catalogs, auditWrite, auditError, stored } = fixture(true);
    auditWrite.mockImplementationOnce(() => { throw auditError; });
    await expect(catalogs.setPricingRuleStatus(ruleId, { active: false }, actorId)).rejects.toBe(auditError);
    expect(stored()).toEqual({ rule: { id: ruleId, active: true }, events: [] });

    await expect(catalogs.setPricingRuleStatus(ruleId, { active: false }, actorId)).resolves.toEqual({ id: ruleId, active: false });
    expect(stored().events).toEqual([expect.objectContaining({ action: 'catalog.pricing_rule.disable', entity_id: ruleId })]);
  });

  it('rejects invalid scope and reports a missing rule without an audit write', async () => {
    const { catalogs, auditWrite } = fixture();
    await expect(catalogs.createPricingRule({ ...input, product_id: ruleId }, actorId)).rejects.toThrow();
    await expect(catalogs.setPricingRuleStatus(ruleId, { active: true }, actorId)).rejects.toMatchObject({ status: 404 });
    expect(auditWrite).not.toHaveBeenCalled();
  });

  it('returns the existing status without a second audit when an accepted transition is retried', async () => {
    const { catalogs, stored } = fixture(true);
    const expected = { id: ruleId, active: false };
    await expect(catalogs.setPricingRuleStatus(ruleId, { active: false }, actorId)).resolves.toEqual(expected);
    await expect(catalogs.setPricingRuleStatus(ruleId, { active: false }, actorId)).resolves.toEqual(expected);
    expect(stored().events).toEqual([expect.objectContaining({ action: 'catalog.pricing_rule.disable', entity_id: ruleId })]);
  });
});
