import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000018';
const version = '2026-01-01T00:00:00.100Z';
const change = { active: true, expected_updated_at: version };
function setup() {
  const market = { id, name: 'Test', code: 'TEST', locale: 'th', currency_code: 'THB', country_code: 'TH', active: false, updated_at: new Date(version) };
  const reference = () => ({ findUnique: vi.fn().mockResolvedValue({ active: true }) });
  const tx = {
    catalogMarkets: { findUnique: vi.fn().mockResolvedValue(market), update: vi.fn().mockImplementation(({ data }) => ({ ...market, ...data })),
      findMany: vi.fn().mockResolvedValue([{ ...market, _count: { fromCatalogProductsMarketId: 2 } }]) },
    catalogProducts: { findFirst: vi.fn().mockResolvedValue(null) },
    masterCurrencies: reference(), masterLanguages: reference(), masterCountries: reference(),
  };
  const record = vi.fn();
  const db = { ...tx, $transaction: vi.fn((work: (tx: unknown) => unknown) => work(tx)) };
  return { market, tx, db, record, service: new CatalogService(db as never, { record } as never) };
}

describe('market publication boundary', () => {
  it('returns inactive markets with counts and no settings', async () => {
    const { service, tx, market } = setup();
    expect(await service.adminMarkets()).toEqual([{ ...market, published_count: 2 }]);
    const query = tx.catalogMarkets.findMany.mock.calls[0]?.[0];
    expect(query.select.settings).toBeUndefined();
    expect(query.select._count.select.fromCatalogProductsMarketId.where).toEqual({ status: 'published' });
  });
  it('requires a fresh timestamp and active master data before reopening', async () => {
    const { service, tx, record } = setup();
    await expect(service.updateMarket(id, { active: true }, id)).rejects.toThrow();
    await expect(service.updateMarket(id, { ...change, expected_updated_at: new Date(0).toISOString() }, id)).rejects.toMatchObject({ status: 409 });
    for (const relation of [tx.masterCountries, tx.masterLanguages, tx.masterCurrencies]) {
      relation.findUnique.mockResolvedValueOnce({ active: false });
      await expect(service.updateMarket(id, change, id)).rejects.toMatchObject({ status: 409 });
    }
    expect(tx.catalogMarkets.update).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
  });
  it('refuses to revive published products or change their market scope', async () => {
    const { service, tx } = setup();
    tx.catalogProducts.findFirst.mockResolvedValue({ id });
    await expect(service.updateMarket(id, change, id)).rejects.toMatchObject({ status: 409 });
    await expect(service.updateMarket(id, { ...change, currency_code: 'USD' }, id)).rejects.toMatchObject({ status: 409 });
    expect(tx.catalogMarkets.update).not.toHaveBeenCalled();
  });
  it('changes visibility and records the audit on the same serializable transaction', async () => {
    const { service, tx, db, record } = setup();
    await expect(service.updateMarket(id, change, id)).resolves.toMatchObject({ active: true });
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ entityId: id, action: 'catalog.market.update' }), tx);
    tx.catalogMarkets.update.mockRejectedValueOnce({ code: 'P2034' });
    await expect(service.updateMarket(id, change, id)).rejects.toMatchObject({ status: 409 });
    expect(record).toHaveBeenCalledOnce();
  });
  it('invalidates public market cache only after a successful commit', async () => {
    const { db } = setup();
    const invalidateMarkets = vi.fn();
    const service = new CatalogService(db as never, { record: vi.fn() } as never, undefined, { invalidateMarkets } as never);
    await service.updateMarket(id, change, id);
    expect(invalidateMarkets).toHaveBeenCalledOnce();
    await expect(service.updateMarket(id, { ...change, expected_updated_at: new Date(0).toISOString() }, id)).rejects.toMatchObject({ status: 409 });
    expect(invalidateMarkets).toHaveBeenCalledOnce();
  });
});
