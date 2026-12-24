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
      where: { role_id: { in: assignments.map((assignment) => assignment.role_id) }, relatedPermissionId: { key: { in: [permission, '*'] } } },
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
    const grants = await this.prisma.accessRolePermissions.findMany({ where: { role_id: { in: roles.map((role) => role.role_id) } }, select: { relatedPermissionId: { select: { key: true } } } });
    return [...new Set(grants.map((grant) => grant.relatedPermissionId.key))];
  }

  canAccessOwnedResource(actorId: string, ownerId: string, permissionGranted: boolean): boolean {
    return actorId === ownerId || permissionGranted;
  }

}
