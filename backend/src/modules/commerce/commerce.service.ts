import { ConflictException, Inject, Injectable, NotFoundException, Optional, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService, redactSensitiveText } from '../audit/audit.service.js';
import { validateConfiguredInput } from '../catalog/input-validation.js';
import { publicProductWhere } from '../catalog/catalog-public-policy.js';
import { isVariantAvailable } from '../catalog/pricing.js';
import { WalletOperationsService } from '../finance/wallet-operations.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { requestDigest } from '../finance/finance-domain.js';
import { invalidGameServerMessage, isActiveGameServer } from '../game/server-identity.js';
import { promotionEligibilityFailure } from '../content/content-eligibility.js';
import { calculatePromotionDiscount } from '../content/content-validation.js';
import { ContentService } from '../content/content.service.js';
import { assertPurchasableProduct, calculateLineTotalMinor } from './commerce-domain.js';
import { deliverReservedCodes, ISOLATED_CODE_DELIVERY, type IsolatedCodeDelivery } from './isolated-code-delivery.js';
import { decryptSensitiveInput, encryptSensitiveInput } from './sensitive-input-crypto.js';

type PageQuery = { page?: number; pageSize?: number; q?: string; status?: string };
type CartItemInput = { variantId: string; quantity: string; inputs?: unknown };
const adminOrderCancelAction = 'commerce.order.admin_cancel';
const pageDefaults = (query: PageQuery) => ({ page: query.page ?? 1, pageSize: query.pageSize ?? 25 });
const openCartState = () => ({ status: 'open', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] });
export const ISOLATED_GAME_DELIVERY = Symbol('isolated-game-delivery');
type IsolatedGameDelivery = (orderItemIds: readonly string[]) => Promise<boolean>;
class MissingCurrentPrice extends ServiceUnavailableException {}
class InvalidCartLine extends ConflictException {}

function coversQuantity(variant: { stockRequired: boolean; stockCount: number; fulfillmentMode: string }, quantity: string) {
  const units = Number(quantity);
  if (!Number.isFinite(units) || units <= 0) return false;
  if (variant.fulfillmentMode !== 'redirect' && !Number.isSafeInteger(units)) return false;
  if (variant.stockRequired) return Number.isSafeInteger(units) && variant.stockCount >= units;
  return isVariantAvailable({
    variantActive: true, productActive: true, published: true, marketActive: true,
    fulfillmentMode: variant.fulfillmentMode, inventoryManaged: variant.stockCount > 0, stockCount: variant.stockCount,
  }) && (variant.fulfillmentMode === 'redirect' || variant.stockCount >= units);
}

function isTransactionWriteConflict(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  const driverError = error.meta?.driverAdapterError as { cause?: { kind?: string } } | undefined;
  return error.code === 'P2034' || (error.code === 'P2010' && driverError?.cause?.kind === 'TransactionWriteConflict');
}

@Injectable()
export class CommerceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletOperationsService,
    private readonly notifications: NotificationService,
    private readonly content: ContentService,
    @Optional() @Inject(ISOLATED_GAME_DELIVERY) private readonly isolatedGameDelivery?: IsolatedGameDelivery,
    @Optional() @Inject(ISOLATED_CODE_DELIVERY) private readonly isolatedCodeDelivery?: IsolatedCodeDelivery,
    @Inject(AuditService) private readonly audit?: AuditService,
  ) {}

  async getOrCreateCart(userId: string, marketId: string) {
    const market = await this.prisma.catalogMarkets.findFirst({ where: { id: marketId, active: true }, select: { id: true } });
    if (!market) throw new NotFoundException('Active market not found');
    const current = await this.prisma.commerceCarts.findFirst({ where: { user_id: userId, market_id: marketId, ...openCartState() }, orderBy: { updated_at: 'desc' } });
    if (current) return this.cartSummary(current.id, userId);
    const cart = await this.prisma.commerceCarts.create({ data: { user_id: userId, market_id: marketId, currency_code: (await this.prisma.catalogMarkets.findUniqueOrThrow({ where: { id: marketId }, select: { currency_code: true } })).currency_code, status: 'open' } });
    return this.cartSummary(cart.id, userId);
  }

  async cartForUser(userId: string, marketId?: string) {
    const cart = await this.prisma.commerceCarts.findFirst({ where: { user_id: userId, ...openCartState(), ...(marketId ? { market_id: marketId } : {}) }, orderBy: { updated_at: 'desc' } });
    if (!cart) return { data: [], subtotal_minor: '0', currency_code: null, cart_id: null };
    return this.cartSummary(cart.id, userId);
  }

  async addCartItem(userId: string, cartId: string, input: CartItemInput) {
    const cart = await this.ownedOpenCart(userId, cartId);
    const variant = await this.variantForCheckout(input.variantId, cart.currency_code, input.inputs);
    if (!variant.schemaVersion) throw new ConflictException('Publish an input schema before adding this variant');
    const quantity = this.validQuantity(input.quantity);
    if (!coversQuantity(variant, quantity)) throw new ConflictException('Insufficient verified inventory');
    if (variant.relatedProductId.market_id !== cart.market_id) throw new ConflictException('Product is not available in this cart market');
    const existing = await this.prisma.commerceCartItems.findFirst({ where: { cart_id: cart.id, variant_id: variant.id } });
    const saved = existing
      ? await this.prisma.commerceCartItems.update({ where: { id: existing.id }, data: { quantity: new Prisma.Decimal(quantity), input_data_redacted: variant.safeInputs, sensitive_input_ciphertext: variant.sensitiveCiphertext, input_schema_version: variant.schemaVersion } })
      : await this.prisma.commerceCartItems.create({ data: { cart_id: cart.id, variant_id: variant.id, quantity: new Prisma.Decimal(quantity), input_data_redacted: variant.safeInputs, sensitive_input_ciphertext: variant.sensitiveCiphertext, input_schema_version: variant.schemaVersion } });
    return { id: saved.id, variant_id: saved.variant_id, quantity: saved.quantity.toString(), input_data: saved.input_data_redacted, has_sensitive_inputs: Boolean(saved.sensitive_input_ciphertext) };
  }

  async updateCartItem(userId: string, cartId: string, itemId: string, input: Pick<CartItemInput, 'quantity' | 'inputs'>) {
    const cart = await this.ownedOpenCart(userId, cartId);
    const item = await this.prisma.commerceCartItems.findFirst({ where: { id: itemId, cart_id: cart.id }, select: { id: true, variant_id: true, input_data_redacted: true, sensitive_input_ciphertext: true } });
    if (!item) throw new NotFoundException('Cart item not found');
    const variant = await this.variantForCheckout(item.variant_id, cart.currency_code, input.inputs ?? item.input_data_redacted, this.prisma, item.sensitive_input_ciphertext);
    if (!variant.schemaVersion) throw new ConflictException('Publish an input schema before editing this variant');
    const quantity = this.validQuantity(input.quantity);
    if (!coversQuantity(variant, quantity)) throw new ConflictException('Insufficient verified inventory');
    if (variant.relatedProductId.market_id !== cart.market_id) throw new ConflictException('Product is not available in this cart market');
    const saved = await this.prisma.commerceCartItems.update({ where: { id: item.id }, data: { quantity: new Prisma.Decimal(quantity), input_data_redacted: variant.safeInputs, sensitive_input_ciphertext: variant.sensitiveCiphertext, input_schema_version: variant.schemaVersion } });
    return { id: saved.id, variant_id: saved.variant_id, quantity: saved.quantity.toString(), input_data: saved.input_data_redacted, has_sensitive_inputs: Boolean(saved.sensitive_input_ciphertext) };
  }

  async removeCartItem(userId: string, cartId: string, itemId: string) {
    const cart = await this.ownedOpenCart(userId, cartId);
    const result = await this.prisma.commerceCartItems.deleteMany({ where: { id: itemId, cart_id: cart.id } });
    return { removed: result.count === 1 };
  }

  private async ownedOpenCart(userId: string, cartId: string) {
    const cart = await this.prisma.commerceCarts.findFirst({ where: { id: cartId, user_id: userId, ...openCartState() } });
    if (!cart) throw new NotFoundException('Open cart not found');
    return cart;
  }

  private validQuantity(value: string) {
    if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,8})?$/u.test(value) || new Prisma.Decimal(value).lte(0)) throw new ConflictException('Quantity must be a positive decimal');
    return value;
  }

  private async variantForCheckout(variantId: string, currencyCode: string, values: unknown, database: Prisma.TransactionClient | PrismaService = this.prisma, sensitiveCiphertext?: Uint8Array | null) {
    const now = new Date();
    const availableInventory = { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: now } }] };
    const variant = await database.catalogProductVariants.findUnique({ where: { id: variantId, status: 'active', relatedProductId: publicProductWhere }, include: {
      _count: { select: { fromCatalogInventoryItemsVariantId: { where: { ...availableInventory, fromDigitalDeliveryCodesInventoryItemId: { is: null } } } } },
      relatedProductId: { include: { relatedMarketId: true } },
      fromDigitalPrepaidDetailsVariantId: true,
      fromDigitalMembershipDetailsVariantId: true,
      fromCatalogPricesVariantId: { where: { currency_code: currencyCode, effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] }, orderBy: { effective_from: 'desc' }, take: 1 },
      fromCatalogInputSchemasVariantId: { where: { status: 'published' }, orderBy: { version: 'desc' }, take: 1, include: { fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' } } } },
    } });
    if (!variant) throw new NotFoundException('Product variant not found');
    try { assertPurchasableProduct(variant.relatedProductId.product_type, variant.relatedProductId.status, variant.status); } catch (error) { throw new InvalidCartLine(error instanceof Error ? error.message : 'Product unavailable'); }
    const price = variant.fromCatalogPricesVariantId[0];
    if (!price) throw new MissingCurrentPrice('Current backend price is unavailable');
    const schema = variant.fromCatalogInputSchemasVariantId[0];
    const fields = schema?.fromCatalogInputSchemaFieldsInputSchemaId ?? [];
    const decodedSensitive = sensitiveCiphertext ? this.decryptSensitiveInputs(sensitiveCiphertext) : {};
    const combinedValues = { ...((values && typeof values === 'object' && !Array.isArray(values) ? values : {}) as Record<string, unknown>), ...decodedSensitive, ...((values && typeof values === 'object' && !Array.isArray(values) ? values : {}) as Record<string, unknown>) };
    const validation = validateConfiguredInput(fields.map((field) => ({ field_key: field.field_key, value_type: field.value_type, required: field.required, validation: field.validation })), combinedValues);
    if (!validation.valid) throw new InvalidCartLine({ message: 'Product inputs are invalid', errors: validation.errors });
    if (variant.relatedProductId.product_type === 'game') {
      if (!variant.relatedProductId.published_at || !variant.relatedProductId.relatedMarketId.active) throw new InvalidCartLine('Game is unavailable');
      const serverCode = combinedValues.server_id ?? combinedValues.server_code;
      if (serverCode !== undefined && !(await isActiveGameServer(database, variant.relatedProductId.id, serverCode, combinedValues.region_code ?? combinedValues.zone_id))) {
        throw new InvalidCartLine({ message: 'Product inputs are invalid', errors: { server_id: invalidGameServerMessage } });
      }
    }
    const sensitiveFields = fields.filter((field) => field.sensitive);
    const sensitiveValues = Object.fromEntries(sensitiveFields.filter((field) => combinedValues[field.field_key] !== undefined).map((field) => [field.field_key, combinedValues[field.field_key]]));
    const safeValues = Object.fromEntries(Object.entries(combinedValues).filter(([key]) => !sensitiveFields.some((field) => field.field_key === key)));
    let sensitiveInputCiphertext: Uint8Array<ArrayBuffer> | null = null;
    if (Object.keys(sensitiveValues).length) {
      const key = process.env.DYNAMIC_INPUT_ENCRYPTION_KEY;
      if (!key) throw new ServiceUnavailableException('Sensitive product inputs are unavailable until the approved encryption key is configured');
      try { sensitiveInputCiphertext = encryptSensitiveInput(sensitiveValues, key, process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_VERSION ?? 'v1'); }
      catch { throw new ServiceUnavailableException('Sensitive product input encryption is unavailable'); }
    }
    const stockRequired = variant.relatedProductId.product_type === 'prepaid' || (variant.relatedProductId.product_type === 'membership' && variant.fromDigitalMembershipDetailsVariantId?.delivery_method === 'code');
    if (variant.relatedProductId.product_type === 'membership' &&
        !['code', 'account', 'manual'].includes(variant.fromDigitalMembershipDetailsVariantId?.delivery_method ?? '')) {
      throw new InvalidCartLine('Membership delivery is unavailable');
    }
    const stockCount = stockRequired ? await database.catalogInventoryItems.count({ where: {
      variant_id: variant.id, ...availableInventory,
      fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } },
    } }) : variant._count.fromCatalogInventoryItemsVariantId;
    return { id: variant.id, fulfillmentMode: variant.fulfillment_mode, relatedProductId: variant.relatedProductId, priceMinor: price.retail_minor, schemaVersion: schema?.version ?? 0, safeInputs: safeValues as Prisma.InputJsonValue, sensitiveCiphertext: sensitiveInputCiphertext, stockRequired, stockCount };
  }

  private decryptSensitiveInputs(ciphertext: Uint8Array): Record<string, unknown> {
    const key = process.env.DYNAMIC_INPUT_ENCRYPTION_KEY;
    if (!key) throw new ServiceUnavailableException('Sensitive product inputs are unavailable until the approved encryption key is configured');
    try { return decryptSensitiveInput(ciphertext, { current: { key, version: process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_VERSION ?? 'v1' }, ...(process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS && process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION ? { previous: { key: process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS, version: process.env.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION } } : {}) }); }
    catch { throw new ServiceUnavailableException('Stored sensitive product input could not be decrypted'); }
  }

  private async cartSummary(cartId: string, userId: string, forQuote = false) {
    const cart = await this.prisma.commerceCarts.findFirst({ where: { id: cartId, user_id: userId, ...openCartState() }, include: { fromCommerceCartItemsCartId: { orderBy: { added_at: 'asc' }, select: { id: true, quantity: true, input_data_redacted: true, sensitive_input_ciphertext: true, variant_id: true } } } });
    if (!cart) throw new NotFoundException('Cart not found');
    let subtotal = 0n;
    const items = [];
    for (const item of cart.fromCommerceCartItemsCartId) {
      const variant = await this.variantForCheckout(item.variant_id, cart.currency_code, item.input_data_redacted, this.prisma, item.sensitive_input_ciphertext)
        .catch(error => {
          if (error instanceof NotFoundException || error instanceof MissingCurrentPrice ||
              (!forQuote && error instanceof InvalidCartLine)) return null;
          throw error;
        });
      if (!variant || variant.relatedProductId.market_id !== cart.market_id) {
        // The owner can still remove this line. Do not return withdrawn names, inputs or a stale price.
        items.push({ id: item.id, variant_id: item.variant_id, quantity: item.quantity.toString(), currency_code: cart.currency_code,
          product_name: '', variant_name: '', available: false, unlisted: true, unit_price_minor: '0', line_total_minor: '0' });
        continue;
      }
      const lineTotal = calculateLineTotalMinor(variant.priceMinor, item.quantity.toString());
      subtotal += lineTotal;
      const stockAvailable = coversQuantity(variant, item.quantity.toString());
      items.push({ id: item.id, variant_id: item.variant_id, product_name: variant.relatedProductId.name, variant_name: (await this.prisma.catalogProductVariants.findUniqueOrThrow({ where: { id: item.variant_id }, select: { name: true } })).name, quantity: item.quantity.toString(), unit_price_minor: variant.priceMinor.toString(), line_total_minor: lineTotal.toString(), currency_code: cart.currency_code, available: stockAvailable, input_data: item.input_data_redacted, has_sensitive_inputs: Boolean(item.sensitive_input_ciphertext) });
    }
    return { cart_id: cart.id, market_id: cart.market_id, currency_code: cart.currency_code, items, subtotal_minor: subtotal.toString(), discount_minor: '0', total_minor: subtotal.toString() };
  }

  async checkoutPreview(userId: string, cartId: string, promotionCode?: string) {
    const cart = await this.cartSummary(cartId, userId, true);
    if (cart.items.some(item => item.unlisted)) throw new ConflictException('Remove unavailable items before checkout');
    if (!promotionCode) return { ...cart, promotion: null };
    const entries = await this.prisma.commerceCartItems.findMany({ where: { cart_id: cartId }, select: { variant_id: true } });
    const variants = entries.length ? await this.prisma.catalogProductVariants.findMany({ where: { id: { in: entries.map((item) => item.variant_id) } }, select: { id: true, product_id: true } }) : [];
    const productByVariant = new Map(variants.map((variant) => [variant.id, variant.product_id]));
    const evaluated = await this.content.evaluatePromotion({ code: promotionCode, market_id: cart.market_id, currency_code: cart.currency_code, subtotal_minor: cart.subtotal_minor, items: cart.items.map((item) => ({ product_id: productByVariant.get(item.variant_id) ?? '', variant_id: item.variant_id, line_subtotal_minor: item.line_total_minor })) }, userId);
    return { ...cart, promotion: evaluated, discount_minor: evaluated.eligible ? evaluated.discount_minor : '0', total_minor: evaluated.eligible ? evaluated.payable_minor : cart.subtotal_minor };
  }

  async checkout(userId: string, cartId: string, idempotencyKey: string, walletId: string, promotionCode?: string) {
    const mode = process.env.NODE_ENV === 'production' ? 'live' : 'test';
    if (mode === 'live' && process.env.LIVE_PURCHASE_ENABLED !== 'true') throw new ServiceUnavailableException('Live checkout is disabled');
    const allowFixtureDelivery = process.env.NODE_ENV === 'test' && process.env.LIVE_PURCHASE_ENABLED !== 'true' && process.env.BYSHOP_LIVE_PURCHASE_ENABLED !== 'true';
    const digest = Buffer.from(requestDigest({ cartId, walletId, promotionCode: promotionCode?.toUpperCase() ?? null }));
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM commerce.carts WHERE id = ${cartId}::uuid FOR UPDATE`;
        const prior = await tx.systemIdempotencyKeys.findUnique({ where: { principal_type_principal_id_operation_key: { principal_type: 'user', principal_id: userId, operation: 'commerce.checkout', key: idempotencyKey } } });
        if (prior) {
          if (!Buffer.from(prior.request_digest).equals(digest) || !prior.result_id) throw new ConflictException('Checkout idempotency key conflict');
          const order = await tx.commerceOrders.findUniqueOrThrow({ where: { id: prior.result_id }, select: { id: true, order_number: true, user_id: true, market_id: true, currency_code: true, status: true, mode: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true, fromCommerceOrderItemsOrderId: { select: { id: true, canonical_id: true, product_name_snapshot: true, variant_name_snapshot: true, quantity: true, unit_price_minor: true, discount_minor: true, line_total_minor: true, currency_code: true, metadata_redacted: true } } } });
          return this.serializeOrder(order);
        }
        const cart = await tx.commerceCarts.findFirst({ where: { id: cartId, user_id: userId, ...openCartState() }, include: { fromCommerceCartItemsCartId: { orderBy: { added_at: 'asc' } } } });
        if (!cart || cart.fromCommerceCartItemsCartId.length === 0) throw new ConflictException('Cart is empty or unavailable');
        const priced = [];
        let subtotal = 0n;
        for (const item of cart.fromCommerceCartItemsCartId) {
          const variant = await this.variantForCheckout(item.variant_id, cart.currency_code, item.input_data_redacted, tx, item.sensitive_input_ciphertext);
          if (variant.relatedProductId.market_id !== cart.market_id) throw new ConflictException('Cart contains a product from another market');
          const lineTotal = calculateLineTotalMinor(variant.priceMinor, item.quantity.toString());
          if (!coversQuantity(variant, item.quantity.toString())) throw new ConflictException('Insufficient verified inventory');
          subtotal += lineTotal;
          priced.push({ item, variant, lineTotal });
        }
        const simulateGameDelivery = allowFixtureDelivery && priced.every(({ variant }) => variant.relatedProductId.product_type === 'game' && variant.fulfillmentMode !== 'redirect') ? this.isolatedGameDelivery : undefined;
        const simulateCodeDelivery = allowFixtureDelivery && priced.every(({ variant }) => variant.stockRequired && variant.fulfillmentMode !== 'redirect') ? this.isolatedCodeDelivery : undefined;
        const discount = promotionCode ? await this.promotionInTransaction(tx, userId, cart.market_id, cart.currency_code, subtotal, priced, promotionCode) : { promotionId: undefined, amount: 0n, eligibleVariantIds: priced.map((line) => line.variant.id) };
        const total = subtotal - discount.amount;
        const key = await tx.systemIdempotencyKeys.create({ data: { principal_type: 'user', principal_id: userId, operation: 'commerce.checkout', key: idempotencyKey, request_digest: digest, result_type: 'commerce.order', expires_at: new Date(Date.now() + 30 * 86400000) } });
        let order = await tx.commerceOrders.create({ data: { user_id: userId, market_id: cart.market_id, order_number: `SO-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 12).toUpperCase()}`, currency_code: cart.currency_code, subtotal_minor: subtotal, discount_minor: discount.amount, total_minor: total, status: 'awaiting_payment', mode, idempotency_key_id: key.id } });
        const createdOrderItems = [];
        let allocatedDiscount = 0n;
        const eligibleLines = priced.filter((line) => discount.eligibleVariantIds.includes(line.variant.id));
        const eligibleSubtotal = eligibleLines.reduce((sum, line) => sum + line.lineTotal, 0n);
        const lastEligibleVariantId = eligibleLines.at(-1)?.variant.id;
        const reservedUnits: { inventory_item_id: string; order_item_id: string }[] = [];
        for (const line of priced) {
          const lineDiscount = !discount.eligibleVariantIds.includes(line.variant.id) ? 0n : line.variant.id === lastEligibleVariantId ? discount.amount - allocatedDiscount : eligibleSubtotal ? discount.amount * line.lineTotal / eligibleSubtotal : 0n;
          allocatedDiscount += lineDiscount;
          const orderItem = await tx.commerceOrderItems.create({ data: { order_id: order.id, variant_id: line.variant.id, canonical_id: line.variant.relatedProductId.canonical_id, product_name_snapshot: line.variant.relatedProductId.name, variant_name_snapshot: (await tx.catalogProductVariants.findUniqueOrThrow({ where: { id: line.variant.id }, select: { name: true } })).name, quantity: line.item.quantity, unit_price_minor: line.variant.priceMinor, discount_minor: lineDiscount, line_total_minor: line.lineTotal - lineDiscount, currency_code: cart.currency_code, input_schema_version: line.item.input_schema_version, input_ciphertext: line.variant.sensitiveCiphertext, metadata_redacted: line.variant.safeInputs }, select: { id: true, canonical_id: true, product_name_snapshot: true, variant_name_snapshot: true, quantity: true, unit_price_minor: true, discount_minor: true, line_total_minor: true, currency_code: true, metadata_redacted: true } });
          createdOrderItems.push(orderItem);
          const method = line.variant.stockRequired ? 'code' : line.variant.fulfillmentMode === 'automatic' ? 'provider' : line.variant.fulfillmentMode;
          await tx.commerceFulfillments.create({ data: { order_item_id: orderItem.id, fulfillment_number: 1, method, status: 'pending' } });
          if (line.variant.stockRequired || line.variant.fulfillmentMode !== 'redirect') {
            const ids = await this.reserveInventory(tx, line.variant.id, Number(line.item.quantity), orderItem.id, userId, line.variant.stockRequired);
            if (simulateGameDelivery) {
              for (const inventory_item_id of ids) reservedUnits.push({ inventory_item_id, order_item_id: orderItem.id });
            }
          }
        }
        await tx.commerceOrderStatusHistory.create({ data: { order_id: order.id, old_status: null, new_status: 'awaiting_payment', actor_user_id: userId, reason: 'customer_checkout' } });
        const reservation = await this.wallet.reserveForOrder(order.id, walletId, `checkout_${idempotencyKey}`, tx);
        if (simulateGameDelivery || simulateCodeDelivery) {
          const reason = simulateGameDelivery ? 'isolated_game_delivery' : 'isolated_code_delivery';
          const itemIds = createdOrderItems.map(({ id }) => id);
          const startedAt = new Date(Math.max(Date.now(), order.created_at.getTime() + 1));
          await tx.commerceOrders.update({ where: { id: order.id }, data: { status: 'processing', row_version: { increment: 1 } } });
          await tx.commerceFulfillments.updateMany({ where: { order_item_id: { in: itemIds }, status: 'pending' }, data: { status: 'processing', started_at: startedAt } });
          if (simulateCodeDelivery) await deliverReservedCodes(tx, userId, createdOrderItems, simulateCodeDelivery);
          else {
            if (!(await simulateGameDelivery?.(itemIds))) throw new ServiceUnavailableException('Isolated game delivery failed');
            const consumed = await tx.catalogInventoryItems.updateMany({
              where: { id: { in: reservedUnits.map(unit => unit.inventory_item_id) }, state: 'reserved' }, data: { state: 'consumed' },
            });
            if (consumed.count !== reservedUnits.length) throw new ConflictException('Reserved inventory changed during delivery');
            await tx.catalogInventoryMovements.createMany({ data: reservedUnits.map(unit => ({
              ...unit, movement_type: 'consume', from_state: 'reserved', to_state: 'consumed', actor_user_id: userId, reason,
            })) });
          }
          const completedAt = new Date(Math.max(Date.now(), startedAt.getTime() + 1));
          await tx.commerceFulfillments.updateMany({ where: { order_item_id: { in: itemIds }, status: 'processing' }, data: { status: 'completed', completed_at: completedAt } });
          order = await tx.commerceOrders.update({ where: { id: order.id }, data: { status: 'completed', completed_at: completedAt, row_version: { increment: 1 } } });
          await this.wallet.captureReservation(reservation.reservationId, tx);
          await tx.commerceOrderStatusHistory.createMany({ data: [
            { order_id: order.id, old_status: 'awaiting_payment', new_status: 'processing', reason, created_at: startedAt },
            { order_id: order.id, old_status: 'processing', new_status: 'completed', reason, created_at: completedAt },
          ] });
        }
        await tx.commerceCarts.update({ where: { id: cart.id }, data: { status: 'converted' } });
        await tx.systemIdempotencyKeys.update({ where: { id: key.id }, data: { result_id: order.id, completed_at: new Date() } });
        const event = await tx.systemOutboxEvents.create({ data: { event_key: `commerce:order-created:${order.id}`, aggregate_type: 'order', aggregate_id: order.id, event_type: 'commerce.order.created', payload: { orderId: order.id, orderNumber: order.order_number, status: order.status } } });
        await this.notifications.createInApp(tx, { userId, type: 'order_status', title: 'Order created', body: order.status === 'completed' ? `Test order ${order.order_number} was delivered in an isolated fixture.` : `Order ${order.order_number} is awaiting wallet payment.`, refType: 'order', refId: order.id, outboxEventId: event.id });
        if (discount.promotionId) await tx.contentPromotionRedemptions.create({ data: { promotion_id: discount.promotionId, user_id: userId, order_id: order.id, discount_minor: discount.amount, currency_code: cart.currency_code } });
        return this.serializeOrder({ ...order, fromCommerceOrderItemsOrderId: createdOrderItems });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 15000 });
    } catch (error) {
      if ((error as { code?: string })?.code === 'P2002') throw new ConflictException('Checkout already processed; retry with the same idempotency key');
      if (isTransactionWriteConflict(error)) throw new ConflictException('Checkout conflicted with another update; retry with the same idempotency key');
      throw error;
    }
  }

  private async reserveInventory(tx: Prisma.TransactionClient, variantId: string, quantity: number, orderItemId: string, actorId: string, needsCode: boolean) {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT inventory.id FROM catalog.inventory_items inventory
      LEFT JOIN digital.delivery_codes code ON code.inventory_item_id = inventory.id
      WHERE inventory.variant_id = ${variantId}::uuid AND inventory.state = 'available'
        AND (inventory.expires_at IS NULL OR inventory.expires_at > statement_timestamp())
        AND (code.id IS NOT NULL) = ${needsCode}::boolean
        AND code.allocated_order_item_id IS NULL AND code.redeemed_at IS NULL
      ORDER BY inventory.created_at, inventory.id LIMIT ${quantity} FOR UPDATE OF inventory SKIP LOCKED
    `;
    if (rows.length !== quantity) throw new ConflictException('Inventory changed during checkout');
    const ids = rows.map((row) => row.id);
    const reserved = await tx.catalogInventoryItems.updateMany({ where: { id: { in: ids }, state: 'available' }, data: { state: 'reserved' } });
    if (reserved.count !== quantity) throw new ConflictException('Inventory changed during checkout');
    if (needsCode) {
      const allocated = await tx.digitalDeliveryCodes.updateMany({ where: { inventory_item_id: { in: ids }, allocated_order_item_id: null, redeemed_at: null }, data: { allocated_order_item_id: orderItemId, allocated_at: new Date() } });
      if (allocated.count !== quantity) throw new ConflictException('Digital inventory changed during checkout; retry with the same cart');
    }
    await tx.catalogInventoryMovements.createMany({ data: ids.map((inventory_item_id) => ({ inventory_item_id, movement_type: 'reserve', from_state: 'available', to_state: 'reserved', order_item_id: orderItemId, actor_user_id: actorId, reason: 'checkout_reservation' })) });
    return ids;
  }

  private async releaseOrderInventory(tx: Prisma.TransactionClient, orderId: string, actorId: string, reason: string) {
    const items = await tx.commerceOrderItems.findMany({ where: { order_id: orderId }, select: { id: true } });
    if (!items.length) return;
    const reserved = await tx.catalogInventoryMovements.findMany({ where: { order_item_id: { in: items.map((item) => item.id) }, to_state: 'reserved' }, distinct: ['inventory_item_id'], select: { inventory_item_id: true, order_item_id: true } });
    for (const movement of reserved) {
      const updated = await tx.catalogInventoryItems.updateMany({ where: { id: movement.inventory_item_id, state: 'reserved' }, data: { state: 'available' } });
      if (!updated.count) continue;
      await tx.digitalDeliveryCodes.updateMany({ where: { inventory_item_id: movement.inventory_item_id, allocated_order_item_id: movement.order_item_id }, data: { allocated_order_item_id: null, allocated_at: null } });
      await tx.catalogInventoryMovements.create({ data: { inventory_item_id: movement.inventory_item_id, movement_type: 'release', from_state: 'reserved', to_state: 'available', order_item_id: movement.order_item_id, actor_user_id: actorId, reason: reason.slice(0, 300) } });
    }
  }

  private async promotionInTransaction(tx: Prisma.TransactionClient, userId: string, marketId: string, currencyCode: string, subtotalMinor: bigint, priced: Array<{ variant: { id: string; relatedProductId: { id: string } }; lineTotal: bigint }>, code: string) {
    const now = new Date();
    const promotion = await tx.contentPromotions.findFirst({ where: { code: code.toUpperCase(), status: 'active', starts_at: { lte: now }, ends_at: { gt: now } }, include: { fromContentPromotionConditionsPromotionId: true, fromContentPromotionProductsPromotionId: true } });
    if (!promotion || (promotion.currency_code && promotion.currency_code.trim() !== currencyCode)) throw new ConflictException('Promotion is unavailable for this cart');
    await tx.$queryRaw`SELECT id FROM content.promotions WHERE id = ${promotion.id}::uuid FOR UPDATE`;
    const conditions = promotion.fromContentPromotionConditionsPromotionId.map((condition) => ({ type: condition.condition_type, value: condition.condition_value && typeof condition.condition_value === 'object' && !Array.isArray(condition.condition_value) ? condition.condition_value as Record<string, unknown> : {} }));
    for (const condition of conditions.filter((item) => item.type === 'customer_segment')) {
      const userIds = Array.isArray(condition.value.user_ids) ? condition.value.user_ids : [];
      if (userIds.includes(userId)) continue;
      const roleCodes = Array.isArray(condition.value.role_codes) ? condition.value.role_codes.filter((role): role is string => typeof role === 'string') : [];
      const roleMatch = roleCodes.length > 0 && Boolean(await tx.accessUserRoles.findFirst({ where: { user_id: userId, revoked_at: null, valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }], relatedRoleId: { code: { in: roleCodes } } }, select: { id: true } }));
      if (!roleMatch) throw new ConflictException('Promotion is unavailable for this cart');
    }
    const categoryIds = conditions.flatMap((condition) => condition.type === 'category' && typeof condition.value.category_id === 'string' ? [condition.value.category_id] : []);
    const categories = categoryIds.length ? await tx.catalogProductCategories.findMany({ where: { category_id: { in: categoryIds }, product_id: { in: priced.map((line) => line.variant.relatedProductId.id) } }, select: { category_id: true } }) : [];
    const globalUses = await tx.contentPromotionRedemptions.count({ where: { promotion_id: promotion.id } });
    const userUses = await tx.contentPromotionRedemptions.count({ where: { promotion_id: promotion.id, user_id: userId } });
    const firstOrderOnly = conditions.some((condition) => condition.type === 'first_order');
    const completedOrders = firstOrderOnly ? await tx.commerceOrders.count({ where: { user_id: userId, status: 'completed' } }) : 0;
    const failure = promotionEligibilityFailure({ subtotalMinor, marketId, lines: priced.map((line) => ({ productId: line.variant.relatedProductId.id, variantId: line.variant.id })), eligibleProducts: promotion.fromContentPromotionProductsPromotionId.map((item) => ({ productId: item.product_id, variantId: item.variant_id })), eligibleCategoryIds: new Set(categories.map((item) => item.category_id)), conditions, priorCompletedOrders: completedOrders, customerSegmentEligible: true, globalUses, userUses, maxRedemptions: promotion.max_redemptions, perUserLimit: promotion.per_user_limit });
    if (failure) throw new ConflictException(`Promotion is not eligible: ${failure}`);
    let eligibleLines = priced;
    const eligible = promotion.fromContentPromotionProductsPromotionId;
    if (eligible.length) eligibleLines = eligibleLines.filter((line) => eligible.some((target) => target.product_id === line.variant.relatedProductId.id || target.variant_id === line.variant.id));
    if (categoryIds.length) {
      const eligibleIds = new Set((await tx.catalogProductCategories.findMany({ where: { category_id: { in: categoryIds }, product_id: { in: priced.map((line) => line.variant.relatedProductId.id) } }, select: { product_id: true } })).map((link) => link.product_id));
      eligibleLines = eligibleLines.filter((line) => eligibleIds.has(line.variant.relatedProductId.id));
    }
    const discountBase = eligibleLines.reduce((sum, line) => sum + line.lineTotal, 0n);
    let cap: bigint | undefined;
    for (const condition of conditions) if (condition.type === 'minimum_spend' && typeof condition.value.maximum_discount_minor === 'string') cap = BigInt(condition.value.maximum_discount_minor);
    const amount = calculatePromotionDiscount(discountBase, promotion.discount_type as 'percent' | 'fixed', promotion.discount_value.toString(), cap);
    if (amount <= 0n || amount >= subtotalMinor) throw new ConflictException('Promotion does not produce a valid discount');
    return { promotionId: promotion.id, amount, eligibleVariantIds: eligibleLines.map((line) => line.variant.id) };
  }

  ordersForUser(userId: string, query: PageQuery & { productType?: 'social_service' }) {
    const { page, pageSize } = pageDefaults(query);
    const itemScope: Prisma.CommerceOrderItemsWhereInput | undefined = query.productType
      ? { OR: [
        { relatedVariantId: { relatedProductId: { product_type: query.productType } } },
        { variant_id: null, canonical_id: { startsWith: 'social:' } },
      ] }
      : undefined;
    const where: Prisma.CommerceOrdersWhereInput = {
      user_id: userId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.q ? { order_number: { contains: query.q, mode: 'insensitive' } } : {}),
      ...(itemScope ? { fromCommerceOrderItemsOrderId: { some: itemScope } } : {}),
    };
    return this.prisma.commerceOrders.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, order_number: true, currency_code: true, status: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true, fromCommerceOrderItemsOrderId: { ...(itemScope ? { where: itemScope } : {}), select: { id: true, canonical_id: true, product_name_snapshot: true, variant_name_snapshot: true, quantity: true, unit_price_minor: true, discount_minor: true, line_total_minor: true, currency_code: true, metadata_redacted: true } }, fromCommerceReceiptsOrderId: { select: { id: true, receipt_number: true, issued_at: true, amount_minor: true, currency_code: true } } } }).then(async (data) => ({ data: data.map((order) => this.serializeOrder(order)), total: await this.prisma.commerceOrders.count({ where }), page, pageSize }));
  }

  async orderForUser(userId: string, orderId: string) {
    const order = await this.prisma.commerceOrders.findFirst({ where: { id: orderId, user_id: userId }, select: { id: true, order_number: true, currency_code: true, status: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true, fromCommerceOrderItemsOrderId: { select: { id: true, canonical_id: true, product_name_snapshot: true, variant_name_snapshot: true, quantity: true, unit_price_minor: true, discount_minor: true, line_total_minor: true, currency_code: true, metadata_redacted: true } }, fromCommerceOrderStatusHistoryOrderId: { orderBy: { created_at: 'asc' }, select: { old_status: true, new_status: true, reason: true, created_at: true } }, fromCommerceReceiptsOrderId: { select: { id: true, receipt_number: true, issued_at: true, amount_minor: true, currency_code: true } } } });
    return order ? this.serializeOrder(order) : null;
  }

  private serializeOrder<T extends { subtotal_minor: bigint; discount_minor: bigint; total_minor: bigint; fromCommerceOrderItemsOrderId?: Array<Record<string, unknown>>; fromCommerceReceiptsOrderId?: Record<string, unknown> | null }>(order: T) {
    return { ...order, subtotal_minor: order.subtotal_minor.toString(), discount_minor: order.discount_minor.toString(), total_minor: order.total_minor.toString(), ...(order.fromCommerceOrderItemsOrderId ? { fromCommerceOrderItemsOrderId: order.fromCommerceOrderItemsOrderId.map((item) => ({ ...item, ...(typeof item.unit_price_minor === 'bigint' ? { unit_price_minor: item.unit_price_minor.toString() } : {}), ...(typeof item.discount_minor === 'bigint' ? { discount_minor: item.discount_minor.toString() } : {}), ...(typeof item.line_total_minor === 'bigint' ? { line_total_minor: item.line_total_minor.toString() } : {}) })) } : {}), ...(order.fromCommerceReceiptsOrderId ? { fromCommerceReceiptsOrderId: { ...order.fromCommerceReceiptsOrderId, ...(typeof order.fromCommerceReceiptsOrderId.amount_minor === 'bigint' ? { amount_minor: order.fromCommerceReceiptsOrderId.amount_minor.toString() } : {}) } } : {}) };
  }

  async cancelOrder(userId: string, orderId: string, reason: string) {
    return this.runOrderMutation(async (tx) => {
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findFirst({ where: { id: orderId, user_id: userId }, select: { id: true, status: true } });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== 'awaiting_payment') throw new ConflictException('Order cannot be cancelled after payment/fulfillment begins');
      await tx.commerceOrders.update({ where: { id: order.id }, data: { status: 'cancelled', row_version: { increment: 1 } } });
      await tx.commerceOrderStatusHistory.create({ data: { order_id: order.id, old_status: order.status, new_status: 'cancelled', actor_user_id: userId, reason: reason.slice(0, 300) } });
      const reservation = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: order.id, status: 'posted' }, select: { id: true } });
      if (reservation) await this.wallet.releaseReservation(reservation.id, tx);
      await this.releaseOrderInventory(tx, order.id, userId, 'order_cancelled');
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `commerce:order-cancelled:${order.id}`, aggregate_type: 'order', aggregate_id: order.id, event_type: 'commerce.order.cancelled', payload: { orderId: order.id, reason: reason.slice(0, 300) } } });
      await this.notifications.createInApp(tx, { userId, type: 'order_status', title: 'Order cancelled', body: `Order ${order.id} was cancelled.`, refType: 'order', refId: order.id, outboxEventId: event.id });
      return { id: order.id, status: 'cancelled' };
    });
  }

  async receiptsForUser(userId: string, query: PageQuery) {
    const { page, pageSize } = pageDefaults(query); const where = { relatedOrderId: { user_id: userId } };
    const [data, total] = await Promise.all([this.prisma.commerceReceipts.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ issued_at: 'desc' }, { id: 'asc' }] }), this.prisma.commerceReceipts.count({ where })]);
    return { data: data.map((receipt) => ({ ...receipt, amount_minor: receipt.amount_minor.toString(), download_ready: true, download_path: `/v1/commerce/receipts/me/${receipt.id}/download` })), total, page, pageSize };
  }

  receiptForUser(userId: string, receiptId: string) { return this.prisma.commerceReceipts.findFirst({ where: { id: receiptId, relatedOrderId: { user_id: userId } } }); }

  async favorites(userId: string) {
    return this.prisma.commerceFavorites.findMany({ where: { user_id: userId, relatedProductId: { status: 'published', published_at: { lte: new Date() }, relatedMarketId: { active: true } } }, include: { relatedProductId: { select: { id: true, canonical_id: true, name: true, slug: true, status: true, product_type: true, relatedMarketId: { select: { code: true, name: true } } } } }, orderBy: { relatedProductId: { name: 'asc' } } });
  }

  async setFavorite(userId: string, productId: string, enabled: boolean) {
    if (enabled) {
      const product = await this.prisma.catalogProducts.findFirst({ where: { id: productId, status: 'published', published_at: { lte: new Date() }, relatedMarketId: { active: true }, product_type: { notIn: ['affiliate', 'classified'] } }, select: { id: true } });
      if (!product) throw new NotFoundException('Favorite product not found');
      await this.prisma.commerceFavorites.upsert({ where: { user_id_product_id: { user_id: userId, product_id: productId } }, create: { user_id: userId, product_id: productId }, update: {} });
      return { productId, favorite: true };
    }
    const result = await this.prisma.commerceFavorites.deleteMany({ where: { user_id: userId, product_id: productId } });
    return { productId, favorite: result.count === 1 };
  }

  async adminOrders(query: PageQuery) {
    const { page, pageSize } = pageDefaults(query); const where = { ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ order_number: { contains: query.q, mode: 'insensitive' as const } }, { relatedUserId: { email_normalized: { contains: query.q.toLowerCase(), mode: 'insensitive' as const } } }] } : {}) };
    const [data, total] = await Promise.all([this.prisma.commerceOrders.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, order_number: true, user_id: true, status: true, currency_code: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true } }), this.prisma.commerceOrders.count({ where })]);
    return { data: data.map((order) => ({ ...order, subtotal_minor: order.subtotal_minor.toString(), discount_minor: order.discount_minor.toString(), total_minor: order.total_minor.toString() })), total, page, pageSize };
  }

  async adminOrder(orderId: string) {
    const order = await this.prisma.commerceOrders.findUnique({ where: { id: orderId }, select: { id: true, order_number: true, user_id: true, market_id: true, status: true, currency_code: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true, completed_at: true, fromCommerceOrderItemsOrderId: { orderBy: { id: 'asc' }, select: { id: true, canonical_id: true, product_name_snapshot: true, variant_name_snapshot: true, quantity: true, unit_price_minor: true, discount_minor: true, line_total_minor: true, currency_code: true, metadata_redacted: true } }, fromCommerceOrderStatusHistoryOrderId: { orderBy: { created_at: 'asc' }, select: { old_status: true, new_status: true, reason: true, created_at: true } } } });
    if (!order) throw new NotFoundException('Order not found');
    const note = order.status === 'cancelled' ? await this.prisma.auditEvents.findFirst({
      where: { action: adminOrderCancelAction, entity_schema: 'commerce', entity_type: 'orders', entity_id: orderId, outcome: 'success' },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      select: { reason: true, created_at: true },
    }) : null;
    return {
      ...order, admin_cancellation_note: note,
      subtotal_minor: order.subtotal_minor.toString(), discount_minor: order.discount_minor.toString(), total_minor: order.total_minor.toString(),
      fromCommerceOrderItemsOrderId: order.fromCommerceOrderItemsOrderId.map((item) => ({ ...item, unit_price_minor: item.unit_price_minor.toString(), discount_minor: item.discount_minor.toString(), line_total_minor: item.line_total_minor.toString() })),
    };
  }

  async adminOrderStatus(orderId: string, status: string, actorUserId: string, reason: string, requestId?: string, correlationId?: string) {
    return this.runOrderMutation(async (tx) => {
      await tx.$queryRaw`SELECT id FROM commerce.orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      const order = await tx.commerceOrders.findUnique({ where: { id: orderId }, select: { id: true, user_id: true, status: true, order_number: true } });
      if (!order) throw new NotFoundException('Order not found');
      const { canTransitionOrder } = await import('./commerce-domain.js');
      if (!canTransitionOrder(order.status, status)) throw new ConflictException('Invalid order status transition');
      if (['completed', 'processing', 'unknown', 'failed'].includes(status)) throw new ServiceUnavailableException('Fulfillment status requires verified provider or delivery evidence');
      if (status === 'cancelled' && order.status !== 'awaiting_payment') throw new ConflictException('An order with an unknown or active fulfillment outcome cannot be cancelled automatically');
      if (!this.audit) throw new ServiceUnavailableException('Order audit is unavailable');
      const note = redactSensitiveText(reason).slice(0, 300);
      await tx.commerceOrders.update({ where: { id: orderId }, data: { status, row_version: { increment: 1 }, ...(status === 'completed' ? { completed_at: new Date() } : {}) } });
      await tx.commerceOrderStatusHistory.create({ data: { order_id: orderId, old_status: order.status, new_status: status, actor_user_id: actorUserId, reason: 'Cancelled by an administrator' } });
      if (status === 'cancelled' || status === 'failed') {
        const reservation = await tx.financeLedgerTransactions.findFirst({ where: { transaction_type: 'wallet_reserve', reference_type: 'wallet_reservation', reference_id: orderId, status: 'posted' }, select: { id: true } });
        if (reservation) await this.wallet.releaseReservation(reservation.id, tx);
        await this.releaseOrderInventory(tx, orderId, actorUserId, `order_${status}`);
      }
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `commerce:order-status:${orderId}:${status}:${order.status}`, aggregate_type: 'order', aggregate_id: orderId, event_type: `commerce.order.${status}`, payload: { orderId, oldStatus: order.status, status } } });
      await this.notifications.createInApp(tx, { userId: order.user_id, type: 'order_status', title: `Order ${status}`, body: `Order ${order.order_number} status changed to ${status}.`, refType: 'order', refId: orderId, outboxEventId: event.id });
      await this.audit.record({
        actorUserId, actorType: 'user', action: adminOrderCancelAction, entitySchema: 'commerce', entityType: 'orders', entityId: orderId,
        outcome: 'success', reason: note, requestId, correlationId,
        changes: [{ fieldName: 'status', before: order.status, after: status, redactionClass: 'public' }],
      }, tx);
      return { id: orderId, status };
    });
  }

  private async runOrderMutation<T>(execute: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
      return await this.prisma.$transaction(execute, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
    } catch (error) {
      if (isTransactionWriteConflict(error)) throw new ConflictException('Order changed concurrently; refresh before retrying');
      throw error;
    }
  }

  async adminDashboard() {
    const [customers, orders, sales, walletTotals, paymentStatuses, refundStatuses, productStatuses, providerStatuses, supportStatuses, recentActivities] = await Promise.all([
      this.prisma.identityUsers.count(), this.prisma.commerceOrders.groupBy({ by: ['status'], _count: { id: true } }), this.prisma.commerceOrders.groupBy({ by: ['currency_code'], where: { status: { in: ['completed', 'partially_refunded', 'refunded'] } }, _sum: { total_minor: true }, _count: { id: true } }),
      this.prisma.financeWallets.groupBy({ by: ['currency_code'], _sum: { balance_minor: true, available_minor: true }, _count: { id: true } }), this.prisma.financePaymentTransactions.groupBy({ by: ['status'], _count: { id: true } }), this.prisma.financeRefunds.groupBy({ by: ['status'], _count: { id: true } }), this.prisma.catalogProducts.groupBy({ by: ['status'], _count: { id: true } }), this.prisma.integrationProviders.groupBy({ by: ['status'], _count: { id: true } }), this.prisma.supportTickets.groupBy({ by: ['status'], _count: { id: true } }),
      this.prisma.auditActivityEvents.findMany({ take: 10, orderBy: { occurred_at: 'desc' }, select: { event_type: true, entity_type: true, entity_id: true, occurred_at: true } }),
    ]);
    return { customers, orders: orders.map((row) => ({ status: row.status, count: row._count.id })), sales: sales.map((row) => ({ currency_code: row.currency_code, orders: row._count.id, gross_minor: (row._sum.total_minor ?? 0n).toString() })), wallets: walletTotals.map((row) => ({ currency_code: row.currency_code, count: row._count.id, balance_minor: (row._sum.balance_minor ?? 0n).toString(), available_minor: (row._sum.available_minor ?? 0n).toString() })), payments: paymentStatuses.map((row) => ({ status: row.status, count: row._count.id })), refunds: refundStatuses.map((row) => ({ status: row.status, count: row._count.id })), products: productStatuses.map((row) => ({ status: row.status, count: row._count.id })), providers: providerStatuses.map((row) => ({ status: row.status, count: row._count.id })), support_tickets: supportStatuses.map((row) => ({ status: row.status, count: row._count.id })), recent_activities: recentActivities };
  }
}
