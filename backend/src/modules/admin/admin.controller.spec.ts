import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthorizationService } from '../access-control/authorization.service.js';
import type { EmailDeliveryService } from '../auth/email-delivery.service.js';
import { AdminController } from './admin.controller.js';

describe('AdminController media library read', () => {
  it('paginates metadata, serializes byte sizes, and excludes storage secrets', async () => {
    const asset = { id: 'asset-id', mime_type: 'image/webp', byte_size: 4096n, visibility: 'private', scan_status: 'clean', rights_status: 'approved', alt_text: 'cover', created_at: new Date('2026-12-23T00:00:00Z'), fromMediaAssetVariantsAssetId: [{ id: 'variant-id', variant_key: 'thumb', mime_type: 'image/webp', byte_size: 1024n, width: 160, height: 90 }] };
    const findMany = vi.fn().mockResolvedValue([asset]);
    const count = vi.fn().mockResolvedValue(1);
    const prisma = { mediaAssets: { findMany, count } } as unknown as PrismaService;
    const controller = new AdminController(prisma, {} as AuthorizationService, {} as EmailDeliveryService);

    const result = await controller.listMediaAssets({ page: 1, pageSize: 25, q: 'cover', scanStatus: 'clean', rightsStatus: 'approved' });

    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 25, data: [{ byte_size: '4096', fromMediaAssetVariantsAssetId: [{ byte_size: '1024' }] }] });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ scan_status: 'clean', rights_status: 'approved' }), select: expect.not.objectContaining({ storage_key: true, bucket: true, sha256: true }) }));
  });
});

describe('AdminController account and access lifecycle', () => {
  const request = { user: { id: 'staff' }, requestId: 'request', correlationId: 'correlation' };

  it('exposes status controls only to actors holding the status permission', async () => {
    const hasPermission = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const prisma = { identityUsers: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) } };
    const controller = new AdminController(prisma as unknown as PrismaService, { hasPermission } as unknown as AuthorizationService, {} as EmailDeliveryService);
    await expect(controller.listUsers(request, { page: 1, pageSize: 25 })).resolves.toMatchObject({ canUpdateStatus: false });
    await expect(controller.listUsers(request, { page: 1, pageSize: 25 })).resolves.toMatchObject({ canUpdateStatus: true });
    expect(hasPermission).toHaveBeenCalledWith('staff', 'identity.users.status.update');
  });

  it('audits member suspension and reactivation and preserves owner protection', async () => {
    const audit = vi.fn().mockResolvedValue({ id: 'audit' });
    const revoke = vi.fn().mockResolvedValue({ count: 2 });
    const history = vi.fn();
    const auditChange = vi.fn(({ data }) => {
      if (data.redaction_class !== 'personal') throw new Error('Account status requires a valid personal audit classification');
    });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const verified = { id: 'member', email_verified_at: new Date(), row_version: 1 };
    const tx = {
      identityUsers: {
        findUnique: vi.fn().mockResolvedValueOnce({ ...verified, status: 'active' }).mockResolvedValueOnce({ ...verified, status: 'suspended', row_version: 2 })
          .mockResolvedValueOnce({ ...verified, status: 'deletion_pending', row_version: 3 }),
        updateMany,
      },
      identityUserStatusHistory: { create: history },
      identityUserSessions: { updateMany: revoke },
      auditEvents: { create: audit },
      auditEventChanges: { create: auditChange },
    };
    const run = vi.fn(async (execute: (db: typeof tx) => Promise<unknown>) => execute(tx));
    const controller = new AdminController(
      { $transaction: run } as unknown as PrismaService,
      { isOwner: async (id: string) => id === 'owner' } as AuthorizationService,
      {} as EmailDeliveryService,
    );
    await expect(controller.updateStatus(request, 'owner', { status: 'suspended', reason: 'Fixture instruction' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(run).not.toHaveBeenCalled();
    await expect(controller.updateStatus(request, 'member', { status: 'suspended', reason: 'Fixture review' })).resolves.toMatchObject({ status: 'suspended' });
    await expect(controller.updateStatus(request, 'member', { status: 'active', reason: 'Review complete' })).resolves.toMatchObject({ status: 'active' });
    await expect(controller.updateStatus(request, 'member', { status: 'active', reason: 'Review complete' })).rejects.toThrow('Only verified active or suspended accounts');
    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledExactlyOnceWith({ where: { user_id: 'member', revoked_at: null }, data: { revoked_at: expect.any(Date) } });
    expect(history).toHaveBeenCalledWith({ data: { user_id: 'member', old_status: 'active', new_status: 'suspended', reason: 'Fixture review', actor_user_id: 'staff' } });
    expect(audit).toHaveBeenCalledWith({ data: expect.objectContaining({
      actor_user_id: 'staff', actor_type: 'user', action: 'identity.user.status.update', entity_id: 'member', request_id: 'request', correlation_id: 'correlation',
    }) });
    expect(auditChange).toHaveBeenCalledWith({ data: {
      event_id: 'audit', field_name: 'status', before_redacted: 'active', after_redacted: 'suspended', redaction_class: 'personal',
    } });
  });

  it('audits an allowed role assignment and scopes revocation to the same member', async () => {
    const role = { code: 'STAFF', fromAccessRolePermissionsRoleId: [{ relatedPermissionId: { key: 'identity.users.read' } }] };
    const assignment = { id: 'assignment', relatedRoleId: { code: 'STAFF' } };
    const audit = vi.fn();
    const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(assignment);
    const create = vi.fn().mockResolvedValue(assignment);
    const update = vi.fn().mockResolvedValue(assignment);
    const tx = { accessUserRoles: { create, update, findFirst }, auditEvents: { create: audit } };
    const canDelegatePermissions = vi.fn().mockResolvedValue(true);
    const controller = new AdminController(
      { ...tx, accessRoles: { findUniqueOrThrow: vi.fn().mockResolvedValue(role) }, $transaction: (execute: (db: typeof tx) => unknown) => execute(tx) } as unknown as PrismaService,
      { isOwner: async () => false, canDelegatePermissions } as unknown as AuthorizationService,
      {} as EmailDeliveryService,
    );
    await expect(controller.assignRole(request, 'member', { roleId: 'role' })).resolves.toBe(assignment);
    expect(canDelegatePermissions).toHaveBeenCalledWith('staff', ['identity.users.read']);
    await expect(controller.revokeRole(request, 'different-member', 'assignment')).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
    await expect(controller.revokeRole(request, 'member', 'assignment')).resolves.toBe(assignment);
    expect(findFirst).toHaveBeenNthCalledWith(1, { where: { id: 'assignment', user_id: 'different-member', revoked_at: null }, include: { relatedRoleId: true } });
    expect(audit.mock.calls.map(([{ data }]) => [data.actor_user_id, data.actor_type, data.action])).toEqual([
      ['staff', 'user', 'access.user_role.assign'], ['staff', 'user', 'access.user_role.revoke'],
    ]);
  });

  it('reads assigned permissions, limits editable grants and audits only changes', async () => {
    const permission = { id: 'read-id', key: 'catalog.read' };
    const role = { id: 'reader', code: 'READER', name: 'Reader', fromAccessRolePermissionsRoleId: [{ relatedPermissionId: permission }] };
    const audit = vi.fn();
    const createMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const deleteMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const assignment = { role_id: role.id, permission_id: permission.id };
    const tx = { accessRolePermissions: { createMany, deleteMany, findUniqueOrThrow: vi.fn().mockResolvedValue(assignment) }, auditEvents: { create: audit } };
    const findMany = vi.fn().mockResolvedValue([permission]);
    const canDelegatePermissions = vi.fn().mockResolvedValue(true);
    const canManage = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const controller = new AdminController({
      accessRoles: { findUnique: vi.fn().mockResolvedValue(role), findUniqueOrThrow: vi.fn().mockResolvedValue(role) },
      accessPermissions: { findMany, findUnique: vi.fn().mockResolvedValue(permission), findUniqueOrThrow: vi.fn().mockResolvedValue(permission) },
      $transaction: (execute: (db: typeof tx) => unknown) => execute(tx),
    } as unknown as PrismaService, {
      hasPermission: canManage, canDelegatePermissions, isOwner: async () => false, permissionKeys: async () => [permission.key],
    } as unknown as AuthorizationService, {} as EmailDeliveryService);

    await expect(controller.rolePermissions(request, role.id)).resolves.toMatchObject({ assigned: [permission], editable: [] });
    expect(findMany).not.toHaveBeenCalled();
    await expect(controller.rolePermissions(request, role.id)).resolves.toMatchObject({ assigned: [permission], editable: [permission] });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { key: { not: '*', in: [permission.key] } } }));
    await expect(controller.grantPermission(request, role.id, { permissionId: permission.id })).resolves.toEqual(assignment);
    await expect(controller.grantPermission(request, role.id, { permissionId: permission.id })).resolves.toEqual(assignment);
    expect(createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
    await expect(controller.revokePermission(request, role.id, permission.id)).resolves.toEqual({ revoked: true });
    await expect(controller.revokePermission(request, role.id, permission.id)).resolves.toEqual({ revoked: false });
    expect(audit.mock.calls.map(([{ data }]) => data.action)).toEqual(['access.role_permission.grant', 'access.role_permission.revoke']);
    canDelegatePermissions.mockResolvedValue(false);
    await expect(controller.revokePermission(request, role.id, permission.id)).rejects.toBeInstanceOf(ForbiddenException);
    expect(deleteMany).toHaveBeenCalledTimes(2);
    role.code = 'OWNER';
    await expect(controller.grantPermission(request, role.id, { permissionId: permission.id })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.revokePermission(request, role.id, permission.id)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('sends a permitted invitation through the fixture and audits its cancellation only once', async () => {
    const audit = vi.fn();
    const send = vi.fn<(email: string, subject: string, message: string) => Promise<void>>().mockResolvedValue(undefined);
    const expiresAt = new Date('2026-12-29T12:00:00.000Z');
    const create = vi.fn().mockResolvedValue({ id: 'invitation', email_normalized: 'member@example.test', expires_at: expiresAt });
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const tx = { accessInvitations: { create, updateMany }, auditEvents: { create: audit } };
    const role = { id: 'reader', code: 'AUDITOR', fromAccessRolePermissionsRoleId: [{ relatedPermissionId: { key: 'audit.read' } }] };
    const controller = new AdminController(
      { accessRoles: { findUniqueOrThrow: vi.fn().mockResolvedValue(role) }, $transaction: (execute: (db: typeof tx) => unknown) => execute(tx) } as unknown as PrismaService,
      { canDelegatePermissions: async () => true } as unknown as AuthorizationService,
      { configured: true, send } as unknown as EmailDeliveryService,
    );
    vi.stubEnv('FRONTEND_ORIGIN', 'http://127.0.0.1:3000');
    try {
      await expect(controller.invite(request, { email: 'MEMBER@example.test', roleId: 'reader' })).resolves.toEqual({ id: 'invitation', expiresAt });
      expect(create).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({
        email_normalized: 'member@example.test', invited_by: 'staff', role_id: 'reader', token_hash: expect.any(Buffer),
      }) });
      const link = new URL(send.mock.calls[0]![2].split(' ').at(-1)!);
      expect(link.pathname).toBe('/auth/accept-invitation');
      await expect(controller.revokeInvitation(request, 'invitation')).resolves.toEqual({ revoked: true });
      await expect(controller.revokeInvitation(request, 'invitation')).resolves.toEqual({ revoked: false });
      expect(audit.mock.calls.map(([{ data }]) => data.action)).toEqual(['access.invitation.create', 'access.invitation.revoke']);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
