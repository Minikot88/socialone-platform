export function mobileNumberTypeError(value: unknown): string | undefined {
  if (typeof value !== 'string') return 'Mobile number must be a string';
  if (value.length < 1 || value.length > 40) return 'Mobile number length is outside the supported range';
  return undefined;
}

export function isSafeAffiliateUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
