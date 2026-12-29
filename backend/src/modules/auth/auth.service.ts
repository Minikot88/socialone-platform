import { createHash, randomBytes } from 'node:crypto';
import { HttpException, HttpStatus, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { EmailDeliveryService } from './email-delivery.service.js';
import { MfaService } from './mfa.service.js';
import { LocalAuthenticationProvider } from './local-authentication.provider.js';

const sessionLifetimeMs = 12 * 60 * 60 * 1000;
const hashToken = (token: string) => createHash('sha256').update(token).digest();
const loginAttempts = new Map<string, { startedAt: number; count: number }>();
const mfaAttempts = new Map<string, number>();

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly emailDelivery: EmailDeliveryService, private readonly mfa: MfaService, private readonly localProvider: LocalAuthenticationProvider) {}

  private opaqueToken(): string { return randomBytes(32).toString('base64url'); }

  private rateLimit(action: string, email: string, ip?: string): void {
    const key = createHash('sha256').update(`${action}\0${ip ?? ''}\0${email.trim().toLowerCase()}`).digest('hex');
    const now = Date.now();
    let window = loginAttempts.get(key);
    if (!window || now - window.startedAt > 15 * 60 * 1000) {
      window = { startedAt: now, count: 0 };
      loginAttempts.set(key, window);
    }
    if (window.count >= 5) throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    window.count += 1;
  }

  async register(username: string, email: string, password: string, displayName?: string): Promise<void> {
    this.rateLimit('registration', email);
    if (!this.emailDelivery.configured) throw new ServiceUnavailableException('Email delivery is not configured');
    const normalized = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const exists = await this.prisma.identityUsers.findFirst({ where: { OR: [{ email_normalized: normalized }, { username_normalized: normalizedUsername }] }, select: { id: true } });
    if (exists) return;
    const token = this.opaqueToken();
    let user: { email_normalized: string };
    try {
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.identityUsers.create({ data: { email_normalized: normalized, username_normalized: normalizedUsername, status: 'pending' } });
        await tx.identityUserCredentials.create({ data: { user_id: created.id, password_hash: passwordHash } });
        await tx.identityUserProfiles.create({ data: { user_id: created.id, display_name: (displayName ?? username).trim() } });
        await tx.identityVerificationChallenges.create({ data: { user_id: created.id, challenge_type: 'email_verify', token_hash: hashToken(token), expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
        return created;
      });
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') return;
      throw error;
    }
    void this.emailDelivery.send(user.email_normalized, 'Verify your SocialOne account', `Verify your email: ${process.env.FRONTEND_ORIGIN}/auth/verify?token=${encodeURIComponent(token)}`).catch(() => undefined);
  }

  async resendVerification(email: string, ip?: string): Promise<void> {
    this.rateLimit('verify-resend', email, ip);
    if (!this.emailDelivery.configured) throw new ServiceUnavailableException('Email delivery is not configured');
    const user = await this.prisma.identityUsers.findUnique({ where: { email_normalized: email.trim().toLowerCase() } });
    if (!user || user.status !== 'pending' || user.email_verified_at) return;
    const token = this.opaqueToken();
    await this.prisma.$transaction(async (tx) => {
      await tx.identityVerificationChallenges.updateMany({ where: { user_id: user.id, challenge_type: 'email_verify', consumed_at: null }, data: { consumed_at: new Date() } });
      await tx.identityVerificationChallenges.create({ data: { user_id: user.id, challenge_type: 'email_verify', token_hash: hashToken(token), expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
    });
    void this.emailDelivery.send(user.email_normalized, 'Verify your SocialOne account', `Verify your email: ${process.env.FRONTEND_ORIGIN}/auth/verify?token=${encodeURIComponent(token)}`).catch(() => undefined);
  }

  async verifyEmail(token: string): Promise<void> {
    this.rateLimit('verify-token', hashToken(token).toString('hex'));
    const challenge = await this.prisma.identityVerificationChallenges.findUnique({ where: { token_hash: hashToken(token) } });
    if (!challenge || challenge.challenge_type !== 'email_verify' || challenge.consumed_at || challenge.expires_at <= new Date()) throw new UnauthorizedException('Verification link is invalid or expired');
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.identityVerificationChallenges.updateMany({ where: { id: challenge.id, consumed_at: null, expires_at: { gt: new Date() } }, data: { consumed_at: new Date() } });
      if (consumed.count !== 1) throw new UnauthorizedException('Verification link is invalid or expired');
      const activated = await tx.identityUsers.updateMany({ where: { id: challenge.user_id, status: 'pending', email_verified_at: null }, data: { status: 'active', email_verified_at: new Date() } });
      if (activated.count !== 1) throw new UnauthorizedException('Verification link is invalid or expired');
      await tx.auditSecurityEvents.create({ data: { user_id: challenge.user_id, event_type: 'auth.email_verified', outcome: 'success', details_redacted: {} } });
    });
  }

  async acceptInvitation(email: string, token: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const invitation = await this.prisma.accessInvitations.findUnique({ where: { token_hash: hashToken(token) }, include: { relatedRoleId: true } });
    if (!invitation || invitation.email_normalized !== normalized || invitation.accepted_at || invitation.revoked_at || invitation.expires_at <= new Date() || invitation.relatedRoleId.code === 'OWNER') throw new UnauthorizedException('Invitation is invalid or expired');
    const user = await this.prisma.identityUsers.findUnique({ where: { email_normalized: normalized } });
    if (!user || user.status !== 'active' || !user.email_verified_at) throw new UnauthorizedException('Verify the invited account email first');
    await this.prisma.$transaction(async (tx) => {
      const accepted = await tx.accessInvitations.updateMany({ where: { id: invitation.id, accepted_at: null, revoked_at: null, expires_at: { gt: new Date() } }, data: { accepted_at: new Date() } });
      if (accepted.count !== 1) throw new UnauthorizedException('Invitation is invalid or expired');
      await tx.accessUserRoles.create({ data: { user_id: user.id, role_id: invitation.role_id, granted_by: invitation.invited_by } });
      await tx.auditEvents.create({ data: { actor_user_id: user.id, actor_type: 'user', action: 'access.invitation.accept', entity_schema: 'access', entity_type: 'invitations', entity_id: invitation.id, outcome: 'success', role_snapshot: [] } });
    });
  }

  async requestPasswordReset(email: string, ip?: string): Promise<void> {
    this.rateLimit('password-reset', email, ip);
    if (!this.emailDelivery.configured) throw new ServiceUnavailableException('Email delivery is not configured');
    const user = await this.prisma.identityUsers.findUnique({ where: { email_normalized: email.trim().toLowerCase() } });
    if (!user || user.status !== 'active' || !user.email_verified_at) return;
    const token = this.opaqueToken();
    await this.prisma.identityVerificationChallenges.create({ data: { user_id: user.id, challenge_type: 'password_reset', token_hash: hashToken(token), expires_at: new Date(Date.now() + 30 * 60 * 1000) } });
    void this.emailDelivery.send(user.email_normalized, 'Reset your SocialOne password', `Reset your password: ${process.env.FRONTEND_ORIGIN}/auth/reset?token=${encodeURIComponent(token)}`).catch(() => undefined);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    this.rateLimit('reset-token', hashToken(token).toString('hex'));
    const challenge = await this.prisma.identityVerificationChallenges.findUnique({ where: { token_hash: hashToken(token) } });
    if (!challenge || challenge.challenge_type !== 'password_reset' || challenge.consumed_at || challenge.expires_at <= new Date()) throw new UnauthorizedException('Reset link is invalid or expired');
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.identityVerificationChallenges.updateMany({ where: { id: challenge.id, consumed_at: null, expires_at: { gt: new Date() } }, data: { consumed_at: new Date() } });
      if (consumed.count !== 1) throw new UnauthorizedException('Reset link is invalid or expired');
      await tx.identityUserCredentials.update({ where: { user_id: challenge.user_id }, data: { password_hash: passwordHash, password_changed_at: new Date(), credential_version: { increment: 1 } } });
      await tx.identityVerificationChallenges.updateMany({ where: { user_id: challenge.user_id, challenge_type: 'password_reset', consumed_at: null }, data: { consumed_at: new Date() } });
      await tx.identityUserSessions.updateMany({ where: { user_id: challenge.user_id, revoked_at: null }, data: { revoked_at: new Date() } });
      await tx.auditSecurityEvents.create({ data: { user_id: challenge.user_id, event_type: 'auth.password_reset', outcome: 'success', details_redacted: { sessions_revoked: true } } });
    });
  }

  async verifyPassword(userId: string, password: string): Promise<boolean> {
    const credential = await this.prisma.identityUserCredentials.findUnique({ where: { user_id: userId } });
    return Boolean(credential && await argon2.verify(credential.password_hash, password));
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    if (!(await this.verifyPassword(userId, oldPassword))) throw new UnauthorizedException('Reauthentication failed');
    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await this.prisma.$transaction(async (tx) => {
      await tx.identityUserCredentials.update({ where: { user_id: userId }, data: { password_hash: passwordHash, password_changed_at: new Date(), credential_version: { increment: 1 } } });
      await tx.identityUserSessions.updateMany({ where: { user_id: userId, revoked_at: null }, data: { revoked_at: new Date() } });
      await tx.auditSecurityEvents.create({ data: { user_id: userId, event_type: 'auth.password_changed', outcome: 'success', details_redacted: { sessions_revoked: true } } });
    });
  }

  async disableMfa(userId: string, password: string, code: string): Promise<void> {
    if (!(await this.verifyPassword(userId, password)) || !(await this.mfa.verify(userId, code))) throw new UnauthorizedException('Reauthentication failed');
    await this.mfa.disable(userId);
  }

  async completeMfaLogin(challengeToken: string, code: string, context: { ip?: string; userAgent?: string }) {
    const session = await this.prisma.identityUserSessions.findUnique({ where: { token_hash: hashToken(challengeToken) }, include: { relatedUserId: true } });
    if (!session || !session.revoked_at || session.expires_at <= new Date()) throw new UnauthorizedException();
    if (session.context !== 'mfa_pending' && session.context !== 'mfa_pending:remember') throw new UnauthorizedException();
    const count = mfaAttempts.get(session.id) ?? 0;
    if (count >= 5) throw new UnauthorizedException();
    if (session.relatedUserId.status !== 'active' || !session.relatedUserId.email_verified_at) throw new UnauthorizedException();
    if (!(await this.mfa.verify(session.user_id, code))) {
      mfaAttempts.set(session.id, count + 1);
      await this.prisma.auditSecurityEvents.create({ data: { user_id: session.user_id, event_type: 'auth.mfa_login', outcome: 'failure', ip_hash: context.ip ? createHash('sha256').update(context.ip).digest() : undefined, details_redacted: {} } }).catch(() => undefined);
      throw new UnauthorizedException();
    }
    const rememberMe = session.context === 'mfa_pending:remember';
    const token = this.opaqueToken();
    const expiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : sessionLifetimeMs));
    const consumed = await this.prisma.identityUserSessions.updateMany({ where: { id: session.id, revoked_at: session.revoked_at, context: session.context, expires_at: { gt: new Date() } }, data: { token_hash: hashToken(token), revoked_at: null, context: JSON.stringify({ userAgent: context.userAgent?.slice(0, 180) ?? null }), auth_strength: 'mfa', expires_at: expiresAt } });
    if (consumed.count !== 1) throw new UnauthorizedException();
    mfaAttempts.delete(session.id);
    await this.prisma.auditSecurityEvents.create({ data: { user_id: session.user_id, event_type: 'auth.mfa_login', outcome: 'success', ip_hash: context.ip ? createHash('sha256').update(context.ip).digest() : undefined, details_redacted: { auth_strength: 'mfa' } } });
    const user = session.relatedUserId;
    return { token, expiresAt, user: { id: user.id, email: user.email_normalized, status: user.status } };
  }

  private async createSession(user: { id: string; email_normalized: string; status: string }, authStrength: string, context: { ip?: string; userAgent?: string }, rememberMe = false) {
    const token = this.opaqueToken();
    const expiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : sessionLifetimeMs));
    await this.prisma.$transaction([
      this.prisma.identityUserSessions.create({ data: { user_id: user.id, token_hash: hashToken(token), context: JSON.stringify({ userAgent: context.userAgent?.slice(0, 180) ?? null }), auth_strength: authStrength, expires_at: expiresAt } }),
      this.prisma.identityUsers.update({ where: { id: user.id }, data: { last_login_at: new Date() } }),
      this.prisma.auditSecurityEvents.create({ data: { user_id: user.id, event_type: 'auth.login', outcome: 'success', ip_hash: context.ip ? createHash('sha256').update(context.ip).digest() : undefined, details_redacted: { auth_strength: authStrength } } }),
    ]);
    return { token, expiresAt, user: { id: user.id, email: user.email_normalized, status: user.status } };
  }

  async login(identifier: string, password: string, context: { ip?: string; userAgent?: string }, rememberMe = false) {
    const normalized = identifier.trim().toLowerCase();
    const attemptKey = createHash('sha256').update(`${context.ip ?? ''}\0${normalized}`).digest('hex');
    const now = Date.now();
    let window = loginAttempts.get(attemptKey);
    if (!window || now - window.startedAt > 15 * 60 * 1000) {
      window = { startedAt: now, count: 0 };
      loginAttempts.set(attemptKey, window);
    }
    if (window.count >= 5) throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    window.count += 1;
    const identity = await this.localProvider.authenticate(normalized, password);
    if (!identity) {
      await this.prisma.auditSecurityEvents.create({ data: { event_type: 'auth.login', outcome: 'failure', ip_hash: context.ip ? createHash('sha256').update(context.ip).digest() : undefined, details_redacted: { reason: 'invalid_credentials_or_account_state', provider: this.localProvider.providerId } } }).catch(() => undefined);
      throw new UnauthorizedException();
    }
    loginAttempts.delete(attemptKey);
    const user = await this.prisma.identityUsers.findUniqueOrThrow({ where: { id: identity.userId } });
    const activeMfa = await this.prisma.identityMfaMethods.count({ where: { user_id: user.id, enabled_at: { not: null } } });
    if (activeMfa > 0) {
      const challengeToken = this.opaqueToken();
      await this.prisma.identityUserSessions.create({ data: { user_id: user.id, token_hash: hashToken(challengeToken), context: rememberMe ? 'mfa_pending:remember' : 'mfa_pending', auth_strength: 'password', expires_at: new Date(Date.now() + 5 * 60 * 1000), revoked_at: new Date() } });
      return { mfaRequired: true as const, challengeToken };
    }
    return this.createSession(user, 'password', context, rememberMe);
  }

  async authenticate(token: string) {
    const session = await this.prisma.identityUserSessions.findUnique({
      where: { token_hash: hashToken(token) },
      include: { relatedUserId: true },
    });
    if (!session || session.revoked_at || session.expires_at <= new Date() || session.relatedUserId.status !== 'active' || !session.relatedUserId.email_verified_at) throw new UnauthorizedException();
    return { id: session.user_id, email: session.relatedUserId.email_normalized, sessionId: session.id };
  }

  async logout(token: string): Promise<void> {
    const tokenHash = hashToken(token);
    const session = await this.prisma.identityUserSessions.findUnique({ where: { token_hash: tokenHash }, select: { id: true, user_id: true, revoked_at: true } });
    if (!session || session.revoked_at) return;
    await this.prisma.$transaction([
      this.prisma.identityUserSessions.update({ where: { id: session.id }, data: { revoked_at: new Date() } }),
      this.prisma.auditSecurityEvents.create({ data: { user_id: session.user_id, event_type: 'auth.logout', outcome: 'success', details_redacted: { session_id: session.id } } }),
    ]);
  }
}
