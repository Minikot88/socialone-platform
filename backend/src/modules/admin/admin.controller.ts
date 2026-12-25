import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Query, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { createHash, randomBytes } from 'node:crypto';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { EmailDeliveryService } from '../auth/email-delivery.service.js';
import { redactSensitiveText } from '../audit/audit.service.js';

type AdminRequest = { user: { id: string }; requestId?: string; correlationId?: string };
const listSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.enum(['pending', 'active', 'suspended', 'disabled']).optional() });
const mediaListSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), scanStatus: z.enum(['pending', 'clean', 'rejected']).optional(), rightsStatus: z.enum(['unknown', 'pending', 'approved', 'rejected']).optional() }).strict();
const statusSchema = z.object({ status: z.enum(['active', 'suspended', 'disabled']), reason: z.string().trim().min(3).max(500) });
const roleAssignSchema = z.object({ roleId: z.string().uuid(), validUntil: z.string().datetime().optional() });
const permissionChangeSchema = z.object({ permissionId: z.string().uuid() });
const invitationSchema = z.object({ email: z.string().email().max(320), roleId: z.string().uuid() });

const roleTemplates = [
  ['OWNER', 'Owner'], ['SUPER_ADMIN', 'Super Admin'], ['PRODUCT_ADMIN', 'Product Admin'], ['ORDER_ADMIN', 'Order Admin'], ['FINANCE_ADMIN', 'Finance Admin'], ['PROVIDER_ADMIN', 'Provider Admin'], ['CONTENT_ADMIN', 'Content Admin'], ['SUPPORT_ADMIN', 'Support Admin'], ['AUDITOR', 'Auditor'], ['CUSTOMER', 'Customer'],
].map(([code, name]) => ({ code, name }));

@Controller({ path: 'admin', version: '1' })
@UseGuards(SessionAuthGuard, PermissionGuard)
export class AdminController {
  constructor(private readonly prisma: PrismaService, private readonly authorization: AuthorizationService, private readonly email: EmailDeliveryService) {}

  @Get('media-assets')
  @RequirePermissions('catalog.manage')
  async listMediaAssets(@Query(new ZodValidationPipe(mediaListSchema)) query: z.infer<typeof mediaListSchema>) {
    const where = {
      ...(query.scanStatus ? { scan_status: query.scanStatus } : {}),
      ...(query.rightsStatus ? { rights_status: query.rightsStatus } : {}),
      ...(query.q ? { OR: [{ mime_type: { contains: query.q, mode: 'insensitive' as const } }, { alt_text: { contains: query.q, mode: 'insensitive' as const } }] } : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [data, total] = await Promise.all([
      this.prisma.mediaAssets.findMany({ where, skip, take: query.pageSize, orderBy: { created_at: 'desc' }, select: { id: true, mime_type: true, byte_size: true, visibility: true, scan_status: true, rights_status: true, alt_text: true, created_at: true, fromMediaAssetVariantsAssetId: { select: { id: true, variant_key: true, mime_type: true, byte_size: true, width: true, height: true } } } }),
      this.prisma.mediaAssets.count({ where }),
    ]);
    return { data: data.map((asset) => ({ ...asset, byte_size: asset.byte_size.toString(), fromMediaAssetVariantsAssetId: asset.fromMediaAssetVariantsAssetId.map((variant) => ({ ...variant, byte_size: variant.byte_size.toString() })) })), total, page: query.page, pageSize: query.pageSize };
  }

  @Get('role-templates')
  @RequirePermissions('access.roles.read')
  getRoleTemplates() { return roleTemplates; }

  @Get('users')
  @RequirePermissions('identity.users.read')
  async listUsers(@Query(new ZodValidationPipe(listSchema)) query: z.infer<typeof listSchema>) {
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q ? { OR: [{ email_normalized: { contains: query.q.toLowerCase(), mode: 'insensitive' as const } }, { username_normalized: { contains: query.q.toLowerCase(), mode: 'insensitive' as const } }] } : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [data, total] = await Promise.all([
      this.prisma.identityUsers.findMany({ where, skip, take: query.pageSize, orderBy: { created_at: 'desc' }, select: { id: true, email_normalized: true, username_normalized: true, status: true, email_verified_at: true, created_at: true } }),
      this.prisma.identityUsers.count({ where }),
    ]);
    return { data, total, page: query.page, pageSize: query.pageSize };
  }

  @Get('users/:id')
  @RequirePermissions('identity.users.read')
  getUser(@Param('id') id: string) {
    return this.prisma.identityUsers.findUnique({ where: { id }, select: { id: true, email_normalized: true, username_normalized: true, status: true, email_verified_at: true, created_at: true, updated_at: true, fromIdentityUserProfilesUserId: true, fromIdentityUserPreferencesUserId: true } });
  }

  @Patch('users/:id/status')
  @RequirePermissions('identity.users.status.update')
  async updateStatus(@Req() request: AdminRequest, @Param('id') targetId: string, @Body(new ZodValidationPipe(statusSchema)) body: z.infer<typeof statusSchema>) {
    if (await this.authorization.isOwner(targetId)) throw new ForbiddenException('Owner account is protected');
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.identityUsers.findUniqueOrThrow({ where: { id: targetId }, select: { status: true } });
      const user = await tx.identityUsers.update({ where: { id: targetId }, data: { status: body.status, row_version: { increment: 1 } }, select: { id: true, status: true, row_version: true } });
      const reason = redactSensitiveText(body.reason);
      await tx.identityUserStatusHistory.create({ data: { user_id: targetId, old_status: current.status, new_status: body.status, reason, actor_user_id: request.user.id } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'identity.user.status.update', entity_schema: 'identity', entity_type: 'users', entity_id: targetId, outcome: 'success', reason, request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'status', before_redacted: current.status, after_redacted: body.status, redaction_class: 'account_state' } });
      if (body.status !== 'active') await tx.identityUserSessions.updateMany({ where: { user_id: targetId, revoked_at: null }, data: { revoked_at: new Date() } });
      return user;
    });
  }

  @Get('roles')
  @RequirePermissions('access.roles.read')
  listRoles() { return this.prisma.accessRoles.findMany({ orderBy: { code: 'asc' } }); }

  @Get('permissions')
  @RequirePermissions('access.permissions.read')
  listPermissions() { return this.prisma.accessPermissions.findMany({ orderBy: { key: 'asc' } }); }

  @Post('users/:id/roles')
  @RequirePermissions('access.roles.assign')
  async assignRole(@Req() request: AdminRequest, @Param('id') targetId: string, @Body(new ZodValidationPipe(roleAssignSchema)) body: z.infer<typeof roleAssignSchema>) {
    const [role, actorIsOwner] = await Promise.all([this.prisma.accessRoles.findUniqueOrThrow({ where: { id: body.roleId }, include: { fromAccessRolePermissionsRoleId: { include: { relatedPermissionId: true } } } }), this.authorization.isOwner(request.user.id)]);
    if (role.code === 'OWNER') throw new ForbiddenException('Owner can only be provisioned through the protected bootstrap mechanism');
    if (await this.authorization.isOwner(targetId)) throw new ForbiddenException('Owner account is protected');
    if (!actorIsOwner) {
      const actorKeys = new Set(await this.authorization.permissionKeys(request.user.id));
      if (role.fromAccessRolePermissionsRoleId.some((grant) => grant.relatedPermissionId.key !== '*' && !actorKeys.has(grant.relatedPermissionId.key))) throw new ForbiddenException('Cannot grant permissions not held by the actor');
    }
    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.accessUserRoles.create({ data: { user_id: targetId, role_id: body.roleId, granted_by: request.user.id, valid_until: body.validUntil ? new Date(body.validUntil) : undefined } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.user_role.assign', entity_schema: 'access', entity_type: 'user_roles', entity_id: assignment.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return assignment;
    });
  }

  @Post('roles/:roleId/permissions')
  @RequirePermissions('access.roles.permissions.manage')
  async grantPermission(@Req() request: AdminRequest, @Param('roleId') roleId: string, @Body(new ZodValidationPipe(permissionChangeSchema)) body: z.infer<typeof permissionChangeSchema>) {
    const role = await this.prisma.accessRoles.findUniqueOrThrow({ where: { id: roleId } });
    if (role.code === 'OWNER') throw new ForbiddenException('Owner permissions are immutable through the API');
    const permission = await this.prisma.accessPermissions.findUniqueOrThrow({ where: { id: body.permissionId } });
    if (!(await this.authorization.isOwner(request.user.id)) && !(await this.authorization.hasPermission(request.user.id, permission.key))) throw new ForbiddenException('Cannot grant a permission not held by the actor');
    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.accessRolePermissions.create({ data: { role_id: roleId, permission_id: body.permissionId, granted_by: request.user.id } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.role_permission.grant', entity_schema: 'access', entity_type: 'role_permissions', entity_id: `${roleId}:${body.permissionId}`, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return assignment;
    });
  }

  @Delete('users/:id/roles/:assignmentId')
  @RequirePermissions('access.roles.assign')
  async revokeRole(@Req() request: AdminRequest, @Param('id') targetId: string, @Param('assignmentId') assignmentId: string) {
    if (await this.authorization.isOwner(targetId)) throw new ForbiddenException('Owner account is protected');
    const assignment = await this.prisma.accessUserRoles.findFirst({ where: { id: assignmentId, user_id: targetId, revoked_at: null }, include: { relatedRoleId: true } });
    if (!assignment) throw new NotFoundException();
    if (assignment.relatedRoleId.code === 'OWNER') throw new ForbiddenException('Owner role is protected');
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.accessUserRoles.update({ where: { id: assignment.id }, data: { revoked_at: new Date() } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.user_role.revoke', entity_schema: 'access', entity_type: 'user_roles', entity_id: assignment.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return result;
    });
  }

  @Delete('roles/:roleId/permissions/:permissionId')
  @RequirePermissions('access.roles.permissions.manage')
  async revokePermission(@Req() request: AdminRequest, @Param('roleId') roleId: string, @Param('permissionId') permissionId: string) {
    const role = await this.prisma.accessRoles.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException();
    if (role.code === 'OWNER') throw new ForbiddenException('Owner permissions are immutable through the API');
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.accessRolePermissions.deleteMany({ where: { role_id: roleId, permission_id: permissionId } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.role_permission.revoke', entity_schema: 'access', entity_type: 'role_permissions', entity_id: `${roleId}:${permissionId}`, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return { revoked: result.count === 1 };
    });
  }

  @Post('users/:id/revoke-sessions')
  @RequirePermissions('identity.sessions.revoke')
  async revokeSessions(@Req() request: AdminRequest, @Param('id') targetId: string) {
    if (await this.authorization.isOwner(targetId)) throw new ForbiddenException('Owner account is protected');
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.identityUserSessions.updateMany({ where: { user_id: targetId, revoked_at: null }, data: { revoked_at: new Date() } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'identity.user.sessions.revoke', entity_schema: 'identity', entity_type: 'users', entity_id: targetId, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [], reason: `revoked=${result.count}` } });
      return { revoked: result.count };
    });
  }

  @Post('invitations')
  @RequirePermissions('access.invitations.manage')
  async invite(@Req() request: AdminRequest, @Body(new ZodValidationPipe(invitationSchema)) body: z.infer<typeof invitationSchema>) {
    if (!this.email.configured) throw new ServiceUnavailableException('Email delivery is not configured');
    const role = await this.prisma.accessRoles.findUniqueOrThrow({ where: { id: body.roleId }, include: { fromAccessRolePermissionsRoleId: { include: { relatedPermissionId: true } } } });
    if (role.code === 'OWNER') throw new ForbiddenException('Owner cannot be granted through invitations');
    if (!(await this.authorization.isOwner(request.user.id))) {
      const actorKeys = new Set(await this.authorization.permissionKeys(request.user.id));
      if (role.fromAccessRolePermissionsRoleId.some((grant) => grant.relatedPermissionId.key !== '*' && !actorKeys.has(grant.relatedPermissionId.key))) throw new ForbiddenException('Cannot invite permissions not held by the actor');
    }
    const token = randomBytes(32).toString('base64url');
    const invitation = await this.prisma.$transaction(async (tx) => {
      const created = await tx.accessInvitations.create({ data: { email_normalized: body.email.trim().toLowerCase(), role_id: role.id, invited_by: request.user.id, token_hash: createHash('sha256').update(token).digest(), expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.invitation.create', entity_schema: 'access', entity_type: 'invitations', entity_id: created.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return created;
    });
    await this.email.send(invitation.email_normalized, 'SocialOne account invitation', `Accept your invitation: ${process.env.FRONTEND_ORIGIN}/auth/accept-invitation?token=${encodeURIComponent(token)}`);
    return { id: invitation.id, expiresAt: invitation.expires_at };
  }

  @Delete('invitations/:id')
  @RequirePermissions('access.invitations.manage')
  async revokeInvitation(@Req() request: AdminRequest, @Param('id') id: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.accessInvitations.updateMany({ where: { id, accepted_at: null, revoked_at: null }, data: { revoked_at: new Date() } });
      if (result.count) await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'access.invitation.revoke', entity_schema: 'access', entity_type: 'invitations', entity_id: id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return { revoked: result.count === 1 };
    });
  }
}
