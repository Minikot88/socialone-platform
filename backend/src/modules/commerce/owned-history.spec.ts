import { expect, it, vi } from 'vitest';
import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { FinanceService } from '../finance/finance.service.js';
import { CommerceController } from './commerce.controller.js';
import { CommerceService } from './commerce.service.js';

it('uses the authenticated owner and order number for list, count, and detail', async () => {
  const findMany = vi.fn().mockResolvedValue([]);
  const count = vi.fn().mockResolvedValue(0);
  const findFirst = vi.fn().mockResolvedValue(null);
  const prisma = { commerceOrders: { findMany, count, findFirst } } as unknown as PrismaService;
  const service = new CommerceService(prisma, {} as never, {} as never, {} as never);
  await expect(service.ordersForUser('customer', { q: 'SO-FIX', page: 2, pageSize: 20 })).resolves.toMatchObject({ total: 0, page: 2 });
  const where = { user_id: 'customer', order_number: { contains: 'SO-FIX', mode: 'insensitive' } };
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 20, take: 20 }));
  expect(count).toHaveBeenCalledWith({ where });
  await expect(service.orderForUser('customer', 'different-owner-order')).resolves.toBeNull();
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'different-owner-order', user_id: 'customer' } }));

  await service.ordersForUser('customer', { productType: 'social_service', page: 2, pageSize: 25 });
  const serviceItems = { OR: [
    { relatedVariantId: { relatedProductId: { product_type: 'social_service' } } },
    { variant_id: null, canonical_id: { startsWith: 'social:' } },
  ] };
  const serviceOrders = { user_id: 'customer', fromCommerceOrderItemsOrderId: { some: serviceItems } };
  expect(findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    where: serviceOrders, skip: 25, take: 25,
    select: expect.objectContaining({ fromCommerceOrderItemsOrderId: expect.objectContaining({ where: serviceItems }) }),
  }));
  expect(count).toHaveBeenLastCalledWith({ where: serviceOrders });
});

it('limits refund counts, history and detail to the requester', async () => {
  const findMany = vi.fn().mockResolvedValue([]);
  const count = vi.fn().mockResolvedValue(0);
  const findFirst = vi.fn().mockResolvedValue(null);
  const prisma = { financeRefunds: { findMany, count, findFirst } } as unknown as PrismaService;
  const service = new FinanceService(prisma);
  await expect(service.refundsForUser('customer', { page: 2, pageSize: 25 })).resolves.toMatchObject({ total: 0, page: 2 });
  const where = { requested_by: 'customer' };
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 25, take: 25 }));
  expect(count).toHaveBeenCalledWith({ where });
  await expect(service.refundForUser('customer', 'different-owner-refund')).resolves.toBeNull();
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { ...where, id: 'different-owner-refund' } }));
});

it('advertises the owned receipt download route and returns private HTML only to its owner', async () => {
  const id = '00000000-0000-4000-8000-000000000051';
  const row = {
    id, receipt_number: 'Receipt <fixture>', order_id: 'fixture-order', amount_minor: 789n,
    currency_code: 'THB', issued_at: new Date('2026-12-27T05:00:00Z'), issuer_snapshot: {},
  };
  const where = { relatedOrderId: { user_id: 'owner' } };
  const findFirst = vi.fn(async (query) => query.where.relatedOrderId.user_id === 'owner' ? row : null);
  const findMany = vi.fn().mockResolvedValue([row]);
  const count = vi.fn().mockResolvedValue(1);
  const prisma = { commerceReceipts: { findMany, findFirst, count } } as unknown as PrismaService;
  const commerce = new CommerceService(prisma, {} as never, {} as never, {} as never);
  const module = await Test.createTestingModule({
    controllers: [CommerceController],
    providers: [
      { provide: CommerceService, useValue: commerce },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: {} },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const base = '/v1/commerce/receipts/me';
    const url = `${base}/${id}/download`;
    const owner = { cookie: 'session=owner' };
    const history = await app.inject({ url: base, headers: owner });
    expect(history.json()).toMatchObject({ data: [{ id, amount_minor: '789', download_ready: true, download_path: url }], total: 1 });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    expect(count).toHaveBeenCalledWith({ where });
    const nextPage = await app.inject({ url: `${base}?page=2&pageSize=50`, headers: owner });
    expect(nextPage.json()).toMatchObject({ page: 2, pageSize: 50 });
    expect(findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      where, skip: 50, take: 50, orderBy: [{ issued_at: 'desc' }, { id: 'asc' }],
    }));
    expect((await app.inject({ url })).statusCode).toBe(401);
    expect((await app.inject({ url: `${base}/invalid/download`, headers: owner })).statusCode).toBe(400);
    expect(findFirst).not.toHaveBeenCalled();
    const other = await app.inject({ url, headers: { cookie: 'session=another-customer' } });
    expect(other.statusCode).toBe(404);
    expect(other.headers['content-type']).toContain('application/json');
    const receipt = await app.inject({ url, headers: owner });
    expect(receipt.statusCode).toBe(200);
    expect(receipt.headers['content-type']).toContain('text/html');
    expect(receipt.headers['cache-control']).toBe('private, no-store');
    expect(receipt.body).toContain('Receipt &lt;fixture&gt;');
    expect(findFirst).toHaveBeenLastCalledWith({ where: { id, ...where } });
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Receipt fixture').setVersion('1').build());
    const operation = document.paths[`${base}/{receiptId}/download`]?.get;
    expect(operation?.responses['200']).toMatchObject({ content: { 'text/html': { schema: { type: 'string' } } } });
    expect(document.paths[base]?.get?.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } }),
      expect.objectContaining({ name: 'pageSize', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } }),
    ]));
  } finally {
    await app.close();
  }
});

it('projects only published favorites and removes them by owner and product', async () => {
  const findMany = vi.fn().mockResolvedValue([]);
  const findFirst = vi.fn().mockResolvedValue(null);
  const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
  const prisma = {
    commerceFavorites: { findMany, deleteMany },
    catalogProducts: { findFirst },
  } as unknown as PrismaService;
  const service = new CommerceService(prisma, {} as never, {} as never, {} as never);
  await service.favorites('customer');
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { user_id: 'customer', relatedProductId: { status: 'published', published_at: { lte: expect.any(Date) }, relatedMarketId: { active: true } } },
  }));
  await expect(service.setFavorite('customer', 'unpublished-product', true)).rejects.toThrow('Favorite product not found');
  await service.setFavorite('customer', 'existing-product', false);
  expect(deleteMany).toHaveBeenCalledWith({ where: { user_id: 'customer', product_id: 'existing-product' } });
});
