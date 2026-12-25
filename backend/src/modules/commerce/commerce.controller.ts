import { Body, Controller, Delete, Get, Header, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CommerceService } from './commerce.service.js';

type UserRequest = { user: { id: string } };
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.string().trim().max(40).optional() }).strict();
const cartSchema = z.object({ marketId: z.string().uuid() }).strict();
const cartItemSchema = z.object({ variantId: z.string().uuid(), quantity: z.string().regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,8})?$/u), inputs: z.record(z.string(), z.unknown()).optional() }).strict();
const updateCartItemSchema = z.object({ quantity: z.string().regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,8})?$/u), inputs: z.record(z.string(), z.unknown()).optional() }).strict();
const checkoutSchema = z.object({ cartId: z.string().uuid(), walletId: z.string().uuid(), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/u), promotionCode: z.string().trim().min(3).max(64).optional() }).strict();
const cancelSchema = z.object({ reason: z.string().trim().min(3).max(300) }).strict();
const orderStatusSchema = z.object({ status: z.enum(['cancelled', 'failed']), reason: z.string().trim().min(3).max(300) }).strict();
const favoriteSchema = z.object({ productId: z.string().uuid() }).strict();

@Controller({ path: 'commerce', version: '1' })
@ApiTags('Cart, Checkout, Orders and Receipts')
@UseGuards(SessionAuthGuard)
export class CommerceController {
  constructor(private readonly commerce: CommerceService) {}

  @Get('cart') cart(@Req() req: UserRequest, @Query('marketId') marketId?: string) { return this.commerce.cartForUser(req.user.id, marketId); }
  @Post('cart') createCart(@Req() req: UserRequest, @Body(new ZodValidationPipe(cartSchema)) body: z.infer<typeof cartSchema>) { return this.commerce.getOrCreateCart(req.user.id, body.marketId); }
  @Post('cart/:cartId/items') addItem(@Req() req: UserRequest, @Param('cartId') cartId: string, @Body(new ZodValidationPipe(cartItemSchema)) body: z.infer<typeof cartItemSchema>) { return this.commerce.addCartItem(req.user.id, cartId, body); }
  @Patch('cart/:cartId/items/:itemId') updateItem(@Req() req: UserRequest, @Param('cartId') cartId: string, @Param('itemId') itemId: string, @Body(new ZodValidationPipe(updateCartItemSchema)) body: z.infer<typeof updateCartItemSchema>) { return this.commerce.updateCartItem(req.user.id, cartId, itemId, body); }
  @Delete('cart/:cartId/items/:itemId') removeItem(@Req() req: UserRequest, @Param('cartId') cartId: string, @Param('itemId') itemId: string) { return this.commerce.removeCartItem(req.user.id, cartId, itemId); }
  @Get('checkout/preview') checkoutPreview(@Req() req: UserRequest, @Query('cartId') cartId: string, @Query('promotionCode') promotionCode?: string) { return this.commerce.checkoutPreview(req.user.id, cartId, promotionCode); }
  @Post('checkout') checkout(@Req() req: UserRequest, @Body(new ZodValidationPipe(checkoutSchema)) body: z.infer<typeof checkoutSchema>) { return this.commerce.checkout(req.user.id, body.cartId, body.idempotencyKey, body.walletId, body.promotionCode); }
  @Get('orders/me') orders(@Req() req: UserRequest, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.commerce.ordersForUser(req.user.id, query); }
  @Get('orders/me/:orderId') async order(@Req() req: UserRequest, @Param('orderId') orderId: string) { const order = await this.commerce.orderForUser(req.user.id, orderId); if (!order) throw new NotFoundException('Order not found'); return order; }
  @Post('orders/me/:orderId/cancel') cancel(@Req() req: UserRequest, @Param('orderId') orderId: string, @Body(new ZodValidationPipe(cancelSchema)) body: z.infer<typeof cancelSchema>) { return this.commerce.cancelOrder(req.user.id, orderId, body.reason); }
  @Get('receipts/me') receipts(@Req() req: UserRequest, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.commerce.receiptsForUser(req.user.id, query); }
  @Get('receipts/me/:receiptId') async receipt(@Req() req: UserRequest, @Param('receiptId') id: string) { const receipt = await this.commerce.receiptForUser(req.user.id, id); if (!receipt) throw new NotFoundException('Receipt not found'); return { ...receipt, amount_minor: receipt.amount_minor.toString(), download_ready: true }; }
  @Get('receipts/me/:receiptId/download') @Header('Content-Type', 'text/html; charset=utf-8')
  async downloadReceipt(@Req() req: UserRequest, @Param('receiptId') id: string) {
    const receipt = await this.commerce.receiptForUser(req.user.id, id); if (!receipt) throw new NotFoundException('Receipt not found');
    const escape = (value: string) => value.replace(/[&<>"']/gu, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${escape(receipt.receipt_number)}</title><body><h1>SocialOne receipt</h1><p>${escape(receipt.receipt_number)}</p><p>Order: ${escape(receipt.order_id)}</p><p>Amount: ${receipt.amount_minor.toString()} ${escape(receipt.currency_code)}</p><p>Issued: ${escape(receipt.issued_at.toISOString())}</p><pre>${escape(JSON.stringify(receipt.issuer_snapshot))}</pre></body></html>`;
  }
  @Get('favorites') favorites(@Req() req: UserRequest) { return this.commerce.favorites(req.user.id); }
  @Post('favorites') addFavorite(@Req() req: UserRequest, @Body(new ZodValidationPipe(favoriteSchema)) body: z.infer<typeof favoriteSchema>) { return this.commerce.setFavorite(req.user.id, body.productId, true); }
  @Delete('favorites/:productId') removeFavorite(@Req() req: UserRequest, @Param('productId') productId: string) { return this.commerce.setFavorite(req.user.id, productId, false); }

  @Get('admin/orders') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.read')
  adminOrders(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.commerce.adminOrders(query); }
  @Get('admin/orders/:orderId') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.read')
  adminOrder(@Param('orderId') orderId: string) { return this.commerce.adminOrder(orderId); }
  @Patch('admin/orders/:orderId/status') @UseGuards(PermissionGuard) @RequirePermissions('commerce.orders.manage')
  updateOrderStatus(@Req() req: UserRequest, @Param('orderId') orderId: string, @Body(new ZodValidationPipe(orderStatusSchema)) body: z.infer<typeof orderStatusSchema>) { return this.commerce.adminOrderStatus(orderId, body.status, req.user.id, body.reason); }
  @Get('admin/dashboard') @UseGuards(PermissionGuard) @RequirePermissions('reports.read')
  dashboard() { return this.commerce.adminDashboard(); }
}
