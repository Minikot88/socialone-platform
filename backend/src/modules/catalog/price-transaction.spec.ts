import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';
import { Prisma } from '../../generated/prisma/client.js';

const variantId = '00000000-0000-4000-8000-000000000001';
const productId = '00000000-0000-4000-8000-000000000002';
const actorId = '00000000-0000-4000-8000-000000000003';
const priceId = '00000000-0000-4000-8000-000000000004';
const input = { currency_code: 'THB', retail_minor: 2500, effective_from: '2026-01-01T00:00:00.000Z' };

function fixture() {
  type State = { prices: bigint[]; history: bigint[]; version: number; audit: string[] };
  let committed: State = { prices: [], history: [], version: 1, audit: [] };
  const lock = vi.fn();
  const failAudit = new Error('audit failed');
  let rejectAudit = false;
  let missing = false;
  let policyApproved = true;
  let ruleAmount = 2500n;
  let markup = false;
  let cost = '20.00';
  const prisma = {
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      const pending: State = { prices: [...committed.prices], history: [...committed.history], version: committed.version, audit: [...committed.audit] };
      const tx = {
        $queryRaw: async (sql: TemplateStringsArray, ...values: unknown[]) => {
          lock(sql.join('?'), values);
          return missing ? [] : [{ product_id: productId }];
        },
        catalogPrices: {
          findFirst: async () => null,
          create: async ({ data }: { data: { retail_minor: bigint } }) => {
            pending.prices.push(data.retail_minor);
            return { id: priceId, ...data };
          },
        },
        catalogProductVariants: { findUnique: async () => ({
          status: 'inactive', fromCatalogPricesVariantId: pending.prices.map(() => ({ id: priceId })),
          relatedProductId: { id: productId, status: 'draft', row_version: pending.version, market_id: productId, relatedMarketId: { currency_code: 'THB' }, fromCatalogProductCategoriesProductId: [] },
          fromIntegrationProviderMappingsInternalVariantId: markup ? [{ relatedProviderVariantId: {
            relatedProviderProductId: { relatedProviderAccountId: { provider_id: productId, status: 'active' } },
            fromIntegrationProviderPricesProviderVariantId: [{ cost_numeric: new Prisma.Decimal(cost), pricing_basis: 'provider_package_total', fresh_until: null }],
          } }] : [],
        }) },
        masterCurrencies: { findUnique: async () => ({ minor_unit: 2, active: true }) },
        catalogPricingRules: { findMany: async () => [{ id: priceId, market_id: productId, product_id: null, variant_id: null,
          priority: 1, rule_type: markup ? 'markup_rate' : 'fixed_price', rate: markup ? new Prisma.Decimal('25') : null, fixed_minor: ruleAmount, minimum_minor: 0n }] },
        catalogPriceHistory: { create: async ({ data }: { data: { new_minor: bigint } }) => { pending.history.push(data.new_minor); } },
        catalogProducts: { update: async () => { pending.version++; } },
        writeAudit: async (action: string) => {
          if (rejectAudit) throw failAudit;
          pending.audit.push(action);
        },
      };
      const result = await run(tx);
      committed = pending;
      return result;
    },
  };
  const audit = { record: async (event: { action: string }, tx: { writeAudit: (action: string) => Promise<void> }) => tx.writeAudit(event.action) };
  return {
    catalog: new CatalogService(prisma as never, audit as never, { get: (key: string) => key === 'CATALOG_PRICE_POLICY_APPROVED' && policyApproved } as never), lock, failAudit,
    state: () => committed, denyAudit: () => { rejectAudit = true; }, missingVariant: () => { missing = true; },
    approvePolicy: (value: boolean) => { policyApproved = value; }, setRuleAmount: (value: bigint) => { ruleAmount = value; },
    setMarkupCost: (value: string) => { markup = true; cost = value; },
  };
}

describe('catalog price transaction', () => {
  it('only previews and applies the first draft price under an approved policy', async () => {
    const f = fixture();
    f.approvePolicy(false);
    await expect(f.catalog.previewInitialPrice(variantId)).resolves.toEqual({ enabled: false });
    f.approvePolicy(true);
    f.setMarkupCost('20.00');
    const result = await f.catalog.previewInitialPrice(variantId);
    if (!result.enabled) throw new Error('expected proposal');
    expect(result.proposal).toMatchObject({ variant_id: variantId, product_id: productId, rule_type: 'markup_rate', retail_minor: '2500', row_version: 1 });
    expect(f.state().prices).toEqual([]);
    const apply = (extra = {}) => f.catalog.applyInitialPrice(variantId, { ...result.proposal, ...extra }, actorId);
    f.approvePolicy(false);
    await expect(apply()).rejects.toMatchObject({ status: 503 });
    f.approvePolicy(true);
    for (const edit of [{ product_id: actorId }, { rule_id: actorId }, { row_version: 2 }, { minor_unit: 3 }, { currency_code: 'USD' }, { retail_minor: '1' }]) {
      await expect(apply(edit)).rejects.toMatchObject({ status: 409 });
    }
    f.setMarkupCost('21.00');
    await expect(apply()).rejects.toMatchObject({ status: 409 });
    f.setMarkupCost('20.00');
    await expect(apply()).resolves.toMatchObject({ price_id: priceId, row_version: 2, retail_minor: '2500' });
    await expect(apply()).rejects.toMatchObject({ status: 409 });
    expect(f.state()).toEqual({ prices: [2500n], history: [2500n], version: 2, audit: ['catalog.price.set'] });
  });
  it('rejects changed fixed rules and rolls back initial price on failed audit', async () => {
    const f = fixture();
    const result = await f.catalog.previewInitialPrice(variantId);
    if (!result.enabled) throw new Error('expected proposal');
    f.setRuleAmount(2600n);
    await expect(f.catalog.applyInitialPrice(variantId, result.proposal, actorId)).rejects.toMatchObject({ status: 409 });
    f.setRuleAmount(2500n);
    f.denyAudit();
    await expect(f.catalog.applyInitialPrice(variantId, result.proposal, actorId)).rejects.toBe(f.failAudit);
    expect(f.state()).toEqual({ prices: [], history: [], version: 1, audit: [] });
  });
  it('rejects unapproved policy and prices that differ from the active rule', async () => {
    const f = fixture();
    f.approvePolicy(false);
    await expect(f.catalog.setPrice(variantId, input, actorId)).rejects.toBeInstanceOf(ServiceUnavailableException);
    f.approvePolicy(true);
    f.setRuleAmount(2600n);
    await expect(f.catalog.setPrice(variantId, input, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(f.state().prices).toEqual([]);
  });
  it('calculates markup from the stored provider cost and rejects fractional minor units', async () => {
    const f = fixture();
    f.setMarkupCost('20.00');
    await expect(f.catalog.setPrice(variantId, input, actorId)).resolves.toMatchObject({ retail_minor: '2500' });
    const invalid = fixture();
    invalid.setMarkupCost('20.001');
    await expect(invalid.catalog.setPrice(variantId, input, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(invalid.state().prices).toEqual([]);
  });
  it('locks the product and variant and commits price, history, version and audit together', async () => {
    const f = fixture();
    await expect(f.catalog.setPrice(variantId, input, actorId)).resolves.toMatchObject({ id: priceId, retail_minor: '2500' });
    expect(f.lock).toHaveBeenCalledWith(expect.stringContaining('FOR UPDATE OF p, v'), [variantId]);
    expect(f.state()).toEqual({ prices: [2500n], history: [2500n], version: 2, audit: ['catalog.price.set'] });
  });

  it('rolls back all changes if the audit fails', async () => {
    const f = fixture();
    f.denyAudit();
    await expect(f.catalog.setPrice(variantId, input, actorId)).rejects.toBe(f.failAudit);
    expect(f.state()).toEqual({ prices: [], history: [], version: 1, audit: [] });
  });

  it('does not write for an unknown variant', async () => {
    const f = fixture();
    f.missingVariant();
    await expect(f.catalog.setPrice(variantId, input, actorId)).rejects.toBeInstanceOf(NotFoundException);
    expect(f.state()).toEqual({ prices: [], history: [], version: 1, audit: [] });
  });
});
