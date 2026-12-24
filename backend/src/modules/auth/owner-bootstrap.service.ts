import { createHash, timingSafeEqual } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { environmentSchema } from '../../config/environment.schema.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

const roleNames = ['OWNER', 'SUPER_ADMIN', 'PRODUCT_ADMIN', 'ORDER_ADMIN', 'FINANCE_ADMIN', 'PROVIDER_ADMIN', 'CONTENT_ADMIN', 'SUPPORT_ADMIN', 'AUDITOR', 'CUSTOMER'] as const;
const permissions = [
  'identity.users.read', 'identity.users.status.update', 'identity.sessions.revoke', 'access.roles.read', 'access.roles.assign', 'access.roles.permissions.manage', 'access.permissions.read', 'access.invitations.manage', 'master.data.manage', 'catalog.manage', 'catalog.pricing.manage', 'catalog.inventory.manage', 'system.settings.read', 'system.settings.update', 'system.feature_flags.read', 'system.feature_flags.update', 'finance.wallets.read', 'finance.wallets.manage', 'finance.ledger.read', 'finance.ledger.reverse', 'finance.payments.read', 'finance.refunds.read', 'finance.refunds.manage', 'finance.refunds.approve', 'finance.reconciliation.read', 'finance.reconciliation.manage',
];

@Injectable()
export class OwnerBootstrapService {
  constructor(private readonly prisma: PrismaService) {}

  async bootstrap(email: string, token: string): Promise<void> {
    const environment = environmentSchema.parse(process.env);
    const configured = environment.OWNER_BOOTSTRAP_TOKEN;
    if (!configured || !environment.OWNER_BOOTSTRAP_EMAIL) throw new ForbiddenException('Owner bootstrap is not configured');
    const presented = createHash('sha256').update(token).digest();
    const expected = createHash('sha256').update(configured).digest();
    if (!timingSafeEqual(presented, expected) || email.trim().toLowerCase() !== environment.OWNER_BOOTSTRAP_EMAIL.toLowerCase()) throw new ForbiddenException('Owner bootstrap is not authorized');

    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(64050311)`;
      const used = await tx.systemSettings.findUnique({ where: { key: 'security.owner_bootstrap_consumed' }, select: { id: true } });
      if (used) throw new ConflictException('Owner bootstrap has already been consumed');
      const ownerRole = await tx.accessRoles.findUnique({ where: { code: 'OWNER' } });
      const owners = ownerRole ? await tx.accessUserRoles.count({ where: { role_id: ownerRole.id, revoked_at: null } }) : 0;
      if (owners) throw new ConflictException('An owner account already exists');
      const user = await tx.identityUsers.findUnique({ where: { email_normalized: email.trim().toLowerCase() } });
      if (!user || user.status !== 'active' || !user.email_verified_at) throw new NotFoundException('A verified account is required before owner bootstrap');

      for (const roleCode of roleNames) await tx.accessRoles.upsert({ where: { code: roleCode }, create: { code: roleCode, name: roleCode.replaceAll('_', ' '), is_system: true }, update: {} });
      for (const key of ['*', ...permissions]) {
        const separator = key.lastIndexOf('.');
        await tx.accessPermissions.upsert({ where: { key }, create: { key, resource: separator < 0 ? '*' : key.slice(0, separator), operation: separator < 0 ? '*' : key.slice(separator + 1), description: key === '*' ? 'Owner system authority' : `Phase 05 permission: ${key}` }, update: {} });
      }
      const role = await tx.accessRoles.findUniqueOrThrow({ where: { code: 'OWNER' } });
      const ownerPermission = await tx.accessPermissions.findUniqueOrThrow({ where: { key: '*' } });
      await tx.accessRolePermissions.upsert({ where: { role_id_permission_id: { role_id: role.id, permission_id: ownerPermission.id } }, create: { role_id: role.id, permission_id: ownerPermission.id }, update: {} });
      await tx.accessUserRoles.create({ data: { user_id: user.id, role_id: role.id } });
      await tx.systemSettings.create({ data: { key: 'security.owner_bootstrap_consumed', value: true, value_type: 'boolean', description: 'One-time owner bootstrap marker', updated_by: user.id } });
      await tx.auditEvents.create({ data: { actor_user_id: user.id, actor_type: 'system', action: 'access.owner.bootstrap', entity_schema: 'access', entity_type: 'user_roles', entity_id: role.id, outcome: 'success', role_snapshot: [] } });
    });
  }
}
