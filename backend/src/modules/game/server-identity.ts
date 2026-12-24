import { z } from 'zod';

const serverIdentity = z.string().trim().min(1).max(80);

export function parseServerIdentity(value: unknown): string | undefined {
  const parsed = serverIdentity.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
