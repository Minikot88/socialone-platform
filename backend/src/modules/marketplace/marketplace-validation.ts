import { isIP } from 'node:net';

export function isSafeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/u, '');
    return url.protocol === 'https:' && !url.username && !url.password && host.includes('.') && !host.endsWith('.local') && !host.endsWith('.localhost') && !host.endsWith('.internal') && isIP(host) === 0;
  } catch {
    return false;
  }
}

export function isPlainListingText(value: string): boolean {
  return !/<\s*\/?\s*[a-z!][^>]*>/iu.test(value) && ![...value].some((character) => {
    const point = character.codePointAt(0)!;
    return (point <= 0x08) || point === 0x0b || point === 0x0c || (point >= 0x0e && point <= 0x1f) || point === 0x7f;
  });
}

export function affiliateClickReferrerHost(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || isIP(url.hostname)) return undefined;
    return url.hostname.toLowerCase().slice(0, 253);
  } catch {
    return undefined;
  }
}

export function memberOwnsListing(actorId: string, sellerId: string): boolean {
  return actorId.length > 0 && actorId === sellerId;
}

export function memberMayEditListing(status: string): boolean {
  return status !== 'archived';
}

export function publicationBlocker(input: { policyAccepted: boolean; askingPrice: string | null; currency: string | null; hasVerifiedContact: boolean }): 'policy' | 'price' | 'contact' | undefined {
  if (!input.policyAccepted) return 'policy';
  if (!input.askingPrice || !/^[1-9]\d{0,14}$/u.test(input.askingPrice) || !input.currency || !/^[A-Z]{3}$/u.test(input.currency)) return 'price';
  if (!input.hasVerifiedContact) return 'contact';
  return undefined;
}

export function summarizeVerifiedCommissions(items: Array<{ currency_code: string; commission_minor: bigint }>): Record<string, string> {
  return items.reduce<Record<string, string>>((sum, item) => {
    sum[item.currency_code] = (BigInt(sum[item.currency_code] ?? '0') + item.commission_minor).toString();
    return sum;
  }, {});
}
