import { z } from 'zod';
import type { DeliveryCodeCrypto, EncryptedDeliveryCode } from '../digital/delivery-code-crypto.js';

const deliveryInfo = z.string().trim().min(1).max(20_000);

export function encryptByshopDelivery(info: unknown, crypto: DeliveryCodeCrypto): EncryptedDeliveryCode {
  return crypto.encrypt(deliveryInfo.parse(info));
}

export function normalizeByshopHistoryState(record: { report?: unknown; status_fix?: unknown }): 'delivered' | 'review_required' {
  const report = String(record.report ?? '').trim().toLowerCase();
  const status = String(record.status_fix ?? '').trim().toLowerCase();
  if (report && !['0', 'none', 'null', 'false'].includes(report)) return 'review_required';
  if (status && !['0', 'none', 'null', 'false', 'success', 'completed'].includes(status)) return 'review_required';
  return 'delivered';
}
