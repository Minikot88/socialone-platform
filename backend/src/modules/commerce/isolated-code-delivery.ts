import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { DeliveryCodeCrypto } from '../digital/delivery-code-crypto.js';

export const ISOLATED_CODE_DELIVERY = Symbol('isolated-code-delivery');
export type IsolatedCodeDelivery = (recipientId: string, codes: readonly { orderItemId: string; code: string }[]) => Promise<boolean>;

export async function deliverReservedCodes(
  tx: Prisma.TransactionClient,
  userId: string,
  items: readonly { id: string; quantity: Prisma.Decimal }[],
  deliver: IsolatedCodeDelivery,
) {
  const now = new Date();
  const expected = new Map(items.map(({ id, quantity }) => [id, quantity.toNumber()]));
  const inventoryFilter = { state: 'reserved', OR: [{ expires_at: null }, { expires_at: { gt: now } }] };
  const reserved = await tx.digitalDeliveryCodes.findMany({
    where: { allocated_order_item_id: { in: [...expected.keys()] }, redeemed_at: null, relatedInventoryItemId: inventoryFilter },
    select: { inventory_item_id: true, allocated_order_item_id: true, ciphertext: true, key_version: true },
  });
  for (const { allocated_order_item_id } of reserved) {
    const count = allocated_order_item_id ? expected.get(allocated_order_item_id) ?? 0 : 0;
    if (!allocated_order_item_id || count <= 0) throw new ConflictException('Digital delivery allocation does not match the order');
    expected.set(allocated_order_item_id, count - 1);
  }
  if ([...expected.values()].some(count => count !== 0)) throw new ConflictException('Digital delivery allocation is incomplete or expired');

  const key = process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY;
  if (!key) throw new ServiceUnavailableException('Digital delivery key is unavailable');
  try {
    const crypto = new DeliveryCodeCrypto(key, process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY_VERSION ?? 'v1');
    const codes = reserved.map(row => ({ orderItemId: row.allocated_order_item_id!, code: crypto.decrypt(row.ciphertext, row.key_version) }));
    if (!(await deliver(userId, codes))) throw new Error('Delivery rejected');
  } catch {
    throw new ServiceUnavailableException('Isolated code delivery failed');
  }

  const consumed = await tx.catalogInventoryItems.updateMany({
    where: { id: { in: reserved.map(row => row.inventory_item_id) }, ...inventoryFilter }, data: { state: 'consumed' },
  });
  if (consumed.count !== reserved.length) throw new ConflictException('Digital inventory changed during delivery');
  await tx.catalogInventoryMovements.createMany({ data: reserved.map(row => ({
    inventory_item_id: row.inventory_item_id, order_item_id: row.allocated_order_item_id,
    movement_type: 'consume', from_state: 'reserved', to_state: 'consumed', actor_user_id: userId, reason: 'isolated_code_delivery',
  })) });
}
