import { Body, Controller, Delete, Get, Header, NotFoundException, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiParam, ApiProduces, ApiQuery, ApiTags } from '@nestjs/swagger';
import { commerceCartItemInputSchema, commerceCheckoutPreviewQuerySchema, commerceCheckoutRequestSchema } from '@socialone/contracts';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CommerceService } from './commerce.service.js';

type UserRequest = { user: { id: string }; requestId?: string; correlationId?: string };
const entityIdPipe = new ZodValidationPipe(z.string().uuid());
const optionalMarketIdPipe = new ZodValidationPipe(z.string().uuid().optional());
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.string().trim().max(40).optional() }).strict();
const orderHistorySchema = pageSchema.extend({ productType: z.literal('social_service').optional() });
const cartSchema = z.object({ marketId: z.string().uuid() }).strict();
const updateCartItemSchema = commerceCartItemInputSchema.omit({ variantId: true });
const cancelSchema = z.object({ reason: z.string().trim().min(3).max(300) }).strict();
const orderStatusSchema = z.object({ status: z.enum(['cancelled', 'failed']), reason: z.string().trim().min(3).max(300) }).strict();
const favoriteSchema = z.object({ productId: z.string().uuid() }).strict();
const uuidField = { type: 'string', format: 'uuid' };
const currencyField = { type: 'string', minLength: 3, maxLength: 3 };
const minorAmount = { type: 'string', pattern: '^\\d+$' };
const promotionCodeField = { type: 'string', minLength: 3, maxLength: 64 };
const amountFields = { subtotal_minor: minorAmount, discount_minor: minorAmount, total_minor: minorAmount };
const cartItemFields = { quantity: { type: 'string', pattern: '^(?:0|[1-9]\\d{0,7})(?:\\.\\d{1,8})?$' }, inputs: { type: 'object', additionalProperties: true } };
const cartSummaryFields = {
  cart_id: uuidField, market_id: uuidField, currency_code: currencyField, ...amountFields,
  items: { type: 'array', items: {
    type: 'object', required: ['id', 'variant_id', 'product_name', 'variant_name', 'quantity', 'unit_price_minor', 'line_total_minor', 'currency_code', 'available'],
    properties: {
      id: uuidField, variant_id: uuidField, product_name: { type: 'string' }, variant_name: { type: 'string' },
      quantity: { type: 'string' }, unit_price_minor: minorAmount, line_total_minor: minorAmount,
      currency_code: currencyField, available: { type: 'boolean' }, unlisted: { type: 'boolean' },
    },
  } },
};
const quoteFields = {
  ...cartSummaryFields,
  promotion: { type: 'object', nullable: true, required: ['eligible', 'reason'], properties: {
    eligible: { type: 'boolean' }, reason: { type: 'string' }, currency_code: currencyField,
    discount_minor: minorAmount, payable_minor: minorAmount,
    stacking: { type: 'boolean', enum: [false] }, redemption_reserved: { type: 'boolean', enum: [false] },
  } },
};
const orderFields = { id: uuidField, order_number: { type: 'string' }, currency_code: currencyField, status: { type: 'string' }, ...amountFields };

@Controller({ path: 'commerce', version: '1' })
@ApiTags('Cart, Checkout, Orders and Receipts')
@UseGuards(SessionAuthGuard)
export class CommerceController {
  constructor(private readonly commerce: CommerceService, private readonly authorization: AuthorizationService) {}

  @Get('cart')
  @ApiQuery({ name: 'marketId', required: false, schema: uuidField })
  cart(@Req() req: UserRequest, @Query('marketId', optionalMarketIdPipe) marketId?: string) { return this.commerce.cartForUser(req.user.id, marketId); }
  @Post('cart')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['marketId'], properties: { marketId: uuidField } } })
  @ApiCreatedResponse({ schema: { type: 'object', required: Object.keys(cartSummaryFields), properties: cartSummaryFields } })
  createCart(@Req() req: UserRequest, @Body(new ZodValidationPipe(cartSchema)) body: z.infer<typeof cartSchema>) { return this.commerce.getOrCreateCart(req.user.id, body.marketId); }
  @Post('cart/:cartId/items')
  @ApiParam({ name: 'cartId', schema: uuidField })
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['variantId', 'quantity'], properties: { variantId: uuidField, ...cartItemFields } } })
  addItem(@Req() req: UserRequest, @Param('cartId', entityIdPipe) cartId: string, @Body(new ZodValidationPipe(commerceCartItemInputSchema)) body: z.infer<typeof commerceCartItemInputSchema>) { return this.commerce.addCartItem(req.user.id, cartId, body); }
  @Patch('cart/:cartId/items/:itemId')
  @ApiParam({ name: 'cartId', schema: uuidField })
  @ApiParam({ name: 'itemId', schema: uuidField })
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['quantity'], properties: cartItemFields } })
  updateItem(@Req() req: UserRequest, @Param('cartId', entityIdPipe) cartId: string, @Param('itemId', entityIdPipe) itemId: string, @Body(new ZodValidationPipe(updateCartItemSchema)) body: z.infer<typeof updateCartItemSchema>) { return this.commerce.updateCartItem(req.user.id, cartId, itemId, body); }
  @Delete('cart/:cartId/items/:itemId') removeItem(@Req() req: UserRequest, @Param('cartId', entityIdPipe) cartId: string, @Param('itemId', entityIdPipe) itemId: string) { return this.commerce.removeCartItem(req.user.id, cartId, itemId); }
  @Get('checkout/preview')
  @ApiQuery({ name: 'cartId', required: true, schema: uuidField })
  @ApiQuery({ name: 'promotionCode', required: false, schema: promotionCodeField })
  @ApiOkResponse({ schema: { type: 'object', required: Object.keys(quoteFields), properties: quoteFields } })
  checkoutPreview(@Req() req: UserRequest, @Query(new ZodValidationPipe(commerceCheckoutPreviewQuerySchema)) query: z.infer<typeof commerceCheckoutPreviewQuerySchema>) { return this.commerce.checkoutPreview(req.user.id, query.cartId, query.promotionCode); }
  @Post('checkout')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['cartId', 'walletId', 'idempotencyKey'],
    properties: { cartId: uuidField, walletId: uuidField, idempotencyKey: { type: 'string', pattern: '^[A-Za-z0-9_-]{16,128}$' }, promotionCode: promotionCodeField },
  } })
  @ApiCreatedResponse({ schema: { type: 'object', required: Object.keys(orderFields), properties: orderFields } })
  checkout(@Req() req: UserRequest, @Body(new ZodValidationPipe(commerceCheckoutRequestSchema)) body: z.infer<typeof commerceCheckoutRequestSchema>) { return this.commerce.checkout(req.user.id, body.cartId, body.idempotencyKey, body.walletId, body.promotionCode); }
  @Get('orders/me') orders(@Req() req: UserRequest, @Query(new ZodValidationPipe(orderHistorySchema)) query: z.infer<typeof orderHistorySchema>) { return this.commerce.ordersForUser(req.user.id, query); }
  @Get('orders/me/:orderId') async order(@Req() req: UserRequest, @Param('orderId', entityIdPipe) orderId: string) { const order = await this.commerce.orderForUser(req.user.id, orderId); if (!order) throw new NotFoundException('Order not found'); return order; }
  @Post('orders/me/:orderId/cancel') cancel(@Req() req: UserRequest, @Param('orderId', entityIdPipe) orderId: string, @Body(new ZodValidationPipe(cancelSchema)) body: z.infer<typeof cancelSchema>) { return this.commerce.cancelOrder(req.user.id, orderId, body.reason); }
  @Get('receipts/me')
  @ApiQuery({ name: 'page', required: false, schema: { type: 'integer', minimum: 1, default: 1 } })
  @ApiQuery({ name: 'pageSize', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } })
  receipts(@Req() req: UserRequest, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.commerce.receiptsForUser(req.user.id, query); }
  @Get('receipts/me/:receiptId') async receipt(@Req() req: UserRequest, @Param('receiptId', entityIdPipe) id: string) { const receipt = await this.commerce.receiptForUser(req.user.id, id); if (!receipt) throw new NotFoundException('Receipt not found'); return { ...receipt, amount_minor: receipt.amount_minor.toString(), download_ready: true }; }
  @Get('receipts/me/:receiptId/download')
  @Header('Cache-Control', 'private, no-store')
  @ApiParam({ name: 'receiptId', schema: { type: 'string', format: 'uuid' } })
  @ApiProduces('text/html')
  @ApiOkResponse({ schema: { type: 'string' } })
  async downloadReceipt(
    @Req() req: UserRequest,
    @Param('receiptId', entityIdPipe) id: string,
    @Res({ passthrough: true }) reply: { header(name: string, value: string): unknown },
  ) {
    const receipt = await this.commerce.receiptForUser(req.user.id, id); if (!receipt) throw new NotFoundException('Receipt not found');
    reply.header('Content-Type', 'text/html; charset=utf-8');
    const escape = (value: string) => value.replace(/[&<>"']/gu, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${escape(receipt.receipt_number)}</title><body><h1>SocialOne receipt</h1><p>${escape(receipt.receipt_number)}</p><p>Order: ${escape(receipt.order_id)}</p><p>Amount: ${receipt.amount_minor.toString()} ${escape(receipt.currency_code)}</p><p>Issued: ${escape(receipt.issued_at.toISOString())}</p><pre>${escape(JSON.stringify(receipt.issuer_snapshot))}</pre></body></html>`;
  }
  @Get('favorites') favorites(@Req() req: UserRequest) { return this.commerce.favorites(req.user.id); }
  @Post('favorites') addFavorite(@Req() req: UserRequest, @Body(new ZodValidationPipe(favoriteSchema)) body: z.infer<typeof favoriteSchema>) { return this.commerce.setFavorite(req.user.id, body.productId, true); }
  @Delete('favorites/:productId') removeFavorite(@Req() req: UserRequest, @Param('productId', entityIdPipe) productId: string) { return this.commerce.setFavorite(req.user.id, productId, false); }

  @Get('admin/orders') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.read')
  adminOrders(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.commerce.adminOrders(query); }
  @Get('admin/orders/:orderId') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.read')
  @Header('Cache-Control', 'private, no-store')
  async adminOrder(@Req() req: UserRequest, @Param('orderId', entityIdPipe) orderId: string) {
    const order = await this.commerce.adminOrder(orderId);
    const canCancel = order.status === 'awaiting_payment'
      && await this.authorization.hasPermission(req.user.id, 'commerce.orders.manage');
    return { ...order, can_cancel: canCancel };
  }
  @Patch('admin/orders/:orderId/status') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.manage')
  updateOrderStatus(@Req() req: UserRequest, @Param('orderId', entityIdPipe) orderId: string, @Body(new ZodValidationPipe(orderStatusSchema)) body: z.infer<typeof orderStatusSchema>) { return this.commerce.adminOrderStatus(orderId, body.status, req.user.id, body.reason, req.requestId, req.correlationId); }
  @Get('admin/dashboard') @UseGuards(PermissionGuard) @RequirePermissions('reports.read')
  dashboard() { return this.commerce.adminDashboard(); }
}
