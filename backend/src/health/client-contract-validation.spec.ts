import { VersioningType, type ExecutionContext } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { apiErrorSchema } from '@socialone/contracts';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { attachRequestContext } from '../common/request-context.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { SessionAuthGuard } from '../modules/auth/session-auth.guard.js';
import { CommerceController } from '../modules/commerce/commerce.controller.js';
import { CommerceService } from '../modules/commerce/commerce.service.js';
import { FinanceController } from '../modules/finance/finance.controller.js';
import { FinanceService } from '../modules/finance/finance.service.js';
import { LedgerService } from '../modules/finance/ledger.service.js';
import { WalletOperationsService } from '../modules/finance/wallet-operations.service.js';
import { SupportController } from '../modules/support/support.controller.js';
import { SupportService } from '../modules/support/support.service.js';

it('rejects malformed owned-resource IDs at the same boundary documented for checkout preview', async () => {
  const orderForUser = vi.fn().mockResolvedValue(null);
  const checkoutPreview = vi.fn().mockResolvedValue({ total_minor: '2500' });
  const walletHistory = vi.fn();
  const refundForUser = vi.fn();
  const ticketForUser = vi.fn();
  const publicReviews = vi.fn();
  const module = await Test.createTestingModule({
    controllers: [CommerceController, FinanceController, SupportController],
    providers: [
      { provide: CommerceService, useValue: { orderForUser, checkoutPreview } },
      { provide: FinanceService, useValue: { walletHistory, refundForUser } },
      { provide: SupportService, useValue: { ticketForUser, publicReviews } },
      { provide: AuthorizationService, useValue: {} },
      { provide: LedgerService, useValue: {} },
      { provide: WalletOperationsService, useValue: {} },
    ],
  }).overrideGuard(SessionAuthGuard).useValue({
    canActivate(context: ExecutionContext) {
      context.switchToHttp().getRequest().user = { id: 'fixture-customer' };
      return true;
    },
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    app.getHttpAdapter().getInstance().addHook('onRequest', attachRequestContext);
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    for (const url of [
      '/v1/commerce/checkout/preview?cartId=fixture-invalid',
      '/v1/commerce/orders/me/fixture-invalid',
      '/v1/finance/wallets/me/fixture-invalid/entries',
      '/v1/finance/refunds/me/fixture-invalid',
      '/v1/support/tickets/me/fixture-invalid',
      '/v1/support/reviews/order-items/fixture-invalid',
    ]) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(400);
      expect(apiErrorSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
    }
    for (const handler of [orderForUser, checkoutPreview, walletHistory, refundForUser, ticketForUser, publicReviews]) {
      expect(handler).not.toHaveBeenCalled();
    }
    const id = '00000000-0000-4000-8000-000000000092';
    const missing = await app.inject({ method: 'GET', url: `/v1/commerce/orders/me/${id}` });
    expect(missing.statusCode).toBe(404);
    expect(orderForUser).toHaveBeenCalledWith('fixture-customer', id);
    const preview = await app.inject({ method: 'GET', url: `/v1/commerce/checkout/preview?cartId=${id}&promotionCode=FIXTURE` });
    expect(preview.json()).toEqual({ total_minor: '2500' });
    expect(checkoutPreview).toHaveBeenCalledWith('fixture-customer', id, 'FIXTURE');
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Fixture').setVersion('1').build());
    expect(document.paths['/v1/commerce/checkout/preview']?.get?.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'cartId', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } }),
      expect.objectContaining({ name: 'promotionCode', in: 'query', required: false }),
    ]));
  } finally {
    await app.close();
  }
});
