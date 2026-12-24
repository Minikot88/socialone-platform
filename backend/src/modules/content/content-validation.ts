export function calculatePromotionDiscount(subtotalMinor: bigint, type: 'percent' | 'fixed', value: string, capMinor?: bigint): bigint {
  if (subtotalMinor < 0n) throw new RangeError('Subtotal must be non-negative');
  if (!/^\d+(?:\.\d{1,8})?$/u.test(value)) throw new RangeError('Discount value must be a decimal string');
  const [whole, fraction = ''] = value.split('.');
  const scaled = BigInt(whole!) * 100_000_000n + BigInt(fraction.padEnd(8, '0'));
  const discount = type === 'percent' ? subtotalMinor * scaled / 10_000_000_000n : scaled / 100_000_000n;
  return [discount, subtotalMinor, capMinor ?? discount].reduce((a, b) => a < b ? a : b);
}

export function isWithinWindow(now: Date, startsAt: Date | null, endsAt: Date | null): boolean {
  return (!startsAt || startsAt <= now) && (!endsAt || endsAt > now);
}

export function isPercentageWithinLimit(value: string): boolean {
  if (!/^\d+(?:\.\d{1,8})?$/u.test(value)) return false;
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole!) < 100n || (BigInt(whole!) === 100n && !/[1-9]/u.test(fraction));
}

export function isSafeContentLink(value: string): boolean {
  const hasControl = [...value].some((character) => { const code = character.charCodeAt(0); return code < 32 || code === 127; });
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !hasControl) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}
