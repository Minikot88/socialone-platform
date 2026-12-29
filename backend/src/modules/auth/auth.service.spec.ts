import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';

const verifiedUser = { id: 'member', status: 'active', email_normalized: 'member@example.test', email_verified_at: new Date() };
const future = () => new Date(Date.now() + 60_000);

describe('AuthService session and recovery lifecycle', () => {
  it('builds verification and recovery links to the canonical Nuxt routes', async () => {
    const send = vi.fn<(email: string, subject: string, text: string) => Promise<void>>().mockResolvedValue(undefined);
    const createChallenge = vi.fn();
    const pendingUser = { ...verifiedUser, status: 'pending', email_verified_at: null };
    const tx = { identityVerificationChallenges: { updateMany: vi.fn(), create: createChallenge } };
    const prisma = {
      ...tx,
      identityUsers: { findUnique: vi.fn().mockResolvedValueOnce(pendingUser).mockResolvedValueOnce(verifiedUser) },
      $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx),
    };
    const auth = new AuthService(prisma as never, { configured: true, send } as never, {} as never, {} as never);
    vi.stubEnv('FRONTEND_ORIGIN', 'http://127.0.0.1:3000');
    try {
      await auth.resendVerification('member@example.test');
      await auth.requestPasswordReset('member@example.test');
      const links = send.mock.calls.map(([, , message]) => new URL(message.split(' ').at(-1)!));
      expect(links.map((link) => link.pathname)).toEqual(['/auth/verify', '/auth/reset']);
      expect(links.every((link) => Boolean(link.searchParams.get('token')))).toBe(true);
      expect(createChallenge.mock.calls.map(([argument]) => argument.data.challenge_type)).toEqual(['email_verify', 'password_reset']);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('activates a pending account once after email verification', async () => {
    const challenge = { id: 'verification', user_id: 'member', challenge_type: 'email_verify', consumed_at: null, expires_at: future() };
    const tx = {
      identityVerificationChallenges: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 }) },
      identityUsers: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      auditSecurityEvents: { create: vi.fn() },
    };
    const prisma = {
      identityVerificationChallenges: { findUnique: vi.fn().mockResolvedValue(challenge) },
      $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx),
    };
    const auth = new AuthService(prisma as never, {} as never, {} as never, {} as never);
    await auth.verifyEmail('fixture-verification');
    await expect(auth.verifyEmail('fixture-verification')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.identityUsers.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: 'member', status: 'pending', email_verified_at: null },
      data: { status: 'active', email_verified_at: expect.any(Date) },
    });
    expect(tx.auditSecurityEvents.create).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ user_id: 'member', event_type: 'auth.email_verified' }) });
  });

  it('resets the password once, retires prior recovery links and revokes active sessions', async () => {
    const challenge = { id: 'reset', user_id: 'member', challenge_type: 'password_reset', consumed_at: null, expires_at: future() };
    const update = vi.fn<(args: { data: { password_hash: string } }) => Promise<void>>().mockResolvedValue(undefined);
    const tx = {
      identityVerificationChallenges: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 }) },
      identityUserCredentials: { update },
      identityUserSessions: { updateMany: vi.fn() },
      auditSecurityEvents: { create: vi.fn() },
    };
    const prisma = {
      identityVerificationChallenges: { findUnique: vi.fn().mockResolvedValue(challenge) },
      $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx),
    };
    const auth = new AuthService(prisma as never, {} as never, {} as never, {} as never);
    await auth.resetPassword('fixture-recovery', 'fixture-changed-password');
    await expect(auth.resetPassword('fixture-recovery', 'fixture-second-password')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(update).toHaveBeenCalledTimes(1);
    const storedHash = update.mock.calls[0]![0].data.password_hash;
    await expect(argon2.verify(storedHash, 'fixture-changed-password')).resolves.toBe(true);
    expect(tx.identityVerificationChallenges.updateMany).toHaveBeenNthCalledWith(2, {
      where: { user_id: 'member', challenge_type: 'password_reset', consumed_at: null },
      data: { consumed_at: expect.any(Date) },
    });
    expect(tx.identityUserSessions.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { user_id: 'member', revoked_at: null }, data: { revoked_at: expect.any(Date) },
    });
  });

  it('completes MFA with a fresh session token and enforces verified account state', async () => {
    const challengeToken = 'fixture-login-challenge';
    const saved = {
      id: 'mfa', user_id: 'member', relatedUserId: { ...verifiedUser }, token_hash: createHash('sha256').update(challengeToken).digest(),
      context: 'mfa_pending', expires_at: future(), revoked_at: new Date() as Date | null,
    };
    const findUnique = vi.fn(async ({ where }: { where: { token_hash: Buffer } }) => where.token_hash.equals(saved.token_hash) ? saved : null);
    const updateMany = vi.fn(async ({ data }: { data: Partial<typeof saved> }) => {
      Object.assign(saved, data);
      return { count: 1 };
    });
    const auth = new AuthService(
      { identityUserSessions: { findUnique, updateMany }, auditSecurityEvents: { create: vi.fn().mockResolvedValue(undefined) } } as never,
      {} as never,
      { verify: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true) } as never,
      {} as never,
    );
    await expect(auth.authenticate(challengeToken)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(auth.completeMfaLogin(challengeToken, '000000', {})).rejects.toBeInstanceOf(UnauthorizedException);
    expect(updateMany).not.toHaveBeenCalled();
    const response = await auth.completeMfaLogin(challengeToken, '111111', {});
    expect(response.token).not.toBe(challengeToken);
    expect(response.expiresAt).toBe(saved.expires_at);
    await expect(auth.authenticate(response.token)).resolves.toMatchObject({ id: 'member', sessionId: 'mfa' });
    await expect(auth.authenticate(challengeToken)).rejects.toBeInstanceOf(UnauthorizedException);
    saved.relatedUserId.status = 'suspended';
    await expect(auth.authenticate(response.token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an unreadable session cookie without invoking the service', async () => {
    const authenticate = vi.fn();
    const guard = new SessionAuthGuard({ authenticate } as never);
    const request = { headers: { cookie: 'session=%' } };
    const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('accepts a scoped invitation once for the verified recipient and records the actor', async () => {
    const tx = {
      accessInvitations: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 }) },
      accessUserRoles: { create: vi.fn() },
      auditEvents: { create: vi.fn() },
    };
    const fixture = { id: 'invitation', email_normalized: verifiedUser.email_normalized, role_id: 'reader', invited_by: 'staff', expires_at: future(), relatedRoleId: { code: 'SUPPORT_ADMIN' } };
    const auth = new AuthService({
      accessInvitations: { findUnique: vi.fn().mockResolvedValue(fixture) },
      identityUsers: { findUnique: vi.fn().mockResolvedValue(verifiedUser) },
      $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx),
    } as never, {} as never, {} as never, {} as never);
    await expect(auth.acceptInvitation('different@example.test', 'fixture-invite')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.accessUserRoles.create).not.toHaveBeenCalled();
    await auth.acceptInvitation('MEMBER@example.test', 'fixture-invite');
    await expect(auth.acceptInvitation('member@example.test', 'fixture-invite')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.accessUserRoles.create).toHaveBeenCalledExactlyOnceWith({ data: { user_id: 'member', role_id: 'reader', granted_by: 'staff' } });
    expect(tx.auditEvents.create).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'member', action: 'access.invitation.accept', entity_id: 'invitation' }) });
  });
});
