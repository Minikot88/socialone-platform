import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { IntegrationAdminService } from './integration-admin.service.js';

type Projection = { [key: string]: true | { select: Projection } };
type Row = Record<string, unknown>;

function selectRow(row: Row, select: Projection): Row {
  return Object.fromEntries(Object.entries(select).map(([field, access]) => [
    field,
    access === true ? row[field] : selectRow(row[field] as Row, access.select),
  ]));
}

function testService(model: 'integrationProviderSyncRuns' | 'integrationProviderMappings', rows: Row[]) {
  const findMany = vi.fn(async ({ select }: { select: Projection }) => rows.map(row => selectRow(row, select)));
  const count = vi.fn().mockResolvedValue(rows.length);
  const fetch = vi.fn().mockRejectedValue(new Error('Unexpected outbound read'));
  vi.stubGlobal('fetch', fetch);
  const prisma = { [model]: { findMany, count } } as unknown as PrismaService;
  return { service: new IntegrationAdminService(prisma, new ConfigService()), findMany, count, fetch };
}

afterEach(() => vi.unstubAllGlobals());

it('previews stored provider data without outbound requests or raw payload disclosure', async () => {
  const fetch = vi.fn().mockRejectedValue(new Error('Unexpected provider call'));
  vi.stubGlobal('fetch', fetch);
  const findMany = vi.fn().mockResolvedValue([{
    external_product_id: 'fixture', name: 'Stored game', sync_state: 'staged',
    updated_at: new Date('2026-01-01Z'),
    source_payload_redacted: { category: 'Games', secret: 'private-fixture' },
    fromIntegrationProviderVariantsProviderProductId: [{
      external_variant_id: '100', name: '100', availability: 'available',
      fromIntegrationProviderPricesProviderVariantId: [{ cost_numeric: '12.50', currency_code: 'THB' }],
    }],
  }]);
  const count = vi.fn().mockResolvedValue(1);
  const service = new IntegrationAdminService({
    integrationProviderProducts: { findMany, count },
  } as unknown as PrismaService, new ConfigService());
  const result = await service.catalogPreview('rexzy', 'game-topup', { page: 2, pageSize: 5 });
  expect(result).toMatchObject({ source: 'stored_read_only', product_count: 1, data_written: false,
    items: [{ external_product_id: 'fixture', category: 'Games', variants: [{ prices: [{ cost_numeric: '12.50' }] }] }] });
  expect(JSON.stringify(result)).not.toContain('private-fixture');
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ relationLoadStrategy: 'join', skip: 5, take: 5,
    where: expect.objectContaining({ source_payload_redacted: { path: ['system'], equals: 'game-topup' } }) }));
  expect(fetch).not.toHaveBeenCalled();
});

describe('IntegrationAdminService stored provider evidence', () => {
  it('serves scoped sync timestamps and only recognized error codes through stable pagination', async () => {
    const started = new Date('2026-11-19T01:00:00Z');
    const finished = new Date('2026-11-19T01:00:01Z');
    const account = { account_code: 'fixture', environment: 'development', external_account_id: 'private-fixture-account-id' };
    const common = { sync_type: 'catalog', started_at: started, finished_at: finished, relatedProviderAccountId: account };
    const { service, findMany, count, fetch } = testService('integrationProviderSyncRuns', [
      { ...common, id: 'run-c', status: 'failed', error_code: 'arbitrary diagnostic: fixture-only private detail' },
      { ...common, id: 'run-b', status: 'failed', error_code: 'proxy_unavailable' },
      { ...common, id: 'run-a', status: 'running', finished_at: null, error_code: null },
    ]);
    const result = await service.syncRuns('rexzy', { page: 2, pageSize: 3 });

    expect(result).toMatchObject({ page: 2, pageSize: 3, total: 3, data: [
      { status: 'failed', error_code: 'sync_failed', started_at: started, finished_at: finished, completed_at: finished, relatedProviderAccountId: { account_code: 'fixture', environment: 'development' } },
      { status: 'failed', error_code: 'proxy_unavailable', completed_at: finished },
      { status: 'running', error_code: null, finished_at: null, completed_at: null },
    ] });
    expect(JSON.stringify(result)).not.toContain('private');
    const where = { relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } };
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where, skip: 3, take: 3, orderBy: [{ started_at: 'desc' }, { id: 'desc' }],
    }));
    expect(count).toHaveBeenCalledExactlyOnceWith({ where });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('retains safe existing importer diagnostics and masks arbitrary lookalikes', async () => {
    const codes = [
      'catalog_sync_failed_classify_snapshot',
      'catalog_sync_failed_provider_details',
      'catalog_sync_failed_error',
      'P2028',
      'ZodError',
      'ProviderReadError',
      'catalog_sync_failed_classify_snapshot private-fixture-diagnostic',
      'catalog_sync_failed_private_fixture_diagnostic',
      'P2028-private-fixture-diagnostic',
    ];
    const { service } = testService('integrationProviderSyncRuns', codes.map(error_code => ({
      status: 'failed', error_code, finished_at: new Date('2026-11-19T01:00:01Z'),
      relatedProviderAccountId: { account_code: 'fixture', environment: 'test' },
    })));

    const result = await service.syncRuns('rexzy', { page: 1, pageSize: 25 });

    expect(result.data.map(row => row.error_code)).toEqual([
      'catalog_sync_failed_classify_snapshot', 'catalog_sync_failed_provider_details',
      'catalog_sync_failed_error', 'P2028', 'ZodError', 'ProviderReadError',
      'sync_failed', 'sync_failed', 'sync_failed',
    ]);
    expect(JSON.stringify(result)).not.toContain('private-fixture-diagnostic');
  });

  it('distinguishes account-scoped mapping provenance and reports the stored publication gates', async () => {
    const row = (environment: string, availability: string) => ({
      id: `mapping-${environment}`, verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false,
      reviewed_at: null, reviewed_by: 'private-fixture-reviewer',
      relatedInternalVariantId: {
        id: 'variant', name: 'Internal fixture variant', status: 'inactive',
        relatedProductId: {
          id: 'product', status: 'draft', published_at: null,
          relatedMarketId: { code: 'fixture-market', active: false, settings: { raw: 'private-fixture-settings' } },
        },
      },
      relatedProviderVariantId: {
        id: `provider-variant-${environment}`, name: 'Provider fixture variant', external_variant_id: 'shared-external-id',
        availability, input_contract: { raw: 'private-fixture-input' },
        relatedProviderProductId: {
          external_product_id: 'shared-product-id', name: 'Provider fixture product', sync_state: 'staged',
          source_payload_redacted: { raw: 'private-fixture-payload' },
          relatedProviderAccountId: { account_code: 'same-code', environment, external_account_id: 'private-fixture-account-id' },
        },
      },
    });
    const { service, findMany, count, fetch } = testService('integrationProviderMappings', [
      row('production', 'available'), row('test', 'unavailable'),
    ]);
    const result = await service.mappings('byshop', { page: 1, pageSize: 25 });

    expect(result).toMatchObject({ page: 1, pageSize: 25, total: 2 });
    expect(result.data[0]).toMatchObject({
      verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false,
      relatedInternalVariantId: {
        id: 'variant', status: 'inactive',
        relatedProductId: { id: 'product', status: 'draft', published_at: null, relatedMarketId: { code: 'fixture-market', active: false } },
      },
      relatedProviderVariantId: {
        id: 'provider-variant-production', external_variant_id: 'shared-external-id', availability: 'available',
        relatedProviderProductId: {
          external_product_id: 'shared-product-id', sync_state: 'staged',
          relatedProviderAccountId: { account_code: 'same-code', environment: 'production' },
        },
      },
    });
    expect(result.data[1]).toMatchObject({
      active: false,
      relatedProviderVariantId: {
        id: 'provider-variant-test', external_variant_id: 'shared-external-id', availability: 'unavailable',
        relatedProviderProductId: { external_product_id: 'shared-product-id', relatedProviderAccountId: { account_code: 'same-code', environment: 'test' } },
      },
    });
    expect(JSON.stringify(result)).not.toContain('private');
    const where = { relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code: 'byshop' } } } } };
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where, skip: 0, take: 25, orderBy: [{ updated_at: 'desc' }, { id: 'desc' }],
    }));
    expect(count).toHaveBeenCalledExactlyOnceWith({ where });
    expect(fetch).not.toHaveBeenCalled();
  });
});
