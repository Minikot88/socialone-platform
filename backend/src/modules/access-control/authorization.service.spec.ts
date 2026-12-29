import { describe, expect, it, vi } from 'vitest';
import { AuthorizationService } from './authorization.service.js';

describe('AuthorizationService ownership policy', () => {
  const service = new AuthorizationService({} as never);
  it('allows owner access or an explicit permission and denies others by default', () => {
    expect(service.canAccessOwnedResource('u1', 'u1', false)).toBe(true);
    expect(service.canAccessOwnedResource('u2', 'u1', true)).toBe(true);
    expect(service.canAccessOwnedResource('u2', 'u1', false)).toBe(false);
  });

  it('resolves only current assignments and confines system-wide authority to the owner role', async () => {
    const at = new Date('2026-01-01T00:00:00.000Z');
    const findMany = vi.fn().mockResolvedValueOnce([{ role_id: 'reader' }]).mockResolvedValueOnce([]);
    const count = vi.fn().mockResolvedValue(1);
    const withAssignments = new AuthorizationService({ accessUserRoles: { findMany }, accessRolePermissions: { count } } as never);
    await expect(withAssignments.hasPermission('member', 'identity.users.read', at)).resolves.toBe(true);
    expect(findMany).toHaveBeenCalledWith({
      where: { user_id: 'member', revoked_at: null, valid_from: { lte: at }, OR: [{ valid_until: null }, { valid_until: { gt: at } }] },
      select: { role_id: true },
    });
    expect(count).toHaveBeenCalledWith({ where: {
      role_id: { in: ['reader'] },
      OR: [{ relatedPermissionId: { key: 'identity.users.read' } }, { relatedRoleId: { code: 'OWNER' }, relatedPermissionId: { key: '*' } }],
    } });
    await expect(withAssignments.hasPermission('unassigned', 'identity.users.read', at)).resolves.toBe(false);
    expect(count).toHaveBeenCalledTimes(1);
  });

  it('delegates only held named permissions for a staff account', async () => {
    const hasOwner = vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(0).mockResolvedValueOnce(1);
    const service = new AuthorizationService({ accessUserRoles: { count: hasOwner } } as never);
    const keys = vi.spyOn(service, 'permissionKeys').mockResolvedValue(['identity.users.read']);
    await expect(service.canDelegatePermissions('staff', ['identity.users.read'])).resolves.toBe(true);
    await expect(service.canDelegatePermissions('staff', ['identity.users.read', 'identity.sessions.revoke'])).resolves.toBe(false);
    await expect(service.canDelegatePermissions('owner', ['identity.sessions.revoke'])).resolves.toBe(true);
    await expect(service.canDelegatePermissions('owner', ['*'])).resolves.toBe(false);
    expect(keys).toHaveBeenCalledTimes(2);
  });
});
