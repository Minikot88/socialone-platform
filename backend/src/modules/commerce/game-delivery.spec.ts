import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { ContentService } from '../content/content.service.js';
import { WalletOperationsService } from '../finance/wallet-operations.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { DeliveryCodeCrypto } from '../digital/delivery-code-crypto.js';
import { CommerceController } from './commerce.controller.js';
import { CommerceService, ISOLATED_GAME_DELIVERY } from './commerce.service.js';
import { ISOLATED_CODE_DELIVERY, type IsolatedCodeDelivery } from './isolated-code-delivery.js';

const userId = '00000000-0000-4000-8000-000000000031';
const cartId = '00000000-0000-4000-8000-000000000032';
const walletId = '00000000-0000-4000-8000-000000000033';
const gameId = '00000000-0000-4000-8000-000000000034';
const orderId = '00000000-0000-4000-8000-000000000035';
const variantId = '00000000-0000-4000-8000-000000000036';
const request = { cartId, walletId, idempotencyKey: 'phase09_fixture_checkout' };
const headers = { cookie: 'session=fixture-session' };
const statusTime = new Date('2026-12-25T12:00:00Z');
const fixtureKey = Buffer.alloc(32, 7).toString('base64url');
const stockKey = Buffer.alloc(32, 8).toString('base64url');

function fixture(productType: 'game' | 'membership' | 'prepaid') {
  const game = productType === 'game';
  const quantity = new Prisma.Decimal(2);
  const cart = {
    id: cartId, market_id: 'fixture-market', currency_code: 'THB',
    fromCommerceCartItemsCartId: [{ id: 'line', variant_id: variantId, quantity, input_data_redacted: game ? { uid: '00042', server_id: 'AS-01' } : {}, input_schema_version: 1 }],
  };
  const variant = {
    id: variantId, status: 'active', fulfillment_mode: 'automatic', _count: { fromCatalogInventoryItemsVariantId: 2 },
    relatedProductId: { id: gameId, market_id: cart.market_id, product_type: productType, status: 'published', published_at: statusTime, relatedMarketId: { active: true }, canonical_id: `${productType}:fixture`, name: 'Fixture product' },
    fromDigitalMembershipDetailsVariantId: productType === 'membership' ? { delivery_method: 'code' } : null,
    fromCatalogPricesVariantId: [{ retail_minor: 1500n }],
    fromCatalogInputSchemasVariantId: game ? [{ version: 1, fromCatalogInputSchemaFieldsInputSchemaId: [
      { field_key: 'uid', value_type: 'text', required: true, sensitive: true, validation: {} },
      { field_key: 'server_id', value_type: 'text', required: true, sensitive: false, validation: {} },
    ] }] : [],
  };
  const wallet = { reserveForOrder: vi.fn().mockResolvedValue({ reservationId: 'test-reserve' }), captureReservation: vi.fn().mockResolvedValue({ ledgerTransactionId: 'test-capture' }) };
  let order: Record<string, unknown> = {};
  let orderItem: Record<string, unknown> = {};
  let digest: Uint8Array;
  let prior: { request_digest: Uint8Array; result_id: string } | null = null;
  const tx = {
    $queryRaw: vi.fn((sql: TemplateStringsArray) => Promise.resolve(sql[0].includes('catalog.inventory_items') ? [{ id: 'stock-a' }, { id: 'stock-b' }] : [])),
    commerceCarts: { findFirst: vi.fn(({ where }) => Promise.resolve(where.user_id === userId ? cart : null)), update: vi.fn() },
    catalogProductVariants: { findUnique: vi.fn().mockResolvedValue(variant), findUniqueOrThrow: vi.fn().mockResolvedValue({ name: 'Starter' }) },
    gameGameServers: { findMany: vi.fn().mockResolvedValue([{ id: 'server' }]) },
    commerceOrders: {
      create: vi.fn(({ data }) => Promise.resolve(order = { ...data, id: orderId, created_at: statusTime })),
      update: vi.fn(({ data }) => Promise.resolve(order = { ...order, ...data })),
      findUniqueOrThrow: vi.fn(() => Promise.resolve({ ...order, fromCommerceOrderItemsOrderId: [orderItem] })),
      findFirst: vi.fn(({ where }) => Promise.resolve(where.user_id === userId && order.id === where.id ? { ...order, fromCommerceOrderItemsOrderId: [orderItem] } : null)),
    },
    commerceOrderItems: { create: vi.fn(({ data, select }) => Promise.resolve(orderItem = {
      ...Object.fromEntries(Object.keys(select).map(key => [key, data[key]])), id: 'fixture-order-item',
    })) },
    commerceFulfillments: { create: vi.fn(), updateMany: vi.fn() },
    catalogInventoryItems: { count: vi.fn().mockResolvedValue(2), updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
    catalogInventoryMovements: { createMany: vi.fn() },
    digitalDeliveryCodes: { updateMany: vi.fn().mockResolvedValue({ count: 2 }), findMany: vi.fn() },
    commerceOrderStatusHistory: { create: vi.fn(), createMany: vi.fn() },
    systemOutboxEvents: { create: vi.fn().mockResolvedValue({ id: 'outbox' }) },
    systemIdempotencyKeys: {
      findUnique: vi.fn(() => Promise.resolve(prior)),
      create: vi.fn(({ data }) => { digest = data.request_digest; return Promise.resolve({ id: 'fixture-key' }); }),
      update: vi.fn(({ data }) => { prior = { request_digest: digest, result_id: data.result_id }; return Promise.resolve(); }),
    },
  };
  const prisma = { ...tx, $transaction: vi.fn(async (run: (db: typeof tx) => unknown) => {
    const before = { order, orderItem, prior };
    try { return await run(tx); }
    catch (error) { ({ order, orderItem, prior } = before); throw error; }
  }) };
  return { tx, prisma, wallet };
}

let app: NestFastifyApplication | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.unstubAllEnvs();
});

async function setup(deliver?: (itemIds: readonly string[]) => Promise<boolean>, productType: 'game' | 'membership' | 'prepaid' = 'game', deliverCodes?: IsolatedCodeDelivery) {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('LIVE_PURCHASE_ENABLED', 'false');
  vi.stubEnv('BYSHOP_LIVE_PURCHASE_ENABLED', 'false');
  vi.stubEnv('DYNAMIC_INPUT_ENCRYPTION_KEY', fixtureKey);
  vi.stubEnv('DIGITAL_DELIVERY_ENCRYPTION_KEY', stockKey);
  vi.stubEnv('DIGITAL_DELIVERY_ENCRYPTION_KEY_VERSION', 'v1');
  const db = fixture(productType);
  const module = await Test.createTestingModule({
    controllers: [CommerceController],
    providers: [
      CommerceService,
      AuditService,
      { provide: PrismaService, useValue: db.prisma },
      { provide: WalletOperationsService, useValue: db.wallet },
      { provide: NotificationService, useValue: { createInApp: vi.fn() } },
      { provide: ContentService, useValue: {} },
      { provide: AuthService, useValue: { authenticate: async (token: string) => ({ id: token === 'fixture-session' ? userId : 'different-user' }) } },
      { provide: AuthorizationService, useValue: { hasPermission: async () => false } },
      ...(deliver ? [{ provide: ISOLATED_GAME_DELIVERY, useValue: deliver }] : []),
      ...(deliverCodes ? [{ provide: ISOLATED_CODE_DELIVERY, useValue: deliverCodes }] : []),
    ],
  }).compile();
  app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  await app.init();
  const server = app.getHttpAdapter().getInstance();
  await server.ready();
  return { ...db, server, app };
}

it('documents checkout amounts and rejects invalid requests before reading or placing an order', async () => {
  const { app, server, tx, wallet } = await setup();
  const basePath = '/v1/commerce/checkout';
  const spec = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Commerce fixture').setVersion('1').build());
  const cartOperation = spec.paths['/v1/commerce/cart']?.get;
  expect(cartOperation?.parameters).toContainEqual(expect.objectContaining({ name: 'marketId', required: false, schema: { type: 'string', format: 'uuid' } }));
  const invalidMarket = await server.inject({ url: '/v1/commerce/cart?marketId=invalid', headers });
  expect(invalidMarket.statusCode).toBe(400);
  expect(tx.commerceCarts.findFirst).not.toHaveBeenCalled();
  expect(spec.paths[`${basePath}/preview`]?.get?.responses['200']).toMatchObject({ content: { 'application/json': { schema: {
    required: expect.arrayContaining(['total_minor', 'items', 'promotion']),
    properties: { total_minor: { type: 'string' } },
  } } } });
  expect(spec.paths[basePath]?.post?.requestBody).toMatchObject({ required: true, content: { 'application/json': { schema: {
    additionalProperties: false, required: ['cartId', 'walletId', 'idempotencyKey'],
  } } } });
  expect(spec.paths[basePath]?.post?.responses['201']).toMatchObject({ content: { 'application/json': { schema: {
    properties: { total_minor: { type: 'string' } },
  } } } });
  for (const [path, method, required] of [
    ['/v1/commerce/cart', 'post', ['marketId']],
    ['/v1/commerce/cart/{cartId}/items', 'post', ['variantId', 'quantity']],
    ['/v1/commerce/cart/{cartId}/items/{itemId}', 'patch', ['quantity']],
  ] as const) {
    expect(spec.paths[path]?.[method]?.requestBody).toMatchObject({ required: true, content: { 'application/json': {
      schema: { additionalProperties: false, required },
    } } });
  }
  expect((await server.inject({ method: 'POST', url: '/v1/commerce/cart', headers, payload: { marketId: 'invalid' } })).statusCode).toBe(400);
  expect((await server.inject({ method: 'POST', url: `/v1/commerce/cart/${cartId}/items`, headers, payload: { variantId, quantity: 2 } })).statusCode).toBe(400);
  expect((await server.inject({ method: 'PATCH', url: `/v1/commerce/cart/${cartId}/items/${variantId}`, headers, payload: { quantity: '2', variantId } })).statusCode).toBe(400);
  expect(tx.commerceCarts.findFirst).not.toHaveBeenCalled();

  const quote = await server.inject({ url: `${basePath}/preview?cartId=${cartId}`, headers });
  expect(quote.statusCode).toBe(200);
  expect(quote.json()).toMatchObject({ subtotal_minor: '3000', discount_minor: '0', total_minor: '3000', promotion: null });
  expect((await server.inject({ url: `${basePath}/preview?cartId=${cartId}`, headers: { cookie: 'session=other' } })).statusCode).toBe(404);
  expect((await server.inject({ method: 'POST', url: basePath, headers, payload: { ...request, total_minor: '1' } })).statusCode).toBe(400);
  expect(wallet.reserveForOrder).not.toHaveBeenCalled();
  expect(tx.commerceOrders.create).not.toHaveBeenCalled();
});

it('keeps an unlisted line removable without leaking its contents, and blocks a quote', async () => {
  const { server, tx } = await setup();
  tx.catalogProductVariants.findUnique.mockResolvedValue(null);
  const cart = await server.inject({ method: 'GET', url: '/v1/commerce/cart', headers });
  expect(cart.statusCode).toBe(200);
  expect(cart.json()).toMatchObject({ subtotal_minor: '0', items: [{ id: 'line', unlisted: true, available: false, product_name: '', variant_name: '' }] });
  expect(cart.body).not.toContain('AS-01');
  expect(tx.catalogProductVariants.findUniqueOrThrow).not.toHaveBeenCalled();
  expect((await server.inject({ method: 'GET', url: '/v1/commerce/checkout/preview?cartId=' + cartId, headers })).statusCode).toBe(409);
});

it('does not persist a zero input schema version when no schema is published', async () => {
  const { server, tx } = await setup();
  const variant = await tx.catalogProductVariants.findUnique();
  tx.catalogProductVariants.findUnique.mockResolvedValue({ ...variant, fromCatalogInputSchemasVariantId: [] });
  const add = await server.inject({ method: 'POST', url: '/v1/commerce/cart/' + cartId + '/items', headers, payload: { variantId, quantity: '1' } });
  expect(add.statusCode).toBe(409);
  expect(add.body).toContain('input schema');
});

it.each([0, 1])('blocks a two-unit game cart with %i verified units before any order or wallet operation', async count => {
  const { server, tx, wallet } = await setup();
  const variant = await tx.catalogProductVariants.findUnique();
  tx.catalogProductVariants.findUnique.mockResolvedValue({ ...variant, _count: { fromCatalogInventoryItemsVariantId: count } });
  const url = '/v1/commerce/checkout';
  const preview = await server.inject({ method: 'GET', url: url + '/preview?cartId=' + cartId, headers });
  expect(preview.statusCode).toBe(200);
  expect(preview.json().items[0].available).toBe(false);
  expect(tx.catalogProductVariants.findUnique).toHaveBeenLastCalledWith(expect.objectContaining({
    where: expect.objectContaining({ relatedProductId: expect.objectContaining({ status: 'published', relatedMarketId: { active: true } }) }),
    include: expect.objectContaining({ _count: { select: { fromCatalogInventoryItemsVariantId: { where: {
      state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: expect.any(Date) } }], fromDigitalDeliveryCodesInventoryItemId: { is: null },
    } } } } }),
  }));
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(409);
  expect(tx.commerceOrders.create).not.toHaveBeenCalled();
  expect(wallet.reserveForOrder).not.toHaveBeenCalled();
});

it('quotes, fulfills and captures exactly once using the isolated delivery dependency', async () => {
  const deliver = vi.fn().mockResolvedValue(true);
  const { server, wallet, tx } = await setup(deliver);
  const url = '/v1/commerce/checkout';
  const quote = await server.inject({ method: 'GET', url: `${url}/preview?cartId=${cartId}`, headers });
  expect(quote.statusCode).toBe(200);
  expect(quote.json()).toMatchObject({ total_minor: '3000', items: [{ unit_price_minor: '1500', available: true }] });
  expect((await server.inject({ method: 'POST', url, payload: request })).statusCode).toBe(401);
  const placed = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(placed.statusCode, placed.body).toBe(201);
  expect(placed.json()).toMatchObject({ id: orderId, status: 'completed', mode: 'test', total_minor: '3000' });
  expect(tx.catalogInventoryItems.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: { state: 'consumed' } }));
  expect(tx.digitalDeliveryCodes.updateMany).not.toHaveBeenCalled();
  expect(placed.body).not.toContain('00042');
  expect(tx.commerceFulfillments.create).toHaveBeenCalledWith({ data: { order_item_id: 'fixture-order-item', fulfillment_number: 1, method: 'provider', status: 'pending' } });
  expect(tx.commerceFulfillments.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'completed' }) }));
  expect(tx.commerceOrderStatusHistory.createMany).toHaveBeenCalledOnce();
  const replay = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(replay.json()).toMatchObject({ id: orderId, status: 'completed' });
  expect(deliver).toHaveBeenCalledExactlyOnceWith(['fixture-order-item']);
  expect(wallet.reserveForOrder).toHaveBeenCalledOnce();
  expect(wallet.captureReservation).toHaveBeenCalledExactlyOnceWith('test-reserve', tx);
  const detail = `/v1/commerce/orders/me/${orderId}`;
  expect((await server.inject({ method: 'GET', url: detail, headers })).json()).toMatchObject({ status: 'completed' });
  expect((await server.inject({ method: 'GET', url: detail, headers: { cookie: 'session=other' } })).statusCode).toBe(404);
});

it('enforces the server directory again and rolls back a simulated delivery failure', async () => {
  const deliver = vi.fn().mockResolvedValue(false);
  const { server, wallet, tx } = await setup(deliver);
  const url = '/v1/commerce/checkout';
  tx.gameGameServers.findMany.mockResolvedValueOnce([]);
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(409);
  expect(deliver).not.toHaveBeenCalled();
  expect(wallet.reserveForOrder).not.toHaveBeenCalled();
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(503);
  expect(wallet.captureReservation).not.toHaveBeenCalled();
  expect(tx.systemIdempotencyKeys.update).not.toHaveBeenCalled();
  expect((await server.inject({ method: 'GET', url: `/v1/commerce/orders/me/${orderId}`, headers })).statusCode).toBe(404);
});

it('blocks quotes and checkout for a server code that matches more than one active region', async () => {
  const deliver = vi.fn();
  const { server, wallet, tx } = await setup(deliver);
  tx.gameGameServers.findMany.mockResolvedValue([{ id: 'th-server' }, { id: 'jp-server' }]);
  const url = '/v1/commerce/checkout';
  const quote = await server.inject({ method: 'GET', url: `${url}/preview?cartId=${cartId}`, headers });
  expect(quote.statusCode).toBe(409);
  const placed = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(placed.statusCode).toBe(409);
  expect(tx.gameGameServers.findMany).toHaveBeenCalledWith({
    where: { game_id: gameId, server_code: 'AS-01', active: true },
    take: 2, select: { id: true },
  });
  expect(tx.commerceOrders.create).not.toHaveBeenCalled();
  expect(wallet.reserveForOrder).not.toHaveBeenCalled();
  expect(deliver).not.toHaveBeenCalled();
});

it('does not reserve twice on replay or let another cart take already locked game stock', async () => {
  const { server, wallet, tx } = await setup();
  const post = (payload: typeof request) => server.inject({ method: 'POST', url: '/v1/commerce/checkout', headers, payload });
  expect((await post(request)).statusCode).toBe(201);
  expect((await post(request)).statusCode).toBe(201);
  tx.systemIdempotencyKeys.findUnique.mockResolvedValueOnce(null);
  tx.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
  const next = await post({ ...request, cartId: '00000000-0000-4000-8000-000000000123', idempotencyKey: 'another-cart-checkout' });
  expect(next.statusCode).toBe(409);
  expect(tx.catalogInventoryItems.updateMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ data: { state: 'reserved' } }));
  expect(tx.commerceCarts.update).toHaveBeenCalledExactlyOnceWith({ where: { id: cartId }, data: { status: 'converted' } });
  expect(wallet.reserveForOrder).toHaveBeenCalledOnce();
});

it('leaves normal delivery pending and refuses production checkout when purchases are disabled', async () => {
  const { server, wallet, tx } = await setup();
  const url = '/v1/commerce/checkout';
  vi.stubEnv('NODE_ENV', 'production');
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(503);
  expect(tx.commerceOrders.create).not.toHaveBeenCalled();
  vi.stubEnv('NODE_ENV', 'test');
  const placed = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(placed.statusCode, placed.body).toBe(201);
  expect(placed.json()).toMatchObject({ status: 'awaiting_payment', mode: 'test' });
  expect(wallet.captureReservation).not.toHaveBeenCalled();
  expect(tx.commerceFulfillments.updateMany).not.toHaveBeenCalled();
});

it.each(['membership', 'prepaid'] as const)('delivers only the encrypted stock allocated to the test %s order', async productType => {
  const deliver = vi.fn().mockResolvedValue(true);
  const { server, wallet, tx } = await setup(undefined, productType, deliver);
  const crypto = new DeliveryCodeCrypto(stockKey, 'v1');
  const codes = ['fixture-first-code', 'fixture-second-code'];
  tx.digitalDeliveryCodes.findMany.mockResolvedValue(codes.map((code, index) => ({
    inventory_item_id: index === 0 ? 'stock-a' : 'stock-b',
    allocated_order_item_id: 'fixture-order-item', ciphertext: crypto.encrypt(code).ciphertext, key_version: 'v1',
  })));
  const url = '/v1/commerce/checkout';
  const placed = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(placed.statusCode, placed.body).toBe(201);
  expect(placed.json()).toMatchObject({ status: 'completed' });
  expect(placed.body).not.toContain('fixture-first-code');
  expect(deliver).toHaveBeenCalledExactlyOnceWith(userId, codes.map(code => ({ orderItemId: 'fixture-order-item', code })));
  expect(tx.commerceFulfillments.create).toHaveBeenCalledWith({ data: expect.objectContaining({ method: 'code' }) });
  expect(tx.catalogInventoryItems.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: { state: 'consumed' } }));
  expect(tx.catalogInventoryMovements.createMany).toHaveBeenLastCalledWith({ data: [
    expect.objectContaining({ inventory_item_id: 'stock-a', order_item_id: 'fixture-order-item', movement_type: 'consume' }),
    expect.objectContaining({ inventory_item_id: 'stock-b', order_item_id: 'fixture-order-item', movement_type: 'consume' }),
  ] });
  const replay = await server.inject({ method: 'POST', url, headers, payload: request });
  expect(replay.json()).toMatchObject({ id: orderId, status: 'completed' });
  expect(wallet.captureReservation).toHaveBeenCalledOnce();
  expect(deliver).toHaveBeenCalledOnce();
});

it('rolls back a stale allocation and never hands an incomplete order to the code fixture', async () => {
  const deliver = vi.fn().mockResolvedValue(true);
  const { server, wallet, tx } = await setup(undefined, 'prepaid', deliver);
  const url = '/v1/commerce/checkout';
  tx.digitalDeliveryCodes.updateMany.mockResolvedValueOnce({ count: 1 });
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(409);
  expect(wallet.reserveForOrder).not.toHaveBeenCalled();
  tx.digitalDeliveryCodes.findMany.mockResolvedValueOnce([]);
  expect((await server.inject({ method: 'POST', url, headers, payload: request })).statusCode).toBe(409);
  expect(deliver).not.toHaveBeenCalled();
  expect(wallet.captureReservation).not.toHaveBeenCalled();
  expect(tx.systemIdempotencyKeys.update).not.toHaveBeenCalled();
});
