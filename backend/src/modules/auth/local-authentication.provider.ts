import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthenticationProvider, AuthenticatedIdentity } from './authentication-provider.js';

const dummyHash = argon2.hash(randomBytes(32), { type: argon2.argon2id });

@Injectable()
export class LocalAuthenticationProvider implements AuthenticationProvider {
  readonly providerId = 'local';
  constructor(private readonly prisma: PrismaService) {}

  async authenticate(identifier: string, password: string): Promise<AuthenticatedIdentity | null> {
    const normalized = identifier.trim().toLowerCase();
    const user = await this.prisma.identityUsers.findFirst({ where: { OR: [{ email_normalized: normalized }, { username_normalized: normalized }] }, include: { fromIdentityUserCredentialsUserId: true } });
    const credential = user?.fromIdentityUserCredentialsUserId;
    const valid = await argon2.verify(credential?.password_hash ?? await dummyHash, password).catch(() => false);
    if (!user || !credential || user.status !== 'active' || !user.email_verified_at || !valid) return null;
    return { userId: user.id, email: user.email_normalized, username: user.username_normalized };
  }
}
