import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class AuthorizationService {
  constructor(private readonly prisma: PrismaService) {}

  async hasPermission(userId: string, permission: string, at = new Date()): Promise<boolean> {
    const assignments = await this.prisma.accessUserRoles.findMany({
      where: { user_id: userId, revoked_at: null, valid_from: { lte: at }, OR: [{ valid_until: null }, { valid_until: { gt: at } }] },
      select: { role_id: true },
    });
    if (!assignments.length) return false;
    return (await this.prisma.accessRolePermissions.count({
      where: {
        role_id: { in: assignments.map((assignment) => assignment.role_id) },
        OR: [
          ...(permission === '*' ? [] : [{ relatedPermissionId: { key: permission } }]),
          { relatedRoleId: { code: 'OWNER' }, relatedPermissionId: { key: '*' } },
        ],
      },
    })) > 0;
  }

  async isOwner(userId: string): Promise<boolean> {
    const now = new Date();
    return (await this.prisma.accessUserRoles.count({ where: { user_id: userId, revoked_at: null, valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }], relatedRoleId: { code: 'OWNER' } } })) > 0;
  }

  async permissionKeys(userId: string): Promise<string[]> {
    const now = new Date();
    const roles = await this.prisma.accessUserRoles.findMany({ where: { user_id: userId, revoked_at: null, valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }] }, select: { role_id: true } });
    if (!roles.length) return [];
    const grants = await this.prisma.accessRolePermissions.findMany({
      where: {
        role_id: { in: roles.map((role) => role.role_id) },
        OR: [{ relatedPermissionId: { key: { not: '*' } } }, { relatedRoleId: { code: 'OWNER' } }],
      },
      select: { relatedPermissionId: { select: { key: true } } },
    });
    return [...new Set(grants.map((grant) => grant.relatedPermissionId.key))];
  }

  async canDelegatePermissions(userId: string, keys: readonly string[]): Promise<boolean> {
    if (keys.includes('*')) return false;
    if (await this.isOwner(userId)) return true;
    const held = new Set(await this.permissionKeys(userId));
    return keys.every((key) => held.has(key));
  }

  canAccessOwnedResource(actorId: string, ownerId: string, permissionGranted: boolean): boolean {
    return actorId === ownerId || permissionGranted;
  }

}
