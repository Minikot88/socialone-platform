import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { stageStoredAds4uBatch, stageStoredAds4uDraft, storedAds4uOptions } from './stored-ads4u-draft.js';
import { ads4uDraftSourceFingerprint } from '../integration/provider-category-normalization.js';

const id = '123e4567-e89b-42d3-a456-426614174000';
const sourceFields = { id, external_product_id: '123', name: 'Stored views', sync_state: 'staged',
  source_payload_redacted: { provider_service_id: '123', category: 'Views', minimum: '10', maximum: '5000', refill: true, cancel: false } };
const input = { provider_product_id: id, market_id: id, platform_brand_id: id, unit_id: id,
  source_fingerprint: ads4uDraftSourceFingerprint(sourceFields), service_kind: 'views', quantity_step: 1, price_basis_quantity: 1000 };

function fixture() {
  const source = {
    ...sourceFields, source_payload_redacted: { ...sourceFields.source_payload_redacted },
    relatedProviderAccountId: { account_code: 'development-read-only', environment: 'production', status: 'active',
      read_enabled: true, live_order_enabled: false, relatedProviderId: { code: 'ads4u', status: 'read_only' } },
  };
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id }]),
    integrationProviderProducts: { findUnique: vi.fn().mockResolvedValue(source) },
    catalogMarkets: { findUnique: vi.fn().mockResolvedValue({ code: 'SOCIAL_SERVICES' }) },
    masterBrands: { findUnique: vi.fn().mockResolvedValue({ status: 'active' }) },
    masterUnits: { findUnique: vi.fn().mockResolvedValue({ id }) },
    catalogProducts: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'product' }) },
    integrationProviderVariants: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'provider-variant' }) },
    socialServiceDetails: { create: vi.fn() },
    catalogProductVariants: { create: vi.fn().mockResolvedValue({ id: 'variant' }) },
    socialVariantDetails: { create: vi.fn() },
    integrationProviderMappings: { findFirst: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'mapping' }) },
  };
  const prisma = { $transaction: vi.fn(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx)) } as unknown as PrismaService;
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const fetch = vi.fn().mockRejectedValue(new Error('Provider access forbidden'));
  vi.stubGlobal('fetch', fetch);
  const run = (body: unknown = input) => stageStoredAds4uDraft(prisma, audit as unknown as AuditService, body, id);
  const batch = (body: unknown) => stageStoredAds4uBatch(prisma, audit as unknown as AuditService, body, id);
  return { source, tx, audit, fetch, run, batch, prisma };
}

afterEach(() => vi.unstubAllGlobals());

describe('stored ADS4U draft staging', () => {
  it('rejects duplicate or oversized batch selections before opening a transaction', async () => {
    const { batch, prisma } = fixture();
    await expect(batch({ items: [input, input] })).rejects.toThrow();
    await expect(batch({ items: Array.from({ length: 21 }, () => input) })).rejects.toThrow();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('uses one source-lock transaction and propagates a stale source failure', async () => {
    const { batch, prisma, tx, fetch, source } = fixture();
    const second = '223e4567-e89b-42d3-a456-426614174000';
    tx.integrationProviderProducts.findUnique.mockReset();
    tx.integrationProviderProducts.findUnique.mockResolvedValueOnce(source).mockResolvedValueOnce(null);
    await expect(batch({ items: [input, { ...input, provider_product_id: second }] })).rejects.toThrow('Stored provider product not found');
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'ReadCommitted', timeout: 60_000 });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('checks for an existing mapping after acquiring the source lock', async () => {
    const { batch, tx } = fixture();
    tx.integrationProviderMappings.findFirst.mockResolvedValue({ id: 'concurrently-created' });
    await expect(batch({ items: [input, { ...input, provider_product_id: '223e4567-e89b-42d3-a456-426614174000' }] }))
      .rejects.toThrow('already has a catalog mapping');
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(tx.integrationProviderMappings.findFirst.mock.invocationCallOrder[0]!);
    expect(tx.catalogProducts.create).not.toHaveBeenCalled();
  });
  it('creates only an inactive, pending internal draft and audits in the same transaction', async () => {
    const { tx, audit, fetch, run } = fixture();
    await expect(run()).resolves.toEqual({ product_id: 'product', variant_id: 'variant', mapping_id: 'mapping', status: 'draft' });
    expect(tx.catalogProducts.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'draft', canonical_id: 'ads4u:service:123' }) }));
    expect(tx.catalogProductVariants.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'inactive', fulfillment_mode: 'manual' }) }));
    expect(tx.integrationProviderVariants.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ availability: 'unknown' }) }));
    expect(tx.integrationProviderMappings.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ active: false, verification_state: 'pending' }) }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ actorUserId: id, action: 'social.service.stage_stored_ads4u' }), tx);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('rejects another provider, live-enabled account, invalid metadata and duplicate drafts', async () => {
    const { source, tx, run } = fixture();
    source.relatedProviderAccountId.relatedProviderId.code = 'rexzy';
    await expect(run()).rejects.toThrow();
    source.relatedProviderAccountId.relatedProviderId.code = 'ads4u';
    source.relatedProviderAccountId.relatedProviderId.status = 'disabled';
    await expect(run()).rejects.toThrow();
    source.relatedProviderAccountId.relatedProviderId.status = 'read_only';
    source.relatedProviderAccountId.live_order_enabled = true;
    await expect(run()).rejects.toThrow();
    source.relatedProviderAccountId.live_order_enabled = false;
    source.source_payload_redacted.provider_service_id = '124';
    await expect(run({ ...input, source_fingerprint: ads4uDraftSourceFingerprint(source) })).rejects.toThrow('Stored service metadata');
    source.source_payload_redacted.provider_service_id = '123';
    tx.catalogProducts.findUnique.mockResolvedValue({ id: 'existing' } as never);
    await expect(run()).rejects.toThrow();
    expect(tx.catalogProducts.create).not.toHaveBeenCalled();
  });
  it('requires explicit operator selections and refuses a missing platform or wrong market', async () => {
    const { tx, run } = fixture();
    await expect(run({ ...input, price: 100 })).rejects.toThrow();
    tx.masterBrands.findUnique.mockResolvedValue({ status: 'disabled' } as never);
    await expect(run()).rejects.toThrow();
    tx.masterBrands.findUnique.mockResolvedValue({ status: 'active' } as never);
    tx.catalogMarkets.findUnique.mockResolvedValue({ code: 'GAMES' } as never);
    await expect(run()).rejects.toThrow();
    expect(tx.catalogProducts.create).not.toHaveBeenCalled();
  });
  it('rejects source changes after the preview was reviewed', async () => {
    const { source, tx, run } = fixture();
    source.name = 'Updated stored views';
    await expect(run()).rejects.toThrow('Stored service changed');
    expect(tx.catalogProducts.create).not.toHaveBeenCalled();
  });
  it('rejects a source mapped to any existing catalog product, including noncanonical products', async () => {
    const { tx, run } = fixture();
    tx.integrationProviderMappings.findFirst.mockResolvedValue({ id: 'other-mapping' });
    await expect(run()).rejects.toThrow('already has a catalog mapping');
    expect(tx.integrationProviderMappings.findFirst).toHaveBeenCalledWith({
      where: { relatedProviderVariantId: { provider_product_id: id } }, select: { id: true },
    });
    expect(tx.catalogProducts.create).not.toHaveBeenCalled();
  });
  it('propagates audit failure to the transaction', async () => {
    const { audit, run } = fixture();
    audit.record.mockRejectedValue(new Error('audit failed'));
    await expect(run()).rejects.toThrow('audit failed');
  });
  it('paginates only stored choices and validates query bounds', async () => {
    const prisma = {
      catalogMarkets: { findUnique: vi.fn().mockResolvedValue({ id, active: false }) },
      masterBrands: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(70) },
      masterUnits: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(2) },
    };
    const db = prisma as unknown as PrismaService;
    await expect(storedAds4uOptions(db, { brand_page: 2, q: 'platform' })).resolves.toMatchObject({ brand_count: 70, unit_count: 2 });
    expect(prisma.masterBrands.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 50, take: 50,
      where: { status: 'active', name: { contains: 'platform', mode: 'insensitive' } } }));
    await storedAds4uOptions(db, { q: '  50%_\\  ' });
    const literal = { status: 'active', name: { contains: '50\\%\\_\\\\', mode: 'insensitive' } };
    expect(prisma.masterBrands.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: literal }));
    expect(prisma.masterBrands.count).toHaveBeenLastCalledWith({ where: literal });
    await expect(storedAds4uOptions(db, { brand_page: 0 })).rejects.toThrow();
  });
});
