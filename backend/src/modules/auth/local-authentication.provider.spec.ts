import { describe, expect, it } from 'vitest';
import argon2 from 'argon2';
import { LocalAuthenticationProvider } from './local-authentication.provider.js';

describe('LocalAuthenticationProvider', () => {
  it('authenticates a verified local identity without exposing its credential hash', async () => {
    const passwordHash = await argon2.hash('correct-horse-battery-staple', { type: argon2.argon2id });
    const prisma = { identityUsers: { findFirst: async ({ where }: { where: { OR: Array<{ email_normalized?: string; username_normalized?: string }> } }) => where.OR.some((item) => item.email_normalized === 'user' || item.username_normalized === 'user') ? ({ id: 'user-id', email_normalized: 'user@example.test', username_normalized: 'user', status: 'active', email_verified_at: new Date(), fromIdentityUserCredentialsUserId: { password_hash: passwordHash } }) : null } };
    const provider = new LocalAuthenticationProvider(prisma as never);
    await expect(provider.authenticate('USER', 'correct-horse-battery-staple')).resolves.toEqual({ userId: 'user-id', email: 'user@example.test', username: 'user' });
    await expect(provider.authenticate('unknown', 'correct-horse-battery-staple')).resolves.toBeNull();
  });
});
