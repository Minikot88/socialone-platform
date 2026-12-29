import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { afterEach, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { MarketplaceController } from './marketplace.controller.js';
import { MarketplaceService } from './marketplace.service.js';

const productId = '00000000-0000-4000-8000-000000000001';
const offerId = '00000000-0000-4000-8000-000000000002';
const eligibleProduct = {
  AND: expect.any(Array),
  product_type: 'gear',
  status: 'published',
  published_at: { not: null },
  relatedMarketId: { active: true },
  fromMarketplaceGearDetailsProductId: { isNot: null },
};

afterEach(() => vi.unstubAllEnvs());

it('projects only homepage card fields from one published newest-ten select', async () => {
  const query = vi.fn().mockResolvedValue([
    { id: productId, title: 'Listing with details', has_details: true, game_name: 'Linked game', asking_price_minor: '2500', currency_code: 'THB', private_contact: 'hidden' },
    { id: offerId, title: 'Legacy listing', has_details: false, game_name: null, asking_price_minor: null, currency_code: null },
  ]);
  const service = new MarketplaceService({ $queryRaw: query } as never,
    {} as never, {} as never, { get: () => undefined } as never);

  await expect(new MarketplaceController(service).homepageListings()).resolves.toEqual({
    data: [
      { id: productId, title: 'Listing with details', details: { game: { name: 'Linked game' }, asking_price_minor: '2500', currency_code: 'THB' } },
      { id: offerId, title: 'Legacy listing', details: null },
    ],
  });
  expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ values: ['published', 10] }));
  const statement = query.mock.calls[0]?.[0]?.text as string;
  expect(statement).toMatch(/WHERE status = \$1 AND published_at IS NOT NULL\s+ORDER BY published_at DESC\s+LIMIT \$2/u);
  expect(statement).toContain('game.game_details g ON g.product_id = d.game_id');
  for (const key of ['asking_price_minor', 'currency_code']) {
    expect(statement).toContain(`jsonb_typeof(d.features->'${key}') = 'string'`);
  }
  expect(statement).not.toMatch(/listing_images|listing_contacts|seller_id|contact_ciphertext/u);

  query.mockResolvedValue([]);
  await expect(service.homepageListings()).resolves.toEqual({ data: [] });
});

it('skips the listing count only when the returned page determines the total', async () => {
  const listing = {
    id: productId,
    fromMarketplaceListingDetailsListingId: null,
    fromMarketplaceListingImagesListingId: [],
    fromMarketplaceListingContactsListingId: [],
  };
  const where = { status: 'published', published_at: { not: null } };
  const count = vi.fn().mockResolvedValue(3);
  const findMany = vi.fn()
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([listing])
    .mockResolvedValueOnce([listing, { ...listing, id: offerId }])
    .mockResolvedValueOnce([]);
  const service = new MarketplaceService({ marketplaceListings: { count, findMany } } as never,
    {} as never, {} as never, { get: () => undefined } as never);

  await expect(service.listings({ page: 1, pageSize: 2 })).resolves.toMatchObject({ total: 0, data: [] });
  await expect(service.listings({ page: 2, pageSize: 2 })).resolves.toMatchObject({ total: 3, data: [{ id: productId }] });
  expect(count).not.toHaveBeenCalled();

  await expect(service.listings({ page: 1, pageSize: 2 })).resolves.toMatchObject({ total: 3 });
  await expect(service.listings({ page: 3, pageSize: 2 })).resolves.toMatchObject({ total: 3, data: [] });
  expect(count).toHaveBeenCalledTimes(2);
  expect(count).toHaveBeenNthCalledWith(2, { where });
  expect(findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({ where, skip: 2, take: 2 }));
});

it('validates public gear filters and returns an empty page without database work when distribution is closed', async () => {
  vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'false');
  const count = vi.fn();
  const findMany = vi.fn();
  const transaction = vi.fn();
  const service = new MarketplaceService({
    catalogProducts: { count, findMany }, $transaction: transaction,
  } as never, {} as never, {} as never, { get: () => undefined } as never);

  await expect(service.gear({ page: '4', pageSize: '5', q: 'controller' })).resolves.toEqual({
    data: [], page: 4, pageSize: 5, total: 0,
  });
  await expect(service.gear({ brand_id: 'invalid' })).rejects.toBeInstanceOf(ZodError);
  expect(count).not.toHaveBeenCalled();
  expect(findMany).not.toHaveBeenCalled();
  expect(transaction).not.toHaveBeenCalled();
});

it('retains published gear filters, price projection and pagination when distribution is enabled', async () => {
  vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'true');
  const count = vi.fn().mockResolvedValue(11);
  const findMany = vi.fn().mockResolvedValue([{
    id: productId,
    fromCatalogProductImagesProductId: [],
    fromMarketplaceGearDetailsProductId: { specifications: {} },
    fromMarketplaceAffiliateOffersProductId: [{ id: offerId }],
    fromCatalogProductVariantsProductId: [{
      id: 'variant', name: 'Standard', fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 1000n }],
    }],
  }]);
  const service = new MarketplaceService({
    catalogProducts: { count, findMany },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  } as never, {} as never, {} as never, { get: () => undefined } as never);

  await expect(service.gear({ page: '2', pageSize: '10', sort: 'name', brand_id: offerId })).resolves.toMatchObject({
    data: [{
      id: productId,
      affiliate_offers: [{ id: offerId }],
      prices: [{ variant_id: 'variant', variant: 'Standard', currency_code: 'THB', retail_minor: '1000' }],
    }],
    page: 2, pageSize: 10, total: 11,
  });
  expect(count).toHaveBeenCalledExactlyOnceWith({ where: expect.objectContaining({
    ...eligibleProduct, brand_id: offerId,
    AND: expect.arrayContaining([expect.objectContaining({
      fromCatalogDistributionApprovalProductId: { is: { status: 'approved', OR: expect.any(Array) } },
    })]),
  }) });
  expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    where: count.mock.calls[0]?.[0]?.where,
    skip: 10, take: 10, orderBy: { name: 'asc' },
  }));
});

it('lists only eligible affiliate offers and exposes merchant metadata', async () => {
  const offer = { id: offerId, relatedProgramId: { code: 'fixture' } };
  const product = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: productId });
  const findMany = vi.fn().mockResolvedValue([offer]);
  const service = new MarketplaceService({
    catalogProducts: { findFirst: product }, marketplaceAffiliateOffers: { findMany },
  } as never, {} as never, {} as never, { get: () => undefined } as never);
  await expect(service.gearOffers(productId)).rejects.toBeInstanceOf(NotFoundException);
  expect(findMany).not.toHaveBeenCalled();
  await expect(service.gearOffers(productId)).resolves.toEqual([offer]);
  expect(product).toHaveBeenCalledWith({ where: { id: productId, ...eligibleProduct }, select: { id: true } });
  expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    where: expect.objectContaining({ product_id: productId, status: 'active', relatedProductId: eligibleProduct, relatedProgramId: { status: 'active' } }),
    select: { id: true, valid_from: true, valid_until: true, relatedProgramId: { select: { code: true, name: true, network: true } } },
  }));
});

it('records an eligible redirect with only the referring host and returns a noncacheable response', async () => {
  const destination = 'https://merchant.example.test/offer';
  const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: offerId, destination_url: destination });
  const create = vi.fn();
  const service = new MarketplaceService({
    marketplaceAffiliateOffers: { findFirst }, marketplaceAffiliateClicks: { create },
  } as never, {} as never, {} as never, { get: () => undefined } as never);
  const controller = new MarketplaceController(service);
  const header = vi.fn();
  const redirect = vi.fn();
  const reply = { header, redirect };
  header.mockReturnValue(reply);
  await expect(controller.affiliateRedirect(productId, offerId, undefined, reply)).rejects.toBeInstanceOf(NotFoundException);
  expect(create).not.toHaveBeenCalled();
  expect(redirect).not.toHaveBeenCalled();
  await controller.affiliateRedirect(productId, offerId, 'https://store.example.test/catalog?page=2', reply);
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: offerId, product_id: productId, relatedProductId: eligibleProduct, status: 'active' }) }));
  expect(create).toHaveBeenCalledExactlyOnceWith({ data: { offer_id: offerId, referrer_host: 'store.example.test' } });
  expect(header).toHaveBeenCalledWith('cache-control', 'no-store');
  expect(header).toHaveBeenCalledWith('referrer-policy', 'no-referrer');
  expect(redirect).toHaveBeenCalledExactlyOnceWith(destination, 302);
});

it('projects the linked game and stored seller reference without selecting contact fields', async () => {
  const listing = { id: productId, title: 'Fixture listing', seller_id: offerId, status: 'draft' };
  const count = vi.fn().mockResolvedValue(26);
  const findMany = vi.fn().mockResolvedValue([
    { ...listing, fromMarketplaceListingDetailsListingId: { relatedGameId: { relatedProductId: { name: 'Fixture game' } } } },
    { ...listing, id: offerId, fromMarketplaceListingDetailsListingId: null },
  ]);
  const service = new MarketplaceService({
    marketplaceListings: { count, findMany },
    $transaction: (operations: Promise<unknown>[]) => Promise.all(operations),
  } as never, {} as never, {} as never, { get: () => undefined } as never);
  await expect(service.adminListings({ status: 'pending_review' })).rejects.toThrow();
  expect(count).not.toHaveBeenCalled();
  await expect(service.adminListings({ q: 'Fixture', status: 'draft', page: 2, pageSize: 25 })).resolves.toEqual({
    data: [{ ...listing, game_name: 'Fixture game' }, { ...listing, id: offerId, game_name: null }],
    page: 2, pageSize: 25, total: 26,
  });
  const query = findMany.mock.calls[0]?.[0];
  expect(count).toHaveBeenCalledExactlyOnceWith({ where: query.where });
  expect(query).toMatchObject({
    where: { status: 'draft', OR: [{ title: { contains: 'Fixture', mode: 'insensitive' } }, { description: { contains: 'Fixture', mode: 'insensitive' } }] },
    orderBy: [{ created_at: 'desc' }, { id: 'asc' }], skip: 25, take: 25,
    select: { seller_id: true, fromMarketplaceListingDetailsListingId: {
      select: { relatedGameId: { select: { relatedProductId: { select: { name: true } } } } },
    } },
  });
  expect(query.select).not.toHaveProperty('relatedSellerId');
  expect(query.select).not.toHaveProperty('fromMarketplaceListingContactsListingId');
});

it('scopes listing edits to the seller, returns published edits to review and rejects stale updates', async () => {
  const listing = { id: productId, seller_id: 'seller', status: 'published', row_version: 4 };
  const findFirst = vi.fn(({ where }) => Promise.resolve(where.seller_id === 'seller' ? listing : null));
  const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  const updateDetails = vi.fn();
  const tx = { marketplaceListings: { updateMany }, marketplaceListingDetails: { update: updateDetails } };
  const record = vi.fn();
  const service = new MarketplaceService({
    marketplaceListings: { findFirst },
    marketplaceListingDetails: { findUniqueOrThrow: vi.fn().mockResolvedValue({ game_id: offerId, features: {} }) },
    $transaction: (fn: (transaction: typeof tx) => unknown) => fn(tx),
  } as never, {} as never, { record } as never, { get: () => undefined } as never);

  await expect(service.updateOwnListing(productId, { title: 'Fixture listing' }, 'other')).rejects.toBeInstanceOf(NotFoundException);
  expect(updateMany).not.toHaveBeenCalled();
  await service.updateOwnListing(productId, { title: 'Fixture listing' }, 'seller');
  expect(updateMany).toHaveBeenCalledWith({
    where: { id: productId, seller_id: 'seller', row_version: 4 },
    data: { title: 'Fixture listing', status: 'review', published_at: null, row_version: { increment: 1 } },
  });
  await expect(service.updateOwnListing(productId, { title: 'Newer fixture' }, 'seller')).rejects.toBeInstanceOf(ConflictException);
  expect(updateDetails).toHaveBeenCalledTimes(1);
  expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'marketplace.listing.update', actorUserId: 'seller' }), tx);
  listing.status = 'archived';
  await expect(service.setOwnListingStatus(productId, 'pending_review', 'seller')).rejects.toBeInstanceOf(ConflictException);
});

it('requires a submitted listing with details, policy and verified contact before publication', async () => {
  const listing = { id: productId, status: 'draft', published_at: null, row_version: 7, fromMarketplaceListingDetailsListingId: null as { game_id: string; features: object } | null };
  const update = vi.fn().mockResolvedValue({ id: productId, status: 'rejected' });
  const count = vi.fn().mockResolvedValue(0);
  const record = vi.fn();
  const tx = { marketplaceListings: { update } };
  const service = new MarketplaceService({
    marketplaceListings: { findUnique: vi.fn().mockResolvedValue(listing) },
    marketplaceListingContacts: { count },
    $transaction: (fn: (transaction: typeof tx) => unknown) => fn(tx),
  } as never, {} as never, { record } as never, { get: () => undefined } as never);

  await expect(service.moderateListing(productId, { status: 'published' }, 'moderator')).rejects.toBeInstanceOf(ConflictException);
  listing.status = 'review';
  await expect(service.moderateListing(productId, { status: 'published' }, 'moderator')).rejects.toBeInstanceOf(BadRequestException);
  listing.fromMarketplaceListingDetailsListingId = { game_id: offerId, features: {} };
  await expect(service.moderateListing(productId, { status: 'published' }, 'moderator')).rejects.toThrow('policy acceptance');
  listing.fromMarketplaceListingDetailsListingId.features = { marketplace_terms_accepted: true, asking_price_minor: '5000', currency_code: 'THB' };
  await expect(service.moderateListing(productId, { status: 'published' }, 'moderator')).rejects.toThrow('verified public contact');
  expect(update).not.toHaveBeenCalled();
  await expect(service.moderateListing(productId, { status: 'rejected', row_version: 6 }, 'moderator')).rejects.toBeInstanceOf(ConflictException);
  expect(update).not.toHaveBeenCalled();
  await expect(service.moderateListing(productId, { status: 'rejected', reason: 'Incomplete verification', row_version: 7 }, 'moderator')).resolves.toMatchObject({ status: 'rejected' });
  expect(count).toHaveBeenCalledWith({ where: { listing_id: productId, active: true, verified_at: { not: null } } });
  expect(update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ where: { id: productId, row_version: 7 } }));
  expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'marketplace.listing.moderate', actorType: 'user', actorUserId: 'moderator', reason: 'Incomplete verification' }), tx);
});

it('restricts contact selection to verified public contacts or an authorized seller', async () => {
  const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
    id: productId,
    fromMarketplaceListingContactsListingId: [],
    fromMarketplaceListingDetailsListingId: null,
    fromMarketplaceListingImagesListingId: [],
  }).mockResolvedValueOnce(null);
  const findMany = vi.fn();
  const service = new MarketplaceService({
    marketplaceListings: { findFirst },
    marketplaceListingContacts: { findMany },
  } as never, {} as never, {} as never, { get: () => undefined } as never);

  await expect(service.listingDetail(productId)).rejects.toBeInstanceOf(NotFoundException);
  await expect(service.listingDetail(productId)).resolves.toMatchObject({ contacts: [] });
  await expect(service.ownContacts(productId, 'other')).rejects.toBeInstanceOf(NotFoundException);
  expect(findMany).not.toHaveBeenCalled();
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: productId, status: 'published', published_at: { not: null } },
    select: expect.objectContaining({
      fromMarketplaceListingContactsListingId: expect.objectContaining({ where: { active: true, verified_at: { not: null } } }),
    }),
  }));
  expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({ where: { id: productId, seller_id: 'other' } }));
});

it('selects only approved public image metadata in listing search and detail', async () => {
  const expectedImages = [{ sort_order: 0, relatedAssetId: { id: offerId, mime_type: 'image/png' } }];
  const permissions = { scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: { startsWith: 'image/' } };
  const row = {
    id: productId,
    fromMarketplaceListingDetailsListingId: null,
    fromMarketplaceListingImagesListingId: expectedImages,
    fromMarketplaceListingContactsListingId: [],
  };
  const findFirst = vi.fn().mockResolvedValue(row);
  const findMany = vi.fn().mockResolvedValue([row]);
  const service = new MarketplaceService({
    marketplaceListings: { findFirst, findMany, count: vi.fn().mockResolvedValue(1) },
    $queryRaw: vi.fn().mockResolvedValueOnce([{ count: 1n }]).mockResolvedValueOnce([{ id: productId }]),
  } as never, {} as never, {} as never, { get: () => undefined } as never);

  await expect(service.listings({})).resolves.toMatchObject({ data: [{ images: expectedImages }] });
  await expect(service.listings({ sort: 'price_asc', currency_code: 'THB' })).resolves.toMatchObject({ data: [{ images: expectedImages }] });
  await expect(service.listingDetail(productId)).resolves.toMatchObject({ images: expectedImages });
  expect(findMany).toHaveBeenCalledTimes(2);
  expect(findFirst).toHaveBeenCalledTimes(1);
  for (const [query] of [...findMany.mock.calls, ...findFirst.mock.calls]) {
    expect(query.where).toMatchObject({ status: 'published', published_at: { not: null } });
    expect(query.select.fromMarketplaceListingImagesListingId).toStrictEqual({
      where: { relatedAssetId: permissions },
      orderBy: [{ sort_order: 'asc' }, { asset_id: 'asc' }],
      select: { sort_order: true, relatedAssetId: { select: { id: true, mime_type: true } } },
    });
  }
});
